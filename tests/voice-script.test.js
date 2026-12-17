import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, chmodSync, rmSync, statSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = new URL("../mods/phantom-status/bin/voice.sh", import.meta.url).pathname;
const dirs = [];

// Fake executables stand in for ffmpeg / whisper-cli / pbcopy / pbpaste at the process boundary.
function setup(transcript = " Bonjour") {
  const t = mkdtempSync(join(tmpdir(), "voice-test-"));
  dirs.push(t);
  const bin = (name, body) => { writeFileSync(join(t, name), `#!/bin/sh\n${body}\n`); chmodSync(join(t, name), 0o755); };
  writeFileSync(join(t, "ffmpeg"), `#!/usr/bin/env node
const fs = require("fs");
fs.writeFileSync("${t}/args.txt", process.argv.slice(2).join(" ") + "\\n");
if (process.env.FAKE_FFMPEG_FAIL) process.exit(1);
const wav = process.argv[process.argv.length - 1];
fs.writeFileSync(wav, "RIFFfake");
process.on("SIGINT", () => { fs.writeFileSync("${t}/finalized.txt", "yes"); process.exit(0); });
setInterval(() => {}, 1000);
`);
  chmodSync(join(t, "ffmpeg"), 0o755);
  bin("whisper", `echo "$@" > "${t}/whisper-args.txt"
echo "whisper noise" >&2
printf '%s' "$FAKE_TRANSCRIPT"`);
  bin("pbcopy", `echo "\${LC_ALL:-unset}" > "${t}/locale-copy.txt"
cat > "${t}/clipboard.txt"`);
  bin("pbpaste", `echo "\${LC_ALL:-unset}" > "${t}/locale-paste.txt"
cat "${t}/clipboard.txt" 2>/dev/null`);
  writeFileSync(join(t, "model.bin"), "x");
  writeFileSync(join(t, "clipboard.txt"), "old clipboard");
  const env = {
    PATH: process.env.PATH,
    VOICE_HOME: join(t, "home"), VOICE_MODEL: join(t, "model.bin"),
    FFMPEG: join(t, "ffmpeg"), WHISPER: join(t, "whisper"), PBCOPY: join(t, "pbcopy"), PBPASTE: join(t, "pbpaste"),
    FAKE_TRANSCRIPT: transcript,
  };
  const run = (cmd, extra = {}) => {
    const r = spawnSync("sh", [SCRIPT, cmd], { env: { ...env, ...extra }, encoding: "utf8", timeout: 20000 });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  const read = (f) => readFileSync(join(t, f), "utf8");
  return { t, run, read, home: env.VOICE_HOME };
}

afterEach(() => {
  for (const d of dirs.splice(0)) {
    try { process.kill(Number(readFileSync(join(d, "home", "rec.pid"), "utf8")), "SIGKILL"); } catch {}
    rmSync(d, { recursive: true, force: true });
  }
});

test("start launches the recorder with a 120 s limit and status says recording", () => {
  const s = setup();
  assert.equal(s.run("status").out.trim(), "idle");
  assert.equal(s.run("start").code, 0);
  const args = s.read("args.txt");
  assert.match(args, /-t 120/);
  assert.match(args, /-f avfoundation/);
  assert.match(args, /-i :0/);
  assert.equal(s.run("status").out.trim(), "recording");
});

test("start twice exits 3", () => {
  const s = setup();
  assert.equal(s.run("start").code, 0);
  assert.equal(s.run("start").code, 3);
});

test("stop prints the transcript, deletes the wav and pid, and leaves the clipboard holding it", () => {
  const s = setup(" Bonjour");
  s.run("start");
  const r = s.run("stop");
  assert.equal(r.code, 0);
  assert.equal(r.out.trim(), "Bonjour");
  assert.ok(!existsSync(join(s.home, "rec.wav")));
  assert.ok(!existsSync(join(s.home, "rec.pid")));
  assert.equal(s.read("clipboard.txt"), "Bonjour");
  assert.equal(readFileSync(join(s.home, "clip.prev"), "utf8"), "old clipboard");
  assert.match(s.read("whisper-args.txt"), /-l auto -nt -np/);
});

test("restore puts the previous clipboard back", () => {
  const s = setup("Salut");
  s.run("start");
  s.run("stop");
  assert.equal(s.run("restore").code, 0);
  assert.equal(s.read("clipboard.txt"), "old clipboard");
  assert.ok(!existsSync(join(s.home, "clip.prev")));
});

test("stop without a recording exits 1", () => {
  assert.equal(setup().run("stop").code, 1);
});

test("a blank-audio transcript exits 2 and leaves the clipboard alone", () => {
  const s = setup(" [BLANK_AUDIO]\n");
  s.run("start");
  assert.equal(s.run("stop").code, 2);
  assert.equal(s.read("clipboard.txt"), "old clipboard");
  assert.ok(!existsSync(join(s.home, "rec.wav")));
});

test("a whitespace-only transcript exits 2", () => {
  const s = setup("  \n ");
  s.run("start");
  assert.equal(s.run("stop").code, 2);
});

test("a multi-line transcript is joined on one line", () => {
  const s = setup(" Premiere ligne.\n Deuxieme ligne.\n");
  s.run("start");
  assert.equal(s.run("stop").out.trim(), "Premiere ligne. Deuxieme ligne.");
});

test("a dead recorder with its wav still present is transcribed by stop", () => {
  const s = setup("Apres la limite");
  s.run("start");
  process.kill(Number(readFileSync(join(s.home, "rec.pid"), "utf8")), "SIGKILL");
  const r = s.run("stop");
  assert.equal(r.code, 0);
  assert.equal(r.out.trim(), "Apres la limite");
});

test("start recovers from a stale pid with no wav", () => {
  const s = setup();
  s.run("start");
  process.kill(Number(readFileSync(join(s.home, "rec.pid"), "utf8")), "SIGKILL");
  rmSync(join(s.home, "rec.wav"), { force: true });
  assert.equal(s.run("start").code, 0);
  assert.equal(s.run("status").out.trim(), "recording");
});

test("a missing model exits 4 and names the model path on stderr", () => {
  const s = setup();
  const r = s.run("start", { VOICE_MODEL: join(s.t, "nope.bin") });
  assert.equal(r.code, 4);
  assert.match(r.err, /nope\.bin/);
});

test("a recorder that dies at once exits 5 and status stays idle", () => {
  const s = setup();
  assert.equal(s.run("start", { FAKE_FFMPEG_FAIL: "1" }).code, 5);
  assert.equal(s.run("status").out.trim(), "idle");
});

test("start and stop exit 6 while another stop is transcribing, and the lock is released afterwards", () => {
  const s = setup("Salut");
  s.run("start");
  mkdirSync(join(s.home, "stop.lock"));
  assert.equal(s.run("stop").code, 6);
  assert.equal(s.run("start").code, 6);
  assert.equal(s.run("status").out.trim(), "transcribing");
  rmSync(join(s.home, "stop.lock"), { recursive: true });
  assert.equal(s.run("stop").code, 0);
  assert.ok(!existsSync(join(s.home, "stop.lock")));
  assert.equal(s.run("start").code, 0);
});

test("pbcopy and pbpaste run with a UTF-8 locale even when the caller has none, so accents survive", () => {
  const s = setup(" hâte é à ç");
  s.run("start");
  assert.equal(s.run("stop").out.trim(), "hâte é à ç");
  assert.match(s.read("locale-copy.txt"), /UTF-8/);
  assert.match(s.read("locale-paste.txt"), /UTF-8/);
  s.run("restore");
});

test("stop interrupts the recorder with SIGINT so it can finish the file, and does not wait the full timeout", () => {
  const s = setup("Salut");
  s.run("start");
  const t0 = Date.now();
  assert.equal(s.run("stop").code, 0);
  assert.ok(existsSync(join(s.t, "finalized.txt")), "recorder never received SIGINT");
  assert.ok(Date.now() - t0 < 4000, "stop waited for the kill timeout");
});

test("status says transcribing while a stop holds the lock", () => {
  const s = setup();
  mkdirSync(join(s.home, "stop.lock"), { recursive: true });
  assert.equal(s.run("status").out.trim(), "transcribing");
});

test("a lock whose owner is dead is cleared", () => {
  const s = setup();
  mkdirSync(join(s.home, "stop.lock"), { recursive: true });
  writeFileSync(join(s.home, "stop.lock", "pid"), "999999");
  assert.equal(s.run("start").code, 0);
});

test("an old lock with no owner is cleared", () => {
  const s = setup();
  const lock = join(s.home, "stop.lock");
  mkdirSync(lock, { recursive: true });
  const old = new Date(Date.now() - 10 * 60 * 1000);
  utimesSync(lock, old, old);
  assert.equal(s.run("start").code, 0);
});

test("a stale clip.prev from an earlier dictation is dropped, and the saved clipboard is private", () => {
  const s = setup("Salut");
  mkdirSync(s.home, { recursive: true });
  writeFileSync(join(s.home, "clip.prev"), "ancient secret");
  s.run("start");
  s.run("stop");
  assert.equal(readFileSync(join(s.home, "clip.prev"), "utf8"), "old clipboard");
  assert.equal(statSync(join(s.home, "clip.prev")).mode & 0o077, 0);
});
