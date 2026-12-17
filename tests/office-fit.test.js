import { test } from "node:test";
import assert from "node:assert/strict";
import { fitScale } from "../mods/phantom-office/fit.js";

// endAt(p): where the room ends, in px, at scale p. Here the room is 400 px per scale unit.
const room = { perUnit: 400 };
const endAt = (p) => p * room.perUnit;

const cases = [
  { name: "tall strip, room fits: biggest scale", W: 2600, H: 250, expected: 4 },
  { name: "room too wide: steps down by halves", W: 1500, H: 250, expected: 3.5 },
  { name: "much too wide: stops at the floor of 2", W: 300, H: 250, expected: 2 },
  { name: "short strip starts at 3", W: 2600, H: 200, expected: 3 },
  { name: "very tall strip starts at 6", W: 5000, H: 400, expected: 6 },
];

for (const c of cases) {
  test(`fitScale: ${c.name}`, () => assert.equal(fitScale(c.W, c.H, endAt), c.expected));
}

// on_size_change reports window px; the scene draws in script px, which Herdr's zoom enlarges.
import { logicalSize } from "../mods/phantom-office/fit.js";
const sizes = [
  { name: "zoom 1.1 (this machine): 1191.5 window px are 1083.2 script px", size: { width: 1191.5, height: 275 }, zoom: 1.100000023841858, expected: { width: 1083.2, height: 250 } },
  { name: "no zoom: unchanged", size: { width: 1190, height: 250 }, zoom: 1, expected: { width: 1190, height: 250 } },
  { name: "zoom missing from settings: unchanged", size: { width: 1190, height: 250 }, zoom: undefined, expected: { width: 1190, height: 250 } },
];
for (const c of sizes) {
  test(`logicalSize: ${c.name}`, () => {
    const got = logicalSize(c.size, c.zoom);
    assert.equal(Math.round(got.width * 10) / 10, c.expected.width);
    assert.equal(Math.round(got.height * 10) / 10, c.expected.height);
  });
}
