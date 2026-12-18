import { test } from "node:test";
import assert from "node:assert/strict";
import { catLegs, treeSpots, kickYarn, throwYarn, THROW_CARRY } from "../mods/phantom-office/lib/cat.js";

// The cat never glides through the air: it walks along the floor, then hops up; it hops down
// first, then walks.
test("catLegs", () => {
  const hop = 8;
  const cases = [
    { name: "already there", from: { x: 10, y: 100 }, to: { x: 10, y: 100 }, expected: [] },
    { name: "along the floor", from: { x: 10, y: 100 }, to: { x: 90, y: 102 }, expected: [{ x: 90, y: 102 }] },
    { name: "up onto the tree: walk under it, then hop", from: { x: 10, y: 100 }, to: { x: 90, y: 40 }, expected: [{ x: 90, y: 100 }, { x: 90, y: 40 }] },
    { name: "down from the tree: hop down, then walk", from: { x: 90, y: 40 }, to: { x: 10, y: 100 }, expected: [{ x: 90, y: 100 }, { x: 10, y: 100 }] },
    { name: "straight up", from: { x: 90, y: 100 }, to: { x: 91, y: 40 }, expected: [{ x: 91, y: 40 }] },
  ];
  for (const c of cases) assert.deepEqual(catLegs(c.from, c.to, hop), c.expected, c.name);
});

// Where the cat goes on the tree (cattree sprite: 41x58, bed on top, a ledge halfway down).
test("treeSpots", () => {
  const fixture = { treeX: 100, floorY: 500, S: 2 };
  const expected = { bed: { x: 126, y: 406 }, ledge: { x: 156, y: 430 } };
  assert.deepEqual(treeSpots(fixture.treeX, fixture.floorY, fixture.S), expected);
});

// A swat sends the yarn rolling, and it stays in the room: off a wall it comes back.
test("kickYarn", () => {
  const cases = [
    { name: "rolls right", x: 200, lo: 0, hi: 1000, roll: 0.9, S: 1, expected: 200 + 40 + 0.9 * 70 },
    { name: "rolls left", x: 200, lo: 0, hi: 1000, roll: 0.1, S: 1, expected: 200 - 40 - 0.1 * 70 },
    { name: "off the right wall", x: 980, lo: 0, hi: 1000, roll: 0.9, S: 1, expected: 980 - 40 - 0.9 * 70 },
    { name: "off the left wall", x: 10, lo: 0, hi: 1000, roll: 0.1, S: 1, expected: 10 + 40 + 0.1 * 70 },
    { name: "a room too small: stays inside", x: 30, lo: 0, hi: 60, roll: 0.9, S: 1, expected: 60 },
  ];
  for (const c of cases) assert.equal(kickYarn(c.x, c.lo, c.hi, c.roll, c.S), c.expected, c.name);
});

// Let go of the yarn and it flies on with the pointer's speed over its last moves, then lands
// in the room. `samples`: where the pointer was ({x, t}), oldest first.
test("throwYarn", () => {
  const cases = [
    { name: "a flick to the right", samples: [{ x: 100, t: 0 }, { x: 120, t: 40 }, { x: 140, t: 80 }], lo: 0, hi: 2000, S: 1, expected: { x: 140 + 0.5 * THROW_CARRY, dur: 400 + 2 * 0.5 * THROW_CARRY } },
    { name: "a flick to the left", samples: [{ x: 500, t: 0 }, { x: 460, t: 80 }], lo: 0, hi: 2000, S: 1, expected: { x: 460 - 0.5 * THROW_CARRY, dur: 400 + 2 * 0.5 * THROW_CARRY } },
    { name: "a very hard flick carries 300 sprite px at most", samples: [{ x: 100, t: 0 }, { x: 300, t: 50 }], lo: 0, hi: 5000, S: 2, expected: { x: 300 + 600, dur: 1000 } },
    { name: "only the last moves count", samples: [{ x: 0, t: 0 }, { x: 300, t: 1000 }, { x: 300, t: 1100 }], lo: 0, hi: 2000, S: 1, expected: { x: 300, dur: 400 } },
    { name: "just let go: drops where it is", samples: [{ x: 300, t: 0 }], lo: 0, hi: 2000, S: 1, expected: { x: 300, dur: 400 } },
    { name: "a hard throw stops at the wall", samples: [{ x: 100, t: 0 }, { x: 900, t: 50 }], lo: 0, hi: 1000, S: 1, expected: { x: 1000, dur: 600 } },
  ];
  for (const c of cases) assert.deepEqual(throwYarn(c.samples, c.lo, c.hi, c.S), c.expected, c.name);
});
