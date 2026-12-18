"""Kuma's bob, blue-black with a sheen instead of plain near-black: against the hideout's dark
wallpaper her old hair colours vanished, so the crown and the back of her head could not be seen.
The last step for her sprites, after kuma-fighter.py, thief-sprites.py, fix-leftovers.py and
mirror-sprites.py. Only her hair's own colours change, only above her neck, so it can run twice.

    uv run --with pillow python tools/kuma-hair.py mods/phantom-office/assets
"""
import os, sys
from PIL import Image

hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
# her hair (tools/kuma-fighter.py HAIR) -> blue-black, the light shade a cool sheen
HAIR = {hexrgb(a): hexrgb(b) for a, b in [
    ("#252332", "#1d2442"), ("#2c2a3a", "#2a3561"), ("#3a343e", "#3f5390"), ("#6a5d66", "#8aa2dc")]}

def recolor(im):
    """Only rows above the neck: the first row, from the top, with the outfit's colours is her collar."""
    im = im.convert("RGBA"); px = im.load(); W, H = im.size
    neck = H
    for y in range(H):
        if any(px[x, y][3] >= 128 and px[x, y][0] > 90 and px[x, y][1] < 40 and px[x, y][2] < 60 for x in range(W)):
            # the wine top (dark red), lower than the face: skip the cheeks' blush, which is pinker
            if y > H * 0.45: neck = y; break
    for y in range(neck):
        for x in range(W):
            p = px[x, y]
            if p[3] >= 128 and p[:3] in HAIR: px[x, y] = (*HAIR[p[:3]], p[3])
    strays(im, neck)
    return im

NEW = set(HAIR.values())
SKIN = (0xf9, 0xc3, 0x9c)

def strays(im, neck):
    """Specks the bear hood left in her hair (orange, brown, pink): at 1x, any pixel that is not hair
    nor outline, with hair round it and no skin next to it, becomes hair; on the head's edge, outline."""
    small = im.resize((im.width // 4, im.height // 4), Image.NEAREST); o = small.load(); W, H = small.size
    opaque = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128
    hair = lambda x, y: opaque(x, y) and o[x, y][:3] in NEW
    dark = lambda x, y: opaque(x, y) and sum(o[x, y][:3]) < 40
    skinny = lambda x, y: opaque(x, y) and abs(o[x, y][0] - SKIN[0]) + abs(o[x, y][1] - SKIN[1]) + abs(o[x, y][2] - SKIN[2]) < 90
    fixes = {}
    for y in range(neck // 4):
        for x in range(W):
            if not opaque(x, y) or hair(x, y) or dark(x, y): continue
            ring = [(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy]
            if any(skinny(*q) for q in ring): continue
            n_hair = sum(hair(*q) for q in ring)
            edge = any(not opaque(*q) for q in ring)
            if edge and n_hair >= 1: fixes[x, y] = (0, 0, 13, 255)
            elif n_hair >= 4: fixes[x, y] = (*HAIR[(0x2c, 0x2a, 0x3a)], 255)
    if not fixes: return
    big = im.load()
    for (x, y), c in fixes.items():
        for dy in range(4):
            for dx in range(4): big[x * 4 + dx, y * 4 + dy] = c

def main():
    d = sys.argv[1]
    for name in sorted(os.listdir(d)):
        if not (name == "p-kuma.png" or (name.startswith("p-kuma-") and name.endswith(".webp"))): continue
        im = Image.open(f"{d}/{name}")
        frames, durations = [], []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i); frames.append(recolor(im)); durations.append(im.info.get("duration", 100))
        if name.endswith(".png"): frames[0].save(f"{d}/{name}")
        else: frames[0].save(f"{d}/{name}", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
        print("hair", name)

if __name__ == "__main__":
    main()
