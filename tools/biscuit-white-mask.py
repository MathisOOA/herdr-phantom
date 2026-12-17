"""Give Biscuit a dark-haired, white-masked look: a white domino mask and near-black hair,
keeping the black outfit and the red gloves. Recolours Biscuit's existing sprites in place.

    uv run --with pillow python tools/biscuit-white-mask.py SRC UPSTREAM DST   # SRC: sprites with the old red band (git 74b5ba4), UPSTREAM: Office's own assets, DST: the assets folder
"""
import colorsys, os, sys
from PIL import Image

UP = 4
HAIR = ["#0d0a10", "#1a1419", "#2b2229", "#443640"]  # dark to light
MASK = ["#8e8a99", "#b9b5c2", "#f6f2ea", "#ffffff"]  # edge grey, soft grey, off-white, white

lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
def hsv(c): return colorsys.rgb_to_hsv(*(v / 255 for v in c[:3]))
def is_red(c):
    h, s, v = hsv(c); return (h < 0.025 or h > 0.95) and s > 0.6 and v > 0.35
def is_hair(c):
    h, s, v = hsv(c); return 0.02 <= h <= 0.13 and s > 0.3 and v < 0.7
def ramp(table, c, lo, hi):
    t = min(1, max(0, (lum(c) - lo) / (hi - lo)))
    h = table[min(3, int(t * 4))]
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

def blobs(px, W, H, test):
    seen, out = set(), []
    for y in range(H):
        for x in range(W):
            if (x, y) in seen or px[x, y][3] < 200 or not test(px[x, y]): continue
            comp, stack = [], [(x, y)]
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop(); comp.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and px[nx, ny][3] >= 200 and test(px[nx, ny]):
                        seen.add((nx, ny)); stack.append((nx, ny))
            out.append(comp)
    return out

def load_ts():
    import importlib.util
    spec = importlib.util.spec_from_file_location("ts", os.path.join(os.path.dirname(__file__), "thief-sprites.py"))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
TS = load_ts()
BASE = TS.hexrgb(TS.SKIN["biscuit"])

def restyle(small, upstream):
    """Take the old red mask off (back to the upstream skin), paint a white one on the rows of this frame's eyes,
    leaving the eyes showing through, and darken the hair. `upstream`: the same frame without any mask."""
    px, (W, H) = small.load(), small.size
    up = upstream.load()
    reds = [c for c in blobs(px, W, H, is_red) if min(y for _, y in c) < H * 0.6]
    anchor = max(reds, key=lambda c: (max(x for x, _ in c) - min(x for x, _ in c), len(c))) if reds else None
    top = int(H * 0.45)
    if anchor:  # the old band, as drawn: its rows are where the red pieces sit
        ys = [y for _, y in anchor]; top, bottom = min(ys), max(ys)
        for comp in reds:
            if top <= sum(y for _, y in comp) / len(comp) <= bottom + 0.5:
                for x, y in comp: px[x, y] = up[x, y]
    face = TS.face_of(up, W, H, BASE)
    eyes = TS.eye_rows(up, face, BASE) if face else None
    if face and eyes:  # this frame's eyes decide where the mask goes, so it follows the head when it tips or bobs
        mtop = eyes[0] - 1
        mbot = min(max(eyes[1], mtop + 2), mtop + 3)
        top = mtop
        for y in range(mtop, mbot + 1):
            shade = MASK[3] if y == mtop else MASK[1] if y == mbot else MASK[2]
            if y == mbot and mbot - mtop >= 2: shade = MASK[0]  # a darker lower edge, so the mask stands out from the skin
            rgb = tuple(int(shade[k:k + 2], 16) for k in (1, 3, 5)) + (255,)
            for x in range(face[0] - 1, face[2] + 2):
                if (x, y) in face[4]: px[x, y] = rgb
    elif anchor:  # no readable face: keep a white mask where the old one was
        for comp in reds:
            if top <= sum(y for _, y in comp) / len(comp) <= bottom + 0.5:
                for x, y in comp: px[x, y] = ramp(MASK, up[x, y], 20, 110)
    for y in range(min(top + 3, H)):
        for x in range(W):
            if px[x, y][3] >= 200 and is_hair(px[x, y]): px[x, y] = ramp(HAIR, px[x, y], 25, 150)
    return small

def main(src, upstream, dst):
    for name in sorted(os.listdir(src)):
        if not name.startswith("p-biscuit"): continue
        path = f"{dst}/{name}"
        im = Image.open(f"{src}/{name}")
        flip = not os.path.exists(f"{upstream}/{name}")  # the left-facing sprites are mirrors of the right-facing ones
        um = Image.open(f"{upstream}/{name.replace('-l.', '.') if flip else name}")
        fr = []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i); um.seek(min(i, getattr(um, "n_frames", 1) - 1))
            f = im.convert("RGBA"); u = um.convert("RGBA")
            if flip: u = u.transpose(Image.FLIP_LEFT_RIGHT)
            small = f.resize((f.width // UP, f.height // UP), Image.NEAREST)
            usmall = u.resize((u.width // UP, u.height // UP), Image.NEAREST)
            fr.append((restyle(small, usmall), im.info.get("duration", 100)))
        big = [s.resize((s.width * UP, s.height * UP), Image.NEAREST) for s, _ in fr]
        if name.endswith(".png"): big[0].save(path)
        else: big[0].save(path, save_all=True, append_images=big[1:], duration=[d for _, d in fr], loop=0, lossless=True)
        print("restyled", name, len(fr), "frame(s)")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
