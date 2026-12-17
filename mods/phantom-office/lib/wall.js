// Laying out a stretch of wall: pieces side by side with equal gaps.

// Places pieces of the given widths between `from` and `to`, in order, with the same gap
// before, between and after them. Pieces are dropped from the end until every gap is at
// least `minGap`. Returns the left edges of the pieces kept, and how many were kept.
export function spread(from, to, widths, minGap = 0) {
  for (let n = widths.length; n > 0; n--) {
    const used = widths.slice(0, n).reduce((a, w) => a + w, 0);
    const gap = (to - from - used) / (n + 1);
    if (gap < minGap) continue;
    const xs = [];
    let x = from + gap;
    for (const w of widths.slice(0, n)) { xs.push(Math.round(x)); x += w + gap; }
    return { xs, kept: n, gap };
  }
  return { xs: [], kept: 0, gap: 0 };
}
