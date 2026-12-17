import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { plateRect, WHITEBOARD_W, gatherPick, BOARD_CHAT } from "../mods/phantom-office/lib/board.js";

const src = (p) => readFileSync(new URL(`../mods/${p}`, import.meta.url), "utf8");

test("plate sits right of the heist board, clear of it", () => {
  const r = plateRect({ zoneX: 600, W: 1500, dots: 5 });
  assert.ok(r.x >= 600 + WHITEBOARD_W + 8, "after the whiteboard");
  assert.ok(r.x + r.w <= 1500 - 8);
});

test("plate width follows the dot count, capped at 8 dots", () => {
  assert.ok(plateRect({ zoneX: 0, W: 2000, dots: 8 }).w > plateRect({ zoneX: 0, W: 2000, dots: 2 }).w);
  assert.equal(plateRect({ zoneX: 0, W: 2000, dots: 20 }).w, plateRect({ zoneX: 0, W: 2000, dots: 8 }).w);
});

test("plate is skipped when it would not fit the strip", () => {
  assert.equal(plateRect({ zoneX: 1400, W: 1500, dots: 8 }), null);
});

test("gatherPick needs two idle agents, takes at most three, none in a party", () => {
  assert.deepEqual(gatherPick(["a"], false), []);
  assert.deepEqual(gatherPick(["a", "b", "c", "d"], false), ["a", "b", "c"]);
  assert.deepEqual(gatherPick(["a", "b"], true), []);
});

test("there are chat lines for the board", () => assert.ok(BOARD_CHAT.length >= 3));

test("office draws the plate, gathers on a timer, reserves wall space", () => {
  const s = src("phantom-office/main.js");
  assert.match(s, /plateRect\(/);
  assert.match(s, /gatherPick\(/);
  assert.match(s, /cx\.timer\.every\(45000/);
  assert.match(s, /spot: "board"/);
});

test("board plate shows titles only on hover and has no other handlers", () => {
  const b = src("phantom-office/board.js");
  assert.match(b, /on_hover/);
  assert.equal(/on_click/.test(b), false);
});
