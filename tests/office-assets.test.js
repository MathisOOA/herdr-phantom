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
