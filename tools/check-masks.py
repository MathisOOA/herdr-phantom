"""Does every crew member's mask sit over their eyes in every animation frame?

Compares each frame of the phantom sprites with the matching upstream frame (no mask): the eye rows found in
the upstream face must fall inside the rows where the phantom frame carries the mask colour.

    uv run --with pillow python tools/check-masks.py UPSTREAM_ASSETS PHANTOM_ASSETS [who ...]
"""
import importlib.util, os, sys
from PIL import Image

spec = importlib.util.spec_from_file_location("ts", os.path.join(os.path.dirname(__file__), "thief-sprites.py"))
ts = importlib.util.module_from_spec(spec); spec.loader.exec_module(ts)
UP = 4

def small_frames(path):
    im = Image.open(path); out = []
    for i in range(getattr(im, "n_frames", 1)):
        im.seek(i); f = im.convert("RGBA")
        out.append(f.resize((f.width // UP, f.height // UP), Image.NEAREST))
    return out

def mask_rows(cur, orig, face, mask_rgb, tol=70):
    """Rows (inside the face's columns) where the phantom frame shows the mask colour and upstream does not."""
    x0, y0, x1, y1, _ = face
    c, o = cur.load(), orig.load()
    near = lambda a, b: ts.dist(a[:3], b) < tol
    rows = []
    for y in range(y0, y1 + 3):
        n = sum(1 for x in range(x0 - 1, x1 + 2) if c[x, y][3] > 128 and near(c[x, y], mask_rgb) and not near(o[x, y], mask_rgb))
        if n >= 3: rows.append(y)
    return rows

def check(up, ph, who):
    base = ts.hexrgb(ts.SKIN[who]); mask = (246, 242, 234) if who == "biscuit" else ts.hexrgb(ts.MASKS[ts.THIEVES[who][1]])  # Biscuit's mask is white now
    bad = []
    names = sorted(n for n in os.listdir(ph) if n.startswith(f"p-{who}") and (n == f"p-{who}.png" or n.startswith(f"p-{who}-")))
    for name in names:
        try: o_frames = small_frames(f"{up}/{name}")
        except FileNotFoundError: continue
        for i, cur in enumerate(small_frames(f"{ph}/{name}")):
            orig = o_frames[min(i, len(o_frames) - 1)]
            op = orig.load(); W, H = orig.size
            face = ts.face_of(op, W, H, base)
            eyes = ts.eye_rows(op, face, base) if face else None
            if not face or not eyes: continue  # no readable face (turned away, hood): nothing to compare
            rows = mask_rows(cur, orig, face, mask, 30 if who == "biscuit" else 70)
            if not rows or not (min(rows) - 1 <= eyes[0] and eyes[1] <= max(rows) + 1):
                bad.append((name, i, eyes, (min(rows), max(rows)) if rows else None))
    return bad

if __name__ == "__main__":
    up, ph = sys.argv[1], sys.argv[2]
    who_list = sys.argv[3:] or list(ts.THIEVES)
    total = 0
    for who in who_list:
        bad = check(up, ph, who); total += len(bad)
        print(f"{who}: {len(bad)} frame(s) where the mask is off the eyes")
        for name, i, eyes, rows in bad: print(f"   {name} #{i}: eyes rows {eyes}, mask rows {rows}")
    sys.exit(1 if total else 0)
