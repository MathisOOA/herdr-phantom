import { test } from "node:test";
import assert from "node:assert/strict";
import { separate, clearOf } from "../mods/phantom-office/lib/crowd.js";

const minDistance = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return Math.min(...s.slice(1).map((x, k) => x - s[k]));
};

test("separate: two on the same spot step apart, evenly", () => {
  const fixture = { xs: [100, 100], gap: 20, expected: [90, 110] };
  assert.deepEqual(separate(fixture.xs, fixture.gap).map(Math.round), fixture.expected);
});

test("separate: people already apart don't move", () => {
  const fixture = { xs: [0, 30, 80], gap: 20, expected: [0, 30, 80] };
  assert.deepEqual(separate(fixture.xs, fixture.gap), fixture.expected);
});

test("separate: a pile of four ends up a gap apart, in the same order", () => {
  const fixture = { xs: [50, 50, 52, 49], gap: 18 };
  const out = separate(fixture.xs, fixture.gap);
  assert.ok(minDistance(out) >= fixture.gap - 0.01, out.join(","));
  assert.ok(out[3] < out[0] && out[0] < out[1] && out[1] < out[2], out.join(","));
});

test("clearOf: a free spot stays put", () => {
  const fixture = { x: 100, blockers: [40, 160], half: 15, lo: 0, hi: 300, expected: 100 };
  assert.equal(clearOf(fixture.x, fixture.blockers, fixture.half, fixture.lo, fixture.hi), fixture.expected);
});

test("clearOf: in front of someone, it moves to the nearest free side", () => {
  const fixture = { x: 104, blockers: [100], half: 15, lo: 0, hi: 300, expected: 115 };
  assert.equal(clearOf(fixture.x, fixture.blockers, fixture.half, fixture.lo, fixture.hi), fixture.expected);
});

test("clearOf: between two people too close together, it goes outside them, within bounds", () => {
  const fixture = { x: 100, blockers: [90, 112], half: 15, lo: 80, hi: 300, expected: 127 };
  assert.equal(clearOf(fixture.x, fixture.blockers, fixture.half, fixture.lo, fixture.hi), fixture.expected);
});
