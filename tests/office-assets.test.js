import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { SIZE, ANIM, LIVE } from "../mods/phantom-office/sprites.js";

const MOD = new URL("../mods/phantom-office/", import.meta.url);
const asset = (name, ext) => new URL(`assets/${name}.${ext}`, MOD);

test("art.js points at this mod's assets", () => {
  const art = readFileSync(new URL("art.js", MOD), "utf8");
  assert.ok(art.includes("mods/phantom-office/assets/"));
  assert.ok(!art.includes("mods/office/"));
});

test("every still sprite has a png and every live prop a webp", () => {
  for (const name of Object.keys(SIZE)) {
    const ext = LIVE.includes(name) ? "webp" : "png";
    assert.ok(existsSync(asset(name, ext)), `missing assets/${name}.${ext}`);
  }
});

test("every animation has a webp", () => {
  for (const name of Object.keys(ANIM)) {
    assert.ok(existsSync(asset(name, "webp")), `missing assets/${name}.webp`);
  }
});

// art.js imports gpui-kit (only available inside Herdr), so read the list from its source.
const internsFromSource = () => {
  const art = readFileSync(new URL("art.js", MOD), "utf8");
  const body = art.match(/export const INTERNS = \[([^\]]*)\]/)[1];
  return [...body.matchAll(/"([a-z]+)"/g)].map((m) => m[1]);
};

test("every intern animal has a right- and a left-facing png", () => {
  const interns = internsFromSource();
  assert.equal(interns.length, 49);
  for (const animal of interns) {
    for (const suffix of ["", "-l"]) {
      const name = `i-${animal}${suffix}`;
      assert.ok(existsSync(asset(name, "png")), `missing assets/${name}.png`);
    }
  }
});
