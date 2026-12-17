"""Draw the hideout's door, pixel by pixel at sprite size (34x59), upscaled 4x: an even
casing either side, a dark wood door in two moulded panels, a brass porthole with its glass,
a little brass plate with the crew's mask, a lever handle and a kick plate.

    uv run --with pillow python tools/hideout-door.py mods/phantom-office/assets
"""
import sys
from PIL import Image

W, H, UP = 34, 59, 4
INK = (24, 13, 9)
CASE = {"dk": (70, 40, 24), "base": (104, 64, 38), "lt": (140, 92, 56), "sh": (172, 120, 74)}
DOOR = {"dk": (40, 22, 14), "deep": (52, 30, 18), "base": (66, 39, 23), "lt": (86, 53, 32), "sh": (108, 70, 42)}
BRASS, BRASS_DK, BRASS_LT = (201, 160, 72), (122, 90, 34), (246, 222, 140)
GLASS, GLASS_LT, GLASS_DK = (52, 62, 92), (120, 140, 180), (30, 34, 56)
RED, RED_DK = (208, 30, 44), (110, 14, 24)

img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
px = img.load()

def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: px[x, y] = (*c, 255)

def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): put(x, y, c)

def frame(x0, y0, x1, y1, lit, shade):
    """A one-pixel bevel: lit along the top and left, shaded along the bottom and right."""
    rect(x0, y0, x1, y0, lit); rect(x0, y0, x0, y1, lit)
    rect(x0, y1, x1, y1, shade); rect(x1, y0, x1, y1, shade)

# --- the casing: 3 px either side and over the top, the same on both sides
rect(0, 0, W - 1, H - 1, CASE["base"])
frame(0, 0, W - 1, H - 1, CASE["sh"], CASE["dk"])
rect(1, 1, W - 2, 1, CASE["lt"])
# the inner edge of the casing, where it meets the door: a dark reveal, even all round
rect(3, 3, W - 4, H - 1, INK)

# --- the door
DL, DR, DT, DB = 4, W - 5, 4, H - 1
rect(DL, DT, DR, DB, DOOR["base"])
for gx in range(DL + 3, DR, 5): rect(gx, DT + 1, gx, DB - 1, DOOR["deep"])      # grain
frame(DL, DT, DR, DB, DOOR["lt"], DOOR["dk"])

def panel(x0, y0, x1, y1):
    """A moulded panel: a sunk border, then a raised field."""
    frame(x0, y0, x1, y1, DOOR["dk"], DOOR["sh"])
    rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, DOOR["lt"])
    frame(x0 + 2, y0 + 2, x1 - 2, y1 - 2, DOOR["sh"], DOOR["deep"])
    rect(x0 + 3, y0 + 3, x1 - 3, y1 - 3, DOOR["base"])

panel(DL + 3, DT + 3, DR - 3, DT + 24)        # upper panel, with the porthole
panel(DL + 3, DT + 28, DR - 3, DB - 6)        # lower panel

# the porthole, centred in the upper panel
cx, cy, r = (DL + DR) // 2, DT + 13, 7
for y in range(cy - r - 1, cy + r + 2):
    for x in range(cx - r - 1, cx + r + 2):
        d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
        if d <= r + 0.5:
            if d > r - 1.5: put(x, y, BRASS_LT if (x < cx and y < cy) else BRASS if d < r else BRASS_DK)
            else: put(x, y, GLASS if y > cy - 2 else GLASS_LT)
        elif d <= r + 1.4: put(x, y, INK)
for k in range(3): put(cx - 3 + k, cy - 3 - k + 2, (210, 226, 246))     # a glint on the glass
for a in ((cx, cy - r), (cx, cy + r), (cx - r, cy), (cx + r, cy)): put(*a, BRASS_DK)   # rivets

# the little plate on the lower panel, with the crew's mask
PX0, PY0 = cx - 5, DT + 32
rect(PX0, PY0, PX0 + 10, PY0 + 5, BRASS); frame(PX0, PY0, PX0 + 10, PY0 + 5, BRASS_LT, BRASS_DK)
for x in (-3, 3): put(cx + x, PY0 + 1, RED)
rect(cx - 3, PY0 + 2, cx + 3, PY0 + 2, RED); put(cx - 2, PY0 + 2, RED_DK); put(cx + 2, PY0 + 2, RED_DK)
for x in (-2, -1, 1, 2): put(cx + x, PY0 + 3, RED)

# the lever handle, on the left (the hinges are on the right)
HX, HY = DL + 2, DT + 29
rect(HX, HY - 2, HX + 1, HY + 2, BRASS_DK); rect(HX, HY - 1, HX + 1, HY + 1, BRASS)
rect(HX + 1, HY - 1, HX + 4, HY - 1, BRASS_LT); rect(HX + 1, HY, HX + 4, HY, BRASS)
# the hinges on the right
for hy in (DT + 6, DB - 10): rect(DR - 1, hy, DR, hy + 3, BRASS_DK); put(DR, hy + 1, BRASS)
# the kick plate
rect(DL + 1, DB - 4, DR - 1, DB - 1, BRASS); rect(DL + 1, DB - 4, DR - 1, DB - 4, BRASS_LT); rect(DL + 1, DB - 1, DR - 1, DB - 1, BRASS_DK)

# outline round the whole
filled = {(x, y) for y in range(H) for x in range(W) if px[x, y][3]}
img.resize((W * UP, H * UP), Image.NEAREST).save(f"{sys.argv[1]}/door.png")
print("door", W, H)
