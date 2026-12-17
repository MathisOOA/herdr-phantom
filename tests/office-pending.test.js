import { test } from "node:test";
import assert from "node:assert/strict";
import { withPending, boardKey } from "../mods/phantom-office/pending.js";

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

// The heist board redraws when this key changes: a question's label can land after the status.
test("boardKey", () => {
  const blocked = [{ address: "t1", status: "blocked" }, { address: "t2", status: "working" }];
  const cases = [
    { name: "the label lands after the status", before: [blocked, []], after: [blocked, [{ address: "t1", labels: { "claude.ask": "1" } }]], changed: true },
    { name: "nothing changed", before: [blocked, []], after: [blocked, []], changed: false },
    { name: "another terminal's label", before: [blocked, []], after: [blocked, [{ address: "t9", labels: { "claude.ask": "1" } }]], changed: false },
    { name: "the same agents in another order", before: [blocked, []], after: [[...blocked].reverse(), []], changed: false },
  ];
  for (const c of cases) assert.equal(boardKey(...c.before) !== boardKey(...c.after), c.changed, c.name);
});

test("the heist board always shows the status rows, NEED INTEL and LAYING LOW included, even at 0", async () => {
  const { readFileSync } = await import("node:fs");
  const s = readFileSync(new URL("../mods/phantom-office/main.js", import.meta.url), "utf8");
  const cases = [
    { label: "ON THE JOB" }, { label: "STOLEN" }, { label: "CORNERED" }, { label: "NEED INTEL" }, { label: "LAYING LOW" },
  ];
  for (const c of cases) {
    const row = s.split("\n").find((l) => l.includes(`"${c.label}"`) && l.trim().startsWith("["));
    assert.ok(row, c.label);
    const items = row.trim().replace(/\],?$/, "").split(/,(?![^(]*\))/).length;
    assert.equal(items, 3, `${c.label} has no show-only-if flag`);
  }
});

test("idle agents are all LAYING LOW: no ASLEEP row on the heist board", async () => {
  const { readFileSync } = await import("node:fs");
  const s = readFileSync(new URL("../mods/phantom-office/main.js", import.meta.url), "utf8");
  const cases = [
    { name: "no ASLEEP row", pattern: /"ASLEEP"/, expected: false },
    { name: "LAYING LOW counts every idle agent", pattern: /"LAYING LOW", count\("idle"\)\]/, expected: true },
  ];
  for (const c of cases) assert.equal(c.pattern.test(s), c.expected, c.name);
});
