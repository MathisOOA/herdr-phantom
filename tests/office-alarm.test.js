import { test } from "node:test";
import assert from "node:assert/strict";
import { alarmedOf, cardSignal, beaconFor, troubleOf, ALARM_AFTER } from "../mods/phantom-office/lib/alarm.js";

const now = 10 * ALARM_AFTER;

test("who sets the alarm off", () => {
  const cases = [
    { name: "a question rings it at once", agents: [{ address: "t1", status: "blocked" }], asking: ["t1"], since: { t1: now - 1000 }, expected: ["t1"] },
    { name: "a question rings it even before the blocked time is known", agents: [{ address: "t1", status: "blocked" }], asking: ["t1"], since: {}, expected: ["t1"] },
    { name: "a fresh permission prompt only gets the beacon", agents: [{ address: "t2", status: "blocked" }], asking: [], since: { t2: now - 1000 }, expected: [] },
    { name: "a permission prompt left too long rings it", agents: [{ address: "t2", status: "blocked" }], asking: [], since: { t2: now - ALARM_AFTER - 1 }, expected: ["t2"] },
    { name: "working and idle agents never do", agents: [{ address: "t3", status: "working" }, { address: "t4", status: "idle" }], asking: [], since: {}, expected: [] },
    { name: "a prompt left too long comes first, then the asker",
      agents: [{ address: "t1", status: "blocked" }, { address: "t2", status: "blocked" }], asking: ["t1"], since: { t2: now - 2 * ALARM_AFTER, t1: now - 1000 }, expected: ["t2", "t1"] },
  ];
  for (const c of cases) {
    const got = alarmedOf(c.agents, new Set(c.asking), c.since, now).map((a) => a.address);
    assert.deepEqual(got, c.expected, c.name);
  }
});

test("what the calling card flashes", () => {
  const cases = [
    { name: "a question: ?", agents: [{ address: "t1", status: "pending" }], expected: "?" },
    { name: "cornered on a permission: !", agents: [{ address: "t2", status: "blocked" }], expected: "!" },
    { name: "both at once: cornered wins", agents: [{ address: "t1", status: "pending" }, { address: "t2", status: "blocked" }], expected: "!" },
    { name: "nobody stuck: the card as it is", agents: [{ address: "t3", status: "working" }, { address: "t4", status: "done" }], expected: null },
  ];
  for (const c of cases) assert.equal(cardSignal(c.agents), c.expected, c.name);
});

test("the one beacon hangs over the agent selected on the left, else the first in trouble", () => {
  const here = [{ address: "t1" }, { address: "t2" }, { address: "t3" }];
  const cases = [
    { name: "nobody in trouble: no beacon", trouble: [], focused: "t2", expected: null },
    { name: "the selected agent gets it", trouble: [{ address: "t1" }], focused: "t2", expected: "t2" },
    { name: "selecting another moves it", trouble: [{ address: "t1" }], focused: "t3", expected: "t3" },
    { name: "nothing selected: the first in trouble", trouble: [{ address: "t1" }, { address: "t3" }], focused: null, expected: "t1" },
    { name: "selected agent not in the office: the first in trouble", trouble: [{ address: "t3" }], focused: "t9", expected: "t3" },
  ];
  for (const c of cases) assert.equal(beaconFor(here, c.trouble, c.focused), c.expected, c.name);
});

test("someone cornered comes before someone asking, for the beacon with nothing selected", () => {
  const fixture = { here: [{ address: "t1" }, { address: "t2" }], cornered: [{ address: "t2" }], asking: [{ address: "t1" }], expected: "t2" };
  assert.equal(beaconFor(fixture.here, troubleOf(fixture.cornered, fixture.asking), null), fixture.expected);
});
