"""Draw the crew's laptops for the heist table, pixel by pixel at sprite size, upscaled 4x:
seen from behind (the back row) in three lids, graphite, silver and red, each with the crew's
mask on the lid and a sticker or two; and side-on (the table's ends), facing either way.

    uv run --with pillow python tools/laptops.py mods/phantom-office/assets
"""
import sys
from PIL import Image

UP = 4
INK = (18, 12, 16)
RED, RED_DK, RED_LT = (208, 30, 44), (120, 16, 28), (246, 96, 104)
LIDS = {
    "graphite": {"base": (44, 42, 52), "lt": (70, 68, 80), "dk": (30, 28, 36), "edge": (96, 94, 108)},
    "silver": {"base": (168, 172, 184), "lt": (206, 210, 220), "dk": (120, 124, 138), "edge": (232, 236, 242)},
    "red": {"base": (150, 24, 38), "lt": (192, 48, 60), "dk": (100, 14, 26), "edge": (226, 90, 98)},
}
DECK, DECK_LT, DECK_DK = (150, 154, 166), (206, 210, 220), (92, 96, 110)


def canvas(w, h):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return img, img.load()


def tools(img, px):
    W, H = img.size
    def put(x, y, c):
        if 0 <= x < W and 0 <= y < H: px[x, y] = (*c, 255)
    def rect(x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): put(x, y, c)
    def outline():
        filled = {(x, y) for y in range(H) for x in range(W) if px[x, y][3]}
        for x, y in list(filled):
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in filled: put(nx, ny, INK)
    return put, rect, outline


def mask(put, cx, cy, c, dk):
    """The crew's little mask, 9x4, centred on (cx, cy): pointed tips, two eye holes."""
    for x in (-4, 4): put(cx + x, cy - 1, c)
    for x in range(-4, 5): put(cx + x, cy, c)
    for x in (-4, -1, 0, 1, 4): put(cx + x, cy + 1, c)
    for x in (-3, -2, 2, 3): put(cx + x, cy + 1, dk)      # the eye holes
    for x in (-3, -2, 2, 3): put(cx + x, cy + 2, c)


def back(name, lid, stickers):
    W, H = 22, 15
    img, px = canvas(W, H)
    put, rect, outline = tools(img, px)
    L = LIDS[lid]
    # the lid, from behind: rounded corners, lit along the top, a soft shade low down
    rect(2, 1, W - 3, 11, L["base"])
    rect(3, 1, W - 4, 1, L["edge"]); rect(2, 2, 2, 10, L["lt"]); rect(W - 3, 2, W - 3, 10, L["dk"])
    rect(3, 9, W - 4, 10, L["dk"])
    for x, y in ((2, 1), (W - 3, 1)): px[x, y] = (0, 0, 0, 0)
    # the crew's mask on the lid
    on_red = lid == "red"
    mask(put, W // 2, 5, (244, 241, 234) if on_red else RED, INK if on_red else RED_DK)
    # stickers
    for kind, x, y in stickers:
        if kind == "star":
            for dx, dy in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)): put(x + dx, y + dy, (240, 196, 64))
        elif kind == "dot":
            rect(x, y, x + 1, y + 1, (120, 200, 230))
        elif kind == "tag":
            rect(x, y, x + 3, y + 1, (244, 241, 234)); put(x + 1, y, RED)
    # the hinge and the deck's edge below, with rubber feet
    rect(3, 12, W - 4, 12, (24, 22, 28))
    rect(1, 13, W - 2, 13, DECK); rect(1, 13, W - 2, 13, DECK_LT)
    rect(1, 14, W - 2, 14, DECK_DK)
    put(3, 14, INK); put(W - 4, 14, INK)
    outline()
    img.resize((W * UP, H * UP), Image.NEAREST).save(f"{OUT}/{name}.png")
    return W, H


def side(name, flip):
    """Side-on: the deck flat on the table, the lid up from the hinge, leaning back."""
    W, H = 20, 16
    img, px = canvas(W, H)
    put, rect, outline = tools(img, px)
    L = LIDS["graphite"]
    # deck: hinge at x=2, front at x=17
    rect(2, 13, 17, 14, DECK); rect(2, 13, 17, 13, DECK_LT); rect(2, 15, 17, 15, DECK_DK)
    rect(15, 15, 16, 15, INK); rect(3, 15, 4, 15, INK)
    # the lid: two px thick, up from the hinge leaning back by one every four rows
    for k in range(12):
        x = 2 - k // 4 + 1
        put(x, 12 - k, L["lt"]); put(x + 1, 12 - k, L["base"])
    # the screen's face, a thin line of light on the inner side
    for k in range(1, 11):
        put(2 - k // 4 + 3, 12 - k, (60, 70, 90))
    outline()
    if flip: img = img.transpose(Image.FLIP_LEFT_RIGHT)
    img.resize((W * UP, H * UP), Image.NEAREST).save(f"{OUT}/{name}.png")
    return W, H


OUT = sys.argv[1]
print(back("laptop-back-0", "graphite", [("star", 5, 8), ("tag", 15, 8)]))
print(back("laptop-back-1", "silver", [("dot", 16, 3), ("star", 15, 8)]))
print(back("laptop-back-2", "red", [("tag", 4, 8), ("dot", 16, 8)]))
print(side("laptop-side", False))      # hinge on the left: the screen faces right
print(side("laptop-side-l", True))     # hinge on the right: the screen faces left
