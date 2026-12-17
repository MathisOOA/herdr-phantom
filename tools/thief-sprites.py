"""Dress the Office coworkers as phantom thieves.

Reads the original sprites (p-<who>*.png / .webp, 4x upscaled pixel art) from SRC and writes
the restyled ones to DST: a domino mask over the eyes, a long dark coat (hood included) in each
thief's colour, red gloves, a white collar. Red accents (scarves, ties) are kept.

    uv run --with pillow python tools/thief-sprites.py SRC DST [who ...]
"""
import colorsys, os, sys
from collections import Counter
from PIL import Image

UP = 4  # the assets are 4x upscaled pixel art
SKIN = {"berry": "#fccdb0", "biscuit": "#fbceaf", "jazz": "#be7556", "kuma": "#f9c39c", "mochi": "#fddcbe",
        "plum": "#d68b65", "pops": "#fac397", "ribbit": "#fab081"}
RAMPS = {  # coat, dark to light
    "crimson": ["#22080d", "#4e0f19", "#7d1724", "#b02434"],
    "black": ["#0e0a10", "#1f1822", "#332836", "#4d3d50"],
    "white": ["#6f6f7c", "#a9a9b6", "#d8d8e2", "#f7f7fc"],
    "navy": ["#0b0e20", "#191f45", "#2a336b", "#435196"],
    "plum": ["#1b0d22", "#381b45", "#5a2c6b", "#814597"],
    "leather": ["#1a0f0a", "#382116", "#583523", "#7f5134"],
    "forest": ["#0a1712", "#173025", "#284c3d", "#3c6c56"],
}
MASKS = {"white": "#f3efe6", "red": "#d01e2c", "gold": "#e6b52e", "black": "#17121a", "silver": "#b9c0cc"}
GLOVE = ["#3a0408", "#7a0d16", "#b81a25", "#e2343c"]
THIEVES = {  # who: (coat, mask)
    "berry": ("crimson", "black"), "biscuit": ("black", "red"), "jazz": ("black", "white"),
    "kuma": ("crimson", "gold"), "mochi": ("navy", "red"), "plum": ("plum", "gold"),
    "pops": ("leather", "red"), "ribbit": ("forest", "gold"),
}

# The mask's rows, counted from the top of the head (sprite px), read off each still.
EYES = {"berry": (19, 23), "biscuit": (18, 21), "jazz": (17, 20), "kuma": (17, 21), "mochi": (16, 21),
        "plum": (16, 19), "pops": (18, 21), "ribbit": (17, 20)}
# Where the chin is, from the top of the head: gloves start below it.
CHIN = {"berry": 28, "biscuit": 26, "jazz": 26, "kuma": 25, "mochi": 24, "plum": 24, "pops": 27, "ribbit": 24}
# Animations whose face sits lower (or higher) than the still's, in sprite px.
NUDGE = {("pops", "cheer"): 1}
HOODS = {"kuma", "mochi", "ribbit"}  # their hood is part of the outfit, so it changes colour too

hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
dist = lambda a, b: sum((x - y) ** 2 for x, y in zip(a, b)) ** 0.5
def hsv(c): return colorsys.rgb_to_hsv(*(v / 255 for v in c))

def is_skin(c, base):
    if dist(c, base) < 58: return True
    h, s, v = hsv(c); hb, sb, vb = hsv(base)
    return dist(c, base) < 95 and abs(h - hb) < 0.045 and abs(s - sb) < 0.28 and v > 0.45
def is_outline(c): return lum(c) < 34
def is_red(c):
    h, s, v = hsv(c)
    return (h < 0.025 or h > 0.95) and s > 0.6 and v > 0.45

