import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = () => JSON.parse(readFileSync(new URL("../themes/phantom.json", import.meta.url), "utf8"));
const HEX = /^#[0-9a-f]{6}$/i;
const SPEC = { background: "#0b0b0b", accent: "#e5161d", done: "#ffd21f", chrome: "#000000" };

test("theme has 16 ansi #rrggbb colors", () => {
  const t = load();
  assert.equal(t.ansi.length, 16);
  for (const c of t.ansi) assert.match(c, HEX);
});

test("theme colors match spec", () => {
  const t = load();
  assert.equal(t.background, SPEC.background);
  assert.equal(t.colors.accent, SPEC.accent);
  assert.equal(t.colors.done, SPEC.done);
  assert.equal(t.colors.chrome, SPEC.chrome);
});

test("every theme value is #rrggbb", () => {
  const t = load();
  for (const k of ["background", "foreground", "selection", "cursor"]) assert.match(t[k], HEX, k);
  for (const [k, v] of Object.entries(t.colors)) assert.match(v, HEX, k);
});
