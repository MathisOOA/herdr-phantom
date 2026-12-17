# Phantom Thieves elements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add calling-card cut-ins, All-Out Attack, game-style titles and chips, sounds and banners, and a small objectives board to the hideout strip.

**Architecture:** Pure logic in new `lib/` modules of `phantom-office` (events, targets), tested with `node --test`. Rendering in new files (`cards.js`, `allout.js`, `board.js`) that return gpui-kit elements, hooked into `Office.render` in `mods/phantom-office/main.js` with a few lines each. `phantom-tasks` publishes `phantom.targets` through `setShared`.

**Tech Stack:** Herdr mod API (`gpui-kit`, `herdr`), plain ES modules, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-17-persona-elements-design.md`

## Global Constraints
- Worktree `herdr-phantom-persona`, branch `feat/persona-elements`; commit locally, never push; never touch `~/.config/herdr-app` (no `install.sh`).
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- No text, logo, art, sound or character name from the game. Sounds: Herdr's `playSound("done" | "blocked")` only.
- Palette: red `#e5161d`, black `#0b0b0b`, paper `#f4f1ea`, dark red `#8a0d12`, white.
- No `setTimeout`; one-shot delays with `cx.timer.after(ms, (cx) => …)`; never store a `cx`; native animation only; overlays must not catch clicks.
- Nothing fires for what was already true at launch (react only after the first snapshot).
- Do not edit chairs, table (`table.js`), `sprites.js`, `decor.js` furniture: another session owns them. Keep `main.js` edits to small hooks.

## Review Focus
- First snapshot with agents already `blocked`/`done`: no card, no sound, no All-Out.
- One agent only, all `done`: no All-Out. Round re-arms once any agent leaves `done`.
- Several events in one render: at most 3 cards, one sound per 2 s.
- Asana refresh that fails, is empty, or returns 50 tasks: no TASK STOLEN, no publish.
- Settings missing `phantom` key: sounds default on, no crash.

---

### Task 1: Event logic (`lib/events.js`)

**Files:**
- Create: `mods/phantom-office/lib/events.js`
- Test: `tests/persona-events.test.js`

**Interfaces:**
- Produces:
  - `export const CARD_MS = 2200, ALLOUT_MS = 3000, SOUND_GAP_MS = 2000, MAX_CARDS = 3;`
  - `export function cardsFor(prev, next, started): Array<{ kind: "done"|"blocked", address: string, name: string, title: string }>` — `prev`/`next` are `{ [address]: { status, name, title } }`. Only transitions into `done` or `blocked` from a different known status; `[]` when `!started`; new addresses (not in `prev`) produce nothing.
  - `export function allOut(prev, next, armed, started): { fire: boolean, armed: boolean }` — fires when started, armed, `Object.keys(next).length >= 2`, every `next` status is `done`, and at least one agent was not `done` in `prev` (or absent). `armed` becomes `true` as soon as any `next` agent is not `done`, `false` right after firing.
  - `export function soundFor(cards, lastAt, now): { sound: "blocked"|"done"|null, lastAt: number }` — `blocked` wins over `done`; `null` if `now - lastAt < SOUND_GAP_MS` or no cards.
  - `export function trimCards(cards): cards` — keeps the last `MAX_CARDS`.

- [ ] **Step 1: Write failing tests** in `tests/persona-events.test.js`, one per bullet above with inline data (fixture inputs and expected values as fields, not only comments): done transition yields a `done` card; `working→blocked` yields `blocked`; `started=false` yields `[]`; unknown address yields nothing; two agents both `done` after one was `working` fires and sets `armed:false`; one agent only does not fire; already-`done` prev and next does not fire; armed re-arms after a `working` agent; `blocked` beats `done` for sound; second sound within 1999 ms is `null`, at 2000 ms allowed; `trimCards` of 5 keeps the last 3.
- [ ] **Step 2: Run** `node --test tests/persona-events.test.js` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the five exports in `mods/phantom-office/lib/events.js`, pure functions, no imports.
- [ ] **Step 4: Run** `node --test tests/persona-events.test.js` — Expected: all PASS.
- [ ] **Step 5: Commit** `feat(office): pure event logic for cards, all-out and sounds`.

### Task 2: Targets logic (`lib/targets.js`)

**Files:**
- Create: `mods/phantom-office/lib/targets.js`
- Test: `tests/persona-targets.test.js`

**Interfaces:**
- Produces:
  - `export function dotTone(target, today): "red"|"white"|"grey"` — `target = { id, title, due: "YYYY-MM-DD"|null, bucket, priority: string|null }`, `today = "YYYY-MM-DD"`. Order: red if `due < today` or priority (case-insensitive) is `high`/`haute`/`urgent`; grey if bucket `other`, or `due` null, or `due` more than 7 days after `today` and bucket not `in_progress`; else white.
  - `export function plateDots(targets, today, max = 8): { tones: string[], total: number }` — sorted red, white, grey, capped at `max`; `total` is the full count.
  - `export function stolen(prev, next): Array<{id, title}>` — ids in `prev` and not in `next`; `[]` if `prev` is null.
  - `export function complete(list, cap = 50): boolean` — false when `list` is not an array, empty, or `length >= cap`.

