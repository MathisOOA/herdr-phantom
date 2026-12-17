import test from "node:test";
import assert from "node:assert/strict";
import { dotTone, plateDots, stolen, complete } from "../mods/phantom-office/lib/targets.js";

const TODAY = "2026-12-17";
const t = (o = {}) => ({ id: "1", title: "T", due: "2026-12-20", bucket: "to_start", priority: null, ...o });

test("overdue is red", () => assert.equal(dotTone(t({ due: "2026-12-16" }), TODAY), "red"));
test("high priority is red, any case", () => {
  assert.equal(dotTone(t({ priority: "High" }), TODAY), "red");
  assert.equal(dotTone(t({ priority: "URGENT" }), TODAY), "red");
  assert.equal(dotTone(t({ priority: "haute" }), TODAY), "red");
});
test("bucket other is grey", () => assert.equal(dotTone(t({ bucket: "other" }), TODAY), "grey"));
test("no due date is grey", () => assert.equal(dotTone(t({ due: null }), TODAY), "grey"));
test("due in 7 days is white, in 8 days grey", () => {
  assert.equal(dotTone(t({ due: "2026-12-24" }), TODAY), "white");
  assert.equal(dotTone(t({ due: "2026-12-25" }), TODAY), "grey");
});
test("due in 8 days but in progress is white", () => {
  assert.equal(dotTone(t({ due: "2026-12-25", bucket: "in_progress" }), TODAY), "white");
});
test("plain to-do is white", () => assert.equal(dotTone(t(), TODAY), "white"));

test("plateDots sorts red, white, grey and caps", () => {
  const list = [t({ due: null }), t({}), t({ due: "2026-12-01" }), t({}), t({ due: null })];
  assert.deepEqual(plateDots(list, TODAY, 4), { tones: ["red", "white", "white", "grey"], total: 5 });
});

test("stolen: null prev, removed, and moved section", () => {
  const a = t({ id: "a" }), b = t({ id: "b" });
  assert.deepEqual(stolen(null, [a]), []);
  assert.deepEqual(stolen([a, b], [a]), [{ id: "b", title: "T" }]);
  assert.deepEqual(stolen([a], [{ ...a, bucket: "review" }]), []);
});

test("complete rejects empty, non-array and capped lists", () => {
  assert.equal(complete([]), false);
  assert.equal(complete(null), false);
  assert.equal(complete(new Array(50).fill(1)), false);
  assert.equal(complete(new Array(49).fill(1)), true);
});
