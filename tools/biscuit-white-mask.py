"""Give Biscuit a dark-haired, white-masked look: a white domino mask and near-black hair,
keeping the black outfit and the red gloves. Recolours Biscuit's existing sprites in place.

    uv run --with pillow python tools/biscuit-white-mask.py SRC DST   # SRC: the sprites with the old red band (git 74b5ba4), DST: the assets folder
"""
import colorsys, os, sys
from PIL import Image

UP = 4
HAIR = ["#0d0a10", "#1a1419", "#2b2229", "#443640"]  # dark to light
MASK = ["#9a968f", "#cfcac0", "#ece8de", "#fbf8f0"]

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
    """Paint the white mask over the eyes (wherever the old red band sat in this frame) and darken the hair."""
    px, (W, H) = small.load(), small.size
    orig = small.copy().load()
    reds = [c for c in blobs(px, W, H, is_red) if min(y for _, y in c) < H * 0.6]
    anchor = max(reds, key=lambda c: (max(x for x, _ in c) - min(x for x, _ in c), len(c))) if reds else None
    if anchor:
        ys = [y for _, y in anchor]; top, bottom = min(ys), max(ys)
        band = [c for c in reds if top <= sum(y for _, y in c) / len(c) <= bottom + 0.5]
        x0 = min(x for c in band for x, _ in c) - 1
        x1 = max(x for c in band for x, _ in c) + 1
    else:
        top = bottom = int(H * 0.45); x0, x1 = 0, -1
    def eyes(y):  # pupils (dark, not hair) or eye whites in this row, inside the band's width
        n = 0
        for x in range(max(0, x0 + 2), min(W, x1 - 1)):
            c = orig[x, y]
            if c[3] < 200 or is_hair(c) or is_red(c): continue
            h, sat, _ = hsv(c)
            if lum(c) < 55 or (0.5 <= h <= 0.9 and sat > 0.1) or (lum(c) > 240 and sat < 0.1): n += 1
        return n >= 2
    if anchor:  # the band must reach every eye row, whatever the pose
        for _ in range(2):
            if top > 0 and eyes(top - 1): top -= 1
            else: break
        for _ in range(2):
            if bottom < H - 1 and eyes(bottom + 1): bottom += 1
            else: break
    for y in range(min(top + 3, H)):  # hair first, so the mask never takes a hair pixel
        for x in range(W):
            if px[x, y][3] >= 200 and is_hair(px[x, y]): px[x, y] = ramp(HAIR, px[x, y], 25, 150)
    INK = (17, 12, 16, 255)
    SLIT = (40, 28, 36, 255)
    lo, hi = x0 + 2, x1 - 2                    # the mask sits inside the head, never past its edge
    mid, nose = (lo + hi) / 2, abs(hi - lo) * 0.09
    def rows_at(x):                            # a domino shape: ends dip, the nose bridge lifts
        dip = 1 if (x <= lo + 1 or x >= hi - 1) else 0
        lift = 1 if abs(x - mid) <= nose else 0
        return top + dip, bottom + dip - lift
    for x in range(max(0, lo), min(W, hi + 1)):
        r0, r1 = rows_at(x)
        for y in range(r0, r1 + 1):
            c = orig[x, y] if 0 <= y < H else (0, 0, 0, 0)
            if c[3] < 200: continue
            if is_hair(c) and lum(c) >= 55 and (x < lo + 2 or x > hi - 2): continue  # hair at the sides stays on top
            shade = MASK[3] if y == r0 else MASK[2] if y < r1 else MASK[1]
            px[x, y] = tuple(int(shade[k:k + 2], 16) for k in (1, 3, 5)) + (255,)
        for y in (r0 - 1, r1 + 1):             # a dark edge so it reads as a mask, not a sticker
            if 0 <= y < H and orig[x, y][3] >= 200 and not (is_hair(orig[x, y]) and lum(orig[x, y]) >= 55) and px[x, y] != (0, 0, 0, 0):
                if px[x, y][:3] not in {tuple(int(c[k:k + 2], 16) for k in (1, 3, 5)) for c in MASK}: px[x, y] = INK
    for y in range(top, bottom + 2):           # what is left of the old red band, outside the new mask: back to skin
        for x in range(W):
            if (x < lo or x > hi) and orig[x, y][3] >= 200 and is_red(orig[x, y]):
                for dy in (2, 3, -2, -3, 4):
                    yy = y + dy
                    if 0 <= yy < H and orig[x, yy][3] >= 200 and not is_red(orig[x, yy]):
                        px[x, y] = orig[x, yy]; break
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
