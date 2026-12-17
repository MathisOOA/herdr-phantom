import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Herdr rule: never keep a `cx` and use it later; every callback gets its own. The mic button once did
// (`this.cx = cx` in render, `this.cx.spawn` in the click) and the click silently did nothing.
// Herdr's runtime is not available here, so this pins the wiring in the source.
const main = readFileSync(new URL("../mods/phantom-status/main.js", import.meta.url), "utf8");

test("the status bar never stores a cx on the view", () => {
  assert.ok(!/this\.cx\b/.test(main), "found `this.cx`");
});

test("the mic button hands the click's own cx to voiceClick", () => {
  assert.match(main, /voiceClick\(cx\)\s*\{/);
  assert.match(main, /on_click\(\(_?e\w*, cx\) => this\.voiceClick\(cx\)\)|square\("st-voice",[^\n]*\(_?e\w*, cx\) => this\.voiceClick\(cx\)/);
});

test("the status bar reconciles the saved voice state with voice.sh status when it starts", () => {
  assert.match(main, /reconcile\(/);
  assert.match(main, /\["status"\]|, "status"/);
});
