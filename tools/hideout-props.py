"""Recolour the Office's pastel furniture for the hideout: lacquer, leather and crimson.

Each listed sprite keeps its outline and shading; every other pixel is mapped by brightness
onto a four-step ramp. Run from the repo root on a clean copy of the Office assets:

    uv run --with pillow python tools/hideout-props.py SRC DST
"""
import os, sys
from PIL import Image

RAMPS = {
    "crimson": ["#2a080e", "#5a0f1b", "#8e1a28", "#c42a38"],
    "black": ["#0f0b10", "#221a24", "#3a2d3c", "#5a4a5c"],
    "leather": ["#1e120c", "#3f2618", "#64402a", "#8f6240"],
    "wood": ["#22140c", "#3e2616", "#5e3b22", "#84573a"],
    "navy": ["#0c0f22", "#1b2148", "#2c3770", "#47569a"],
    "plum": ["#1c0e23", "#3a1c47", "#5c2e6d", "#844799"],
}
PROPS = {
    "desk-pink-xl": "crimson", "desk-mint-xl": "black", "desk-blue-xl": "navy", "desk-lilac-xl": "plum",
    "desk-butter-xl": "leather", "desk-wood-xl": "wood",
    "chair-side-pink": "crimson", "chair-side-sky": "black", "chair-side-mint": "leather", "chair-side-butter": "crimson",
    "chair-side-pink-front": "crimson", "chair-side-sky-front": "black", "chair-side-mint-front": "leather",
    "chair-side-butter-front": "crimson",
    "couch-lavender": "crimson", "rug": "crimson", "monitor-white": "black", "monitor-pink": "black",
    "armchair": "leather", "door": "wood", "counter": "wood",
}
# Props where only the part below this fraction of the height changes (the counter's cabinet,
# not the coffee machine on it).
BELOW = {"counter": 0.45}
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]

def recolour(im, ramp, below=0.0):
    im = im.convert("RGBA"); px = im.load(); W, H = im.size
    y0 = int(H * below)
    ls = sorted(lum(px[x, y][:3]) for y in range(y0, H) for x in range(W) if px[x, y][3] >= 128 and lum(px[x, y][:3]) >= 40)
    if not ls: return im
    cuts = [ls[int(len(ls) * q)] for q in (0.2, 0.5, 0.8)]
    r = [hexrgb(h) for h in ramp]
    for y in range(y0, H):
        for x in range(W):
            c = px[x, y]
            if c[3] < 128 or lum(c[:3]) < 40: continue
            px[x, y] = (*r[sum(lum(c[:3]) > k for k in cuts)], c[3])
    return im

def main():
    src, dst = sys.argv[1:3]
    for name, ramp in PROPS.items():
        path = f"{src}/{name}.png"
        if os.path.exists(path):
            recolour(Image.open(path), RAMPS[ramp]).save(f"{dst}/{name}.png")
            continue
        path = f"{src}/{name}.webp"  # an animated prop: every frame, same timing
        im = Image.open(path)
        frames, times = [], []
        for i in range(im.n_frames):
            im.seek(i); frames.append(recolour(im.convert("RGBA"), RAMPS[ramp], BELOW.get(name, 0.0))); times.append(im.info.get("duration", 100))
        frames[0].save(f"{dst}/{name}.webp", save_all=True, append_images=frames[1:], duration=times, loop=0, lossless=True)
    print("recoloured", len(PROPS))

if __name__ == "__main__":
    main()
