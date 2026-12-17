"""Make the sprites the heist table needs: each thief typing facing left, each chair turned
round, and the chairs behind the table facing the room (chair-front-crimson, chair-front-black).

Flips p-<who>-type.webp into p-<who>-type-l.webp (same frame timing) and chair-side-*.png
into chair-side-*-l.png. Safe to run again: it only reads the right-facing files.

    uv run --with pillow python tools/mirror-sprites.py mods/phantom-office/assets
"""
import os, sys
from PIL import Image, ImageOps

UP = 4  # the assets are 4x upscaled pixel art

def front_chair(side):
    """A chair facing the room, from the side-on office chair (29x43 sprite px): the right half
    of its back mirrored onto the left, so both cat ears show, an armrest end on each side,
    and the seat and base centred under it."""
    small = side.convert("RGBA").resize((side.width // UP, side.height // UP), Image.NEAREST)
    W, H = 28, small.height
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    half = small.crop((10, 0, 20, 21))  # the back's right half, outline included
    out.paste(ImageOps.mirror(half), (4, 0)); out.paste(half, (14, 0))
    arm = small.crop((23, 17, 28, 22))  # the end of the armrest
    out.paste(ImageOps.mirror(arm), (0, 17), ImageOps.mirror(arm)); out.paste(arm, (W - 5, 17), arm)
    seat = small.crop((5, 21, 24, H))
    out.paste(seat, ((W - seat.width) // 2, 21), seat)
    return out.resize((W * UP, H * UP), Image.NEAREST)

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
    for colour, side in (("crimson", "chair-side-pink"), ("black", "chair-side-sky")):
        front_chair(Image.open(f"{d}/{side}.png")).save(f"{d}/chair-front-{colour}.png")
    print("mirrored")

if __name__ == "__main__":
    main()
