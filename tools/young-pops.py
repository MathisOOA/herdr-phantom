"""Make Pops a young blond adult like the rest of the crew: golden hair and brows, no beard, no glasses.

Reads the original sprites (p-pops*.png / .webp) from SRC and writes the younger ones to DST,
to be dressed by thief-sprites.py afterwards. The grey of the hair, brows and beard is
recoloured by where it sits: above the eyes or beside the face it becomes blond hair, on the
face below the eyes (and anywhere below the glasses) it becomes skin, below the chin (the beard over the chest) the vest.
The glasses go too: in the band of the eyes, the frame's purple and the black of its arm across
the cheek become skin, and the light blue glints on the lenses become the white of the eye.

    uv run --with pillow python tools/young-pops.py SRC DST
    uv run --with pillow python tools/thief-sprites.py DST OUT pops
"""
import importlib.util, os, sys
from PIL import Image

spec = importlib.util.spec_from_file_location("thief", os.path.join(os.path.dirname(__file__), "thief-sprites.py"))
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

WHO = "pops"
HAIR = ["#4a3418", "#8a6a2a", "#e6d27e", "#f7ecb0", "#fffbe6"]  # bleached, dark roots to near white
BROW = "#5a4020"  # his brows keep their dark colour under the bleach
# Which way the face looks in each animation; in profile, the back of the head stays hair.
FACING = {"walk": 1, "walk-l": -1, "type": 1, "drink": 1, "drink-l": -1}
# The face's shading lines that age him: smoothed away inside the face, kept at its edges.
LINES = {"#d36350", "#e0785c", "#f07e5f", "#f08e69", "#f19a73", "#f5a882", "#856773", "#9e706e"}
BLUSH, MOUTH = {"#ba4b40"}, {"#a43b37", "#a15f59"}
GLINT, WHITE = (0xbd, 0xe4, 0xf0), (0xf9, 0xfd, 0xfd)
SKIN = ["#f5a882", "#fac397"]  # Pops' own skin, shade and light: a smooth chin where the beard was
WRINKLES = {"#856773", "#9e706e"}  # the forehead's lines, smoothed into skin
VEST = ["#27543c", "#356544", "#4c7c50"]

def is_grey(c):
    """The hair, brows and beard: low saturation, neither outline nor the shirt's bright white."""
    h, s, v = T.hsv(c)
    return s < 0.2 and 0.42 < v < 0.96

