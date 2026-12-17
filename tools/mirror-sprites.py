"""Make the left-facing sprites the heist table needs: each thief typing, and each chair.

Flips p-<who>-type.webp into p-<who>-type-l.webp (same frame timing) and chair-side-*.png
into chair-side-*-l.png. Safe to run again: it only reads the right-facing files.

    uv run --with pillow python tools/mirror-sprites.py mods/phantom-office/assets
"""
import os, sys
from PIL import Image, ImageOps

def main():
    d = sys.argv[1]
    for name in sorted(os.listdir(d)):
        if name.startswith("p-") and name.endswith("-type.webp"):
            im = Image.open(f"{d}/{name}")
            frames, times = [], []
            for i in range(im.n_frames):
                im.seek(i); frames.append(ImageOps.mirror(im.convert("RGBA"))); times.append(im.info.get("duration", 100))
            frames[0].save(f"{d}/{name[:-5]}-l.webp", save_all=True, append_images=frames[1:], duration=times, loop=0, lossless=True)
        elif name.startswith("chair-side-") and name.endswith(".png") and not name.endswith("-l.png"):
            ImageOps.mirror(Image.open(f"{d}/{name}").convert("RGBA")).save(f"{d}/{name[:-4]}-l.png")
    print("mirrored")

if __name__ == "__main__":
    main()
