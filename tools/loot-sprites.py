"""Draw the crew's loot, pixel by pixel at sprite size, upscaled 4x: a gold bar, a stack of
gold coins, a cut diamond and a money bag (the pieces in the day's haul), and the inside of
the safe when it swings open: a steel shelf of coins, a diamond and a bag over a pyramid of
gold bars.

    uv run --with pillow python tools/loot-sprites.py mods/phantom-office/assets
"""
import sys
from PIL import Image

UP = 4
INK = (26, 16, 10)
G = {"dk": (138, 92, 16), "mid": (214, 156, 34), "base": (240, 190, 52), "lt": (255, 226, 120), "sh": (255, 248, 210)}
D = {"dk": (40, 110, 170), "mid": (90, 190, 236), "lt": (170, 232, 252), "sh": (246, 254, 255)}
BAG = {"dk": (96, 66, 34), "mid": (140, 102, 56), "lt": (184, 144, 86)}
STEEL = {"dk": (34, 36, 44), "mid": (58, 62, 74), "lt": (96, 100, 116)}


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

    def outline(self):
        filled = {(x, y) for y in range(self.h) for x in range(self.w) if self.px[x, y][3]}
        for x, y in list(filled):
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < self.w and 0 <= ny < self.h and (nx, ny) not in filled: self.put(nx, ny, INK)

    def save(self, name):
        self.img.resize((self.w * UP, self.h * UP), Image.NEAREST).save(f"{OUT}/{name}.png")
        print(name, self.w, self.h)


def gold_bar(s, x, y):
    """A bar, 12x6 at (x, y): a lit top face, a front face, a stamp and a shine."""
    s.rect(x + 2, y, x + 9, y + 1, G["lt"]); s.rect(x + 3, y, x + 8, y, G["sh"])       # top face
    s.rect(x + 1, y + 2, x + 10, y + 5, G["base"])                                       # front
    s.rect(x, y + 5, x + 11, y + 5, G["mid"])
    s.put(x + 1, y + 2, G["lt"]); s.put(x + 10, y + 2, G["mid"])
    s.rect(x + 1, y + 1, x + 1, y + 1, G["mid"]); s.rect(x + 10, y + 1, x + 10, y + 1, G["mid"])
    s.rect(x + 4, y + 3, x + 7, y + 3, G["dk"])                                          # the stamp
    s.put(x + 2, y + 3, G["sh"])                                                         # a glint


def coin_stack(s, x, y, n=4):
    """A stack of n coins, 9 wide, 2 px each, then a coin face-on leaning on it."""
    for k in range(n):
        cy = y + 9 - k * 2
        s.rect(x + 1, cy, x + 8, cy, G["mid"]); s.rect(x, cy - 1, x + 8, cy - 1, G["base"])
        for rx in range(x + 1, x + 8, 2): s.put(rx, cy, G["dk"])                          # milled edge
    top = y + 9 - (n - 1) * 2 - 2
    s.rect(x + 1, top, x + 7, top, G["lt"]); s.put(x + 3, top, G["sh"])


def coin_face(s, x, y):
    """A coin face-on, 6x6, with a rim and a mask mark."""
    s.rect(x + 1, y, x + 4, y + 5, G["base"]); s.rect(x, y + 1, x + 5, y + 4, G["base"])
    s.rect(x + 1, y + 1, x + 4, y + 4, G["mid"]); s.rect(x + 2, y + 2, x + 3, y + 3, G["lt"])
    s.put(x + 1, y + 1, G["sh"])


def diamond(s, x, y):
    """A cut diamond, 9x8: a crown of facets over a pointed pavilion."""
    s.rect(x + 2, y, x + 6, y, D["lt"])
    s.rect(x + 1, y + 1, x + 7, y + 1, D["mid"]); s.put(x + 3, y + 1, D["sh"]); s.put(x + 5, y + 1, D["lt"])
    s.rect(x, y + 2, x + 8, y + 2, D["lt"]); s.put(x + 4, y + 2, D["sh"])
    for k, (a, b) in enumerate(((1, 7), (2, 6), (3, 5), (4, 4))):
        s.rect(x + a, y + 3 + k, x + b, y + 3 + k, D["mid"])
        s.put(x + a, y + 3 + k, D["lt"]); s.put(x + b, y + 3 + k, D["dk"])
    s.put(x + 3, y + 4, D["sh"])


def money_bag(s, x, y):
    """A sack, 10x10, tied at the neck, a gold mark on it."""
    s.rect(x + 3, y, x + 6, y + 1, BAG["mid"]); s.put(x + 2, y, BAG["lt"]); s.put(x + 7, y, BAG["dk"])   # the ruff
    s.rect(x + 3, y + 2, x + 6, y + 2, (208, 30, 44))                                                       # red tie
    s.rect(x + 2, y + 3, x + 7, y + 3, BAG["mid"])
    s.rect(x + 1, y + 4, x + 8, y + 8, BAG["mid"]); s.rect(x, y + 5, x + 9, y + 7, BAG["mid"])
    s.rect(x + 1, y + 4, x + 2, y + 7, BAG["lt"]); s.rect(x + 7, y + 5, x + 9, y + 8, BAG["dk"])
    s.rect(x + 2, y + 9, x + 7, y + 9, BAG["dk"])
    s.rect(x + 4, y + 5, x + 5, y + 7, G["base"]); s.put(x + 3, y + 5, G["base"]); s.put(x + 6, y + 7, G["base"])  # the mark


def one(name, w, h, draw):
    s = Sprite(w, h)
    draw(s)
    s.outline()
    s.save(name)


OUT = sys.argv[1]
one("loot-gold", 14, 8, lambda s: gold_bar(s, 1, 1))
one("loot-coins", 14, 12, lambda s: (coin_stack(s, 1, 0), coin_face(s, 7, 5)))
one("loot-gem", 11, 10, lambda s: diamond(s, 1, 1))
one("loot-bag", 12, 12, lambda s: money_bag(s, 1, 1))

# The inside of the open safe, 20x22: steel walls, a shelf, and the haul stacked in it.
s = Sprite(20, 22)
s.rect(0, 0, 19, 21, STEEL["dk"])
s.rect(0, 0, 19, 0, STEEL["lt"]); s.rect(0, 0, 0, 21, STEEL["mid"])
for yy in range(2, 21, 3): s.rect(2, yy, 18, yy, (40, 42, 52))                       # brushed back
s.rect(1, 10, 18, 10, STEEL["lt"]); s.rect(1, 11, 18, 11, STEEL["mid"])               # the shelf
coin_stack(s, 1, -1, 3)
diamond(s, 10, 1)
gold_bar(s, 4, 15); gold_bar(s, -1, 15) if False else None
gold_bar(s, 0, 15)
gold_bar(s, 8, 15)
gold_bar(s, 4, 12)
s.save("safe-inside")
