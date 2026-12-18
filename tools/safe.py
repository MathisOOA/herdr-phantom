"""Draw the crew's safe for the hideout, pixel by pixel at sprite size, then upscale 4x like the
other assets: a heavy steel safe with a bevelled frame, rivets, two big hinges, a combination
dial in a brass bezel with its ticks and a red mark, a three-spoke handle, a brass plate with a
keyhole and a plinth on feet. Three sprites, all 26x30 but the door:

  safe-closed  shut
  safe-open    the body, its door gone: the opening (20x22 at 3,3) is where safe-inside goes
  safe-door    the door swung out towards the room, seen edge-on: 7x24, its bolts out

    uv run --with pillow python tools/safe.py mods/phantom-office/assets
"""
import math
import sys
from PIL import Image

UP = 4
INK = (21, 22, 28)
ST = {"dk": (40, 43, 52), "deep": (52, 56, 67), "base": (66, 71, 84), "mid": (84, 90, 105), "lt": (112, 119, 136), "sh": (160, 168, 186)}
BRASS = {"dk": (122, 88, 30), "base": (201, 156, 64), "lt": (240, 208, 120), "sh": (255, 240, 190)}
FACE, FACE_DK = (210, 214, 222), (150, 156, 168)
RED = (214, 32, 46)
HOLE = (14, 11, 10)


