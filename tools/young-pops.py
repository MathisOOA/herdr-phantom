"""Make Pops a young adult like the rest of the crew: dark hair and brows, no white beard.

Reads the original sprites (p-pops*.png / .webp) from SRC and writes the younger ones to DST,
to be dressed by thief-sprites.py afterwards. The grey of the hair, brows and beard is
recoloured by where it sits: above the eyes or beside the face it becomes dark hair, on the
face below the eyes (and anywhere below the glasses) it becomes skin, below the chin (the beard over the chest) the vest.

    uv run --with pillow python tools/young-pops.py SRC DST
    uv run --with pillow python tools/thief-sprites.py DST OUT pops
"""
import importlib.util, os, sys
from PIL import Image

spec = importlib.util.spec_from_file_location("thief", os.path.join(os.path.dirname(__file__), "thief-sprites.py"))
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

WHO = "pops"
HAIR = ["#121424", "#1f2340", "#30365e", "#4a5282"]  # blue-black, dark to light
SKIN = ["#f5a882", "#fac397"]  # Pops' own skin, shade and light: a smooth chin where the beard was
WRINKLES = {"#856773", "#9e706e"}  # the forehead's lines, smoothed into skin
VEST = ["#27543c", "#356544", "#4c7c50"]

def is_grey(c):
    """The hair, brows and beard: low saturation, neither outline nor the shirt's bright white."""
    h, s, v = T.hsv(c)
    return s < 0.2 and 0.42 < v < 0.96

def pick(ramp, rgb):
    return (*T.hexrgb(ramp[min(len(ramp) - 1, int(T.lum(rgb) / 256 * len(ramp)))]), 255)

def young(small, shift, anim=""):
    base = T.hexrgb(T.SKIN[WHO])
    W, H = small.size; px = small.load()
    face = T.face_of(px, W, H, base)
    top = T.head_top(small) - shift + T.NUDGE.get((WHO, anim.removesuffix("-l")), 0)
    eye_top = T.lash_row(px, base, W, H, top + T.EYES[WHO][0]) - 1
    chin = top + T.CHIN[WHO]
    eye_bot = eye_top + 1 + T.EYES[WHO][1] - T.EYES[WHO][0] + 1  # below the glasses: the beard, even in profile
    x0, x1 = (face[0], face[2]) if face else (W // 3, 2 * W // 3)
    out = small.copy(); o = out.load()
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            if c[3] >= 128 and y < eye_top and x0 <= x <= x1 and "#%02x%02x%02x" % c[:3] in WRINKLES:
                o[x, y] = (*base, 255); continue
            if c[3] < 128 or not is_grey(c[:3]): continue
            if y > chin: o[x, y] = pick(VEST, c[:3])
            elif y > eye_bot or (y >= eye_top and x0 <= x <= x1): o[x, y] = pick(SKIN, c[:3])
            else: o[x, y] = pick(HAIR, c[:3])
    return out

def main():
    src, dst = sys.argv[1:3]
    os.makedirs(dst, exist_ok=True)
    still = T.frames(f"{src}/p-{WHO}.png")[0][0]
    shift = T.head_top(still) - T.head_top(still, mid_only=False)
    for name in sorted(os.listdir(src)):
        if not (name.startswith(f"p-{WHO}.") or name.startswith(f"p-{WHO}-")): continue
        anim = name.split(".")[0].removeprefix(f"p-{WHO}").lstrip("-")
        fr = [(young(f, shift, anim), d) for f, d in T.frames(f"{src}/{name}")]
        big = [f.resize((f.width * T.UP, f.height * T.UP), Image.NEAREST) for f, _ in fr]
        if name.endswith(".png"): big[0].save(f"{dst}/{name}")
        else: big[0].save(f"{dst}/{name}", save_all=True, append_images=big[1:], duration=[d for _, d in fr], loop=0, lossless=True)
    print("younger", WHO)

if __name__ == "__main__":
    main()
