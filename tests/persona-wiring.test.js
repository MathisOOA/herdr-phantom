import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isComplete } from "../mods/phantom-tasks/lib/tasks.js";

const src = (p) => readFileSync(new URL(`../mods/${p}`, import.meta.url), "utf8");

test("isComplete rejects empty, non-array and capped (50) lists", () => {
  assert.equal(isComplete([]), false);
  assert.equal(isComplete(null), false);
  assert.equal(isComplete(new Array(50).fill(1)), false);
  assert.equal(isComplete(new Array(49).fill(1)), true);
});

test("phantom-tasks publishes phantom.targets only on a successful, complete refresh", () => {
  const s = src("phantom-tasks/main.js");
  const at = s.indexOf('setShared("phantom.targets"');
  assert.ok(at > 0, "publishes phantom.targets");
  const elseAt = s.indexOf("} else {", s.indexOf("if (r.error)"));
  assert.ok(at > elseAt, "inside the success branch");
  assert.match(s.slice(Math.max(0, at - 80), at), /isComplete\(/);
});

test("published targets carry no url, token or notes", () => {
  const s = src("phantom-tasks/main.js");
  const at = s.indexOf('setShared("phantom.targets"');
  const call = s.slice(at, s.indexOf(";", at));
  for (const bad of ["url", "token", "notes"]) assert.equal(call.includes(bad), false, bad);
});