- [ ] **Step 1: Write failing tests** covering each rule of `dotTone` (overdue, "High", "URGENT", `other` bucket, no due date, 8 days out vs 7 days out, 8 days out but `in_progress`, plain white), `plateDots` order and cap, `stolen` with null prev / removed / moved section (still present), `complete` for empty, 49, 50.
- [ ] **Step 2: Run** `node --test tests/persona-targets.test.js` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the four exports in `mods/phantom-office/lib/targets.js` (date math on `YYYY-MM-DD` strings via `Date.UTC`).
- [ ] **Step 4: Run** `node --test tests/persona-targets.test.js` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(office): target dot colours and stolen diff`.

### Task 3: `phantom-tasks` publishes `phantom.targets`

**Files:**
- Modify: `mods/phantom-tasks/main.js` (success branch of `refresh`, near line 57-60)
- Test: `tests/persona-wiring.test.js` (source-text checks, like `tests/voice-wiring.test.js`)

**Interfaces:**
- Consumes: `complete(list)` from `../phantom-office/lib/targets.js` (import path relative to `phantom-tasks/main.js`; if Herdr cannot import across mods, copy the 4-line `complete` into `phantom-tasks/lib/tasks.js` instead and test it in `tests/tasks.test.js`; record as a ruling).
- Produces: `setShared("phantom.targets", [{id, title, due, bucket, priority}])`, only after a successful refresh where the list is complete.

- [ ] **Step 1: Write failing test** in `tests/persona-wiring.test.js`: source of `phantom-tasks/main.js` contains `setShared("phantom.targets"`, the call sits inside the `else` (success) branch, and the mapped object has none of `url`, `token`, `notes`.
- [ ] **Step 2: Run** `node --test tests/persona-wiring.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** in the success branch: map `r.tasks` to the five fields (`priority` = `t.priority ?? null`) and publish when complete.
- [ ] **Step 4: Run** `node --test tests/persona-wiring.test.js` and `herdr-app check phantom-tasks` from the worktree's `mods` dir if the CLI accepts a path; else note it unavailable — Expected: PASS.
- [ ] **Step 5: Commit** `feat(tasks): publish the targets for the strip`.

### Task 4: Calling cards and banners (`cards.js`) with sounds

**Files:**
- Create: `mods/phantom-office/cards.js`
- Modify: `mods/phantom-office/main.js` (`init`, `track`, `render` return list)
- Test: `tests/persona-wiring.test.js`

**Interfaces:**
- Consumes: Task 1 (`cardsFor`, `soundFor`, `trimCards`, `CARD_MS`), Task 2 (`stolen`), `playSound`, `settings`, `shared` from `herdr`.
- Produces: `export function cardLayer(cards, W, H, now): Element[]` (slanted torn card: black with red left edge for `done` "MISSION CLEAR", red for `blocked` "NEED HELP", small red-or-black domino-mask icon drawn with divs, second line `NAME · title` truncated; also `kind: "stolen"` red slanted band "TASK STOLEN" with the title below); slide-in with `.transition("left", …)` and fade-out via `.loop("opacity", …)` or removal after `CARD_MS`; every element `.pointer_events_none()` (use whatever no-hit-test call the kit offers; check `gpui-kit.d.ts`).
- State on `Office`: `this.cards = []` (each with `until`), `this.lastSound`, `this.targetsSeen`.

- [ ] **Step 1: Write failing wiring tests:** `main.js` imports `./cards.js` and `./lib/events.js`; calls `cardsFor(` only after `this.started` is set (guard via the `started` argument); sound call goes through `soundFor` and is skipped when `settings()?.phantom?.sounds === false`; each card is removed with `cx.timer.after(` and no `setTimeout`.
- [ ] **Step 2: Run** `node --test tests/persona-wiring.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** `cards.js`; in `track(list, now, cx)` build `next` statuses map, call `cardsFor(prevMap, next, this.started)`, push cards with `until = now + CARD_MS`, schedule `cx.timer.after(CARD_MS + 50, (cx) => { prune; cx.notify(); })`, play the sound from `soundFor`. In `init`, read `shared("phantom.targets")` once as the baseline; in `render`, compare to the current value with `stolen`, push a `stolen` card per vanished id (max 3), update baseline. Append `...cardLayer(this.cards, W, H, now)` last in the render children.
- [ ] **Step 4: Run** `node --test` (whole suite) and `herdr-app check` on the office mod folder — Expected: all PASS, check clean.
- [ ] **Step 5: Commit** `feat(office): calling cards, task-stolen banner and sounds`.

### Task 5: All-Out Attack (`allout.js`)

**Files:**
- Create: `mods/phantom-office/allout.js`
- Modify: `mods/phantom-office/main.js`
- Test: `tests/persona-wiring.test.js`

**Interfaces:**
- Consumes: Task 1 `allOut`, `ALLOUT_MS`.
- Produces: `export function allOutLayer(W, H, count, names, now, startedAt): Element[]` — full-strip overlay: red area and black area split on a diagonal (two rotated divs clipped by `overflow_hidden`), white diagonal bar, text "ALL-OUT ATTACK!" slanted with a hard black shadow (cutout style with `Anton`), white-outlined black silhouettes (one per name, rounded rectangles), "`N / N DONE`" top right. Pointer-transparent. Slides in from the left with `.transition`.
- State: `this.allout = null | { start }`, `this.armed = true`.

- [ ] **Step 1: Write failing wiring tests:** `main.js` calls `allOut(` with `this.started`, stores `armed` from its result, clears `this.allout` with `cx.timer.after(ALLOUT_MS`, and renders `allOutLayer` only while `this.allout` is set.
- [ ] **Step 2: Run** `node --test tests/persona-wiring.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** `allout.js` and the hook in `track`; `count` is the number of drawn agents (`here`).
- [ ] **Step 4: Run** `node --test` and `herdr-app check` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(office): all-out attack splash`.

### Task 6: Objectives board plate (`board.js`)

**Files:**
- Create: `mods/phantom-office/board.js`
- Modify: `mods/phantom-office/main.js` (`room` wall, idle placement in `render`)
- Test: `tests/persona-wiring.test.js`, `tests/persona-targets.test.js`

**Interfaces:**
- Consumes: Task 2 `plateDots`; `shared("phantom.targets")`.
- Produces: `export function boardPlate(x, y, S, targets, today, hovered, onHover): Element` — small black plate with dark-red frame, "TARGETS · N" in red `Anton`, one 13 px dot per `plateDots` tone (red `#e5161d`, white, grey `#5a5a5a`); on hover shows the titles in a small paper-coloured list below. Also `export function boardSpot(g): { x, y }` — standing point in front of the plate.
- Behaviour: every 45 s, if at least 2 agents are `idle` and a gather is not running, pick up to 3 of them to stand at `boardSpot` for 6 s (`spot: "board"`), each with a bubble line from `BOARD_CHAT = ["that's the target", "deadline's tight…", "stay low", "who's on it?"]`, then they return to their normal idle spot. Timing via `cx.timer.after`; never while pizza party or alarm is on.

- [ ] **Step 1: Write failing tests:** wiring test that `room` (or `render`) calls `boardPlate(` and the plate position does not overlap the heist board or calling card: assert in a pure helper `plateRect(g)` in `board.js` that its rect is disjoint from those two rects (give them as arguments, test with sample rects). Also a test that with 0 targets the plate shows "TARGETS · 0" with no dots.
- [ ] **Step 2: Run** the two test files — Expected: FAIL.
- [ ] **Step 3: Implement** `board.js`; find where the heist board and calling card are placed in `room()` and place the plate in free wall space beside them (rule: if no free space on a narrow strip, skip the plate).
- [ ] **Step 4: Run** `node --test`, then `herdr-app check` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(office): small objectives board where idle thieves gather`.

### Task 7: Game-style status bar and titles

**Files:**
- Modify: `mods/phantom-status/main.js` (chips, lines 99-125), `mods/phantom-kit/ui.js` (`slantChip` if needed), strip wall board title in `mods/phantom-office/decor.js` only if it already uses a plain title.
- Test: `tests/chips.test.js` or `tests/persona-wiring.test.js`

**Interfaces:**
- Produces: readout chips (`st-agents`, `st-model`, `st-branch`, `st-5h`, `st-7d`, `st-30d`, `st-ctx`) drawn as skewed parallelograms: dark `#1a1a1a` for readouts, white with black text for Stats, red with white text for action buttons (voice, palette, Files, Changes, Asana). Skew via the transform the kit exposes (the existing `slantChip` shows how); label text counter-skewed.

- [ ] **Step 1: Write failing wiring test:** `phantom-status/main.js` builds every readout chip through one shared helper that applies the slant (no raw `h_flex()` chip left in the readout row), and the voice button keeps `(_e, cx) => this.voiceClick(cx)`.
- [ ] **Step 2: Run** the test — Expected: FAIL.
- [ ] **Step 3: Implement** the restyle, keeping ids and click handlers unchanged.
- [ ] **Step 4: Run** `node --test` and `herdr-app check phantom-status` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(status): slanted game-style chips`.

### Task 8: Docs and final checks

**Files:**
- Modify: `README.md`, `RECIPE.md` (new section "Phantom Thieves touches": cards, all-out, board, banners, `phantom.sounds` setting, limits: sidebar and tabs not restyled), `layouts/` untouched.

- [ ] **Step 1: Write the doc sections** matching the spec; credit stays unchanged.
- [ ] **Step 2: Run** `node --test` — Expected: whole suite passes (previous 76+ new).
- [ ] **Step 3: Take a screenshot** only through `herdr-app shot` if the user later installs it; here, skip and state that the visual check awaits installation.
- [ ] **Step 4: Commit** `docs: Phantom Thieves touches`.
