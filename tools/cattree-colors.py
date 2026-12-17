"""Give the cat tree the crew's colours: the pastel house and shelf go dark navy, the pink bed
cushion red velvet, the cream bed rim and base black lacquer; the sisal posts and the hole stay.
Reads the original (4x upscaled) cattree.png from SRC, writes DST.

    uv run --with pillow python tools/cattree-colors.py SRC/cattree.png mods/phantom-office/assets/cattree.png
"""
import colorsys, sys
from PIL import Image

UP = 4
NAVY = ["#0d1430", "#1a2550", "#283a78", "#3b54a0"]
RED = ["#5a0a14", "#8f1420", "#c41e2c", "#e8434a"]
BLACK = ["#141016", "#241c25", "#372c38", "#504152"]
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


BED_ROWS = 13  # sprite px: the bed on top, above its post


def family(rgb, y=99):
    h, l, s = colorsys.rgb_to_hls(*(c / 255 for c in rgb))
    hue = h * 360
    if y < BED_ROWS and 12 < hue <= 60 and l > 0.4 and s > 0.25: return "black"  # the bed's rim, inside and out
    if l < 0.55: return None                                         # outline, hole, shadows
    if 90 <= hue <= 300 and s > 0.25: return "navy"                    # mint, lilac, sky
    if (hue >= 325 or hue <= 12) and s > 0.5 and l > 0.72: return "red"  # the pink cushion
    if 12 < hue <= 60 and l > 0.72 and s > 0.6: return "black"          # cream rim and peach base
    return None                                                       # the sisal posts stay


def main():
    src, dst = sys.argv[1:3]
    big = Image.open(src).convert("RGBA")
    im = big.resize((big.width // UP, big.height // UP), Image.NEAREST)
    px = im.load()
    groups = {}
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[3] < 128: continue
            f = family(p[:3], y)
            if f: groups.setdefault(f, set()).add(p[:3])
    ramps = {"navy": NAVY, "red": RED, "black": BLACK}
    remap = {}
    for f, colors in groups.items():
        ls = sorted(colors, key=lambda c: colorsys.rgb_to_hls(*(v / 255 for v in c))[1])
        lo = colorsys.rgb_to_hls(*(v / 255 for v in ls[0]))[1]; hi = colorsys.rgb_to_hls(*(v / 255 for v in ls[-1]))[1]
        for c in ls:
            l = colorsys.rgb_to_hls(*(v / 255 for v in c))[1]
            k = 0 if hi == lo else round((l - lo) / (hi - lo) * 3)
            remap[c] = hexrgb(ramps[f][k])
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[3] >= 128 and family(p[:3], y) and p[:3] in remap: px[x, y] = (*remap[p[:3]], p[3])
    im.resize((im.width * UP, im.height * UP), Image.NEAREST).save(dst)
    print({f: len(c) for f, c in groups.items()})


if __name__ == "__main__":
    main()
