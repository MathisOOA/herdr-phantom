import { test } from "node:test";
import assert from "node:assert/strict";
import { bucketFor, filterTasks, counts, groupForDisplay, isOverdue, DEFAULT_BUCKET_MAP } from "../mods/phantom-tasks/lib/tasks.js";

const task = (id, bucket, due = null) => ({ id, title: id, url: `u/${id}`, due, estimateMinutes: null, priority: null, bucket, source: "asana" });
const SIX = [
  task("a", "in_progress", "2026-12-20"),
  task("b", "in_progress", "2026-12-15"),
  task("c", "to_start", null),
  task("d", "blocked", "2026-12-18"),
  task("e", "review", "2026-12-19"),
  task("f", "other", null),
];

test("bucketFor maps section names case-insensitively", () => {
  const cases = [
    ["In Progress", "in_progress"],
    ["À faire / To do", "to_start"],
    ["To start", "to_start"],
    ["Blocked 🚧", "blocked"],
    ["Code review", "review"],
    ["Backlog", "other"],
    [null, "other"],
  ];
  for (const [name, expected] of cases) assert.equal(bucketFor(name, DEFAULT_BUCKET_MAP), expected, String(name));
});

test("bucketFor uses a custom map first-match in key order", () => {
  assert.equal(bucketFor("En cours", { "en cours": "in_progress" }), "in_progress");
});

test("counts", () => {
  assert.deepEqual(counts(SIX), { active: 3, blocked: 1, review: 1, all: 6 });
});

test("filterTasks active is in_progress + to_start", () => {
  assert.deepEqual(filterTasks(SIX, "active").map((t) => t.id).sort(), ["a", "b", "c"]);
  assert.deepEqual(filterTasks(SIX, "blocked").map((t) => t.id), ["d"]);
  assert.equal(filterTasks(SIX, "all").length, 6);
});

test("groupForDisplay orders buckets, sorts by due with nulls last, drops empty", () => {
  const g = groupForDisplay([task("x", "to_start", null), task("y", "to_start", "2026-12-01"), task("a", "in_progress", "2026-12-20")]);
  assert.deepEqual(g.map((x) => x.label), ["IN PROGRESS", "TO START"]);
  assert.deepEqual(g[1].tasks.map((t) => t.id), ["y", "x"]);
});

test("isOverdue", () => {
  assert.equal(isOverdue(task("o", "to_start", "2026-12-16"), "2026-12-17"), true);
  assert.equal(isOverdue(task("o", "to_start", "2026-12-17"), "2026-12-17"), false);
  assert.equal(isOverdue(task("o", "to_start", null), "2026-12-17"), false);
});

test("panelView shows an error card, not an empty list, when a fetch fails with nothing cached", async () => {
  const { panelView } = await import("../mods/phantom-tasks/lib/tasks.js");
  assert.equal(panelView({ state: "ready", error: { error: "auth" }, hasCache: false }), "error");
  assert.equal(panelView({ state: "ready", error: { error: "offline" }, hasCache: false }), "error");
  assert.equal(panelView({ state: "ready", error: { error: "offline" }, hasCache: true }), "list");
  assert.equal(panelView({ state: "ready", error: null, hasCache: false }), "list");
  assert.equal(panelView({ state: "setup", error: null, hasCache: true }), "setup");
  assert.equal(panelView({ state: "loading", error: null, hasCache: false }), "loading");
  assert.equal(panelView({ state: "loading", error: null, hasCache: true }), "list");
});
