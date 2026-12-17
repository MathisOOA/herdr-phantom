// What the crew does while laying low: an idler moves between the bar, the water cooler,
// the couch, the cat, the safe (open it, look at the haul, close it) and the gear locker,
// holding each for a stint and never the same one twice running.

export const STINT_MS = 90 * 1000;
// How likely each pastime is, once the first stint is over (the first is bar or cooler only).
const WEIGHTS = [["bar", 3], ["cooler", 3], ["couch", 2], ["sofa", 2], ["cat", 2], ["safe", 2], ["gear", 2]];
const FIRST = [["bar", 1], ["cooler", 1]];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Where `address` wants to be in its `stint`-th stint: never where it wanted to be the stint before.
function wantAt(address, stint) {
  let want = null;
  for (let s = 0; s <= stint; s++) {
    const was = want;
    want = pick((s === 0 ? FIRST : WEIGHTS).filter(([name]) => name !== was), hash(`${address}:${s}`));
  }
  return want;
}

function pick(weights, roll) {
  const total = weights.reduce((n, [, w]) => n + w, 0);
  let r = roll % total;
  for (const [name, w] of weights) { if (r < w) return name; r -= w; }
  return weights[0][0];
}

// `idle`: [{ address, since }], longest idle first. Returns { address: pastime }, one of
// "bar", "cooler", "couch" (a nap on it), "sofa" (sitting on it, awake), "cat", "safe", "gear".
// Napping and sitting share the couch's `couchSeats` (one fewer when the cat's on it); the cat,
// the safe and the gear locker take one each; whoever doesn't fit goes to the bar or the cooler.
export function idlePlan(idle, now, { couchSeats = 2, cat = true } = {}) {
  const plan = {};
  let couch = 0, catTaken = !cat;
  const one = new Set(); // the safe and the gear locker, taken
  for (const { address, since } of idle) {
    const stint = Math.floor(Math.max(0, now - since) / STINT_MS);
    let want = wantAt(address, stint);
    if (want === "couch" || want === "sofa") { if (couch < couchSeats) couch++; else want = "bar"; }
    if (want === "cat") { if (!catTaken) catTaken = true; else want = "cooler"; }
    if (want === "safe" || want === "gear") { if (!one.has(want)) one.add(want); else want = want === "safe" ? "bar" : "cooler"; }
    plan[address] = want;
  }
  return plan;
}
