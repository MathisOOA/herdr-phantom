"""Give Jazz longer hair: two locks that fall from the temples over the ears to the shoulders.

Reads the original sprites (p-jazz*.png / .webp) from SRC and writes them with the longer hair to
DST, to be dressed by thief-sprites.py afterwards (which keeps the hair's browns below the chin,
see HAIR_KEPT there). In profile the lock at the back of the head is fuller and longer, and the
one in front is a thin strand that stops at the cheek.

    uv run --with pillow python tools/long-hair-jazz.py SRC DST
    uv run --with pillow python tools/thief-sprites.py DST OUT jazz
"""
import importlib.util, os, sys
from PIL import Image

spec = importlib.util.spec_from_file_location("thief", os.path.join(os.path.dirname(__file__), "thief-sprites.py"))
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

WHO = "jazz"
OUT = (0, 0, 0, 255)
# Jazz's own hair browns, dark to light, read off the still.
DARK, MID, LIGHT, SHINE = (T.hexrgb(h) for h in ("#2e1f2a", "#462929", "#53332e", "#644139"))
FACING = {"walk": 1, "walk-l": -1, "type": 1, "drink": 1, "drink-l": -1}  # 0: facing the room
FROM = 13  # the locks start this many rows under the top of the head, where the side hair ends
# How much longer each column of a lock is, outer column first: the ends taper to a point.
ENDS = [0, 1, 2, 3, 2, 1]
# Rows from the lock's top where a darker strand line shows on a column, to break the flat stripes.
STRANDS = {2: (5, 11), 3: (8,)}

def lock(o, W, H, edge, side, width, top, bottom):
    """A lock `width` columns wide whose outer edge is column `edge`; side -1 hangs on the left of
    the head (columns grow rightwards), 1 on the right. Its lower third flares out by a pixel."""
    flare = bottom - (bottom - top) // 3
    tones = [None, DARK, MID, LIGHT, MID, MID]
    for i in range(width):
        end = min(H - 2, bottom + ENDS[min(i, len(ENDS) - 1)] - (2 if i == width - 1 else 0))
        for y in range(top, end + 1):
            x = edge - side * i + (side if y >= flare else 0)
            if not 0 <= x < W: continue
            if i == 0 or (i == width - 1 and y > top + 1):
                o[x, y] = OUT
                continue
            c = tones[min(i, len(tones) - 1)]
            if c == LIGHT and y < top + 4: c = SHINE  # the shine where the light hits the lock
            if y - top in STRANDS.get(i, ()): c = DARK
            o[x, y] = (*c, 255)
        x = edge - side * i + (side if end >= flare else 0)
        if 0 <= x < W and end + 1 < H: o[x, end + 1] = OUT
    # the outline outside the outer column, so the lock reads against the room
    for y in range(top + 1, min(H - 1, bottom + 1)):
        x = edge + side + (side if y >= flare else 0)
        if 0 <= x < W and o[x, y][3] < 128: o[x, y] = OUT
    # the step where the lock flares out
    x = edge + side
    if 0 <= x < W and 0 <= flare - 1 < H and o[x, flare - 1][3] < 128: o[x, flare - 1] = OUT

def longer(small, anim=""):
    W, H = small.size
    out = small.copy(); o = out.load()
    top = T.head_top(small)
    chin = top + T.CHIN[WHO]
    row = top + FROM + 2
    xs = [x for x in range(W) if o[x, row][3] >= 128]
    if len(xs) < 12: return out
    l, r = xs[0], xs[-1]
    facing = FACING.get(anim, 0)
    if facing == 0:
        lock(o, W, H, l, -1, 6, top + FROM, chin + 3)
        lock(o, W, H, r, 1, 6, top + FROM, chin + 3)
    else:  # profile: the back of the head is on the side it looks away from
        back, front = (l, r) if facing == 1 else (r, l)
        bs, fs = (-1, 1) if facing == 1 else (1, -1)
        lock(o, W, H, back, bs, 6, top + FROM - 1, chin + 4)
        lock(o, W, H, front, fs, 3, top + FROM, chin - 2)
    return out

def main():
    src, dst = sys.argv[1:3]
    os.makedirs(dst, exist_ok=True)
    for name in sorted(os.listdir(src)):
        if not (name.startswith(f"p-{WHO}.") or name.startswith(f"p-{WHO}-")): continue
        anim = name.split(".")[0].removeprefix(f"p-{WHO}").lstrip("-")
        fr = [(longer(f, anim), d) for f, d in T.frames(f"{src}/{name}")]
        big = [f.resize((f.width * T.UP, f.height * T.UP), Image.NEAREST) for f, _ in fr]
        if name.endswith(".png"):
            big[0].save(f"{dst}/{name}")
        else:
            big[0].save(f"{dst}/{name}", save_all=True, append_images=big[1:], duration=[d for _, d in fr],
                        loop=0, lossless=True)
    print("longer hair for", WHO)

if __name__ == "__main__":
    main()
