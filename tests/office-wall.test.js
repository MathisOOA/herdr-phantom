import { test } from "node:test";
import assert from "node:assert/strict";
import { spread } from "../mods/phantom-office/lib/wall.js";

test("spread: equal gaps either side and between", () => {
  const fixture = { from: 0, to: 100, widths: [20, 20], minGap: 5, expected: { xs: [20, 60], kept: 2 } };
  const r = spread(fixture.from, fixture.to, fixture.widths, fixture.minGap);
  assert.deepEqual({ xs: r.xs, kept: r.kept }, fixture.expected);
});

test("spread: drops pieces from the end until the gaps are wide enough", () => {
  const fixture = { from: 0, to: 100, widths: [40, 30, 30], minGap: 10, expected: { xs: [10, 60], kept: 2 } };
  const r = spread(fixture.from, fixture.to, fixture.widths, fixture.minGap);
  assert.deepEqual({ xs: r.xs, kept: r.kept }, fixture.expected);
});

test("spread: nothing fits", () => {
  const fixture = { from: 0, to: 30, widths: [40], minGap: 4, expected: { xs: [], kept: 0 } };
  const r = spread(fixture.from, fixture.to, fixture.widths, fixture.minGap);
  assert.deepEqual({ xs: r.xs, kept: r.kept }, fixture.expected);
});
