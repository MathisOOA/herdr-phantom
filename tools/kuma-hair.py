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
    return im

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
