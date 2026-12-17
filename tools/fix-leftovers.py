"""Leftovers of the original outfit in raised-arm frames, for the whole crew.

dress() recolours what is below the chin, so an arm or shoulder lifted above that line (cheer, help, a sip) kept
the original sweater colour and a hand kept bare skin, and the outfit seemed to change colour. This pass, run on
the finished sprites, fixes those two things only:
  - a pixel still identical to Office's own frame, whose colour is one of the original outfit's, gets the coat ramp;
  - bare skin outside the head's width (a hand or a forearm held out) gets the glove ramp.
Only columns outside the head's width are touched, so faces, eyes and hair are never recoloured.
The head's width is read off the top of the head, so a mask cutting the face in pieces cannot be mistaken for hands.

    uv run --with pillow python tools/fix-leftovers.py UPSTREAM_ASSETS PHANTOM_ASSETS [who ...]
"""
import glob, importlib.util, os, sys
from PIL import Image

spec = importlib.util.spec_from_file_location("ts", os.path.join(os.path.dirname(__file__), "thief-sprites.py"))
ts = importlib.util.module_from_spec(spec); spec.loader.exec_module(ts)
UP = 4

def small(im): return im.convert("RGBA").resize((im.width // UP, im.height // UP), Image.NEAREST)

def head_span(op, W, H, top):
    """Columns the head covers: its widest rows, a few below the top."""
    xs = [x for y in range(top + 2, top + 12) if y < H for x in range(W) if op[x, y][3] >= 128]
    return (min(xs), max(xs)) if xs else None

def skin_cells(img, base):
    px = img.load(); return {(x, y) for y in range(img.height) for x in range(img.width) if px[x, y][3] >= 128 and ts.is_skin(px[x, y][:3], base)}

def near(cells, r):
    return {(x + dx, y + dy) for x, y in cells for dx in range(-r, r + 1) for dy in range(-r, r + 1)}

def raised_hands(up, still_skin, base):
    """Skin of this frame that the still's face does not account for, at the best head shift: the hands."""
    mine = skin_cells(up, base)
    if not mine: return set()
    best = None
    for dx in range(-3, 4):
        for dy in range(-3, 4):
            ok = sum(1 for (x, y) in mine if (x - dx, y - dy) in still_skin)
            if best is None or ok > best[0]: best = (ok, dx, dy)
    ok, dx, dy = best
    if ok < 0.6 * len(mine): return set()           # a turned head: not comparable with the still
    out = {c for c in mine if (c[0] - dx, c[1] - dy) not in still_skin}
    return out if len(out) <= 150 else set()

def fix(cur, up, who, coat_colors, cuts, still_skin=None):
    base = ts.hexrgb(ts.SKIN[who]); coat, _ = ts.THIEVES[who]
    ramp = [ts.hexrgb(h) for h in ts.RAMPS[coat]]
    gloves = ts.BLACK_GLOVE if (who in ts.CATS or who in ts.RIDERS) else ts.GLOVE
    cp, op = cur.load(), up.load(); W, H = cur.size
    top = ts.head_top(up)
    span = head_span(op, W, H, top)
    if not span: return 0
    n = 0
    hands = raised_hands(up, still_skin, base) if still_skin is not None else set()
    for x, y in hands:
        if y <= top + 12 or (span[0] - 1 <= x <= span[1] + 1): continue   # the head: a face feature or hair, not a hand
        o = op[x, y]
        if cp[x, y][:3] == o[:3]:
            cp[x, y] = (*ts.hexrgb(gloves[min(3, ts.ramp_index(ts.lum(o[:3]), [70, 120, 175]))]), 255); n += 1
    for y in range(top + 6, H):
        for x in range(W):
            if span[0] - 1 <= x <= span[1] + 1: continue        # inside the head's width: dress() already handled it
            o = op[x, y]
            if o[3] < 128 or cp[x, y][:3] != o[:3] or ts.is_outline(o[:3]): continue
            if ts.is_skin(o[:3], base):
                if y > top + 14:
                    cp[x, y] = (*ts.hexrgb(gloves[min(3, ts.ramp_index(ts.lum(o[:3]), [70, 120, 175]))]), 255); n += 1
            elif o[:3] in coat_colors and not ts.is_red(o[:3]):
                cp[x, y] = (*ramp[ts.ramp_index(ts.lum(o[:3]), cuts)], 255); n += 1
    return n

def main(up_dir, ph_dir, who_list):
    for who in who_list:
        ustill = small(Image.open(f"{up_dir}/p-{who}.png"))
        colors, cuts = ts.body_palette(ustill, who)
        total = 0
        still_skin = near(skin_cells(ustill, ts.hexrgb(ts.SKIN[who])), 2)
        for p in sorted(glob.glob(f"{ph_dir}/p-{who}-*.webp")):
            name = os.path.basename(p)
            flip = not os.path.exists(f"{up_dir}/{name}")
            src = f"{up_dir}/{name.replace('-l.', '.')}" if flip else f"{up_dir}/{name}"
            a = Image.open(p); u = Image.open(src); out = []; dur = []; hit = 0
            for i in range(a.n_frames):
                a.seek(i); u.seek(min(i, u.n_frames - 1)); dur.append(a.info.get("duration", 100))
                cur, up = small(a), small(u)
                if flip: up = up.transpose(Image.FLIP_LEFT_RIGHT)
                k = fix(cur, up, who, colors, cuts, still_skin if name.split('-')[2].split('.')[0] in ('cheer', 'help', 'drink') else None); hit += k
                out.append(cur.resize((cur.width * UP, cur.height * UP), Image.NEAREST) if k else a.convert("RGBA").copy())
            if hit:
                out[0].save(p, save_all=True, append_images=out[1:], duration=dur, loop=0, lossless=True); total += hit
        print(f"{who}: {total} pixel(s)")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3:] or list(ts.THIEVES))
