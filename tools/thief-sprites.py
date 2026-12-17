"""Dress the Office coworkers as phantom thieves.

Reads the original sprites (p-<who>*.png / .webp, 4x upscaled pixel art) from SRC and writes
the restyled ones to DST: a domino mask over the eyes, a long dark coat (hood included) in each
thief's colour, red gloves, a white collar. Red accents (scarves, ties) are kept.

    uv run --with pillow python tools/thief-sprites.py SRC DST [who ...]
"""
import colorsys, os, sys
from collections import Counter
from PIL import Image

UP = 4  # the assets are 4x upscaled pixel art
SKIN = {"berry": "#fccdb0", "biscuit": "#fbceaf", "jazz": "#be7556", "kuma": "#f9c39c", "mochi": "#fddcbe",
        "plum": "#d68b65", "pops": "#fac397", "ribbit": "#fab081"}
RAMPS = {  # coat, dark to light
    "crimson": ["#22080d", "#4e0f19", "#7d1724", "#b02434"],
    "black": ["#0e0a10", "#1f1822", "#332836", "#4d3d50"],
    "white": ["#6f6f7c", "#a9a9b6", "#d8d8e2", "#f7f7fc"],
    "navy": ["#0b0e20", "#191f45", "#2a336b", "#435196"],
    "plum": ["#1b0d22", "#381b45", "#5a2c6b", "#814597"],
    "leather": ["#1a0f0a", "#382116", "#583523", "#7f5134"],
    "forest": ["#0a1712", "#173025", "#284c3d", "#3c6c56"],
    "nightforest": ["#040a07", "#0b1a13", "#142c22", "#1f4233"],  # Ribbit's: a green so dark it reads black
    "scarlet": ["#3d0610", "#8f0f1f", "#d01e2c", "#f2484f"],  # a fitted catsuit, brighter than the coats
    "biker": ["#07070b", "#15141c", "#272635", "#46475c"],  # black riding leathers with a cold sheen
    "oxblood": ["#09070a", "#17111a", "#2a1f2b", "#47333f"],  # riding leathers: black with a red warmth
    "wine": ["#1a0610", "#3a0c1d", "#5e152c", "#88233f"],  # Kuma's fighting gear: a deep bordeaux
}
MASKS = {"steel": "#9aa3b2", "white": "#f3efe6", "red": "#d01e2c", "gold": "#e6b52e", "black": "#3b3242", "silver": "#b9c0cc"}
# (black is a charcoal, not the outline's near-black, so the eyes' outlines and shut lids read on it)
GLOVE = ["#3a0408", "#7a0d16", "#b81a25", "#e2343c"]
BLACK_GLOVE = ["#0b0b0b", "#17121a", "#241c28", "#382c3d"]
EAR_INNER = "#f07a8c"
OUTLINE = (23, 14, 18, 255)
# The cat burglar: a catsuit instead of a coat, cat ears, black gloves and a tail.
CATS = {"jazz"}
# Hair that falls below the chin (tools/long-hair-jazz.py): these browns stay hair, not catsuit.
HAIR_KEPT = {"jazz": {(0x2e, 0x1f, 0x2a), (0x46, 0x29, 0x29), (0x53, 0x33, 0x2e), (0x64, 0x41, 0x39)}}
# The rider: a black leather riding jacket with a silver zip and studded shoulders, studded
# gloves, a steel visor for a mask, and no white collar.
RIDERS = {"biscuit"}
# Riders whose bear hood stays up, in leather with silver studs (studded_hood).
STUDDED_HOODS = set()
# The fighter (tools/kuma-fighter.py takes her hood off first): her fists are wrapped in white
# bands instead of gloves.
FIGHTERS = {"kuma"}
WRAP = ["#8f8a80", "#c4bfb2", "#e6e2d6", "#fbf9f2"]
SILVER, SILVER_DARK, STEEL_SHINE = (214, 220, 230, 255), (120, 128, 142, 255), (236, 242, 250, 255)
THIEVES = {  # who: (coat, mask)
    "berry": ("crimson", "black"), "biscuit": ("biker", "steel"), "jazz": ("scarlet", "red"),
    "kuma": ("wine", "gold"), "mochi": ("navy", "red"), "plum": ("plum", "gold"),
    "pops": ("leather", "red"), "ribbit": ("nightforest", "red"),
}

