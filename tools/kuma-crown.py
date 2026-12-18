"""Kuma's crown: her bob kept the bear hood's low, flat top, so the top of her head looked cut off.
This raises a rounded skull into the empty headroom the hood left (2 px at 1x in the middle,
less towards the sides), hair inside, the outline round it. Run once, after kuma-hair.py.

    uv run --with pillow python tools/kuma-crown.py mods/phantom-office/assets
"""
import os, sys
from PIL import Image

UP = 4
OUTLINE = (0, 0, 13, 255)
BASE = (0x2a, 0x35, 0x61, 255)
SHEEN = (0x3f, 0x53, 0x90, 255)
HAIR = {(0x1d, 0x24, 0x42), (0x2a, 0x35, 0x61), (0x3f, 0x53, 0x90), (0x8a, 0xa2, 0xdc)}

def crown(im):
    small = im.resize((im.width // UP, im.height // UP), Image.NEAREST)
    o = small.load(); W, H = small.size
    opaque = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128
    tops = {x: next((y for y in range(H // 2) if opaque(x, y)), None) for x in range(W)}
    y0 = min(t for t in tops.values() if t is not None)
    if y0 < 2: return im  # no room above
    # the head's width, a few rows down: the whole curve of the skull moves up, so its top broadens
    cols = [x for x in range(W) if opaque(x, y0 + 5)]
    l, r = min(cols), max(cols)
    c, half = (l + r) / 2, (r - l) / 2 + 0.5
    # a broad dome, not a point: 2 px over the middle 70 %, 1 px out to 95 %
    rise = lambda x: 2 if abs(x - c) / half < 0.7 else 1 if abs(x - c) / half < 0.95 else 0
    for x in range(l, r + 1):
        t, h = tops[x], rise(x)
        if t is None or h == 0 or t > y0 + 6: continue
        h = min(h, t)
        for y in range(t - h + 1, t + 1): o[x, y] = BASE
        o[x, t - h] = OUTLINE
    # the edge: hair against the outside becomes outline, so the steps of the new curve are closed
    # (down the sides too: where a side's top pixel became hair, its outline is put back)
    edge = [(x, y) for y in range(max(0, y0 - 2), y0 + 9) for x in range(l - 1, r + 2)
            if opaque(x, y) and o[x, y][:3] in HAIR
            and any(not opaque(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, -1)))]
    for x, y in edge: o[x, y] = OUTLINE
    # a short sheen across the new crown, left of centre
    y = min((y for y in range(H) if opaque(round(c), y)), default=None)
    if y is not None:
        for x in range(round(c - half / 2), round(c)):
            if opaque(x, y + 1) and o[x, y + 1][:3] in HAIR and opaque(x, y) and o[x, y][:3] == OUTLINE[:3]: o[x, y + 1] = SHEEN
    return small.resize((im.width, im.height), Image.NEAREST)

def main():
    d = sys.argv[1]
    for name in sorted(os.listdir(d)):
        if not (name == "p-kuma.png" or (name.startswith("p-kuma-") and name.endswith(".webp"))): continue
        im = Image.open(f"{d}/{name}")
        frames, durations = [], []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i); frames.append(crown(im.convert("RGBA"))); durations.append(im.info.get("duration", 100))
        if name.endswith(".png"): frames[0].save(f"{d}/{name}")
        else: frames[0].save(f"{d}/{name}", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
        print("crown", name)

if __name__ == "__main__":
    main()
