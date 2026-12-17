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

// The heist table's right end: its thief types facing left, in a chair turned round.
test("every thief can type facing left, and every chair is turned round", () => {
  const fixture = {
    cast: ["berry", "biscuit", "jazz", "kuma", "mochi", "plum", "pops", "ribbit"],
    chairs: ["chair-side-pink", "chair-side-sky", "chair-side-mint", "chair-side-butter"],
  };
  for (const who of fixture.cast) assert.ok(existsSync(asset(`p-${who}-type-l`, "webp")), `missing p-${who}-type-l.webp`);
  for (const chair of fixture.chairs) {
    assert.ok(existsSync(asset(`${chair}-l`, "png")), `missing ${chair}-l.png`);
    assert.ok(existsSync(asset(`${chair}-front-l`, "png")), `missing ${chair}-front-l.png`);
  }
});

// The chairs behind the heist table face the room.
test("the front-facing chairs exist, in crimson and black", () => {
  const fixture = { chairs: ["chair-front-crimson", "chair-front-black"] };
  for (const chair of fixture.chairs) assert.ok(existsSync(asset(chair, "png")), `missing ${chair}.png`);
});

test("the calling card's emblem exists", () => {
  const fixture = { emblem: "emblem-mask" };
  assert.ok(existsSync(asset(fixture.emblem, "png")), `missing ${fixture.emblem}.png`);
});

test("the gear locker exists", () => {
  const fixture = { locker: "gear-locker" };
  assert.ok(existsSync(asset(fixture.locker, "png")), `missing ${fixture.locker}.png`);
});

test("the hideout bar exists", () => {
  const fixture = { bar: "bar-counter" };
  assert.ok(existsSync(asset(fixture.bar, "png")), `missing ${fixture.bar}.png`);
});

test("the crew's laptops exist, from behind and side-on", () => {
  const fixture = { names: ["laptop-back-0", "laptop-back-1", "laptop-back-2", "laptop-side", "laptop-side-l"] };
  for (const name of fixture.names) assert.ok(existsSync(asset(name, "png")), `missing ${name}.png`);
});

test("the loot and the safe's inside exist", () => {
  const fixture = { names: ["loot-gold", "loot-coins", "loot-gem", "loot-bag", "safe-inside"] };
  for (const name of fixture.names) assert.ok(existsSync(asset(name, "png")), `missing ${name}.png`);
});

test("the lounge's coffee table exists, bare and with its things on it", () => {
  const fixture = { names: ["coffee-table", "coffee-table-set"] };
  for (const name of fixture.names) assert.ok(existsSync(asset(name, "png")), `missing ${name}.png`);
});

test("the alarm's beacon and its two beams exist", () => {
  const fixture = { names: ["alarm-beacon", "alarm-beacon-lit", "alarm-beam-l", "alarm-beam-r"] };
  for (const name of fixture.names) assert.ok(existsSync(asset(name, "png")), `missing ${name}.png`);
});
