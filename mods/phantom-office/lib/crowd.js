// Keeping the crew from standing in one another, and the cat from sitting in front of anyone.

// Spreads positions so no two are closer than `gap`, keeping their order (ties by index):
// overlapping neighbours step apart evenly, the rest don't move.
export function separate(xs, gap) {
  const order = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b] || a - b);
  const out = [...xs];
  for (let round = 0; round < 40; round++) {
    let moved = false;
    for (let k = 1; k < order.length; k++) {
      const a = order[k - 1], b = order[k];
      const d = gap - (out[b] - out[a]);
      if (d > 1e-6) { out[a] -= d / 2; out[b] += d / 2; moved = true; }
    }
    if (!moved) break;
  }
  return out;
}

// Where something can stand near `x`, at least `half` from every blocker and within [lo, hi]:
// stays at `x` when that's already clear, else the nearest clear spot beside a blocker.
export function clearOf(x, blockers, half, lo, hi) {
  const clear = (p) => p >= lo && p <= hi && blockers.every((b) => Math.abs(p - b) >= half - 1e-6);
  if (clear(x)) return x;
  const candidates = blockers.flatMap((b) => [b - half, b + half]).filter(clear);
  if (!candidates.length) return x;
  return candidates.reduce((best, p) => (Math.abs(p - x) < Math.abs(best - x) ? p : best));
}
