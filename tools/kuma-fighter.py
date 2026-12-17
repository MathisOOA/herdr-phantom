"""Kuma as the crew's fighter, from the upstream sprites (before thief-sprites.py dresses her):
the bear hood comes off and becomes a short black bob, the hoodie becomes a fitted sleeveless top
with bare arms, and her fists are wrapped. An original look, no game character's.

    uv run --with pillow python tools/kuma-fighter.py ORIGINALS OUT
    uv run --with pillow python tools/thief-sprites.py OUT DRESSED kuma
"""
import colorsys, importlib.util, os, sys
from PIL import Image

here = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location("thief", os.path.join(here, "thief-sprites.py"))
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

WHO = "kuma"
hexs = lambda *hs: {T.hexrgb(h) for h in hs}
# The bear hood's fabric (orange, its shadows and the pink inside the ears) and, above the brows,
# its snout and grey rim.
HOOD = hexs("#e97225", "#b53d23", "#92252d", "#ad3424", "#f6a042", "#d15624", "#c74b24", "#ba474e",
            "#802131", "#9c2b2a")
SNOUT = hexs("#f9faf1", "#43232f", "#bab9c4", "#d16361", "#f5846b", "#9e4740")
# Her own hair's colours under the hood, so the crown matches the fringe (all lighter than the outline)
HAIR = [T.hexrgb(h) for h in ("#252332", "#2c2a3a", "#3a343e", "#6a5d66")]
BLACK = (0, 0, 0, 255)

