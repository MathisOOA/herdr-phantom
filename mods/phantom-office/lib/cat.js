// The cat's moves: how it gets about, where it perches on its tree, and where the yarn rolls.

// The stops on the way from `from` to `to` ({x, y}). It never glides through the air: going up,
// it walks along to under the spot, then hops; going down, it hops down where it is, then walks.
// A drop of `hop` or less is just a walk.
export function catLegs(from, to, hop) {
  if (from.x === to.x && from.y === to.y) return [];
  const up = to.y < from.y - hop, down = to.y > from.y + hop;
  if (Math.abs(to.x - from.x) <= 2 || (!up && !down)) return [to];
  return [up ? { x: to.x, y: from.y } : { x: from.x, y: to.y }, to];
}

// On the cat tree (the cattree sprite, 41x58 sprite px, standing on the floor at `treeX`):
// curled up in the bed on top, or sitting on the ledge halfway down. {x, y}: the cat's feet.
export function treeSpots(treeX, floorY, S) {
  const top = floorY - 58 * S;
  return { bed: { x: treeX + 13 * S, y: top + 11 * S }, ledge: { x: treeX + 28 * S, y: top + 23 * S } };
}

// Where a swat sends the yarn: 40 to 110 sprite px, right or left by `roll` (0..1); off a wall it
// rolls back the other way, and it never leaves [lo, hi].
export function kickYarn(x, lo, hi, roll, S) {
  const dir = roll >= 0.5 ? 1 : -1, dist = (40 + roll * 70) * S;
  let nx = x + dir * dist;
  if (nx < lo || nx > hi) {
    const back = x - dir * dist;
    nx = back >= lo && back <= hi ? back : dir > 0 ? hi : lo;
  }
  return Math.min(hi, Math.max(lo, nx));
}

// How far (px per px/ms of pointer speed) a thrown yarn carries, and how far at most (sprite px).
export const THROW_CARRY = 350;
const THROW_MAX = 300;

// Where a yarn let go of lands, and how long it flies (ms): on with the pointer's speed over the
// last 100 ms of `samples` ({x, t}, oldest first), never past [lo, hi].
export function throwYarn(samples, lo, hi, S) {
  const last = samples.at(-1);
  const recent = samples.filter((p) => last.t - p.t <= 100);
  const first = recent[0];
  const v = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
  const carry = Math.max(-THROW_MAX * S, Math.min(THROW_MAX * S, v * THROW_CARRY));
  const x = Math.min(hi, Math.max(lo, last.x + carry));
  const dur = Math.min(1100, Math.round(400 + (2 * Math.abs(x - last.x)) / S));
  return { x, dur };
}
