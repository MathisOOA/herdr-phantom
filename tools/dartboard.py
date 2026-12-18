"""Draw the crew's dartboard as a pixel sprite (36x36 logical with the darts, saved 4x): twenty wedges black and
cream, the double and treble rings red and green on alternate wedges, a black number ring with
silver ticks, a green and red bull, a dark outline, and three darts with red flights.

    uv run --with pillow python tools/dartboard.py mods/phantom-office/assets/dartboard.png
"""
import math, sys
from PIL import Image

N, UP = 30, 4
W, H = 36, 36  # the canvas: room above and right for the darts sticking out
BLACK, CREAM, RED, GREEN = (24, 20, 26), (236, 226, 204), (208, 30, 44), (47, 122, 69)
RING, OUTLINE, TICK, SHADE = (18, 14, 20), (8, 6, 10), (190, 194, 204), (0, 0, 0)
STEEL, STEEL_HI, FLIGHT, FLIGHT_DK = (170, 174, 186), (236, 238, 244), (232, 52, 64), (150, 20, 32)

im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
px = im.load()
c = (N - 1) / 2
OX, OY = 0, H - N  # the board sits bottom left
R = 14.2
for y in range(N):
    for x in range(N):
        dx, dy = x - c, y - c
        r = math.hypot(dx, dy)
        if r > R:
            continue
        a = (math.degrees(math.atan2(dx, -dy)) + 9) % 360  # 0 at the top, wedges centred on it
        k = int(a // 18)
        even = k % 2 == 0
        if r > R - 1: col = OUTLINE
        elif r > 11.2:
            # the number ring, a silver tick on each wedge's centre
            mid = abs((a % 18) - 9) < 2.2 and 11.9 < r < 13
            col = TICK if mid else RING
        elif r > 10: col = RED if even else GREEN            # double
        elif 6 < r <= 7.1: col = RED if even else GREEN      # treble
        elif r <= 1.3: col = RED                             # bull
        elif r <= 2.6: col = GREEN                           # outer bull
        else: col = BLACK if even else CREAM
        px[x + OX, y + OY] = col + (255,)
# light from the top left: the ring's top-left edge a touch lighter
for y in range(N):
    for x in range(N):
        if px[x + OX, y + OY][3] and px[x + OX, y + OY][:3] == RING and x + y < N - 8:
            px[x + OX, y + OY] = (40, 34, 44, 255)

def dart(tx, ty):
    # tip in the board at (tx, ty) (board coordinates): a steel barrel rising up and right, then a
    # red flight; the whole dart outlined dark so it reads against the board's pattern
    tx, ty = tx + OX, ty + OY
    shape = {(i, -i): STEEL for i in range(1, 5)}
    shape[(0, 0)] = STEEL_HI
    shape[(2, -2)] = STEEL_HI
    for (dx, dy), col in {(5, -5): FLIGHT, (6, -5): FLIGHT, (5, -6): FLIGHT, (6, -6): FLIGHT_DK,
                          (7, -5): FLIGHT_DK, (5, -7): FLIGHT, (7, -6): FLIGHT_DK, (6, -7): FLIGHT,
                          (7, -7): FLIGHT_DK, (4, -6): FLIGHT, (6, -4): FLIGHT_DK}.items():
        shape[(dx, dy)] = col
    for (dx, dy) in list(shape):
        for ox, oy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            q = (dx + ox, dy + oy)
            if q not in shape and 0 <= tx + q[0] < W and 0 <= ty + q[1] < H:
                px[tx + q[0], ty + q[1]] = OUTLINE + (255,)
    for (dx, dy), col in shape.items():
        px[tx + dx, ty + dy] = col + (255,)

dart(7, 21)
dart(15, 14)   # in the bull
dart(20, 6)
im.resize((W * UP, H * UP), Image.NEAREST).save(sys.argv[1])
print("saved", sys.argv[1])
