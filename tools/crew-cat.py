"""The hideout's cat in the crew's colours, an original look: a black cat (cool charcoal, so it
still shows on the dark floor and wallpaper) with gold eyes and a red scarf under the chin with a gold
bell (the crew's red mask across the eyes is there, off: MASK). Run on the upstream cat sprites (commit b7a5516).

    uv run --with pillow python tools/crew-cat.py ORIGINALS mods/phantom-office/assets
"""
import colorsys, os, sys
from PIL import Image

UP = 4
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
BODY = [hexrgb(h) for h in ("#1f1c27", "#2b2836", "#3a3648", "#4e4960")]  # dark to light
CHEST = [hexrgb(h) for h in ("#433e52", "#545068")]
OUTLINE = hexrgb("#0d0a12")
RED, RED_DARK = hexrgb("#d01e2c"), hexrgb("#8f1420")
GOLD, GOLD_DARK = hexrgb("#f0c23a"), hexrgb("#b5861d")
MASK = False  # the red mask across the eyes: tried, and taken off (the cat looks better bare-faced)

def kind(rgb):
    r, g, b = (c / 255 for c in rgb)
    h, l, s = colorsys.rgb_to_hls(r, g, b); h *= 360
    if l < 0.36: return "dark"
    if (h >= 340 or h <= 14) and s > 0.45 and l > 0.72: return "pink"
    if l > 0.8 and s < 0.85 and 15 <= h <= 55: return "cream"
    if 5 <= h <= 50 and s > 0.35: return "fur"
    if min(rgb) > 235: return "glint"
    return "other"

def recolor(small):
    o = small.load(); W, H = small.size
    lights = {}
    for y in range(H):
        for x in range(W):
            p = o[x, y]
            if p[3] < 128: continue
            k = kind(p[:3])
            if k in ("fur", "cream"): lights.setdefault(k, set()).add(colorsys.rgb_to_hls(*(c / 255 for c in p[:3]))[1])
    def ramp(k, rgb, ramp):
        ls = sorted(lights[k]); l = colorsys.rgb_to_hls(*(c / 255 for c in rgb))[1]
        i = 0 if len(ls) == 1 else round((ls.index(l) / (len(ls) - 1)) * (len(ramp) - 1))
        return ramp[i]
    for y in range(H):
        for x in range(W):
            p = o[x, y]
            if p[3] < 128: continue
            k = kind(p[:3])
            if k == "fur": o[x, y] = (*ramp("fur", p[:3], BODY), p[3])
            elif k == "cream": o[x, y] = (*ramp("cream", p[:3], CHEST), p[3])
            elif k == "dark": o[x, y] = (*OUTLINE, p[3])

def dress(small):
    """Gold eyes (a mask over them if MASK), a scarf under the jaw. Works on the recoloured 1x frame."""
    o = small.load(); W, H = small.size
    opaque = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128
    dark = lambda x, y: opaque(x, y) and o[x, y][:3] == OUTLINE
    interior = lambda x, y: all(opaque(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
    # eyes: blobs of outline colour inside the cat (not its edge), at least 2 wide
    seen, eyes = set(), []
    for y in range(H):
        for x in range(W):
            if (x, y) in seen or not dark(x, y) or not interior(x, y): continue
            comp, stack = [], [(x, y)]
            while stack:
                q = stack.pop()
                if q in seen or not dark(*q) or not interior(*q): continue
                seen.add(q); comp.append(q)
                stack += [(q[0] + dx, q[1] + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            xs, ys = [q[0] for q in comp], [q[1] for q in comp]
            eyes.append((min(xs), min(ys), max(xs), max(ys), comp))
    # the open eye nearest us: a round blob 4 to 6 px each way (seams are thin, shut eyes flat)
    big = [e for e in eyes if 3 <= e[2] - e[0] <= 5 and 3 <= e[3] - e[1] <= 5 and len(e[4]) >= 12]
    if not big: return  # asleep: eyes shut, mask and scarf off for the night
    main = max(big, key=lambda e: len(e[4]))
    # and the far eye, if it shows: a blob level with it, close by
    eyes = [main] + [e for e in eyes if e is not main and abs(e[1] - main[1]) <= 1 and abs(e[3] - main[3]) <= 1
                     and 0 < min(abs(e[0] - main[2]), abs(main[0] - e[2])) <= 6]
    x0, y0 = min(e[0] for e in eyes) - 2, min(e[1] for e in eyes) - 1
    x1, y1 = max(e[2] for e in eyes) + 2, max(e[3] for e in eyes) + 1
    eye_px = {q for e in eyes for q in e[4]}
    open_eyes = True
    for y in range(y0, y1 + 1) if MASK else ():
        for x in range(x0, x1 + 1):
            if not opaque(x, y) or (x, y) in eye_px or o[x, y][:3] in (OUTLINE, (255, 255, 255)) or min(o[x, y][:3]) > 235: continue
            if not interior(x, y): continue
            o[x, y] = (*(RED_DARK if y in (y0, y1) else RED), 255)
    if open_eyes:
        for e in eyes:
            cx = (e[0] + e[2]) // 2
            for x, y in e[4]:
                if x != cx: o[x, y] = (*GOLD, 255)
    # the scarf: under each column's jaw line (the first interior outline below the eyes), 1 px red
    band = []
    for x in range(x0 - 6, x1 + 2):
        for y in range(y1 + 1, min(H - 1, y1 + 10)):
            if dark(x, y) and interior(x, y) and not dark(x, y + 1) and opaque(x, y + 1):
                band.append((x, y + 1)); break
    if len(band) >= 3:
        for x, y in band:
            o[x, y] = (*RED, 255)
            if opaque(x, y + 1) and not dark(x, y + 1) and interior(x, y + 1): o[x, y + 1] = (*RED_DARK, 255)
        bx, by = band[len(band) // 2]
        if opaque(bx, by + 2) and interior(bx, by + 2): o[bx, by + 2] = (*GOLD, 255)

def crew_cat(im):
    small = im.resize((im.width // UP, im.height // UP), Image.NEAREST)
    recolor(small); dress(small)
    return small.resize((im.width, im.height), Image.NEAREST)

def main():
    src, dst = sys.argv[1:3]
    for name in sorted(os.listdir(src)):
        if not (name.startswith("cat-") and name.endswith(".webp")): continue
        im = Image.open(f"{src}/{name}")
        frames, durations = [], []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i); frames.append(crew_cat(im.convert("RGBA"))); durations.append(im.info.get("duration", 100))
        frames[0].save(f"{dst}/{name}", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
        print("cat", name)

if __name__ == "__main__":
    main()
