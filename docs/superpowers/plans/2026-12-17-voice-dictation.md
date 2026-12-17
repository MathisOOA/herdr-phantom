# Voice dictation button — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A mic button in the Phantom status bar: click to record, click again to transcribe locally with Whisper and paste the text into the focused terminal.

**Architecture:** `mods/phantom-status/bin/voice.sh` does record / stop+transcribe / restore-clipboard and is tested by running it with fake `ffmpeg`/`whisper-cli`/`pbcopy`/`pbpaste` at the process boundary. A pure `lib/voice.js` holds the button's state machine and the mapping from script exit codes to messages. `main.js` renders the button and wires clicks to `exec` and `run("terminal.paste")`.

**Tech Stack:** POSIX sh, Node 20 `node --test`, Herdr mod (`exec`, `run`, `shared`), ffmpeg (avfoundation), whisper-cpp.

**Spec:** `docs/superpowers/specs/2026-12-17-voice-dictation-design.md`

## Global Constraints

- Offline: no network call at runtime. Whisper binary `whisper-cli` (`/opt/homebrew/bin`), model `~/.config/herdr-app/data/phantom-voice/ggml-small.bin` (already installed), flags `-l auto -nt -np`, transcript read from **stdout only** (stderr discarded).
- Recorder: `ffmpeg -f avfoundation -i ":0" -ar 16000 -ac 1 -t 120 <wav>` (device `:0` is "Micro MacBook Air"; overridable by `VOICE_MIC`). Stop with SIGINT so the wav header is finalized.
- State directory: `${VOICE_HOME:-$HOME/.config/herdr-app/data/phantom-voice}`: `rec.pid`, `rec.wav`, `clip.prev`. Audio is deleted after transcription.
- No Enter is sent: text is pasted only. No audio or transcript in the repo. Never push.
- Script exit codes: 0 ok · 1 not recording · 2 no speech · 3 already recording · 4 model missing · 5 recorder failed to start.
- UI strings in English like the rest of the status bar. Do not touch other mods or the strip.

## Review Focus

1. Double click while transcribing (a second `stop` or `start` during Whisper): must not start a second recording or lose the first transcript.
2. Stale state: pid file whose process is dead, with or without a wav (e.g. the 120 s limit ended it): `start` recovers; `stop` still transcribes the existing wav.
3. Whisper returns only noise tokens (`[BLANK_AUDIO]`, `(silence)`, whitespace): treated as no speech (exit 2), nothing pasted.
4. Nothing focused to paste into, or paste fails: clipboard is still restored and an error is shown.
5. Microphone permission denied: the recorder exits at once; `start` reports exit 5 instead of showing "recording" forever.

---

### Task 1: `voice.sh`

**Files:**
- Create: `mods/phantom-status/bin/voice.sh` (executable)
- Test: `tests/voice-script.test.js`

**Interfaces:**
- Produces: `voice.sh start | stop | status | restore`. Env overrides for tests: `VOICE_HOME`, `FFMPEG`, `WHISPER`, `PBCOPY`, `PBPASTE`, `VOICE_MODEL`, `VOICE_MIC`. `status` prints `recording` or `idle`. `stop` prints the cleaned transcript on stdout, saves the previous clipboard to `clip.prev`, copies the transcript with `PBCOPY`. `restore` puts `clip.prev` back with `PBCOPY` and removes it.

- [ ] **Step 1: Write the failing tests** in `tests/voice-script.test.js`, running the real script with `execFileSync("sh", [script, cmd], { env })`. Fake executables are tiny shell scripts written to a temp dir: fake ffmpeg writes its args to `args.txt`, creates the wav path (last arg) and sleeps until SIGINT; fake whisper prints a fixed transcript to stdout and noise to stderr; fake pbcopy/pbpaste read/write `clipboard.txt`. Test names and assertions:
  - `start launches the recorder with a 120 s limit and status says recording`: `args.txt` contains `-t 120`, `-f avfoundation`, `:0`; `status` → `recording`.
  - `start twice exits 3`.
  - `stop prints the transcript, deletes the wav and pid, and leaves the clipboard holding it`: stdout equals `" Bonjour"` trimmed to `Bonjour`; `rec.wav` and `rec.pid` gone; `clipboard.txt` is `Bonjour`; `clip.prev` holds the old clipboard.
  - `restore puts the previous clipboard back`.
  - `stop without a recording exits 1`.
  - `blank transcripts exit 2 and leave the clipboard alone`: fake whisper prints `[BLANK_AUDIO]` (and, in a second case, only spaces).
  - `a dead recorder with its wav still present is transcribed by stop` (simulates the 120 s limit): kill the fake ffmpeg, keep the wav, `stop` → transcript.
  - `start recovers from a stale pid with no wav`.
  - `missing model exits 4 and names the model path on stderr`.
  - `recorder that dies at once exits 5` (fake ffmpeg exits 1 immediately).
