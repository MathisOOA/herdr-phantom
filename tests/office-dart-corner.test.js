import { test } from "node:test";
import assert from "node:assert/strict";
import { dartCorner } from "../mods/phantom-office/lib/calendar.js";

// The wall between the calling card and the heist board: the dartboard (big, or at the usual size)
// and the calendar side by side, centred, a margin from each; whatever doesn't fit is left out.
test("dartCorner: what hangs between the calling card and the heist board", () => {
  const sizes = { big: 81, small: 54, cal: 58, gap: 16, margin: 12 };
  const cases = [
    { name: "plenty of room: big board and calendar, centred", left: 0, right: 400,
      expected: { dart: { x: 123, big: true }, cal: 220 } },
    { name: "room for the small board only", left: 0, right: 170,
      expected: { dart: { x: 21, big: false }, cal: 91 } },
    { name: "room for the calendar alone", left: 100, right: 200,
      expected: { dart: null, cal: 121 } },
    { name: "no room at all", left: 100, right: 150,
      expected: { dart: null, cal: null } },
  ];
  for (const c of cases) assert.deepEqual(dartCorner(c.left, c.right, sizes), c.expected, c.name);
});
