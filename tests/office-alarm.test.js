import { test } from "node:test";
import assert from "node:assert/strict";
import { alarmedOf, ALARM_AFTER } from "../mods/phantom-office/lib/alarm.js";

const now = 10 * ALARM_AFTER;

test("who sets the alarm off", () => {
  const cases = [
    { name: "a question rings it at once", agents: [{ address: "t1", status: "blocked" }], asking: ["t1"], since: { t1: now - 1000 }, expected: ["t1"] },
    { name: "a question rings it even before the blocked time is known", agents: [{ address: "t1", status: "blocked" }], asking: ["t1"], since: {}, expected: ["t1"] },
    { name: "a fresh permission prompt only gets the beacon", agents: [{ address: "t2", status: "blocked" }], asking: [], since: { t2: now - 1000 }, expected: [] },
    { name: "a permission prompt left too long rings it", agents: [{ address: "t2", status: "blocked" }], asking: [], since: { t2: now - ALARM_AFTER - 1 }, expected: ["t2"] },
    { name: "working and idle agents never do", agents: [{ address: "t3", status: "working" }, { address: "t4", status: "idle" }], asking: [], since: {}, expected: [] },
    { name: "the asker comes first, then the oldest prompt",
      agents: [{ address: "t2", status: "blocked" }, { address: "t1", status: "blocked" }], asking: ["t1"], since: { t2: now - 2 * ALARM_AFTER, t1: now - 1000 }, expected: ["t1", "t2"] },
  ];
  for (const c of cases) {
    const got = alarmedOf(c.agents, new Set(c.asking), c.since, now).map((a) => a.address);
    assert.deepEqual(got, c.expected, c.name);
  }
});
