"""Finish Pops as the crew's street punk, after thief-sprites.py has dressed him (so the mask is
already on his eyes): spikes cut into the top of his bleached hair, a washed denim jacket in
place of the leather, a plaster on his cheek under the mask and a chain at his hip.

    uv run --with pillow python tools/young-pops.py ORIGINALS YOUNG
    uv run --with pillow python tools/thief-sprites.py YOUNG DRESSED pops
    uv run --with pillow python tools/punk-pops.py DRESSED OUT
"""
import importlib.util, os, sys
from PIL import Image

here = os.path.dirname(__file__)
def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(here, file))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
T = load("thief", "thief-sprites.py")
Y = load("young", "young-pops.py")

WHO = "pops"
LEATHER = [T.hexrgb(c) for c in T.RAMPS["leather"]]
DENIM = [T.hexrgb(c) for c in ("#141d2c", "#26364f", "#3f5878", "#6a86a8")]  # washed denim, dark to light
HAIR = {T.hexrgb(c) for c in Y.HAIR}
MASK = T.hexrgb(T.MASKS["red"])
PLASTER, PLASTER_LINE = (243, 222, 190, 255), (196, 168, 130, 255)
CHAIN, CHAIN_DARK = (200, 206, 216, 255), (120, 126, 140, 255)
SPIKES = [0, 1, 2, 1]  # how deep each column of the crown is cut, repeating: tips, slopes, notches

def punk(img):
    W, H = img.size; o = img.load()
    opaque = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128
    hair = lambda x, y: opaque(x, y) and o[x, y][:3] in HAIR
    # 1. denim for leather
    for y in range(H):
        for x in range(W):
            if opaque(x, y) and o[x, y][:3] in LEATHER:
                o[x, y] = (*DENIM[LEATHER.index(o[x, y][:3])], 255)
    # 2. spikes: cut V notches down from the top of the hair, then outline the new edge
    cols = [x for x in range(W) if any(hair(x, y) for y in range(H // 2))]
    if cols:
        x0, x1 = cols[0] + 2, cols[-1] - 2
        for x in range(x0, x1 + 1):
            depth = SPIKES[(x - x0) % len(SPIKES)]
            ys = [y for y in range(H // 2) if opaque(x, y)]
            if not ys or not depth: continue
            top = ys[0]
            for y in range(top, top + depth): o[x, y] = (0, 0, 0, 0)
            if hair(x, top + depth) or opaque(x, top + depth): o[x, top + depth] = (0, 0, 0, 255)
        for y in range(H // 2):  # the notches' sides
            for x in range(x0 - 1, x1 + 2):
                if hair(x, y) and (not opaque(x - 1, y) or not opaque(x + 1, y)): o[x, y] = (0, 0, 0, 255)
    # 3. a plaster on the cheek, two rows under the mask, on its right half
    rows = [y for y in range(H) if sum(opaque(x, y) and o[x, y][:3] == MASK for x in range(W)) >= 4]
    if rows:
        bottom = rows[-1]
        xs = [x for x in range(W) if opaque(x, bottom) and o[x, bottom][:3] == MASK]
        px, py = xs[-1] - 3, bottom + 2
        cells = [(px + a, py + b) for a in range(3) for b in range(2)]
        if all(opaque(x, y) and T.is_skin(o[x, y][:3], T.hexrgb(T.SKIN[WHO])) or opaque(x, y) and o[x, y][:3] not in HAIR
               and not T.is_outline(o[x, y][:3]) for x, y in cells):
            for x, y in cells: o[x, y] = PLASTER
            o[px + 1, py] = PLASTER_LINE; o[px + 1, py + 1] = PLASTER_LINE
    # 4. a chain at the hip: a sagging loop of links across the jacket's hem on his left
    denim = lambda x, y: opaque(x, y) and o[x, y][:3] in [c[:3] for c in DENIM]
    hem = max((y for y in range(H) for x in range(W) if denim(x, y)), default=None)
    if hem is not None:
        xs = sorted(x for x in range(W) if denim(x, hem - 1))
        if len(xs) >= 6:
            start = xs[0] + 1
            for k, (dx, dy) in enumerate([(0, -1), (1, 0), (2, 0), (3, 0), (4, -1)]):
                x, y = start + dx, hem - 1 + dy
                if denim(x, y): o[x, y] = CHAIN if k % 2 == 0 else CHAIN_DARK
    return img

def main():
    src, dst = sys.argv[1:3]
    os.makedirs(dst, exist_ok=True)
    for name in sorted(os.listdir(src)):
        if not (name.startswith(f"p-{WHO}.") or name.startswith(f"p-{WHO}-")): continue
        im = Image.open(f"{src}/{name}")
        frames, durations = [], []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i)
            f = im.convert("RGBA")
            small = punk(f.resize((f.width // T.UP, f.height // T.UP), Image.NEAREST))
            frames.append(small.resize((f.width, f.height), Image.NEAREST)); durations.append(im.info.get("duration", 100))
        if name.endswith(".png"): frames[0].save(f"{dst}/{name}")
        else: frames[0].save(f"{dst}/{name}", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
    print("punk", WHO)

if __name__ == "__main__":
    main()
