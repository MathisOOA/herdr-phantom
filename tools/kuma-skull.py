"""Kuma's skull: with the bear hood off, her head shrank to the oval round her face and lost its
back and top (the hood had stood for them), so next to the crew it looked cut off. This gives her
head back the hood's volume, minus the ears: inside an ellipse as wide as the hood at her eyes, centred
at her cheeks and as tall as her crown, wherever the hood was, transparent pixels become hair; the outline is redrawn
round the new edge and goes from inside the hair. Run once, after kuma-crown.py, with the
upstream sprites (commit b7a5516) as the hood's shape.

    uv run --with pillow python tools/kuma-skull.py ORIGINALS mods/phantom-office/assets
"""
import os, sys
from PIL import Image

UP = 4
OUTLINE = (0, 0, 13, 255)
BASE = (0x2a, 0x35, 0x61, 255)
HAIR = {(0x1d, 0x24, 0x42), (0x2a, 0x35, 0x61), (0x3f, 0x53, 0x90), (0x8a, 0xa2, 0xdc)}
SKIN = (0xf9, 0xc3, 0x9c)

def skull(cur, orig):
    s = cur.resize((cur.width // UP, cur.height // UP), Image.NEAREST); o = s.load()
    h = orig.resize((orig.width // UP, orig.height // UP), Image.NEAREST); ho = h.load()
    W, H = s.size
    opaque = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128
    hood = lambda x, y: 0 <= x < W and 0 <= y < H and ho[x, y][3] >= 128
    is_hair = lambda x, y: opaque(x, y) and o[x, y][:3] in HAIR
    dark = lambda x, y: opaque(x, y) and sum(o[x, y][:3]) < 40
    skin = lambda p: abs(p[0] - SKIN[0]) + abs(p[1] - SKIN[1]) + abs(p[2] - SKIN[2]) < 60
    face = next((y for y in range(H // 2) if any(opaque(x, y) and skin(o[x, y]) for x in range(W))), None)
    top = next((y for y in range(H) if any(opaque(x, y) for x in range(W))), None)
    if face is None or top is None: return cur
    eye = face + 3
    xs = [x for x in range(W) if hood(x, eye)]
    if not xs: return cur
    l, r = min(xs), max(xs)
    # centred low, at her cheeks, so the sides curve in to the jaw instead of flaring at the eyes
    cy = face + 7
    cx, a = (l + r) / 2, (r - l) / 2 - 1
    b = cy - top + 0.5
    inside = lambda x, y: y <= cy and ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 <= 1.0
    # the hood's shape, a pixel in from its own outline, inside the ellipse: hair
    added = [(x, y) for y in range(top, cy + 1) for x in range(W)
             if not opaque(x, y) and hood(x, y) and inside(x, y)
             and all(hood(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in added: o[x, y] = BASE
    if not added: return cur
    # outlines now inside the hair go; the new edge gets one
    for _ in range(2):
        inner = [(x, y) for y in range(top, cy + 1) for x in range(W)
                 if dark(x, y) and all(opaque(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                 and sum(is_hair(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3]
        for x, y in inner: o[x, y] = BASE
    edge = [(x, y) for y in range(max(0, top - 1), cy + 2) for x in range(W)
            if is_hair(x, y) and any(not opaque(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, -1), (0, 1)))]
    for x, y in edge: o[x, y] = OUTLINE
    return s.resize((cur.width, cur.height), Image.NEAREST)

def main():
    src, d = sys.argv[1:3]
    for name in sorted(os.listdir(d)):
        if not (name == "p-kuma.png" or (name.startswith("p-kuma-") and name.endswith(".webp"))): continue
        if not os.path.exists(f"{src}/{name}"): print("skip (no original)", name); continue
        im, og = Image.open(f"{d}/{name}"), Image.open(f"{src}/{name}")
        frames, durations = [], []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i); og.seek(min(i, getattr(og, "n_frames", 1) - 1))
            frames.append(skull(im.convert("RGBA"), og.convert("RGBA"))); durations.append(im.info.get("duration", 100))
        if name.endswith(".png"): frames[0].save(f"{d}/{name}")
        else: frames[0].save(f"{d}/{name}", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
        print("skull", name)

if __name__ == "__main__":
    main()
