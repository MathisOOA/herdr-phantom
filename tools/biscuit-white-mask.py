"""Give Biscuit a dark-haired, white-masked look: a white domino mask and near-black hair,
keeping the black outfit and the red gloves. Recolours Biscuit's existing sprites in place.

    uv run --with pillow python tools/biscuit-white-mask.py SRC DST   # SRC: the sprites with the old red band (git 74b5ba4), DST: the assets folder
"""
import colorsys, os, sys
from PIL import Image

UP = 4
HAIR = ["#0d0a10", "#1a1419", "#2b2229", "#443640"]  # dark to light
MASK = ["#5d5866", "#dcd7cd", "#f6f2ea", "#ffffff"]  # outline-grey, then three whites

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

def restyle(small):
    """Turn the old red domino mask white, leaving the eyes showing through it like the rest of the crew,
    and darken the hair."""
    px, (W, H) = small.load(), small.size
    reds = [c for c in blobs(px, W, H, is_red) if min(y for _, y in c) < H * 0.6]
    anchor = max(reds, key=lambda c: (max(x for x, _ in c) - min(x for x, _ in c), len(c))) if reds else None
    top = int(H * 0.45)
    if anchor:  # the band: the widest red blob's rows; the eyes cut it into pieces
        ys = [y for _, y in anchor]; top, bottom = min(ys), max(ys)
        band = [c for c in reds if top <= sum(y for _, y in c) / len(c) <= bottom + 0.5]
        x0 = min(x for c in band for x, _ in c); x1 = max(x for c in band for x, _ in c)
        orig = small.copy().load()
        for y in range(top, bottom + 1):
            edge = y in (top, bottom)
            for x in range(x0, x1 + 1):
                c = orig[x, y]
                if c[3] < 200 or (is_hair(c) and lum(c) >= 55 and not is_red(c)): continue
                h, sat, _ = hsv(c)
                eye = lum(c) < 110 and not is_red(c) or (0.5 <= h <= 0.9 and sat > 0.1)  # pupils and irises show through
                if eye: continue
                px[x, y] = tuple(int(MASK[0 if edge and (x in (x0, x1)) else 1 if edge else 3 if y == top + 1 else 2][k:k + 2], 16) for k in (1, 3, 5)) + (255,)
    for y in range(min(top + 3, H)):
        for x in range(W):
            if px[x, y][3] >= 200 and is_hair(px[x, y]): px[x, y] = ramp(HAIR, px[x, y], 25, 150)
    return small

def main(src, dst):
    for name in sorted(os.listdir(src)):
        if not name.startswith("p-biscuit"): continue
        path = f"{dst}/{name}"
        im = Image.open(f"{src}/{name}")
        fr = []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i)
            f = im.convert("RGBA")
            small = f.resize((f.width // UP, f.height // UP), Image.NEAREST)
            fr.append((restyle(small), im.info.get("duration", 100)))
        big = [s.resize((s.width * UP, s.height * UP), Image.NEAREST) for s, _ in fr]
        if name.endswith(".png"): big[0].save(path)
        else: big[0].save(path, save_all=True, append_images=big[1:], duration=[d for _, d in fr], loop=0, lossless=True)
        print("restyled", name, len(fr), "frame(s)")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