- [ ] **Step 2: Run `node --test tests/voice-script.test.js`.** Expected: FAIL (script does not exist).
- [ ] **Step 3: Implement `voice.sh`.** `start`: refuse if `rec.pid` points to a live process (exit 3), clear stale files, check the model exists (exit 4), launch ffmpeg in the background writing `rec.pid`, wait about 0.5 s and exit 5 if it already died. `stop`: if there is no pid file and no wav exit 1; SIGINT the recorder if alive and wait for it; run Whisper on the wav; strip leading/trailing whitespace; treat empty or noise-only output (`[BLANK_AUDIO]`, `(…)`, `[…]` tokens) as exit 2; always delete wav and pid; on success save the old clipboard (`PBPASTE`) to `clip.prev`, copy the transcript with `PBCOPY`, print it. Keep the script POSIX `sh`.
- [ ] **Step 4: Run the test file.** Expected: PASS, all cases.

### Task 2: Button state in `lib/voice.js`

**Files:**
- Create: `mods/phantom-status/lib/voice.js`
- Test: `tests/voice-state.test.js`

**Interfaces:**
- Consumes: the exit codes from Task 1.
- Produces: `export const IDLE = "idle", RECORDING = "recording", TRANSCRIBING = "transcribing"`; `export function nextAction(state: string): "start" | "stop" | "ignore"` (idle → start, recording → stop, transcribing → ignore); `export function messageFor(exitCode: number, modelPath?: string): string | null` (0 → `null`, 1 → `"Not recording"`, 2 → `"No speech heard"`, 3 → `"Already recording"`, 4 → `"Whisper model missing"`, 5 → `"Microphone unavailable: allow Herdr in System Settings > Privacy > Microphone"`, anything else → `"Voice failed"`).

- [ ] **Step 1: Write the failing tests**: `nextAction` for the three states and an unknown state (→ `"ignore"`); `messageFor` for each code above, including `0 → null` and `99 → "Voice failed"`.
- [ ] **Step 2: Run `node --test tests/voice-state.test.js`.** Expected: FAIL (module missing).
- [ ] **Step 3: Implement** both functions and constants as specified.
- [ ] **Step 4: Run the file and then `npm test`.** Expected: PASS.

### Task 3: The button in `main.js`

**Files:**
- Modify: `mods/phantom-status/main.js` (add `square("st-voice", …)` before `st-palette` at about line 77; add a click handler)

**Interfaces:**
- Consumes: `nextAction`, `messageFor`, `IDLE`, `RECORDING`, `TRANSCRIBING` from `./lib/voice.js`; the existing `square(id, glyph, onClick)` helper and `exec`, `run`, `shared`/`setShared`, `appHome` already imported.
- Produces: shared key `phantom.voice` holding the current state string.

- [ ] **Step 1: Wire the click.** On click read the state; `nextAction` decides. `start` → `exec(script, ["start"])`, set `RECORDING` on exit 0, otherwise show `messageFor`. `stop` → set `TRANSCRIBING`, `exec(script, ["stop"], { timeout: 120000 })`; on exit 0 run `run("terminal.paste", {})`, wait 300 ms, `exec(script, ["restore"])`; on any other code show the message; always return to `IDLE`. Locate `bin/voice.sh` the same way the file already locates its usage script. Show messages the way the file already shows errors, or as a short label on the button if it has none.
- [ ] **Step 2: Look.** Glyph `●` (or a mic glyph if the font has one); red `#ff2a31` pulsing (use Herdr's native `loop`) while recording; label `…` while transcribing; plain otherwise.
- [ ] **Step 3: `herdr-app check` on the installed copy** after `./install.sh` (delete nothing; install only copies the new files). Expected: `check passed`, and no `*.error` files.
- [ ] **Step 4: Real run.** With the app showing the phantom layout: click the button, play `say -v Thomas "Bonjour, ceci est un test"` out loud, click again; expected: the sentence appears in the focused terminal's input line and the previous clipboard is back (`pbpaste` equals what it was). If macOS asks for microphone access, grant it and repeat. Take `herdr-app shot` and view it.

### Task 4: Docs and commit

**Files:**
- Modify: `README.md`, `RECIPE.md`, `.gitignore` (only if audio files could land in the repo: they cannot, the state dir is outside it)

- [ ] **Step 1: README** — new "Voice dictation" section: requirements (`brew install whisper-cpp`, the model download command into `~/.config/herdr-app/data/phantom-voice/`, ffmpeg), first-use microphone prompt, what the button does, and that the clipboard is used briefly and restored.
- [ ] **Step 2: RECIPE** — status bar section lists the mic button; "Runs programs" adds `ffmpeg`, `whisper-cli`, `pbcopy`, `pbpaste`; "Watch out" says nothing leaves the machine, the 120 s limit, no Enter is sent, and the `~/.config/herdr-app/data/phantom-voice/` files.
- [ ] **Step 3: Final checks.** `npm test` passes; `git status` shows only expected files; no audio, no `.bin`.
- [ ] **Step 4: Commit once** (`feat: voice dictation button`, with the session's Co-Authored-By line). Do not push.
