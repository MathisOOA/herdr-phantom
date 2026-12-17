"""Draw the lounge's coffee table, pixel by pixel at sprite size (52x16), upscaled 4x: a dark
varnished top with a lit edge, a red lacquered apron with a gold line, turned legs, and on it
(when there's no pizza) a pile of magazines, a little candle and a deck of cards.

    uv run --with pillow python tools/coffee-table.py mods/phantom-office/assets
"""
import sys
from PIL import Image

UP = 4
INK = (22, 12, 10)
WD = {"dk": (40, 22, 14), "deep": (58, 32, 19), "base": (86, 50, 30), "lt": (122, 76, 46), "sh": (168, 116, 72)}
RED, RED_DK, RED_LT = (128, 24, 38), (82, 14, 24), (170, 44, 58)
GOLD, GOLD_DK = (201, 160, 72), (122, 90, 34)


class Sprite:
    def __init__(self, w, h):
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0)); self.px = self.img.load(); self.w, self.h = w, h
    def put(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h: self.px[x, y] = (*c, 255)
    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): self.put(x, y, c)
    def outline(self):
        filled = {(x, y) for y in range(self.h) for x in range(self.w) if self.px[x, y][3]}
        for x, y in list(filled):
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < self.w and 0 <= ny < self.h and (nx, ny) not in filled: self.put(nx, ny, INK)
    def save(self, name):
        self.img.resize((self.w * UP, self.h * UP), Image.NEAREST).save(f"{OUT}/{name}.png"); print(name, self.w, self.h)


def table(s, top):
    W = s.w
    s.rect(1, top, W - 2, top + 2, WD["base"]); s.rect(1, top, W - 2, top, WD["sh"]); s.rect(2, top + 1, W - 3, top + 1, WD["lt"])
    s.rect(0, top + 3, W - 1, top + 3, WD["dk"])
    s.rect(2, top + 4, W - 3, top + 7, RED); s.rect(2, top + 4, W - 3, top + 4, RED_LT); s.rect(2, top + 7, W - 3, top + 7, RED_DK)
    s.rect(4, top + 5, W - 5, top + 5, GOLD); s.put(W // 2, top + 6, GOLD)
    for lx in (3, W - 6):
        s.rect(lx, top + 8, lx + 2, s.h - 1, WD["deep"]); s.rect(lx, top + 8, lx, s.h - 1, WD["lt"])
        s.rect(lx - 1, top + 10, lx + 3, top + 10, WD["base"])                           # the turned ring
        s.rect(lx - 1, s.h - 1, lx + 3, s.h - 1, GOLD_DK)                                # a brass foot


OUT = sys.argv[1]
s = Sprite(52, 16); table(s, 0); s.outline(); s.save("coffee-table")

# the same with its things on it, for when there's no pizza: 52x24, the table at the bottom
s = Sprite(52, 24); table(s, 8)
# magazines, a little fanned pile
for k, c in enumerate(((60, 110, 160), (230, 200, 90), (208, 30, 44))):
    s.rect(6 + k, 5 - k, 18 + k, 7 - k, c); s.rect(6 + k, 7 - k, 18 + k, 7 - k, tuple(max(0, v - 50) for v in c))
s.rect(8, 3, 14, 3, (244, 241, 234))
# a candle in a little holder, its flame
s.rect(27, 3, 29, 7, (244, 236, 214)); s.rect(26, 7, 30, 7, GOLD); s.put(28, 1, (255, 200, 80)); s.put(28, 2, (255, 140, 40))
# a deck of cards and one card face up
s.rect(36, 5, 41, 7, (244, 241, 234)); s.rect(36, 7, 41, 7, (190, 184, 176))
s.rect(43, 6, 47, 7, (244, 241, 234)); s.put(45, 6, (208, 30, 44))
s.outline(); s.save("coffee-table-set")
