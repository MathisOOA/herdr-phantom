import { test } from "node:test";
import assert from "node:assert/strict";
import { withAsking } from "../mods/phantom-side/lib/asking.js";

// In the Agents list, an agent waiting on your answer (claude.ask label) is Pending whatever
// herdr says: blocked on AskUserQuestion, or done/idle after a turn that ended on a question.
test("withAsking", () => {
  const cases = [
    { name: "blocked on a question", status: "blocked", labels: { "claude.ask": "1" }, expected: "pending" },
    { name: "a turn that ended on a question (herdr says done)", status: "done", labels: { "claude.ask": "1" }, expected: "pending" },
    { name: "herdr says idle", status: "idle", labels: { "claude.ask": "1" }, expected: "pending" },
    { name: "herdr says working", status: "working", labels: { "claude.ask": "1" }, expected: "pending" },
    { name: "blocked on a permission", status: "blocked", labels: {}, expected: "blocked" },
    { name: "the label cleared", status: "done", labels: { "claude.ask": "" }, expected: "done" },
  ];
  for (const c of cases) {
    const [a] = withAsking([{ address: "t1", status: c.status, name: "x" }], [{ address: "t1", labels: c.labels }]);
    assert.equal(a.status, c.expected, c.name);
    assert.equal(a.name, "x", `${c.name}: keeps the rest`);
  }
});
