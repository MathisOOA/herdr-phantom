"""Recolour the cat clock in the crew's red: the cat's warm body tones become a red ramp by
lightness, the pink ears go dark crimson; the white dial, its grey ticks and the outline stay.

    uv run --with pillow python tools/red-clock.py mods/phantom-office/assets
"""
import sys
from PIL import Image

src = f"{sys.argv[1]}/clock-cat.png"
img = Image.open(src).convert("RGBA")
px = img.load()
RAMP = [(92, 10, 20), (140, 16, 30), (188, 24, 40), (214, 40, 52), (236, 70, 78)]  # dark → light

for y in range(img.height):
    for x in range(img.width):
        r, g, b, a = px[x, y]
        if not a or (r, g, b) == (255, 255, 255): continue
        warm = r - b
        light = (r + g + b) / 3
        if warm >= 25 and g < 170:            # the pink inside the ears and the cheeks
            px[x, y] = (*RAMP[0], a)
        elif warm >= 8 and light > 120:       # the cat's cream body
            k = min(len(RAMP) - 1, max(1, int((light - 170) / 18) + 1))
            px[x, y] = (*RAMP[k], a)

img.save(f"{sys.argv[1]}/clock-cat-red.png")
print("clock-cat-red", img.width // 4, img.height // 4)
