import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarFace } from "../mods/phantom-office/lib/calendar.js";

test("calendarFace: month, day, weekday and the part of the day", () => {
  const cases = [
    { name: "a December evening", date: new Date(2026, 11, 18, 19, 5), expected: { month: "DEC", day: "18", weekday: "FRI", part: "EVENING" } },
    { name: "early morning, single-digit day", date: new Date(2026, 0, 5, 6, 0), expected: { month: "JAN", day: "5", weekday: "MON", part: "MORNING" } },
    { name: "afternoon", date: new Date(2026, 6, 4, 14, 30), expected: { month: "JUL", day: "4", weekday: "SAT", part: "DAYTIME" } },
    { name: "after midnight is still night", date: new Date(2026, 2, 1, 2, 0), expected: { month: "MAR", day: "1", weekday: "SUN", part: "NIGHT" } },
    { name: "11 pm is night", date: new Date(2026, 2, 1, 23, 0), expected: { month: "MAR", day: "1", weekday: "SUN", part: "NIGHT" } },
  ];
  for (const c of cases) assert.deepEqual(calendarFace(c.date), c.expected, c.name);
});
