// What the crew does while laying low: an idler moves between the bar, the water cooler,
// the couch and the cat, holding each for a stint.

export const STINT_MS = 3 * 60 * 1000;
// How likely each pastime is, once the first stint is over (the first is bar or cooler only).
const WEIGHTS = [["bar", 3], ["cooler", 3], ["couch", 2], ["cat", 2]];
const FIRST = [["bar", 1], ["cooler", 1]];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function pick(weights, roll) {
  const total = weights.reduce((n, [, w]) => n + w, 0);
  let r = roll % total;
  for (const [name, w] of weights) { if (r < w) return name; r -= w; }
  return weights[0][0];
}

// `idle`: [{ address, since }], longest idle first. Returns { address: "bar"|"cooler"|"couch"|"cat" }.
// The couch takes `couchSeats`, the cat one player; whoever doesn't fit goes to the bar.
export function idlePlan(idle, now, { couchSeats = 2, cat = true } = {}) {
  const plan = {};
  let couch = 0, catTaken = !cat;
  for (const { address, since } of idle) {
    const stint = Math.floor(Math.max(0, now - since) / STINT_MS);
    let want = pick(stint === 0 ? FIRST : WEIGHTS, hash(`${address}:${stint}`));
    if (want === "couch") { if (couch < couchSeats) couch++; else want = "bar"; }
    if (want === "cat") { if (!catTaken) catTaken = true; else want = "cooler"; }
    plan[address] = want;
  }
  return plan;
}
