"""Draw the hideout's bar, pixel by pixel at sprite size, then upscale 4x like the other
assets: a back-bar of dark wood against the wall (two shelves of bottles and glasses, the
record player on top), and in front a counter with a varnished top, a tufted deep-red
front with gold mouldings and a brass foot rail; on the counter, a chrome espresso machine,
two mugs and a cocktail shaker.

    uv run --with pillow python tools/hideout-bar.py mods/phantom-office/assets
"""
import sys
from PIL import Image

W, H, UP = 60, 66, 4
INK = (22, 12, 12)
WD = {"dk": (38, 20, 12), "deep": (58, 32, 19), "base": (82, 47, 28), "mid": (110, 66, 40), "lt": (146, 92, 56), "sh": (186, 130, 80)}
RED = {"dk": (64, 12, 22), "deep": (92, 18, 32), "base": (122, 26, 42), "lt": (158, 40, 56), "sh": (196, 70, 82)}
GOLD, GOLD_DK, GOLD_LT = (201, 160, 72), (120, 88, 32), (244, 216, 132)
CHROME, CHROME_DK, CHROME_LT = (150, 156, 168), (82, 88, 102), (226, 232, 240)
BACK = (30, 16, 14)

img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
px = img.load()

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

# --- the back-bar: x 4..55, y 8..40 (the counter hides its foot)
BL, BR, BT = 4, 55, 8
rect(BL, BT, BR, 40, WD["base"])
rect(BL, BT, BR, BT + 1, WD["lt"]); rect(BL, BT, BR, BT, WD["sh"])      # crown
rect(BL - 1, BT + 2, BR + 1, BT + 2, WD["dk"])
rect(BL + 2, BT + 3, BR - 2, 40, BACK)                                  # dark mirror-back
for x in range(BL + 3, BR - 2, 6): rect(x, BT + 4, x, 39, (40, 22, 18))  # back panelling
rect(BL, BT + 3, BL + 1, 40, WD["mid"]); rect(BR - 1, BT + 3, BR, 40, WD["deep"])
SHELVES = (BT + 13, BT + 25)
for sy in SHELVES:
    rect(BL + 2, sy, BR - 2, sy, WD["lt"]); rect(BL + 2, sy + 1, BR - 2, sy + 1, WD["dk"])
    for bx in (BL + 4, BR - 5): put(bx, sy + 2, GOLD_DK)                # little brackets