def frames(path):
    im = Image.open(path)
    out = []
    for i in range(getattr(im, "n_frames", 1)):
        im.seek(i)
        f = im.convert("RGBA")
        small = f.resize((f.width // UP, f.height // UP), Image.NEAREST)
        out.append((small, im.info.get("duration", 100)))
    return out

def face_of(px, W, H, base, row=None):
    """The biggest skin blob in the top 60% of the sprite: (x0, y0, x1, y1, cells).
    With `row`, the biggest that reaches that row (the eyes), if any does."""
    seen, best, best_at_row = set(), None, None
    for y in range(int(H * 0.6)):
        for x in range(W):
            if (x, y) in seen: continue
            c = px[x, y]
            if c[3] < 128 or not is_skin(c[:3], base): continue
            stack, blob = [(x, y)], []
            seen.add((x, y))
            while stack:
                a, b = stack.pop(); blob.append((a, b))
                for na, nb in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= na < W and 0 <= nb < int(H * 0.6) + 2 and (na, nb) not in seen:
                        d = px[na, nb]
                        if d[3] >= 128 and is_skin(d[:3], base):
                            seen.add((na, nb)); stack.append((na, nb))
            if not best or len(blob) > len(best): best = blob
            ys = [p[1] for p in blob]
            if row is not None and min(ys) <= row <= max(ys) and (not best_at_row or len(blob) > len(best_at_row)):
                best_at_row = blob
    best = best_at_row or best
    if not best: return None
    xs = [p[0] for p in best]; ys = [p[1] for p in best]
    return min(xs), min(ys), max(xs), max(ys), set(best)

def eye_rows(px, face, base):
    """Rows of the eyes: non-skin cells with face skin left and right of them and below them."""
    x0, y0, x1, y1, cells = face
    fh = max(1, y1 - y0)
    hits = Counter()
    for y in range(y0, y1 + 1):
        rel = (y - y0) / fh
        if rel < 0.2 or rel > 0.85: continue
        row = [x for x in range(x0, x1 + 1) if (x, y) in cells]
        if not row: continue
        for x in range(row[0] + 1, row[-1]):
            if (x, y) in cells or px[x, y][3] < 128: continue
            if lum(px[x, y][:3]) > 120: continue  # blush and shine are light; pupils, lashes, frames are dark
            if any((x, y + k) in cells for k in (1, 2, 3)): hits[y] += 1
    if not hits: return None
    groups, cur = [], []
    for y in sorted(hits):
        if cur and y != cur[-1] + 1: groups.append(cur); cur = []
        cur.append(y)
    groups.append(cur)
    g = max(groups, key=lambda g: sum(hits[y] for y in g))
    return g[0], g[-1]

SHIFT = {}  # who -> the still's middle top minus its very top, set in main()

def head_top(small, mid_only=True):
    """The top of the head: the middle columns only, so raised arms don't count."""
    W, H = small.size; px = small.load()
    cols = range(int(W * 0.35), int(W * 0.65) + 1) if mid_only else range(W)
    return next(y for y in range(H) if any(px[x, y][3] >= 128 for x in cols))

def lash_row(px, base, W, H, want, reach=3):
    import re
    found = []
    for y in range(max(0, want - reach), min(H, want + reach + 1)):
        row = "".join(" " if px[x, y][3] < 128 else "s" if is_skin(px[x, y][:3], base)
                      else "#" if lum(px[x, y][:3]) < 60 else "o" for x in range(W))
        if re.search(r"s#{3,}s", row): found.append(y)
    return min(found, key=lambda y: (abs(y - want), y)) if found else want

def ramp_index(l, cuts):
    return sum(l > c for c in cuts)

def dress(small, who, cuts, coat_colors, anim=""):
    base = hexrgb(SKIN[who]); coat, mask = THIEVES[who]
    ramp = [hexrgb(h) for h in RAMPS[coat]]; m = hexrgb(MASKS[mask])
    W, H = small.size
    px = small.load()
    # the top of the head: the middle columns only, so raised arms don't count
    # EYES and CHIN count from the very top of the still; shift by how much lower its middle is.
    top_of_head = head_top(small) - SHIFT[who] + NUDGE.get((who, anim.removesuffix("-l")), 0)
    chin = top_of_head + CHIN[who]
    # The lashes are a dark run with skin on both sides: lock the mask onto them when
    # they are near where the still says the eyes are, since faces bob inside a frame.
    want = top_of_head + EYES[who][0]
    lash = lash_row(px, base, W, H, want)
    eyes = (lash, lash + EYES[who][1] - EYES[who][0])
    face = face_of(px, W, H, base, lash)
    keep_red = coat != "crimson"
    hood = who in HOODS
    out = small.copy(); o = out.load()
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            if c[3] < 128: continue
            rgb = c[:3]
            if is_outline(rgb) or (keep_red and is_red(rgb)): continue
            skin = is_skin(rgb, base)
            if y > chin + 1 and skin:
                o[x, y] = (*hexrgb(GLOVE[min(3, ramp_index(lum(rgb), [70, 120, 175]))]), 255)
            elif not skin and (y > chin or (hood and rgb in coat_colors)):
                if y in (chin + 1, chin + 2) and lum(rgb) > 200: o[x, y] = (250, 248, 242, 255)  # collar
                else: o[x, y] = (*ramp[ramp_index(lum(rgb), cuts)], 255)
    if face and eyes:
        x0, y0, x1, y1, cells = face
        top, bot = eyes
        shade = tuple(max(0, v - 50) for v in m)
        for y in range(top, bot + 1):
            for x in range(x0 - 1, x1 + 2):
                if (x, y) in cells:
                    o[x, y] = (*(shade if y == bot else m), 255)
            # the mask's tips stick out a pixel past the face on both sides
            for x in (x0 - 1, x1 + 1):
                if top < y < bot and 0 <= x < W and px[x, y][3] >= 128 and is_outline(px[x, y][:3]):
                    o[x, y] = (*shade, 255)
    return out

def body_palette(small, who):
    """Clothes colours: what the still wears below the chin. Used to recolour hoods too."""
    base = hexrgb(SKIN[who]); px = small.load(); W, H = small.size
    face = face_of(px, W, H, base); chin = face[3] if face else int(H * 0.45)
    c = Counter()
    for y in range(chin + 1, H):
        for x in range(W):
            p = px[x, y]
            if p[3] >= 128 and not is_outline(p[:3]) and not is_skin(p[:3], base) and not is_red(p[:3]): c[p[:3]] += 1
    colors = {k for k, n in c.items() if n >= 2}
    ls = sorted(lum(k) for k, n in c.items() for _ in range(n))
    cuts = [ls[int(len(ls) * q)] for q in (0.25, 0.5, 0.75)] if ls else [60, 110, 170]
    return colors, cuts

def main():
    src, dst, *who = sys.argv[1:]
    who = who or list(THIEVES)
    os.makedirs(dst, exist_ok=True)
    for w in who:
        still = frames(f"{src}/p-{w}.png")[0][0]
        colors, cuts = body_palette(still, w)
        SHIFT[w] = head_top(still) - head_top(still, mid_only=False)
        for name in sorted(os.listdir(src)):
            if not (name.startswith(f"p-{w}.") or name.startswith(f"p-{w}-")): continue
            anim = name.split(".")[0].removeprefix(f"p-{w}").lstrip("-")
            fr = [(dress(f, w, cuts, colors, anim), d) for f, d in frames(f"{src}/{name}")]
            big = [f.resize((f.width * UP, f.height * UP), Image.NEAREST) for f, _ in fr]
            if name.endswith(".png"):
                big[0].save(f"{dst}/{name}")
            else:
                big[0].save(f"{dst}/{name}", save_all=True, append_images=big[1:], duration=[d for _, d in fr],
                            loop=0, lossless=True)
        print("dressed", w)

if __name__ == "__main__":
    main()
