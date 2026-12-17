import { test } from "node:test";
import assert from "node:assert/strict";
import { CREW, assignThieves, spritePath, deskSlots, tally } from "../mods/phantom-office/lib/crew.js";

test("the crew is four original thieves", () => {
  assert.deepEqual(CREW, ["ace", "brute", "wren", "bolt"]);
});

test("assignThieves keeps saved thieves and gives new agents the least-used one", () => {
  assert.deepEqual(assignThieves(["t1", "t2"], { t1: "wren" }), { t1: "wren", t2: "ace" });
});

test("assignThieves drops agents that are gone", () => {
  assert.deepEqual(assignThieves(["t2"], { t1: "ace", t2: "brute" }), { t2: "brute" });
});

test("a fifth agent gets the least-used thief, ties in crew order", () => {
  const four = { a: "ace", b: "brute", c: "wren", d: "bolt" };
  assert.equal(assignThieves(["a", "b", "c", "d", "e"], four).e, "ace");
  const withSecondAce = { ...four, e: "ace" };
  assert.equal(assignThieves(["a", "b", "c", "d", "e", "f"], withSecondAce).f, "brute");
});

test("spritePath prefers a png override, else svg; null status is idle", () => {
  const has = (p) => p === "mods/phantom-office/sprites/ace/working.png";
  assert.equal(spritePath("ace", "working", has), "mods/phantom-office/sprites/ace/working.png");
  assert.equal(spritePath("ace", "blocked", has), "mods/phantom-office/sprites/ace/blocked.svg");
  assert.equal(spritePath("wren", null, () => false), "mods/phantom-office/sprites/wren/idle.svg");
  assert.equal(spritePath("wren", "weird", () => false), "mods/phantom-office/sprites/wren/idle.svg");
});

test("deskSlots shows at least four desks", () => {
  assert.equal(deskSlots(0), 4);
  assert.equal(deskSlots(6), 6);
});

test("tally counts statuses", () => {
  assert.deepEqual(tally([{ status: "working" }, { status: "blocked" }, { status: "working" }, { status: "idle" }]), { working: 2, blocked: 1, done: 0, idle: 1 });
});
