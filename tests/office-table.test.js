import { test } from "node:test";
import assert from "node:assert/strict";
import { TABLE, tableLength, zoneWidth, seatAt } from "../mods/phantom-office/table.js";

// All values in sprite px, from the left edge of the table zone.
const lengths = [
  { seats: 1, expected: 110 }, // never shorter than minLen
  { seats: 3, expected: 110 }, // one behind: 40 + 2 * 28 = 96, so minLen
  { seats: 4, expected: 136 }, // two behind: 2 * 40 + 2 * 28
  { seats: 6, expected: 216 }, // four behind
];
for (const c of lengths) {
  test(`tableLength(${c.seats}) = ${c.expected}`, () => assert.equal(tableLength(c.seats), c.expected));
}

test("the zone is the table plus a chair's reach at both ends", () => {
  const fixture = { seats: 4, expected: 136 + 2 * 26 };
  assert.equal(zoneWidth(fixture.seats), fixture.expected);
});

const seats = [
  { name: "first seat: left end, facing the table", i: 0, n: 4,
    expected: { kind: "left", x: 14, rise: 0, face: 1, chairX: 0 } },
  { name: "second seat: right end, facing back", i: 1, n: 4,
    expected: { kind: "right", x: 26 + 136 + 12, rise: 0, face: -1, chairX: 26 + 136 - 3 } },
  { name: "two behind, spread round the middle", i: 2, n: 4,
    expected: { kind: "behind", x: 26 + 68 - 20, rise: 22, face: 1, chairX: null } },
  { name: "the other one behind", i: 3, n: 4,
    expected: { kind: "behind", x: 26 + 68 + 20, rise: 22, face: 1, chairX: null } },
  { name: "lone one behind sits in the middle", i: 2, n: 3,
    expected: { kind: "behind", x: 26 + 55, rise: 22, face: 1, chairX: null } },
];
for (const c of seats) {
  test(`seatAt: ${c.name}`, () => assert.deepEqual(seatAt(c.i, c.n), c.expected));
}

test("the table top is as high as the old desks, so the typing pose still fits", () => {
  const fixture = { deskSurface: 30 };
  assert.equal(TABLE.top, fixture.deskSurface);
});

import { MIN_SEATS } from "../mods/phantom-office/table.js";
test("the table always has three chairs behind it, plus the two ends", () => {
  const fixture = { ends: 2, behind: 3 };
  assert.equal(MIN_SEATS, fixture.ends + fixture.behind);
  assert.equal(seatAt(MIN_SEATS - 1, MIN_SEATS).kind, "behind");
});