# The mask's rows, counted from the top of the head (sprite px), read off each still.
EYES = {"berry": (19, 23), "biscuit": (18, 21), "jazz": (17, 20), "kuma": (13, 17), "mochi": (16, 21),
        "plum": (16, 19), "pops": (18, 21), "ribbit": (17, 20)}
# (Kuma's are counted from the top of her bob, 4 px below where her bear hood's top was.)
# Where the chin is, from the top of the head: gloves start below it.
CHIN = {"berry": 28, "biscuit": 26, "jazz": 26, "kuma": 21, "mochi": 24, "plum": 24, "pops": 27, "ribbit": 24}
# Animations whose face sits lower (or higher) than the still's, in sprite px.
NUDGE = {("pops", "cheer"): 1}
# Animations whose brows sit close to the eyes (the head tips back to drink): there the lowest dark
# run near the eyes is the eye line, and the mask is centred on it.
EYES_LOWEST = {("jazz", "drink")}
# Animations where the eyes stay shut and the face stays still: read frame by frame the mask
# jitters, so every frame with shut eyes gets the place most of them agree on. Where the eyes
# open (a waking peek) the mask keeps that top and reaches down over them.
LOCKED = {("pops", "nap")}
# The mask's top row, frame by frame (sprite px from the frame's top), read off the originals
# where the search for the eyes loses them: Berry's fringe and big eyes sit at the face's edges,
# her head tips back to sip, she dozes with her eyes low and blinks mid-wave; Jazz's and Plum's
# brows pass for lashes, and their shut eyes for a mouth. The mask spans
# EYES' rows from there, so it covers the eyes in every frame, open or shut.
MASK_TOP = {
    # Kuma's new fringe (tools/kuma-fighter.py) shows skin on her forehead that passes for lashes:
    # she looks down to type, and turns her head walking and sipping. Her eyes sit low in a short
    # face, so asleep the mask rides up over the bare forehead rather than down onto her cheeks.
    ("kuma", "type"): [20] * 6,
    ("kuma", "nap"): [18, 18, 18, 18, 16, 18, 18, 18],
    ("kuma", "walk"): [19, 17, 18, 19, 19, 18, 18, 19],  # she blinks in 4 and 5: the mask holds still
    ("kuma", "drink"): [20, 18, 17, 18, 20, 20, 20],
    ("berry", ""): [19],
    ("berry", "type"): [19] * 6,
    ("berry", "drink"): [22, 20, 17, 16, 17, 21, 22],
    ("berry", "nap"): [23, 23, 22, 21, 20, 21, 22, 23],
    ("berry", "cheer"): [20, 18, 19, 19, 17, 18, 20],
    ("berry", "help"): [19, 18, 18, 18, 18, 18, 18, 18],
    ("berry", "walk"): [20, 20, 19, 19, 20, 20, 19, 19],
    ("jazz", ""): [17],
    ("jazz", "type"): [20] * 6,
    ("jazz", "drink"): [20, 20, 20, 19, 18, 20, 21],
    ("jazz", "nap"): [22, 21, 20, 19, 17, 19, 20, 21],
    ("jazz", "cheer"): [21, 19, 17, 17, 18, 17, 19],
    ("jazz", "help"): [19, 17, 16, 16, 16, 16, 16, 17],
    ("jazz", "walk"): [18, 19, 18, 17, 18, 19, 18, 17],
    ("plum", ""): [16],
    ("plum", "type"): [17] * 6,
    ("plum", "drink"): [17, 16, 15, 15, 15, 17, 18],
    ("plum", "nap"): [19, 19, 18, 18, 17, 18, 18, 19],
    ("plum", "cheer"): [19, 15, 16, 16, 15, 14, 16],
    ("plum", "help"): [15, 14, 14, 14, 15, 14, 14, 14],
    ("plum", "walk"): [15, 15, 15, 15, 15, 15, 15, 16],
}
HOODS = {"mochi", "ribbit"}
# Thieves in glasses: the frames look like lashes and the lenses are not skin, so the mask stays
# where the still says the eyes are and covers the lenses too.
GLASSES = {"mochi"}
# Animations where eyes shut (asleep, a sip, a grin): there a shut eye is looked for, and the mask
# centred on it. Elsewhere (a profile walking, say) small eyes would be taken for shut ones.
SHUT_ANIMS = {"nap", "drink", "cheer"}
GLASS_RIMS = {}  # who: the dark pixels of the glasses on the still, relative to the eye row
GLASS_LENS = {}  # who: the colours seen through the glasses on the still
GLASS_DX = {}  # (who, anim): the glasses' x shift from the still's in that animation, None in profile  # their hood is part of the outfit, so it changes colour too

hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
dist = lambda a, b: sum((x - y) ** 2 for x, y in zip(a, b)) ** 0.5
def hsv(c): return colorsys.rgb_to_hsv(*(v / 255 for v in c))

def is_skin(c, base):
    if dist(c, base) < 58: return True
    h, s, v = hsv(c); hb, sb, vb = hsv(base)
    return dist(c, base) < 95 and abs(h - hb) < 0.045 and abs(s - sb) < 0.28 and v > 0.45
def is_outline(c): return lum(c) < 34
def is_red(c):
    h, s, v = hsv(c)
    return (h < 0.025 or h > 0.95) and s > 0.6 and v > 0.45

def frames(path):
    im = Image.open(path)
    out = []
    for i in range(getattr(im, "n_frames", 1)):
        im.seek(i)
        f = im.convert("RGBA")
        small = f.resize((f.width // UP, f.height // UP), Image.NEAREST)
        out.append((small, im.info.get("duration", 100)))
    return out

def face_of(px, W, H, base, row=None):
    """The biggest skin blob in the top 60% of the sprite: (x0, y0, x1, y1, cells).
    With `row`, the biggest that reaches that row (the eyes), if any does."""
    seen, best, best_at_row = set(), None, None
    for y in range(int(H * 0.6)):
        for x in range(W):
            if (x, y) in seen: continue
            c = px[x, y]
            if c[3] < 128 or not is_skin(c[:3], base): continue
            stack, blob = [(x, y)], []
            seen.add((x, y))
            while stack:
                a, b = stack.pop(); blob.append((a, b))
                for na, nb in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= na < W and 0 <= nb < int(H * 0.6) + 2 and (na, nb) not in seen:
                        d = px[na, nb]
                        if d[3] >= 128 and is_skin(d[:3], base):
                            seen.add((na, nb)); stack.append((na, nb))
            if not best or len(blob) > len(best): best = blob
            ys = [p[1] for p in blob]
            if row is not None and min(ys) <= row <= max(ys) and (not best_at_row or len(blob) > len(best_at_row)):
                best_at_row = blob
    best = best_at_row or best
    if not best: return None
    xs = [p[0] for p in best]; ys = [p[1] for p in best]
    return min(xs), min(ys), max(xs), max(ys), set(best)

def eye_rows(px, face, base):
    """Rows of the eyes: non-skin cells with face skin left and right of them and below them."""
    x0, y0, x1, y1, cells = face
    fh = max(1, y1 - y0)
    hits = Counter()
    for y in range(y0, y1 + 1):
        rel = (y - y0) / fh
        if rel < 0.2 or rel > 0.85: continue
        row = [x for x in range(x0, x1 + 1) if (x, y) in cells]
        if not row: continue
        for x in range(row[0] + 1, row[-1]):
            if (x, y) in cells or px[x, y][3] < 128: continue
            if lum(px[x, y][:3]) > 120: continue  # blush and shine are light; pupils, lashes, frames are dark
            if any((x, y + k) in cells for k in (1, 2, 3)): hits[y] += 1
    if not hits: return None
    groups, cur = [], []
    for y in sorted(hits):
        if cur and y != cur[-1] + 1: groups.append(cur); cur = []
        cur.append(y)
    groups.append(cur)
    g = max(groups, key=lambda g: sum(hits[y] for y in g))
    return g[0], g[-1]

SHIFT = {}  # who -> the still's middle top minus its very top, set in main()

def head_top(small, mid_only=True):
    """The top of the head: the middle columns only, so raised arms don't count."""
    W, H = small.size; px = small.load()
    cols = range(int(W * 0.35), int(W * 0.65) + 1) if mid_only else range(W)
    return next(y for y in range(H) if any(px[x, y][3] >= 128 for x in cols))

def lash_row(px, base, W, H, want, reach=3, lowest=False):
    import re
    found = []
    for y in range(max(0, want - reach), min(H, want + reach + 1)):
        row = "".join(" " if px[x, y][3] < 128 else "s" if is_skin(px[x, y][:3], base)
                      else "#" if lum(px[x, y][:3]) < 60 else "o" for x in range(W))
        if re.search(r"s#{3,}s", row): found.append(y)
    if lowest and found:
        y = max(found)
        while y - 1 in found: y -= 1
        return y - 1  # one row above the eye line, so the band covers it
    return min(found, key=lambda y: (abs(y - want), y)) if found else want

def ramp_index(l, cuts):
    return sum(l > c for c in cuts)

def place(small, who, anim=""):
    """Where the mask goes in a frame: (top of head, eye rows, face box and cells)."""
    base = hexrgb(SKIN[who])
    W, H = small.size
    px = small.load()
    # the top of the head: the middle columns only, so raised arms don't count
    # EYES and CHIN count from the very top of the still; shift by how much lower its middle is.
    top_of_head = head_top(small) - SHIFT[who] + NUDGE.get((who, anim.removesuffix("-l")), 0)
    chin = top_of_head + CHIN[who]
    # The lashes are a dark run with skin on both sides: lock the mask onto them when
    # they are near where the still says the eyes are, since faces bob inside a frame.
    want = top_of_head + EYES[who][0]
    span = EYES[who][1] - EYES[who][0]
    if who in GLASSES:  # the mask covers the glasses, lenses and all
        dx = GLASS_DX.get((who, anim))
        if dx is None:  # glasses not seen face on (a profile): where the still says, across the face
            return top_of_head, (want, want + span), face_of(px, W, H, base, want + span), False
        found, _, seen = glasses_at(px, W, H, who, want, dx)
        xs = [x + dx for x, _ in GLASS_RIMS[who]]
        x0, x1 = min(xs), max(xs)
        if seen >= 0.5: want = found
        else:  # half turned (a sip): where the still says, over only skin and lens, not the cup
            cells = {(x, y) for y in range(want, want + span + 1) for x in range(x0, x1 + 1)
                     if px[x, y][3] >= 128 and (is_skin(px[x, y][:3], base) or px[x, y][:3] in GLASS_LENS[who])}
            return top_of_head, (want, want + span), (x0, want, x1, want + span, cells), False
        return top_of_head, (want, want + span), (x0, want, x1, want + span, set()), False
    lash = lash_row(px, base, W, H, want, lowest=(who, anim.removesuffix("-l")) in EYES_LOWEST)
    face = face_of(px, W, H, base, lash)
    shut = anim.removesuffix("-l") in SHUT_ANIMS and bool(face) and closed(px, base, face, lash, span)
    if shut:
        # a closed eye is a dark line through the middle of the eye: centre the mask on it
        x0, _, x1, _, _ = face
        skin = lambda x, y: 0 <= y < H and px[x, y][3] >= 128 and is_skin(px[x, y][:3], base)
        # dark pixels with skin just above and just below: a shut eye, not the fringe of the hair
        dark = lambda y: sum(1 for x in range(x0 + 2, x1 - 1) if px[x, y][3] >= 128 and lum(px[x, y][:3]) < 90
                             and (skin(x, y - 1) or skin(x, y - 2)) and (skin(x, y + 1) or skin(x, y + 2)))
        line = max(range(max(0, want - 3), min(H, want + 6)), key=lambda y: (dark(y), -abs(y - want)))
        lash = line - span // 2
        face = face_of(px, W, H, base, lash) or face
    return top_of_head, (lash, lash + span), face, shut

def glasses_at(px, W, H, who, want, dx=None, reach=4, side=8):
    """Where the glasses are in a frame: (row, x shift, share of the still's rims matched), near
    `want`, where the dark rims line up best with the still's (GLASS_RIMS, relative to the eye
    row). With dx given only the row is looked for."""
    rims = GLASS_RIMS[who]
    dark = lambda x, y: 0 <= x < W and 0 <= y < H and px[x, y][3] >= 128 and is_outline(px[x, y][:3])
    shifts = [dx] if dx is not None else range(-side, side + 1)
    spots = [(y0, d) for y0 in range(want - reach, want + reach + 1) for d in shifts]
    hits = lambda s: sum(dark(x + s[1], s[0] + y) for x, y in rims)
    best = max(spots, key=lambda s: (hits(s), -abs(s[0] - want) - abs(s[1])))
    return best[0], best[1], hits(best) / len(rims)

def glasses_dx(frames_, who, anim, enough=0.45):
    """One x shift of the glasses for a whole animation (the one most frames find), or None when
    they are not seen face on (too few of the still's rims match)."""
    found = []
    for f in frames_:
        want = head_top(f) - SHIFT[who] + NUDGE.get((who, anim), 0) + EYES[who][0]
        found.append(glasses_at(f.load(), f.width, f.height, who, want))
    if sum(m for _, _, m in found) / len(found) < enough: return None
    dxs = [d for _, d, _ in found]
    return max(set(dxs), key=dxs.count)

def closed(px, base, face, lash, span):
    """No white of an eye or catch-light in the eye band: the eyes are shut."""
    x0, _, x1, _, _ = face
    for y in range(lash, lash + span + 1):
        for x in range(x0 + 2, x1 - 1):
            c = px[x, y]
            if c[3] >= 128 and lum(c[:3]) > 200 and not is_skin(c[:3], base) and hsv(c[:3])[1] < 0.25: return False
    return True

def locked(frames_, who, anim):
    """One placement for every frame with shut eyes: the one most of them agree on."""
    placed = [place(f, who, anim) for f in frames_]
    shut = [p for p in placed if p[3]] or placed
    keys = [(p[0], p[1], p[2][:4] if p[2] else None) for p in shut]
    ref = shut[keys.index(max(set(keys), key=keys.count))]
    # where the eyes open the mask keeps its top and reaches down over them
    opened = lambda p: (ref[0], (ref[1][0], max(ref[1][1], p[1][1])), p[2], False)
    return [ref if p[3] else opened(p) for p in placed]

def pinned(small, who, anim, top):
    """The mask at a row read off the original (MASK_TOP): the face reaching the eyes' middle,
    and whether the eyes are shut there."""
    base = hexrgb(SKIN[who]); W, H = small.size; px = small.load()
    span = EYES[who][1] - EYES[who][0]
    top_of_head = head_top(small) - SHIFT[who] + NUDGE.get((who, anim), 0)
    face = face_of(px, W, H, base, top + span // 2)
    shut = bool(face) and closed(px, base, face, top, span)
    return top_of_head, (top, top + span), face, shut

def dress(small, who, cuts, coat_colors, anim="", placed=None):
    base = hexrgb(SKIN[who]); coat, mask = THIEVES[who]
    ramp = [hexrgb(h) for h in RAMPS[coat]]; m = hexrgb(MASKS[mask])
    W, H = small.size
    px = small.load()
    top_of_head, eyes, face, shut = placed or place(small, who, anim)
    chin = top_of_head + CHIN[who]
    cat = who in CATS
    keep_red = coat not in ("crimson", "scarlet", "oxblood", "wine")
    rider = who in RIDERS
    gloves = WRAP if who in FIGHTERS else BLACK_GLOVE if cat or rider else GLOVE
    glove_cells = set()
    hood = who in HOODS
    out = small.copy(); o = out.load()
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            if c[3] < 128: continue
            rgb = c[:3]
            if is_outline(rgb) or (keep_red and is_red(rgb)) or rgb in HAIR_KEPT.get(who, ()): continue
            skin = is_skin(rgb, base)
            if y > chin + 1 and skin:
                o[x, y] = (*hexrgb(gloves[min(3, ramp_index(lum(rgb), [70, 120, 175]))]), 255)
                glove_cells.add((x, y))
            elif not skin and (y > chin or (hood and rgb in coat_colors)):
                if cat and lum(rgb) > 200 and y > chin + 2: continue  # the mug stays white
                if not cat and not rider and y in (chin + 1, chin + 2) and lum(rgb) > 200: o[x, y] = (250, 248, 242, 255)  # collar
                else: o[x, y] = (*ramp[ramp_index(lum(rgb), cuts)], 255)
    if face and eyes:
        x0, y0, x1, y1, cells = face
        top, bot = eyes
        shade = tuple(max(0, v - 50) for v in m)
        for y in range(top, bot + 1):
            row = [x for x in range(W) if (x, y) in cells]
            for x in range(x0 - 1, x1 + 2):
                # over shut eyes, the brows and lids between the face's edges are covered too
                inner = shut and row and row[0] < x < row[-1] and px[x, y][3] >= 128 and not is_outline(px[x, y][:3])
                # a rider's visor and glasses found face on (no face cells) fill the whole box
                fill = rider or (who in GLASSES and not cells)
                if (x, y) in cells or inner or (fill and x0 <= x <= x1 and px[x, y][3] >= 128 and not is_outline(px[x, y][:3])):
                    o[x, y] = (*(shade if y == bot else m), 255)
            # the mask's tips stick out a pixel past the face on both sides
            for x in (x0 - 1, x1 + 1):
                if top < y < bot and 0 <= x < W and px[x, y][3] >= 128 and is_outline(px[x, y][:3]):
                    o[x, y] = (*shade, 255)
        if rider:  # a glint along the visor's top edge, and a dark slit for each eye
            for x in range(x0 + 1, x1):
                if o[x, top][:3] == m: o[x, top] = STEEL_SHINE
            mid_eye = (top + bot) // 2 + 1
            w = x1 - x0
            for x in list(range(x0 + w // 6, x0 + w // 2 - 1)) + list(range(x0 + w // 2 + 2, x1 - w // 6 + 1)):
                if o[x, mid_eye][:3] == m: o[x, mid_eye] = (20, 24, 34, 255)
    if rider and face:
        rider_trim(o, px, W, H, chin, (face[0] + face[2]) // 2, glove_cells, base)
    if who in STUDDED_HOODS and face:
        studded_hood(o, px, W, chin, face, ramp, cuts, base)
    if cat:
        cat_ears(o, W, H, head_top(small), m)
        cat_tail(o, W, H, chin, back_left=anim in ("type", "walk", "drink"))
    return out

EAR = [".R.......",  # the left ear, dark like the hair: R a rim in the mask's red, K ear, H its lit edge, P pink
       "RRR......",
       "RKHR.....",
       "RKPHR....",
       "RKPPHR...",
       "RKPPPKR..",
       "RKKKKKKR."]

def cat_ears(o, W, H, top, m):
    """Two pointed ears rising from the hair at the head's top corners, dark with a pink inside and a red rim."""
    base = min(H - 1, top + 5)  # the ear's last rows sit in the hair
    xs = [x for x in range(W) if o[x, base][3] >= 128]
    if len(xs) < 12: return
    l, r = xs[0], xs[-1]
    paint = {"O": OUTLINE, "R": (*m, 255), "P": (*hexrgb(EAR_INNER), 255),
             "D": (*(max(0, v - 70) for v in m), 255), "K": (31, 24, 34, 255), "H": (66, 52, 70, 255)}
    for row, line in enumerate(EAR):
        y = base - len(EAR) + 1 + row
        if y < 0: continue
        for i, ch in enumerate(line):
            if ch == ".": continue
            for x in (l + 1 + i, r - 1 - i):  # the right ear is the left one mirrored
                if 0 <= x < W: o[x, y] = paint[ch]

def cat_tail(o, W, H, chin, back_left):
    """A thin tail curling up from the hip on the back side (the left for right-facing loops)."""
    hip = min(H - 6, chin + 13)
    xs = [x for x in range(W) if o[x, hip][3] >= 128]
    if not xs: return
    sx, step = (xs[0] - 1, -1) if back_left else (xs[-1] + 1, 1)
    path = [(0, 0), (1, 0), (2, 0), (3, -1), (4, -2), (4, -3), (4, -4), (3, -5)]
    ramp = [hexrgb(h) for h in RAMPS["scarlet"]]
    cells = [(sx + step * dx, hip + dy) for dx, dy in path]
    cells = [(x, y) for x, y in cells if 0 <= x < W and 0 <= y < H and o[x, y][3] < 128]
    for k, (x, y) in enumerate(cells):
        o[x, y] = (*ramp[3 if k == len(cells) - 1 else 2], 255)
    drawn = set(cells)
    for x, y in cells:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in drawn and o[nx, ny][3] < 128:
                o[nx, ny] = OUTLINE

def studded_hood(o, px, W, chin, face, ramp, cuts, base):
    """The bear hood in riding leather: its warm reds and oranges, around the face and above the
    chin, take the coat's ramp, and the brightest of them (the glints on the ears and the crown) turn
    into silver studs."""
    x0, y0, x1, y1, _ = face
    for y in range(chin + 1):
        for x in range(W):
            c = px[x, y]
            if c[3] < 128 or (x0 <= x <= x1 and y0 <= y <= y1): continue
            rgb = c[:3]
            if is_outline(rgb) or is_skin(rgb, base): continue
            h, s, v = hsv(rgb)
            if not (h < 0.12 or h > 0.93) or s < 0.4: continue
            o[x, y] = SILVER if lum(rgb) > 160 and s > 0.6 else (*ramp[ramp_index(lum(rgb), cuts)], 255)

def rider_trim(o, px, W, H, chin, mid, glove_cells, base):
    """The riding jacket: a silver zip down the middle, a belt with a buckle, a silver spike
    standing up off each shoulder, and steel plates over the knuckles of the gloves."""
    body = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] >= 128 and not is_outline(o[x, y][:3]) \
        and (x, y) not in glove_cells and not is_skin(px[x, y][:3], base)
    free = lambda x, y: 0 <= x < W and 0 <= y < H and o[x, y][3] < 128
    for y in range(chin + 2, min(H, chin + 10)):
        if body(mid, y): o[mid, y] = SILVER
    belt = chin + 9
    xs = [x for x in range(W) if body(x, belt)]
    if len(xs) > 4:
        for x in xs:
            if abs(x - mid) < 8: o[x, belt] = (86, 90, 104, 255)
        for x in (mid - 1, mid, mid + 1):
            if 0 <= x < W and o[x, belt][3] >= 128: o[x, belt] = SILVER
    # a silver spike rising off the outer edge of each shoulder
    y = chin + 3
    xs = [x for x in range(W) if o[x, y][3] >= 128]
    if xs:
        for edge, step in ((xs[0], -1), (xs[-1], 1)):
            spike = [(edge, y - 1), (edge + step, y - 2), (edge + 2 * step, y - 3), (edge, y - 2), (edge - step, y - 1)]
            for x, yy in spike:
                if 0 <= x < W and 0 <= yy < H: o[x, yy] = SILVER
            if 0 <= edge + 2 * step < W: o[edge + 2 * step, y - 3] = STEEL_SHINE
            for x, yy in spike:
                for nx, ny in ((x + step, yy), (x, yy - 1), (x - step, yy - 1)):
                    if free(nx, ny): o[nx, ny] = OUTLINE
    # steel over the knuckles: the top row of each glove
    rows = {}
    for x, y in glove_cells:
        rows.setdefault(x // 5, []).append((x, y))
    for cells in rows.values():
        top = min(y for _, y in cells)
        for x, y in cells:
            if y == top: o[x, y] = SILVER

def body_palette(small, who):
    """Clothes colours: what the still wears below the chin. Used to recolour hoods too."""
    base = hexrgb(SKIN[who]); px = small.load(); W, H = small.size
    face = face_of(px, W, H, base); chin = face[3] if face else int(H * 0.45)
    c = Counter()
    for y in range(chin + 1, H):
        for x in range(W):
            p = px[x, y]
            if p[3] >= 128 and not is_outline(p[:3]) and not is_skin(p[:3], base) and not is_red(p[:3]): c[p[:3]] += 1
    colors = {k for k, n in c.items() if n >= 2}
    ls = sorted(lum(k) for k, n in c.items() for _ in range(n))
    cuts = [ls[int(len(ls) * q)] for q in (0.25, 0.5, 0.75)] if ls else [60, 110, 170]
    return colors, cuts

# Ribbit came as a cute frog: teal hair, and a frog's face (eyes, pink cheeks) on the hood.
# FROGS get dark hair and a plain hood; the hood keeps its shape.
FROGS = {"ribbit"}
DARK_HAIR = ["#170c0a", "#2e1913", "#4a2a1e", "#6a3f2c"]  # a dark brown, so it reads against the hood
FROG_EYE = (29, 22, 40)  # the frog's dark pupils on the hood, untouched by the coat's ramp

def unfrog(small, who):
    """Dark hair instead of teal, and the frog's eyes and cheeks off the hood."""
    W, H = small.size; px = small.load()
    eye_row = head_top(small) - SHIFT[who] + EYES[who][0]
    ramp = [hexrgb(h) for h in RAMPS[THIEVES[who][0]]]
    in_ramp = lambda c: min(sum(abs(a - b) for a, b in zip(c, r)) for r in ramp) < 24
    hair = [hexrgb(h) for h in DARK_HAIR]
    out = small.copy(); op = out.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a < 128: continue
            h, l, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            hue = h * 360
            # teal and blue-grey hair, above the eyes (the eyes keep their colour)
            if 165 <= hue <= 220 and sat > 0.18 and l > 0.12 and y < eye_row:
                op[x, y] = (*hair[min(3, int(l * 4.2))], 255)
            # the frog's pupils, and the whites round them (now the coat's lightest shade)
            elif (r, g, b) == FROG_EYE:
                op[x, y] = (*ramp[1], 255)
            # pink cheeks on the hood: pink with coat next to it
            elif (hue >= 340 or hue <= 15) and sat > 0.4 and 0.45 < l < 0.75:
                near = [px[nx, ny] for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)) if 0 <= nx < W and 0 <= ny < H]
                if any(n[3] >= 128 and in_ramp(n[:3]) for n in near): op[x, y] = (*ramp[2], 255)
    # the frog's eye whites: the lightest coat shade next to where a pupil was
    for y in range(H):
        for x in range(W):
            if px[x, y][3] >= 128 and px[x, y][:3] == ramp[3] and any(
                    0 <= x + dx < W and 0 <= y + dy < H and px[x + dx, y + dy][:3] == FROG_EYE
                    for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2)):
                op[x, y] = (*ramp[2], 255)
    return out

def main():
    src, dst, *who = sys.argv[1:]
    who = who or list(THIEVES)
    os.makedirs(dst, exist_ok=True)
    for w in who:
        still = frames(f"{src}/p-{w}.png")[0][0]
        colors, cuts = body_palette(still, w)
        SHIFT[w] = head_top(still) - head_top(still, mid_only=False)
        if w in GLASSES:  # the rims of the glasses on the still, around the eye rows
            sp = still.load(); y0 = head_top(still) - SHIFT[w] + EYES[w][0]
            face = face_of(sp, still.width, still.height, hexrgb(SKIN[w]), y0 + EYES[w][1] - EYES[w][0] + 2)
            mid = (face[0] + face[2]) // 2 if face else still.width // 2
            GLASS_RIMS[w] = [(x, y - y0) for y in range(y0 - 3, y0 + EYES[w][1] - EYES[w][0] + 2)
                             for x in range(mid - 9, mid + 10) if sp[x, y][3] >= 128 and is_outline(sp[x, y][:3])]
            GLASS_LENS[w] = {sp[x, y][:3] for y in range(y0, y0 + EYES[w][1] - EYES[w][0] + 1) for x in range(mid - 9, mid + 10)
                             if sp[x, y][3] >= 128 and not is_outline(sp[x, y][:3]) and not is_skin(sp[x, y][:3], hexrgb(SKIN[w]))}
        for name in sorted(os.listdir(src)):
            if not (name.startswith(f"p-{w}.") or name.startswith(f"p-{w}-")): continue
            anim = name.split(".")[0].removeprefix(f"p-{w}").lstrip("-")
            raw = frames(f"{src}/{name}")
            if w in GLASSES: GLASS_DX[(w, anim)] = glasses_dx([f for f, _ in raw], w, anim.removesuffix("-l"))
            key = (w, anim.removesuffix("-l"))  # a "-l" loop is its right-facing one mirrored: same rows
            if key in MASK_TOP:
                assert len(MASK_TOP[key]) == len(raw), f"MASK_TOP{key}: {len(MASK_TOP[key])} rows for {len(raw)} frames"
                spots = [pinned(f, w, key[1], t) for (f, _), t in zip(raw, MASK_TOP[key])]
            elif key in LOCKED: spots = locked([f for f, _ in raw], w, anim)
            else: spots = [None] * len(raw)
            fr = [(dress(f, w, cuts, colors, anim, p), d) for (f, d), p in zip(raw, spots)]
            if w in FROGS: fr = [(unfrog(f, w), d) for f, d in fr]
            big = [f.resize((f.width * UP, f.height * UP), Image.NEAREST) for f, _ in fr]
            if name.endswith(".png"):
                big[0].save(f"{dst}/{name}")
            else:
                big[0].save(f"{dst}/{name}", save_all=True, append_images=big[1:], duration=[d for _, d in fr],
                            loop=0, lossless=True)
        print("dressed", w)

if __name__ == "__main__":
    main()