class Sprite:
    def __init__(self, w, h):
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.img.load()
        self.w, self.h = w, h

    def put(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h: self.px[x, y] = (*c, 255)

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): self.put(x, y, c)

    def disc(self, cx, cy, r, c):
        for y in range(math.floor(cy - r), math.ceil(cy + r) + 1):
            for x in range(math.floor(cx - r), math.ceil(cx + r) + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r: self.put(x, y, c)

    def outline(self):
        filled = {(x, y) for y in range(self.h) for x in range(self.w) if self.px[x, y][3]}
        for x, y in list(filled):
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < self.w and 0 <= ny < self.h and (nx, ny) not in filled: self.put(nx, ny, INK)

    def save(self, name):
        self.img.resize((self.w * UP, self.h * UP), Image.NEAREST).save(f"{OUT}/{name}.png")
        print(name, self.w, self.h)


# The body: x 1..24, y 1..26 inside a 1px outline; the plinth 27, feet 28..29.
L, R, T, B = 1, 24, 1, 26
DL, DR, DT, DB = 3, 22, 3, 24  # the door (and the opening): 20x22


def body(s, open_):
    s.rect(L, T, R, B, ST["base"])
    s.rect(L, T, R, T, ST["sh"]); s.rect(L, T + 1, R, T + 1, ST["lt"])           # lit top edge
    s.rect(L, T, L, B, ST["lt"])                                                     # lit left side
    s.rect(R, T + 1, R, B, ST["deep"]); s.rect(L + 1, B, R, B, ST["deep"])          # shaded right and bottom
    for x, y in ((L + 1, T + 2), (R - 1, T + 2), (L + 1, B - 1), (R - 1, B - 1)):  # rivets
        s.put(x, y, ST["sh"])
    # the door's seat, a dark groove round the opening
    s.rect(DL - 1, DT - 1, DR + 1, DB + 1, ST["dk"])
    if open_:
        s.rect(DL, DT, DR, DB, HOLE)
        # the bolt holes in the frame's right edge, where the door locks
        for y in (DT + 4, DT + 11, DB - 4): s.put(DR + 1, y, (8, 6, 6))
    # the plinth and feet
    s.rect(L - 0, B + 1, R, B + 1, ST["dk"])
    for fx in (L + 1, R - 4): s.rect(fx, B + 2, fx + 3, B + 3, ST["dk"])


def door_face(s):
    s.rect(DL, DT, DR, DB, ST["mid"])
    s.rect(DL, DT, DR, DT, ST["sh"]); s.rect(DL, DT, DL, DB, ST["lt"])             # bevel lit
    s.rect(DR, DT + 1, DR, DB, ST["deep"]); s.rect(DL + 1, DB, DR, DB, ST["deep"])  # bevel shade
    # a recessed panel, one step in
    s.rect(DL + 2, DT + 2, DR - 2, DB - 2, ST["base"])
    s.rect(DL + 2, DT + 2, DR - 2, DT + 2, ST["deep"]); s.rect(DL + 2, DT + 2, DL + 2, DB - 2, ST["deep"])
    s.rect(DR - 2, DT + 3, DR - 2, DB - 2, ST["lt"]); s.rect(DL + 3, DB - 2, DR - 2, DB - 2, ST["lt"])
    # the dial: a brass bezel, a pale face, four ticks, a knob, the red mark at the top
    cx, cy = DL + 7, DT + 8
    s.disc(cx + 1, cy + 1, 5, ST["dk"])                                              # its shadow
    s.disc(cx, cy, 5, BRASS["dk"]); s.disc(cx - 0.4, cy - 0.4, 4.4, BRASS["base"])
    s.put(cx - 3, cy - 2, BRASS["sh"]); s.put(cx - 2, cy - 3, BRASS["lt"])
    s.disc(cx, cy, 3.2, FACE); s.disc(cx + 0.7, cy + 0.7, 2.6, FACE_DK); s.disc(cx, cy, 2.5, FACE)
    for dx, dy in ((3, 0), (0, 3), (-3, 0)): s.put(cx + dx, cy + dy, ST["deep"])
    s.disc(cx, cy, 1, ST["base"]); s.put(cx, cy, ST["lt"])
    s.put(cx, cy - 3, RED); s.put(cx, cy - 2, RED); s.put(cx, cy - 5, RED)           # the mark, and its notch on the bezel
    # the handle: a brass hub and three short spokes, right of the dial
    hx, hy = DR - 4, DT + 8
    for ex, ey in ((0, -2), (2, 1), (-2, 1)):
        s.put(hx + ex // 2, hy + ey // 2 if abs(ey) > 1 else hy, FACE_DK)
        s.put(hx + ex, hy + ey, FACE)
        s.put(hx + ex + 1, hy + ey + 1, ST["dk"])
    s.put(hx, hy, BRASS["base"]); s.put(hx + 1, hy, BRASS["dk"]); s.put(hx, hy + 1, BRASS["dk"])
    # the brass plate, a keyhole in it
    px0, py0 = DL + 6, DB - 6
    s.rect(px0, py0, px0 + 6, py0 + 2, BRASS["base"])
    s.rect(px0, py0, px0 + 6, py0, BRASS["lt"]); s.rect(px0, py0 + 2, px0 + 6, py0 + 2, BRASS["dk"])
    s.put(px0 + 3, py0 + 1, HOLE); s.put(px0 + 3, py0 + 2, HOLE)
    # a stripe of red paint along the door's foot: the crew's colours
    s.rect(DL + 3, DB - 3, DR - 3, DB - 3, (150, 24, 34))


def hinges(s):
    for hy in (DT + 3, DB - 6):
        s.rect(DL - 2, hy, DL, hy + 3, ST["lt"])
        s.rect(DL - 2, hy, DL - 2, hy + 3, ST["sh"]); s.rect(DL, hy, DL, hy + 3, ST["deep"])
        s.put(DL - 1, hy + 1, ST["sh"])


OUT = sys.argv[1] if len(sys.argv) > 1 else "."

shut = Sprite(26, 30)
body(shut, False); door_face(shut); hinges(shut); shut.outline(); shut.save("safe-closed")

opened = Sprite(26, 30)
body(opened, True); hinges(opened); opened.outline(); opened.save("safe-open")

# The door swung out on its hinges, edge-on: 4px of thick steel, its back lit, three bolts out.
door = Sprite(7, 24)
door.rect(1, 0, 4, 23, ST["base"])
door.rect(1, 0, 1, 23, ST["lt"]); door.rect(4, 0, 4, 23, ST["deep"]); door.rect(1, 0, 4, 0, ST["sh"])
door.rect(2, 2, 3, 21, ST["mid"])
for y in (4, 11, 18):                                 # the bolts, out on the side that locks
    door.put(0, y, FACE); door.put(0, y + 1, FACE_DK)
door.put(5, 6, BRASS["base"]); door.put(5, 7, BRASS["base"]); door.put(5, 8, BRASS["dk"])  # the handle's knob, seen side-on
door.outline()
door.save("safe-door")
