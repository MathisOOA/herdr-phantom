import test from "node:test";
import assert from "node:assert/strict";
import { cardsFor, allOut, soundFor, trimCards, MAX_CARDS, SOUND_GAP_MS } from "../mods/phantom-office/lib/events.js";

const a = (status, name = "Ace", title = "job") => ({ status, name, title });

test("a working agent turning done yields a done card", () => {
  const prev = { x: a("working") }, next = { x: a("done") };
  assert.deepEqual(cardsFor(prev, next, true), [{ kind: "done", address: "x", name: "Ace", title: "job" }]);
});

test("working to blocked yields a blocked card", () => {
  const cards = cardsFor({ x: a("working") }, { x: a("blocked") }, true);
  assert.equal(cards[0].kind, "blocked");
});

test("nothing fires before the first snapshot is done", () => {
  assert.deepEqual(cardsFor({ x: a("working") }, { x: a("done") }, false), []);
});

test("an agent not seen before produces no card", () => {
  assert.deepEqual(cardsFor({}, { x: a("blocked") }, true), []);
});

test("a status that did not change produces no card", () => {
  assert.deepEqual(cardsFor({ x: a("done") }, { x: a("done") }, true), []);
});

test("all-out fires when the last agent finishes and re-arms later", () => {
  const prev = { x: a("done"), y: a("working") }, next = { x: a("done"), y: a("done") };
  assert.deepEqual(allOut(prev, next, true, true), { fire: true, armed: false });
  assert.deepEqual(allOut(next, { x: a("done"), y: a("working") }, false, true), { fire: false, armed: true });
});

test("all-out needs at least two agents", () => {
  assert.equal(allOut({ x: a("working") }, { x: a("done") }, true, true).fire, false);
});

test("all-out does not fire when everyone was already done", () => {
  const s = { x: a("done"), y: a("done") };
  assert.equal(allOut(s, s, true, true).fire, false);
});

test("all-out does not fire before the first snapshot", () => {
  const r = allOut({ x: a("working"), y: a("working") }, { x: a("done"), y: a("done") }, true, false);
  assert.equal(r.fire, false);
});

test("blocked sound beats done sound", () => {
  assert.equal(soundFor([{ kind: "done" }, { kind: "blocked" }], 0, 10000).sound, "blocked");
});

test("sounds are throttled to one per gap", () => {
  const cards = [{ kind: "done" }];
  assert.equal(soundFor(cards, 1000, 1000 + SOUND_GAP_MS - 1).sound, null);
  assert.deepEqual(soundFor(cards, 1000, 1000 + SOUND_GAP_MS), { sound: "done", lastAt: 1000 + SOUND_GAP_MS });
});

test("no cards, no sound", () => {
  assert.equal(soundFor([], 0, 99999).sound, null);
});

test("trimCards keeps the most recent few", () => {
  const cards = [1, 2, 3, 4, 5].map((n) => ({ n }));
  assert.deepEqual(trimCards(cards).map((c) => c.n), [3, 4, 5]);
  assert.equal(MAX_CARDS, 3);
});

test("all-out does not fire when done agents merely appear", () => {
  const prev = { x: a("done"), y: a("done") };
  const next = { ...prev, z: a("done") };
  assert.equal(allOut(prev, next, true, true).fire, false);
});
