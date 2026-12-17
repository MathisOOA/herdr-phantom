import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isComplete } from "../mods/phantom-tasks/lib/tasks.js";

const src = (p) => readFileSync(new URL(`../mods/${p}`, import.meta.url), "utf8");

test("isComplete rejects non-array and capped (50) lists", () => {
  assert.equal(isComplete([]), true, "an empty successful refresh is published so the plate clears");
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

const office = () => process.env.OFFICE_MAIN_SRC ? readFileSync(process.env.OFFICE_MAIN_SRC, "utf8") : src("phantom-office/main.js");

test("office wires calling cards: events module, own cx timers, no setTimeout", () => {
  const s = office();
  assert.match(s, /from "\.\/lib\/events\.js"/);
  assert.match(s, /from "\.\/cards\.js"/);
  assert.match(s, /cardsFor\(prevSeen, this\.seen, this\.started\)/, "cards only react once started");
  assert.match(s, /cx\.timer\.after\(CARD_MS/);
  assert.equal(s.includes("setTimeout"), false);
  assert.equal(/this\.cx\b/.test(s), false, "never keeps a cx");
});

test("office sounds go through the throttle and honour phantom.sounds", () => {
  const s = office();
  assert.match(s, /soundFor\(cards, this\.lastSound, now\)/);
  assert.match(s, /settings\(\)\?\.phantom\?\.sounds !== false/);
});

test("office announces stolen tasks from a baseline, not the first list", () => {
  const s = office();
  assert.match(s, /this\.targetsSeen !== undefined/);
  assert.match(s, /stolen\(this\.targetsSeen, list\)/);
});

test("card layer is drawn last and carries no click handlers", () => {
  const s = office();
  assert.ok(s.indexOf("...cardLayer(this.cards, W)") > s.indexOf("...(list.length ? [] : [this.sign(W, g)])"));
  const c = src("phantom-office/cards.js");
  assert.equal(/on_click|on_mouse|\.id\(/.test(c), false);
});

test("office fires All-Out through the pure rule and clears it with its own timer", () => {
  const s = office();
  assert.match(s, /allOut\(prevSeen, this\.seen, this\.armed, this\.started\)/);
  assert.match(s, /this\.armed = [a-z.]*armed/);
  assert.match(s, /cx\.timer\.after\(ALLOUT_MS/);
  assert.match(s, /this\.allout \? allOutLayer\(/);
});

test("all-out layer has no click handlers", () => {
  assert.equal(/on_click|on_mouse|\.id\(/.test(src("phantom-office/allout.js")), false);
});

test("status bar chips and buttons are drawn slanted, through shared wedge helpers", () => {
  const s = src("phantom-status/main.js");
  assert.match(s, /const wedge = /);
  assert.match(s, /const chip = \(id, \.\.\.kids\) => slanted\(/);
  assert.match(s, /const square = \(id, glyph, onClick, bg = t\.accent, fg = t\.accent_foreground\) =>\s+slanted\(/);
});

test("status bar keeps the voice click passing its own cx", () => {
  const s = src("phantom-status/main.js");
  assert.match(s, /\(_e, cx\) => this\.voiceClick\(cx\)/);
});

test("review fixes: seen is pruned, targets re-baseline per launch, gather skips nappers, board stands", () => {
  const s = office();
  assert.match(s, /for \(const k of Object\.keys\(this\.seen\)\) if \(!live\.has\(k\)\) delete this\.seen\[k\]/);
  assert.match(s, /shared\("phantom\.targets\.launch"\)/);
  assert.match(s, /list\.length > 0/);
  assert.match(s, /this\.idleNow = \[\.\.\.chatters, \.\.\.barflies\]\.map/);
  assert.match(s, /at\.spot === "pizza" \|\| at\.spot === "board"/);
  assert.match(src("phantom-tasks/main.js"), /setShared\("phantom\.targets\.launch", this\.launch\)/);
});
