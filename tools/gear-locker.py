"""Draw the crew's gear locker for the hideout, pixel by pixel at sprite size, then upscale 4x
like the other assets: an open wooden locker with spare masks on pegs, a coil of rope, a
grappling hook, a crowbar, a flashlight and a lockpick roll, a drawer, and a duffel bag at its foot.

    uv run --with pillow python tools/gear-locker.py mods/phantom-office/assets
"""
import sys
from PIL import Image

W, H, UP = 50, 54, 4
INK = (24, 14, 12)
WOOD = {"dk": (42, 23, 13), "deep": (62, 36, 22), "base": (83, 49, 29), "mid": (107, 65, 40), "lt": (138, 86, 54), "sh": (168, 112, 63)}
BACK = (34, 20, 14)
BRASS, BRASS_DK, BRASS_LT = (201, 162, 74), (122, 92, 34), (240, 214, 130)
STEEL, STEEL_DK, STEEL_LT = (150, 156, 168), (88, 94, 108), (222, 228, 238)
RED, RED_DK, RED_LT = (208, 30, 44), (126, 18, 30), (242, 84, 92)
ROPE, ROPE_DK, ROPE_LT = (190, 150, 92), (130, 98, 56), (226, 196, 140)
BLACK, BLACK_LT = (30, 24, 34), (70, 60, 78)
WHITE, WHITE_DK = (244, 241, 234), (190, 184, 176)

img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
px = img.load()

def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: px[x, y] = (*c, 255)

def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): put(x, y, c)

def outline():
    """A dark outline round everything drawn, outside it."""
    filled = {(x, y) for y in range(H) for x in range(W) if px[x, y][3]}
    for x, y in list(filled):
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in filled: put(nx, ny, INK)

# --- the locker: x 6..41, y 2..50 (feet to 53)
L, R, T, B = 8, 39, 3, 50
rect(L, T, R, B, WOOD["base"])                       # carcass
rect(L, T, R, T + 2, WOOD["mid"]); rect(L, T, R, T, WOOD["sh"])   # crown moulding
rect(L - 1, T + 3, R + 1, T + 3, WOOD["dk"])
rect(L + 2, T + 5, R - 2, B - 10, BACK)              # the open inside
for y in range(T + 7, B - 10, 4): rect(L + 2, y, R - 2, y, (40, 24, 17))  # back planks
rect(L, T + 4, L + 1, B, WOOD["mid"]); rect(R - 1, T + 4, R, B, WOOD["deep"])  # side posts lit/shaded
# shelves
for sy in (T + 14, T + 29):
    rect(L + 2, sy, R - 2, sy + 1, WOOD["lt"]); rect(L + 2, sy + 2, R - 2, sy + 2, WOOD["dk"])
