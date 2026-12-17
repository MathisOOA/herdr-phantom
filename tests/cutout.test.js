import { test } from "node:test";
import assert from "node:assert/strict";
import { cutoutStyle } from "../mods/phantom-kit/lib/cutout.js";

const TITLE = "TARGETS";
const TWO_WORDS = "HEIST REPORT";

test("cutoutStyle is deterministic", () => {
  assert.deepEqual(cutoutStyle(TITLE), cutoutStyle(TITLE));
});

test("cutoutStyle gives one entry per character", () => {
  assert.equal(cutoutStyle(TITLE).length, TITLE.length);
  assert.equal(cutoutStyle(TITLE).map((l) => l.ch).join(""), TITLE);
});

test("spaces stay plain", () => {
  const s = cutoutStyle("A B");
  assert.equal(s[1].ch, " ");
  assert.equal(s[1].bg, null);
});

test("bg never repeats twice in a row among letters", () => {
  const letters = cutoutStyle(TWO_WORDS).filter((l) => l.bg !== null);
  for (let i = 1; i < letters.length; i++) assert.notEqual(letters[i].bg, letters[i - 1].bg, `at ${i}`);
  for (const l of letters) assert.ok(["ink", "paper", "red"].includes(l.bg));
});

test("size within ±15% and dy within ±3", () => {
  for (const l of cutoutStyle(TWO_WORDS)) {
    assert.ok(l.size >= 0.85 && l.size <= 1.15, `size ${l.size}`);
    assert.ok(l.dy >= -3 && l.dy <= 3, `dy ${l.dy}`);
  }
});