def bob(o, W, H, top):
    """The hood off: inside an oval round the face its fabric becomes hair, outside it is cut away."""
    base = T.hexrgb(T.SKIN[WHO])
    opaque = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128
    face_box = T.face_of(o, W, H, base, top + 20)  # the face's own skin, before anything changes (not a hand beside it)
    skin = [x for y in range(top + 15, top + 21) for x in range(W) if opaque(x, y) and T.is_skin(o[x, y][:3], base)]
    cx = (min(skin) + max(skin)) / 2 if skin else W / 2
    # a head's size, not the hood's: the crown lower and the sides closer to the face
    cy, rx, ry = top + 14, 10.5, 11
    inside = lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
    end = top + 25  # the bob's ends, at the jaw
    cheeks = [x for y in (top + 21, top + 22) for x in range(W) if opaque(x, y) and T.is_skin(o[x, y][:3], base)]
    l, r = (min(cheeks), max(cheeks)) if cheeks else (0, W - 1)
    def is_fabric(x, y, c):
        if c in HOOD or (c in SNOUT and y < top + 9): return True
        h, sat, val = colorsys.rgb_to_hsv(*(v / 255 for v in c))
        if sat >= 0.75 and val >= 0.5 and 0.02 <= h <= 0.12: return True  # the hood's bright oranges
        if y < top + 10 and ((sat >= 0.5 and (h < 0.12 or h > 0.9)) or (sat < 0.2 and val > 0.55)):
            return True  # above the brow there is no skin: any red, orange or pale grey there is the hood
        # its deep red shadows, but only off the face (the mouth is that red too)
        return sat >= 0.6 and val < 0.55 and (h > 0.9 or h < 0.03) and (y < top + 14 or x < l or x > r)
    for y in range(min(H, end + 1)):
        for x in range(W):
            if not opaque(x, y): continue
            c = o[x, y][:3]
            fabric = is_fabric(x, y, c)
            if not inside(x, y):
                if fabric or T.is_outline(c): o[x, y] = (0, 0, 0, 0)
            elif fabric:
                o[x, y] = (*HAIR[1], 255)
    # the bob falls over her ears: beside the face (as wide as it is at the cheeks, below the ears)
    # everything but the outline turns to hair
    if cheeks:
        for y in range(top + 14, min(H, top + 24)):
            for x in range(W):
                if (x < l or x > r) and opaque(x, y) and not T.is_outline(o[x, y][:3]):
                    # inside the bob's outline the ear is under hair; beyond it, gone
                    o[x, y] = (*HAIR[1], 255) if inside(x, y) else (0, 0, 0, 0)
    # the bob's sides fall straight from the temples to the jaw on both sides of her face, so the
    # head has its back and sides, not just a cap of hair over a face
    mids = range(int(W * 0.35), int(W * 0.65) + 1)
    crown = next((y for y in range(H) if any(opaque(x, y) for x in mids)), top)
    sides = []
    for y in range(crown + 9, min(H, crown + 20)):
        # the face only, near its own skin's width: a hand raised beside it is not the face
        fl, fr = (face_box[0], face_box[2]) if face_box else (l, r)
        face = [x for x in range(max(0, fl - 3), min(W, fr + 4))
                if opaque(x, y) and not T.is_outline(o[x, y][:3]) and o[x, y][:3] not in HAIR]
        if face: sides.append((y, min(face), max(face)))
    if sides:
        # one hair px past the face's outline, rounded in a px at the jaw; above, the skull's curve
        xl, xr = min(f for _, f, _ in sides) - 2, max(f for _, _, f in sides) + 2
        last = min(H, crown + 20) - 1
        at = {y: (f0, f1) for y, f0, f1 in sides}
        for y in range(crown + 8, last + 1):
            row = [x for x in range(W) if opaque(x, y)]
            if not row: continue
            inset = 1 if y == last else 0
            # from the face's own outline out to the bob's edge, whatever is there (nothing, or a
            # dark lump the hood left in a three-quarter view) is hair; past the edge it goes
            f0, f1 = at.get(y, (row[0] - 1, row[-1] + 1))
            for x in range(max(0, xl + inset), f0 - 1):
                if not opaque(x, y) or T.is_outline(o[x, y][:3]): o[x, y] = (*HAIR[1], 255)
            for x in range(f1 + 2, min(W, xr + 1 - inset)):
                if not opaque(x, y) or T.is_outline(o[x, y][:3]): o[x, y] = (*HAIR[1], 255)
            for x in [*range(0, max(0, xl + inset)), *range(min(W, xr + 1 - inset), W)]:
                if opaque(x, y) and T.is_outline(o[x, y][:3]): o[x, y] = (0, 0, 0, 0)
    # the hood's inner rim, a dark line across the head, melts into the hair above the fringe
    hairy = lambda x, y: opaque(x, y) and o[x, y][:3] in HAIR
    rim = [(x, y) for y in range(top + 5, top + 9) for x in range(W)
           if opaque(x, y) and T.is_outline(o[x, y][:3]) and inside(x, y) and opaque(x - 1, y) and opaque(x + 1, y)
           and (hairy(x, y - 1) or hairy(x, y - 2)) and opaque(x, y + 1)]
    for x, y in rim: o[x, y] = (*HAIR[1], 255)
    # outlines left hanging, then a fresh outline round what is left of the head
    solid = lambda x, y: opaque(x, y) and not T.is_outline(o[x, y][:3])
    for y in range(min(H, end + 1)):
        for x in range(W):
            if opaque(x, y) and T.is_outline(o[x, y][:3]) and not any(solid(x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
                o[x, y] = (0, 0, 0, 0)
    for y in range(min(H, end + 1)):
        for x in range(W):
            if not opaque(x, y) and any(solid(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                o[x, y] = BLACK
    # specks of the hood's ears left floating above the head, cut off from it, go
    seen = set()
    for y0 in range(min(H, top + 14)):
        for x0 in range(W):
            if not opaque(x0, y0) or (x0, y0) in seen: continue
            blob, stack = [], [(x0, y0)]; seen.add((x0, y0))
            while stack:
                x, y = stack.pop(); blob.append((x, y))
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if opaque(x + a, y + b) and (x + a, y + b) not in seen: seen.add((x + a, y + b)); stack.append((x + a, y + b))
            if len(blob) < 12:
                for x, y in blob: o[x, y] = (0, 0, 0, 0)
    # shading: a sheen across the crown, darker towards the ends
    hair = lambda x, y: opaque(x, y) and o[x, y][:3] in HAIR
    for y in range(min(H, end + 1)):
        for x in range(W):
            if not hair(x, y): continue
            # a soft sheen across the crown, one brighter glint, darker towards the ends
            i = 2 if top + 3 <= y <= top + 4 and abs(x - cx) < 7 else 1
            if y == top + 3 and int(x - cx) in (-3, 2): i = 3
            # strands falling from the crown, a shade darker every few columns
            if top + 5 <= y and (int(x - cx) + (y - top) // 4) % 4 == 0: i = 0
            if not opaque(x, y + 1) or T.is_outline(o[x, y + 1][:3]): i = 0
            o[x, y] = (*HAIR[i], 255)

def fighter(img):
    small = img.resize((img.width // T.UP, img.height // T.UP), Image.NEAREST)
    W, H = small.size; o = small.load()
    top = T.head_top(small)
    bob(o, W, H, top)
    return small.resize((img.width, img.height), Image.NEAREST)

def main():
    src, dst = sys.argv[1:3]
    os.makedirs(dst, exist_ok=True)
    for name in sorted(os.listdir(src)):
        if not (name.startswith(f"p-{WHO}.") or name.startswith(f"p-{WHO}-")): continue
        im = Image.open(f"{src}/{name}")
        frames, durations = [], []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i); frames.append(fighter(im.convert("RGBA"))); durations.append(im.info.get("duration", 100))
        if name.endswith(".png"): frames[0].save(f"{dst}/{name}")
        else: frames[0].save(f"{dst}/{name}", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
    print("fighter", WHO)

if __name__ == "__main__":
    main()
