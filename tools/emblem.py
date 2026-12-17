"""Draw the crew's emblem for the calling card: a masquerade domino mask in pixel art, at the
assets' 4x scale. The shape is drawn crisp at sprite size, then outlined and shaded.

    uv run --with pillow python tools/emblem.py mods/phantom-office/assets
"""
import sys
from PIL import Image, ImageDraw

W, H, UP = 34, 17, 4
INK, BASE, SHADE, LIGHT, GLOSS = (18, 10, 12, 255), (200, 30, 44, 255), (120, 14, 30, 255), (240, 70, 82, 255), (255, 190, 196, 255)

def mirror(points):
    return points + [(W - 1 - x, y) for x, y in reversed(points)]

# The left half, from the top of the bridge round the wing tip to the bottom of the bridge.
OUTER = mirror([(16.5, 3.2), (13, 3.6), (8.5, 4.4), (4.5, 3.6), (1.2, 1.2), (1.6, 5.6), (3.6, 9.6),
                (7, 12.8), (11, 13.6), (14, 12.6), (15.6, 10.6), (16.5, 9.8)])
EYE = [(5.2, 8.2), (8, 6.4), (11.6, 6.4), (13.8, 8.0), (11.8, 10.2), (7.6, 10.0)]

def main():
    shape = Image.new("1", (W, H), 0)
    d = ImageDraw.Draw(shape)
    d.polygon(OUTER, fill=1)
    holes = Image.new("1", (W, H), 0)
    dh = ImageDraw.Draw(holes)
    dh.polygon(EYE, fill=1); dh.polygon([(W - 1 - x, y) for x, y in EYE], fill=1)
    s, h = shape.load(), holes.load()
    fill = lambda x, y: 0 <= x < W and 0 <= y < H and s[x, y] and not h[x, y]
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); o = out.load()
    for y in range(H):
        for x in range(W):
            if fill(x, y):
                up, down = fill(x, y - 1), fill(x, y + 1)
                by_eye = any(h[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1))
                             if 0 <= x + dx < W and 0 <= y + dy < H)
                o[x, y] = LIGHT if not up else SHADE if not down or not fill(x, y + 2) or by_eye else BASE
            elif any(fill(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                o[x, y] = INK  # the outline, outside and round the eyes
    for x, y in ((3, 4), (4, 5), (12, 5), (13, 5)):  # a glint on each wing and brow, both sides
        for gx in (x, W - 1 - x):
            if fill(gx, y): o[gx, y] = GLOSS
    out.resize((W * UP, H * UP), Image.NEAREST).save(f"{sys.argv[1]}/emblem-mask.png")
    print("emblem", W, H)

if __name__ == "__main__":
    main()