# the drawer
rect(L + 2, B - 9, R - 2, B - 2, WOOD["mid"]); rect(L + 2, B - 9, R - 2, B - 9, WOOD["sh"]); rect(L + 2, B - 2, R - 2, B - 2, WOOD["deep"])
rect((L + R) // 2 - 3, B - 6, (L + R) // 2 + 3, B - 5, BRASS); rect((L + R) // 2 - 3, B - 5, (L + R) // 2 + 3, B - 5, BRASS_DK)
rect(L, B + 1, R, B + 1, WOOD["dk"])
# feet
for fx in (L + 1, R - 3): rect(fx, B + 2, fx + 2, B + 3, WOOD["deep"])
# open doors, swung out to each side: a narrow panel with a brass knob
for dx0, dx1, lit in ((L - 6, L - 2, True), (R + 2, R + 6, False)):
    rect(dx0, T + 5, dx1, B - 1, WOOD["mid"] if lit else WOOD["base"])
    rect(dx0 + 1, T + 7, dx1 - 1, (T + B) // 2 - 1, WOOD["lt"] if lit else WOOD["mid"])
    rect(dx0 + 1, (T + B) // 2 + 1, dx1 - 1, B - 3, WOOD["lt"] if lit else WOOD["mid"])
    kx = dx1 - 1 if lit else dx0 + 1
    put(kx, (T + B) // 2, BRASS_LT)
    for hy in (T + 8, B - 5): put(dx1 + 1 if lit else dx0 - 1, hy, BRASS)

# --- top section: three masks on pegs
for k, (c, dk, eye) in enumerate(((RED, RED_DK, BLACK), (BLACK, BLACK, RED), (WHITE, WHITE_DK, BLACK))):
    mx = L + 4 + k * 9
    put(mx + 3, T + 6, STEEL_LT)
    rect(mx, T + 8, mx + 6, T + 11, c)
    rect(mx, T + 11, mx + 6, T + 11, dk if c != BLACK else BLACK_LT)
    put(mx - 1, T + 9, c); put(mx + 7, T + 9, c)
    put(mx + 1, T + 9, eye); put(mx + 2, T + 9, eye); put(mx + 4, T + 9, eye); put(mx + 5, T + 9, eye)
    if c != WHITE: put(mx + 1, T + 8, RED_LT if c == RED else BLACK_LT)

# --- middle: a coil of rope on the left, the grappling hook on the right
import math
cx, cy = L + 8, T + 22
for y in range(cy - 6, cy + 7):
    for x in range(cx - 6, cx + 7):
        d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
        if 3.6 <= d <= 5.6:
            twist = int((math.atan2(y - cy, x - cx) + math.pi) / (2 * math.pi) * 14 + d) % 2
            put(x, y, (ROPE_LT if twist else ROPE) if y <= cy else (ROPE if twist else ROPE_DK))
put(cx, cy - 6, STEEL_LT)
for k in range(5): put(cx + 4 + (k // 2), cy + 5 + k, ROPE if k % 2 else ROPE_DK)  # the loose end
hx = R - 8
put(hx, T + 16, STEEL_LT)
rect(hx, T + 17, hx, T + 25, STEEL); rect(hx + 1, T + 17, hx + 1, T + 25, STEEL_DK)
rect(hx - 3, T + 26, hx + 4, T + 26, STEEL)
for px_, py_ in ((hx - 4, T + 25), (hx - 4, T + 24), (hx + 5, T + 25), (hx + 5, T + 24), (hx, T + 27), (hx + 1, T + 27)):
    put(px_, py_, STEEL_LT)
rect(hx - 1, T + 18, hx - 1, T + 27, (0, 0, 0)) if False else None
# a short rope from the hook
for k in range(5): put(hx + 2 + (k % 2), T + 17 + k, ROPE)

# --- lower section: crowbar leaning, flashlight, lockpick roll
for k in range(11):
    put(L + 4 + k // 3, T + 41 - k, RED); put(L + 5 + k // 3, T + 41 - k, RED_DK)
put(L + 3, T + 42, RED); put(L + 2, T + 42, RED); put(L + 8, T + 30, RED_LT); put(L + 9, T + 31, RED)
fx = L + 13
rect(fx, T + 35, fx + 6, T + 38, BLACK); rect(fx, T + 35, fx + 6, T + 35, BLACK_LT)
rect(fx + 7, T + 34, fx + 8, T + 39, STEEL); put(fx + 9, T + 36, (255, 243, 196)); put(fx + 9, T + 37, (255, 243, 196))
rx = R - 10
rect(rx, T + 33, rx + 7, T + 38, (110, 30, 40)); rect(rx, T + 33, rx + 7, T + 33, (150, 46, 56))
for k in range(4): rect(rx + 1 + k * 2, T + 34, rx + 1 + k * 2, T + 37, STEEL if k % 2 else STEEL_LT)
rect(rx - 1, T + 35, rx - 1, T + 36, BRASS)

# --- the duffel bag at its foot, in front of the right door
bx, by = 33, 44
rect(bx, by + 2, bx + 14, by + 8, BLACK); rect(bx + 1, by + 1, bx + 13, by + 1, BLACK)
rect(bx + 1, by + 2, bx + 13, by + 2, BLACK_LT)
rect(bx, by + 5, bx + 14, by + 5, RED); rect(bx + 7, by + 2, bx + 7, by + 8, (50, 42, 56))
for k in range(4, 11): put(bx + k, by - 2 if 5 < k < 9 else by - 1, BLACK_LT)
put(bx + 4, by, BLACK_LT); put(bx + 10, by, BLACK_LT)
rect(bx + 15, by + 4, bx + 15, by + 6, STEEL)

outline()
img.resize((W * UP, H * UP), Image.NEAREST).save(f"{sys.argv[1]}/gear-locker.png")
print("gear-locker", W, H)
