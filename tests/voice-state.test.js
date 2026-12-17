import { test } from "node:test";
import assert from "node:assert/strict";
import { IDLE, RECORDING, TRANSCRIBING, nextAction, messageFor, reconcile } from "../mods/phantom-status/lib/voice.js";

test("nextAction starts when idle, stops when recording, ignores everything else", () => {
  assert.equal(nextAction(IDLE), "start");
  assert.equal(nextAction(RECORDING), "stop");
  assert.equal(nextAction(TRANSCRIBING), "ignore");
  assert.equal(nextAction("bogus"), "ignore");
  assert.equal(nextAction(undefined), "ignore");
});

test("messageFor maps each script exit code to the text the button shows", () => {
  assert.equal(messageFor(0), null);
  assert.equal(messageFor(1), "Not recording");
  assert.equal(messageFor(2), "No speech heard");
  assert.equal(messageFor(3), "Already recording");
  assert.equal(messageFor(4), "Whisper model missing");
  assert.equal(messageFor(5), "Microphone unavailable: allow Herdr in System Settings > Privacy > Microphone");
  assert.equal(messageFor(6), "Still transcribing");
  assert.equal(messageFor(99), "Voice failed");
  assert.equal(messageFor(null), "Voice failed");
});

test("reconcile trusts what voice.sh reports over a saved state, so a restart never leaves the button stuck", () => {
  assert.equal(reconcile("transcribing", "idle"), IDLE);
  assert.equal(reconcile("recording", "idle"), IDLE);
  assert.equal(reconcile("idle", "recording"), RECORDING);
  assert.equal(reconcile(null, "transcribing"), TRANSCRIBING);
  assert.equal(reconcile("recording", "garbage"), IDLE);
  assert.equal(reconcile(undefined, ""), IDLE);
});
