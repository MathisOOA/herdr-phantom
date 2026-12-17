import { test } from "node:test";
import assert from "node:assert/strict";
import { agentCountLabel, ctxLabel, budgetMeter, elapsed, money, planUsage, withPending, alertsFor } from "../mods/phantom-status/lib/chips.js";

test("agentCountLabel", () => {
  assert.equal(agentCountLabel([{ status: "idle" }, { status: "working" }, { status: "idle" }]), "1 working · 2 idle");
  assert.equal(agentCountLabel([{ status: "blocked" }]), "1 blocked");
  assert.equal(agentCountLabel([]), "no agents");
});

test("ctxLabel", () => {
  assert.deepEqual(ctxLabel({ contextTokens: 40000, contextWindow: 200000 }), { text: "20%", ratio: 0.2 });
  assert.deepEqual(ctxLabel(null), { text: "—", ratio: null });
});

test("budgetMeter", () => {
  assert.equal(budgetMeter(30, undefined), null);
  assert.equal(budgetMeter(30, 100), 0.3);
  assert.equal(budgetMeter(300, 100), 1);
});

test("elapsed", () => {
  const start = Date.parse("2026-12-17T10:00:00Z");
  assert.equal(elapsed(start, start + 12 * 60e3), "12m");
  assert.equal(elapsed(start, start + 65 * 60e3), "1h 05m");
  assert.equal(elapsed(start, start + 20e3), "0m");
});

test("money", () => {
  assert.equal(money(1867.4), "$1,867");
  assert.equal(money(17.2), "$17");
  assert.equal(money(0.4), "$0.40");
});

test("singleFlight runs one task at a time and reruns once with the latest args", async () => {
  const { singleFlight } = await import("../mods/phantom-status/lib/chips.js");
  const seen = [];
  let release;
  const run = singleFlight(async (arg) => { seen.push(arg); if (seen.length === 1) await new Promise((r) => (release = r)); });
  const first = run("a");
  run("b"); run("c"); // arrive while "a" is running
  release();
  await first;
  assert.deepEqual(seen, ["a", "c"]);
});

test("planUsage", () => {
  const cases = [
    { name: "five-hour window", now: 1000, json: '{"savedAt":900,"rate_limits":{"five_hour":{"used_percentage":23.5,"resets_at":2000}}}', expected: { text: "24%", ratio: 0.235, window: "5H" } },
    { name: "seven-day window alone", now: 1000, json: '{"rate_limits":{"seven_day":{"used_percentage":91,"resets_at":2000}}}', expected: { text: "91%", ratio: 0.91, window: "7D" } },
    { name: "the fuller window wins", now: 1000, json: '{"rate_limits":{"five_hour":{"used_percentage":30,"resets_at":2000},"seven_day":{"used_percentage":60,"resets_at":5000}}}', expected: { text: "60%", ratio: 0.6, window: "7D" } },
    { name: "full window", now: 1000, json: '{"rate_limits":{"five_hour":{"used_percentage":100,"resets_at":2000}}}', expected: { text: "100%", ratio: 1, window: "5H" } },
    { name: "window already reset", now: 3000, json: '{"rate_limits":{"five_hour":{"used_percentage":80,"resets_at":2000}}}', expected: { text: "0%", ratio: 0, window: "5H" } },
    { name: "no window", now: 1000, json: '{"rate_limits":{}}', expected: { text: "—", ratio: null, window: null } },
    { name: "no file", now: 1000, json: null, expected: { text: "—", ratio: null, window: null } },
    { name: "unreadable file", now: 1000, json: "{oops", expected: { text: "—", ratio: null, window: null } },
  ];
  for (const c of cases) assert.deepEqual(planUsage(c.json, c.now), c.expected, c.name);
});

test("withPending", () => {
  const cases = [
    { name: "blocked on a question", agents: [{ address: "t1", status: "blocked" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["pending"] },
    { name: "blocked on a permission", agents: [{ address: "t1", status: "blocked" }], terminals: [{ address: "t1", labels: {} }], expected: ["blocked"] },
    { name: "a question while herdr still says working", agents: [{ address: "t1", status: "working" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["pending"] },
    { name: "a question while herdr says idle", agents: [{ address: "t1", status: "idle" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["pending"] },
    { name: "a question while herdr says done", agents: [{ address: "t1", status: "done" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["pending"] },
    { name: "the label cleared", agents: [{ address: "t1", status: "idle" }], terminals: [{ address: "t1", labels: { "claude.ask": "" } }], expected: ["idle"] },
    { name: "no terminal record", agents: [{ address: "t1", status: "blocked" }], terminals: [], expected: ["blocked"] },
  ];
  for (const c of cases) assert.deepEqual(withPending(c.agents, c.terminals).map((a) => a.status), c.expected, c.name);
});

test("agentCountLabel counts pending after blocked", () => {
  assert.equal(agentCountLabel([{ status: "pending" }, { status: "blocked" }, { status: "idle" }]), "1 blocked · 1 pending · 1 idle");
});

test("alertsFor", () => {
  const cases = [
    { name: "a new permission", prev: { t1: "working" }, next: [{ address: "t1", status: "blocked" }], expected: [{ address: "t1", sound: "permission" }] },
    { name: "a new question", prev: { t1: "working" }, next: [{ address: "t1", status: "pending" }], expected: [{ address: "t1", sound: "question" }] },
    { name: "still blocked", prev: { t1: "blocked" }, next: [{ address: "t1", status: "blocked" }], expected: [] },
    { name: "a permission becoming a question", prev: { t1: "blocked" }, next: [{ address: "t1", status: "pending" }], expected: [{ address: "t1", sound: "question" }] },
    { name: "a new agent already asking", prev: {}, next: [{ address: "t2", status: "pending" }], expected: [{ address: "t2", sound: "question" }] },
    { name: "first look: no previous statuses", prev: null, next: [{ address: "t1", status: "blocked" }], expected: [] },
    { name: "done is herdr's", prev: { t1: "working" }, next: [{ address: "t1", status: "done" }], expected: [] },
  ];
  for (const c of cases) assert.deepEqual(alertsFor(c.prev, c.next), c.expected, c.name);
});
