import { test } from "node:test";
import assert from "node:assert/strict";
import { withPending } from "../mods/phantom-office/pending.js";

test("withPending", () => {
  const cases = [
    { name: "blocked on a question", agents: [{ address: "t1", status: "blocked" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["pending"] },
    { name: "blocked on a permission", agents: [{ address: "t1", status: "blocked" }], terminals: [{ address: "t1", labels: {} }], expected: ["blocked"] },
    { name: "a stale label on a working agent", agents: [{ address: "t1", status: "working" }], terminals: [{ address: "t1", labels: { "claude.ask": "1" } }], expected: ["working"] },
    { name: "no terminal record", agents: [{ address: "t1", status: "blocked" }], terminals: [], expected: ["blocked"] },
  ];
  for (const c of cases) assert.deepEqual(withPending(c.agents, c.terminals).map((a) => a.status), c.expected, c.name);
});