def is_frame(c):
    """The glasses' frame: a dark purple."""
    h, s, v = T.hsv(c)
    return 0.72 < h < 0.99 and s > 0.25 and v < 0.6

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
    facing = FACING.get(anim, 0)
    skin_left = lambda x, y: any(skin_at(i, y) for i in range(0, x))
    skin_right = lambda x, y: any(skin_at(i, y) for i in range(x + 1, W))
    skin_at = lambda x, y: 0 <= x < W and 0 <= y < H and px[x, y][3] >= 128 and T.is_skin(px[x, y][:3], base)
    def warm_at(x, y):
        """Skin or its shadows: a warm orange, light enough."""
        if not (0 <= x < W and 0 <= y < H) or px[x, y][3] < 128: return False
        h, s_, v = T.hsv(px[x, y][:3])
        return (h < 0.1 or h > 0.97) and s_ > 0.25 and v > 0.6
    dark_at = lambda x, y: 0 <= x < W and 0 <= y < H and px[x, y][3] >= 128 and T.is_outline(px[x, y][:3])
    eye_white = lambda x, y: 0 <= x < W and 0 <= y < H and px[x, y][3] >= 128 and px[x, y][:3] in (GLINT, WHITE)
    for y in range(max(0, eye_top - 3), min(H, eye_bot + 5)):
        for x in range(W):
            c = px[x, y]
            if c[3] < 128: continue
            if c[:3] == GLINT: o[x, y] = (*WHITE, 255)
            elif is_grey(c[:3]) and y <= eye_bot + 1 and any(eye_white(x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
                o[x, y] = (*WHITE, 255)  # the lens's grey glare over the eye
            elif T.is_outline(c[:3]) and 2 < x < W - 3 and (warm_at(x, y + 1) or (dark_at(x, y + 1) and warm_at(x, y + 2))):
                # the arm of the glasses: hair where it crosses the hair, skin on the cheek
                above = px[x, y - 1]
                o[x, y] = pick(HAIR, above[:3]) if above[3] >= 128 and is_grey(above[:3]) else (*base, 255)
            elif y < eye_top - 1: continue  # above the eyes, only the glare and the arm
            elif is_frame(c[:3]): o[x, y] = (*base, 255)
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            if c[3] >= 128 and y < eye_top and x0 <= x <= x1 and "#%02x%02x%02x" % c[:3] in WRINKLES:
                o[x, y] = (*base, 255); continue
            if c[3] < 128 or not is_grey(c[:3]) or o[x, y] != c: continue  # done by the glasses' pass
            if y > chin: o[x, y] = pick(VEST, c[:3])
            elif (y > eye_bot and facing * (x - W / 2) >= -2) or (eye_top <= y <= eye_bot and skin_left(x, y) and skin_right(x, y)):
                o[x, y] = pick(SKIN, c[:3])
            else: o[x, y] = pick(HAIR, c[:3])
    smooth(px, o, W, H, base, eye_top, eye_bot, chin)
    restyle(o, W, H, base, eye_top, chin)
    return out

def smooth(px, o, W, H, base, eye_top, eye_bot, chin):
    """Takes the years off: forehead lines, smile folds and jowls become plain skin, the nose
    shrinks to a soft dot. Only where every neighbour is skin, so the face keeps its outline
    shading; the cheeks' blush (near the face's sides) and the mouth (low) stay."""
    hexof = lambda c: "#%02x%02x%02x" % c[:3]
    def warm(x, y):
        if not (0 <= x < W and 0 <= y < H) or o[x, y][3] < 128: return False
        h, s_, v = T.hsv(o[x, y][:3])
        return (h < 0.1 or h > 0.97) and s_ > 0.2 and v > 0.55
    def side_gap(x, y):
        """How far the pixel is from the face's nearer side on its row."""
        l = next((i for i in range(1, W) if not warm(x - i, y)), W)
        r = next((i for i in range(1, W) if not warm(x + i, y)), W)
        return min(l, r)
    before = {(x, y): o[x, y] for y in range(H) for x in range(W)}
    for y in range(0, chin + 1):
        for x in range(W):
            c = before[x, y]
            if c[3] < 128 or not warm(x, y): continue
            if not all(warm(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): continue
            h, gap = hexof(c), side_gap(x, y)
            if h in LINES and gap > 3 and y < eye_top + 5:
                o[x, y] = (*base, 255)  # forehead lines, and folds beside the nose
            elif h in LINES and gap > 3: o[x, y] = (*base, 255)  # jowls and chin lines
            elif h in BLUSH | MOUTH and gap > 4 and eye_top + 2 <= y <= eye_top + 6:
                o[x, y] = (*T.hexrgb("#f5a882"), 255)  # the nose: a soft dot, not a red bulb

def restyle(o, W, H, base, eye_top, chin):
    """A street cut instead of his swept-back puff: the sides trimmed in, bleached hair pushed up
    off the forehead with dark roots and dark brows. The crown keeps its height, so the eyes stay
    where thief-sprites.py looks for them; punk-pops.py cuts the spikes afterwards."""
    hair_cols = {T.hexrgb(h) for h in HAIR}
    is_hair = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128 and o[x, y][:3] in hair_cols
    clear = lambda x, y: not (0 <= x < W and 0 <= y < H) or o[x, y][3] < 128
    outline = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128 and T.is_outline(o[x, y][:3])
    outer = lambda x, y: clear(x, y) or (outline(x, y) and any(clear(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))))
    # 1. trim the puff at the sides, two pixels, above the chin
    for _ in range(2):
        cut = [(x, y) for y in range(chin) for x in range(W) if is_hair(x, y) and (outer(x - 1, y) or outer(x + 1, y))]
        for x, y in cut: o[x, y] = (0, 0, 0, 0)
    # the old outline left floating outside, then a fresh one round the trimmed hair
    solid = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128 and not T.is_outline(o[x, y][:3])
    for y in range(chin):
        for x in range(W):
            if outline(x, y) and not any(solid(x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
                o[x, y] = (0, 0, 0, 0)
    for y in range(chin):
        for x in range(W):
            if clear(x, y) and any(is_hair(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                o[x, y] = (0, 0, 0, 255)
    # 2. no fringe: the hair is pushed up off the forehead (the spikes are cut by punk-pops.py,
    # after thief-sprites.py has placed the mask). The brows stay dark under the bleach.
    shades = {T.hexrgb(c) for c in ("#f5a882", "#f19a73", "#f08e69", "#e0785c", "#d36350", "#f07e5f")}
    # pale bleach sits close to skin in colour: hair is never skin
    skin = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128 and o[x, y][:3] not in hair_cols \
        and (T.is_skin(o[x, y][:3], base) or o[x, y][:3] in shades)
    tip = eye_top - 2
    brows = [(x, y) for y in range(max(0, eye_top - 4), eye_top) for x in range(W)
             if is_hair(x, y) and (skin(x, y - 1) or skin(x, y - 2)) and (skin(x, y + 1) or skin(x, y + 2))]
    for x, y in brows: o[x, y] = (*T.hexrgb(BROW), 255)
    # leftovers of the old hairline (purple shading, specks of skin) walled in by hair become hair
    for y in range(chin):
        for x in range(W):
            if o[x, y][3] >= 128 and not is_hair(x, y) and not T.is_outline(o[x, y][:3]) and \
                    sum(is_hair(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3:
                o[x, y] = (*T.hexrgb(HAIR[2]), 255)
    # 3. bleached strands: near white at the crown, pale gold below, dark roots at the forehead
    top = next((y for y in range(H) if any(is_hair(x, y) for x in range(W))), 0)
    for y in range(chin):
        for x in range(W):
            if not is_hair(x, y): continue
            depth = (y - top) / max(1, tip - top)
            i = 4 if depth < 0.3 else 3
            if (x + (y - top) // 5) % 4 == 0 and depth > 0.12: i -= 1  # a strand, a shade darker
            if clear(x, y + 1) or outline(x, y + 1): i = min(i, 2)
            if skin(x, y + 1): i = 1  # the dark roots, along the forehead
            o[x, y] = (*T.hexrgb(HAIR[max(0, i)]), 255)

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
