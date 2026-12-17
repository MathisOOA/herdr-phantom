import { test } from "node:test";
import assert from "node:assert/strict";
import { agentCountLabel, ctxLabel, budgetMeter, elapsed, money, withPending } from "../mods/phantom-status/lib/chips.js";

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

test("withPending", () => {
  const cases = [
    { name: "blocked on a question", agents: [{ address: "t1", status: "blocked" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["pending"] },
    { name: "blocked on a permission", agents: [{ address: "t1", status: "blocked" }], terminals: [{ address: "t1", labels: {} }], expected: ["blocked"] },
    { name: "a stale label on a working agent", agents: [{ address: "t1", status: "working" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["working"] },
    { name: "no terminal record", agents: [{ address: "t1", status: "blocked" }], terminals: [], expected: ["blocked"] },
  ];
  for (const c of cases) assert.deepEqual(withPending(c.agents, c.terminals).map((a) => a.status), c.expected, c.name);
});

test("agentCountLabel counts pending after blocked", () => {
  assert.equal(agentCountLabel([{ status: "pending" }, { status: "blocked" }, { status: "idle" }]), "1 blocked · 1 pending · 1 idle");
});
