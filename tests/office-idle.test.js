import { test } from "node:test";
import assert from "node:assert/strict";
import { idlePlan, STINT_MS } from "../mods/phantom-office/lib/idle.js";

const crew = (n, since) => Array.from({ length: n }, (_, k) => ({ address: `agent-${k}`, since }));

test("a fresh idler only drinks or chats: no nap, no cat, straight away", () => {
  const fixture = { idle: crew(40, 1_000_000), now: 1_000_000 + 1000, allowed: ["bar", "cooler"] };
  const plan = idlePlan(fixture.idle, fixture.now);
  for (const a of fixture.idle) assert.ok(fixture.allowed.includes(plan[a.address]), `${a.address}: ${plan[a.address]}`);
});

test("the couch seats two and the cat plays with one", () => {
  const fixture = { idle: crew(12, 0), stints: 30, couchSeats: 2, maxCat: 1 };
  for (let s = 1; s < fixture.stints; s++) {
    const plan = Object.values(idlePlan(fixture.idle, s * STINT_MS + 5, { couchSeats: fixture.couchSeats }));
    assert.ok(plan.filter((p) => p === "couch").length <= fixture.couchSeats);
    assert.ok(plan.filter((p) => p === "cat").length <= fixture.maxCat);
  }
});

test("an idler moves between activities over time, and holds one through a stint", () => {
  const fixture = { idle: [{ address: "pane-7", since: 0 }], stints: 24, atLeast: 3 };
  const seen = new Set();
  for (let s = 1; s < fixture.stints; s++) {
    const early = idlePlan(fixture.idle, s * STINT_MS + 10)["pane-7"];
    const late = idlePlan(fixture.idle, (s + 1) * STINT_MS - 10)["pane-7"];
    assert.equal(early, late);
    seen.add(early);
  }
  assert.ok(seen.size >= fixture.atLeast, [...seen].join(","));
});

test("no cat play when the cat is off limits", () => {
  const fixture = { idle: crew(12, 0), stints: 20 };
  for (let s = 1; s < fixture.stints; s++)
    assert.ok(!Object.values(idlePlan(fixture.idle, s * STINT_MS + 5, { cat: false })).includes("cat"));
});

test("the safe and the gear locker take one visitor each, and someone gets to them", () => {
  const fixture = { idle: crew(12, 0), stints: 40, maxEach: 1 };
  const seen = new Set();
  for (let s = 1; s < fixture.stints; s++) {
    const plan = Object.values(idlePlan(fixture.idle, s * STINT_MS + 5));
    for (const p of plan) seen.add(p);
    assert.ok(plan.filter((p) => p === "safe").length <= fixture.maxEach);
    assert.ok(plan.filter((p) => p === "gear").length <= fixture.maxEach);
  }
  assert.ok(seen.has("safe") && seen.has("gear"), [...seen].join(","));
});

test("sitting and napping share the couch's seats; with the cat on it, one seat is left", () => {
  const fixture = { idle: crew(12, 0), stints: 40, seats: [2, 1] };
  for (const couchSeats of fixture.seats) {
    let sat = false;
    for (let s = 1; s < fixture.stints; s++) {
      const plan = Object.values(idlePlan(fixture.idle, s * STINT_MS + 5, { couchSeats }));
      const onCouch = plan.filter((p) => p === "couch" || p === "sofa").length;
      assert.ok(onCouch <= couchSeats, `${onCouch} on a couch of ${couchSeats}`);
      sat ||= plan.includes("sofa");
    }
    assert.ok(sat, "somebody sits on the couch, awake");
  }
});

test("an idler idle since a very old (or garbled) time is planned at once, not by replaying every stint", () => {
  const cases = [
    { name: "since the epoch", since: 0, now: 1_797_000_000_000 },
    { name: "since a time in seconds, not ms", since: 1_797_000_000, now: 1_797_000_000_000 },
  ];
  for (const c of cases) {
    const idle = Array.from({ length: 6 }, (_, k) => ({ address: `a${k}`, since: c.since }));
    const t0 = Date.now();
    const plan = idlePlan(idle, c.now);
    assert.ok(Date.now() - t0 < 200, `${c.name}: took ${Date.now() - t0} ms`);
    assert.equal(Object.keys(plan).length, 6, c.name);
  }
});
