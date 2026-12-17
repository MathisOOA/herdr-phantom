"""Draw the alarm: a rotating beacon hung from the ceiling, pixel by pixel at sprite size,
upscaled 4x. alarm-beacon (dark), alarm-beacon-lit (the lamp inside on), and two light beams,
alarm-beam-l and alarm-beam-r, cones of red light fading with distance, that the office
flashes in turn so the light seems to sweep round.

    uv run --with pillow python tools/alarm-beacon.py mods/phantom-office/assets
"""
import math, sys
from PIL import Image

UP = 4
OUT = sys.argv[1]
INK = (20, 12, 12)
STEEL, STEEL_LT, STEEL_DK = (92, 92, 104), (150, 150, 164), (52, 52, 62)
BRASS, BRASS_DK = (201, 160, 72), (122, 90, 34)


def save(img, name):
    img.resize((img.width * UP, img.height * UP), Image.NEAREST).save(f"{OUT}/{name}.png")
    print(name, img.width, img.height)


def beacon(lit):
    W, H = 22, 22
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0)); px = img.load()
    def put(x, y, c, a=255):
        if 0 <= x < W and 0 <= y < H: px[x, y] = (*c, a)
    def rect(x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): put(x, y, c)
    # the ceiling plate and the bracket
    rect(3, 0, W - 4, 1, STEEL_DK); rect(4, 0, W - 5, 0, STEEL)
    rect(9, 2, 12, 4, STEEL); rect(9, 2, 9, 4, STEEL_LT); rect(12, 2, 12, 4, STEEL_DK)
    # the base ring the dome sits in
    rect(4, 5, W - 5, 7, STEEL); rect(4, 5, W - 5, 5, STEEL_LT); rect(4, 7, W - 5, 7, STEEL_DK)
    rect(5, 6, W - 6, 6, BRASS); put(5, 6, BRASS_DK); put(W - 6, 6, BRASS_DK)
    # the red glass dome, hanging down
    cx, top, r = (W - 1) / 2, 8, 8.5
    for y in range(top, H):
        for x in range(W):
            dx, dy = (x - cx) / r, (y - top) / (r * 1.45)
            d = math.hypot(dx, dy)
            if d > 1: continue
            if lit:
                core = max(0, 1 - math.hypot((x - cx) / 4.5, (y - top - 5) / 4.5))
                c = tuple(int(a + (b - a) * core) for a, b in zip((236, 40, 44), (255, 236, 200)))
            else:
                c = (150, 22, 30) if d < 0.7 else (112, 14, 22)
            if d > 0.86: c = tuple(int(v * 0.72) for v in c)
            put(x, y, c)
    # the ribs of the glass, and a glint
    for y in range(top + 1, top + 11):
        for x in (int(cx) - 3, int(cx) + 4):
            if px[x, y][3]: put(x, y, tuple(int(v * 0.8) for v in px[x, y][:3]))
    for x, y in ((6, 10), (6, 11), (7, 9), (7, 12)): put(x, y, (255, 200, 200) if lit else (210, 110, 110))
    # outline
    filled = {(x, y) for y in range(H) for x in range(W) if px[x, y][3]}
    for x, y in list(filled):
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1)):
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in filled: put(nx, ny, INK)
    return img


def beam(left):
    """A cone of light from the apex (at the beacon) down and away to one side."""
    W, H = 80, 76
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0)); px = img.load()
    ax, ay = (W - 1, 0) if left else (0, 0)
    axis = math.radians(232 if left else -52)   # pointing down and out
    ux, uy = math.cos(axis), -math.sin(axis)
    half = math.radians(15)
    for y in range(H):
        for x in range(W):
            vx, vy = x - ax, y - ay
            d = math.hypot(vx, vy)
            if d < 2: continue
            ang = math.acos(max(-1, min(1, (vx * ux + vy * uy) / d)))
            if ang > half: continue
            edge = 1 - ang / half
            a = 150 * (1 - d / 104) * (0.35 + 0.65 * edge)
            if a <= 4: continue
            q = int(a / 12) * 12   # banded, so it reads as pixel art
            if q: px[x, y] = (255, 70, 60, q)
    return img


save(beacon(False), "alarm-beacon")
save(beacon(True), "alarm-beacon-lit")
save(beam(True), "alarm-beam-l")
save(beam(False), "alarm-beam-r")