def bottle(x, base, h, c, label=None, wide=3):
    """A bottle standing on `base`: body `wide` px, a neck, a cap, a highlight and a label."""
    lt = tuple(min(255, v + 60) for v in c)
    dk = tuple(max(0, v - 40) for v in c)
    rect(x, base - h, x + wide - 1, base - 1, c)
    rect(x + wide - 1, base - h, x + wide - 1, base - 1, dk)
    rect(x, base - h + 1, x, base - 2, lt)
    nx = x + wide // 2
    rect(nx, base - h - 3, nx, base - h - 1, c)
    put(nx, base - h - 4, GOLD if label else dk)
    if label: rect(x, base - h // 2 - 1, x + wide - 1, base - h // 2, label)

def glass(x, base):
    put(x, base - 3, CHROME_LT); put(x + 2, base - 3, CHROME_LT)
    put(x, base - 2, CHROME); put(x + 2, base - 2, CHROME)
    rect(x, base - 1, x + 2, base - 1, CHROME); put(x + 1, base - 2, (200, 120, 60))

# top shelf: bottles in a row
x = BL + 4
for h, c, lab in ((8, (46, 110, 60), (240, 232, 210)), (10, (142, 26, 40), GOLD), (7, (210, 160, 70), None),
                  (9, (60, 44, 96), (240, 232, 210)), (8, (216, 230, 244), None), (11, (110, 58, 26), GOLD),
                  (7, (46, 110, 60), None), (9, (142, 26, 40), (240, 232, 210))):
    bottle(x, SHELVES[0], h, c, lab); x += 5
    if x > BR - 8: break
# lower shelf: glasses and a few more bottles
x = BL + 4
for k in range(9):
    if k in (2, 5): bottle(x, SHELVES[1], 8, ((200, 150, 60), (60, 120, 140))[k == 5], GOLD); x += 5
    else: glass(x, SHELVES[1]); x += 4
    if x > BR - 6: break

# the record player on top of the back-bar
rx = BR - 18
rect(rx, BT - 4, rx + 13, BT - 1, WD["mid"]); rect(rx, BT - 4, rx + 13, BT - 4, WD["sh"])
rect(rx + 1, BT - 6, rx + 8, BT - 5, (20, 16, 22)); rect(rx + 4, BT - 6, rx + 5, BT - 5, (208, 30, 44))
rect(rx + 11, BT - 8, rx + 11, BT - 5, CHROME_LT); rect(rx + 8, BT - 8, rx + 11, BT - 8, CHROME)
# a small trailing plant on the back-bar's crown, left
PX = BL + 6
rect(PX, BT - 4, PX + 4, BT - 1, (176, 90, 60)); rect(PX, BT - 4, PX + 4, BT - 4, (210, 120, 80))
LEAF, LEAF_LT, LEAF_DK = (70, 140, 70), (120, 190, 100), (40, 90, 46)
for lx, ly, c in ((PX - 1, BT - 6, LEAF), (PX + 1, BT - 7, LEAF_LT), (PX + 3, BT - 6, LEAF), (PX + 5, BT - 5, LEAF_DK),
                  (PX + 2, BT - 5, LEAF_DK), (PX - 2, BT - 2, LEAF), (PX - 2, BT, LEAF_DK), (PX - 3, BT + 2, LEAF),
                  (PX + 6, BT - 2, LEAF_LT), (PX + 7, BT, LEAF)):
    rect(lx, ly, lx + 1, ly + 1, c)

# --- the counter: x 0..59, y 41..65
CT = 41
rect(0, CT, W - 1, CT + 2, WD["mid"]); rect(0, CT, W - 1, CT, WD["sh"]); rect(1, CT + 1, W - 2, CT + 1, WD["lt"])
rect(0, CT + 3, W - 1, CT + 3, WD["dk"])
rect(1, CT + 4, W - 2, H - 4, RED["base"])                               # the front
rect(1, CT + 4, W - 2, CT + 4, GOLD); rect(1, CT + 5, W - 2, CT + 5, GOLD_DK)
# tufted panels: three, framed in gold, with buttons
for k in range(3):
    px0 = 3 + k * 19; px1 = px0 + 16
    rect(px0, CT + 7, px1, H - 7, RED["lt"])
    rect(px0, CT + 7, px1, CT + 7, RED["sh"]); rect(px0, H - 7, px1, H - 7, RED["deep"])
    rect(px0, CT + 7, px0, H - 7, GOLD_DK); rect(px1, CT + 7, px1, H - 7, GOLD_DK)
    for by in (CT + 10, CT + 15):
        for bx in (px0 + 4, px0 + 8, px0 + 12):
            put(bx + (2 if by == CT + 15 else 0), by, RED["dk"])
    put((px0 + px1) // 2, CT + 12, GOLD_LT)                                # a stud in the middle
rect(1, H - 6, W - 2, H - 6, GOLD_DK)
rect(1, H - 5, W - 2, H - 3, WD["deep"])                                  # kick plate
rect(0, H - 2, W - 1, H - 1, WD["dk"])
# the brass foot rail on posts
rect(2, H - 9, W - 3, H - 8, GOLD); rect(2, H - 9, W - 3, H - 9, GOLD_LT)
for fx in (4, W // 2, W - 5): rect(fx, H - 7, fx, H - 4, GOLD_DK)

# --- on the counter: espresso machine, two mugs, a shaker
ex = 4
rect(ex, CT - 12, ex + 11, CT - 1, CHROME); rect(ex, CT - 12, ex + 11, CT - 12, CHROME_LT)
rect(ex + 11, CT - 11, ex + 11, CT - 1, CHROME_DK)
rect(ex + 2, CT - 9, ex + 9, CT - 3, (40, 40, 48))                         # the bay
rect(ex + 4, CT - 9, ex + 7, CT - 8, CHROME_DK); put(ex + 5, CT - 7, (90, 50, 30))   # group head, a drip
rect(ex + 4, CT - 5, ex + 7, CT - 3, (244, 241, 234)); rect(ex + 5, CT - 5, ex + 6, CT - 5, (120, 70, 40))  # the cup
put(ex + 9, CT - 11, (208, 30, 44)); put(ex + 7, CT - 11, (120, 220, 140))             # lights
for k, c in enumerate(((208, 30, 44), (244, 241, 234))):
    mx = 22 + k * 7
    rect(mx, CT - 5, mx + 3, CT - 1, c); put(mx + 4, CT - 4, c); put(mx + 4, CT - 3, c)
    rect(mx, CT - 5, mx + 3, CT - 5, tuple(min(255, v + 40) for v in c))
sx = 44
rect(sx, CT - 9, sx + 3, CT - 1, CHROME); rect(sx, CT - 9, sx, CT - 1, CHROME_LT); rect(sx + 3, CT - 9, sx + 3, CT - 1, CHROME_DK)
rect(sx + 1, CT - 11, sx + 2, CT - 10, CHROME_DK)
# a lime and a little dish
rect(50, CT - 2, 55, CT - 1, (230, 226, 216)); rect(51, CT - 4, 53, CT - 3, (120, 190, 70)); put(52, CT - 4, (190, 230, 120))

outline()
img.resize((W * UP, H * UP), Image.NEAREST).save(f"{sys.argv[1]}/bar-counter.png")
print("bar-counter", W, H)
