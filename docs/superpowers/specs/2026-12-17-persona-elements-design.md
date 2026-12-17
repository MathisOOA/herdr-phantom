# Phantom Thieves elements for the hideout strip — design

**Why:** the person wants Phantom Heist to feel more like a phantom-thieves heist (the spirit of the game
*Persona 5*: red, black and white, slanted bands, torn paper, calling cards, cut-in screens), on top of the
hideout strip already built on branch `feat/hideout-strip`. Everything is drawn here, in the author's own way:
no logo, illustration, font, name of a character, sound or text taken from the game.

**Approved by the person (2026-12-17):** 1 calling cards (liked the mock-up), 2 All-Out Attack, 3 game-style
menus and titles, 4 sounds and banners, 5 the objectives board, variant A (a small board with dots, not big white
papers). Mock-ups: the visual companion screens `persona-elements-v2` and `objectives-board-v3`.

**Base:** worktree `../herdr-phantom-persona`, branch `feat/persona-elements`, cut from `feat/hideout-strip`
(`2c71e1b`). The other session keeps working on `feat/hideout-strip` (chairs, crew art): this work stays out of
those files as far as possible (new files, small hooks in `main.js`) so the two merge cleanly.

## Goals
1. **Calling-card cut-ins.** When an agent's status becomes `done` or `blocked`, a torn-paper card sweeps across
   the strip for about 2.2 s, then leaves. `done`: black card, red left edge, "MISSION CLEAR". `blocked`: red
   card, "NEED HELP". Each has a small red domino-mask icon and a second line: agent name and its title (truncated).
   Several at once stack, most recent on top (at most 3 shown).
2. **All-Out Attack.** When, in one update, every agent in the strip is `done` and there are at least 2, a
   full-strip splash: red and black split on a diagonal with a white bar between, the words ALL-OUT ATTACK! slanted
   with a hard black shadow, the crew as white-outlined silhouettes, "N / N DONE". About 3 s, at most once per
   round (re-armed as soon as any agent is not `done`).
3. **Game-style menus and titles.** Status bar chips become slanted parallelograms (red for the action buttons,
   white for Stats and the active filter, dark for readouts); titles of the strip's wall board and of the Heist
   Report use the existing cut-out letters (`phantom-kit/lib/cutout.js`). Sidebar section headers and tabs belong
   to Herdr's shipped mods and are out of scope (cloning them is a separate decision).
4. **Sounds and banners.** `playSound("done")` / `playSound("blocked")` with each card. A "TASK STOLEN" banner
   (red slanted band, task title below) when an Asana task is no longer in the targets list after a refresh.
   One sound at most per 2 s however many events arrive. A setting turns sounds off.
5. **Objectives board (variant A).** A small black plate on the strip's wall, title "TARGETS · N", one dot per
   target: red = overdue or high priority, white = to do or in progress, grey = later or no date. Hovering the plate
   lists the target titles. Idle agents sometimes walk to it, stand a few seconds, say a bubble line, then go
   back to their usual idle spot.

## Non-goals
Redrawing the crew or furniture; chairs and the table (the other session owns them); the sidebar and tabs;
new sound files (Herdr's built-in `done` and `blocked` only); touching `main`.

## Anti-goals
Any text, logo, art or sound copied from the game; effects that block clicks on agents (all overlays are
`pointer-events` transparent and short); a re-render loop that burns battery (use native animation, timers only
for data); a banner or splash that replays on every refresh or restart.

## Constraints
- Herdr mod rules: native animation only (`transition`, `loop`, `frames`), one-shot delays with `cx.timer.after`,
  no `setTimeout`, never keep a `cx`, `run()` returns null at once.
- Shared data between mods goes through `shared`/`setShared`. `phantom-tasks` publishes `phantom.targets`:
  `[{id, title, due: "YYYY-MM-DD"|null, bucket, priority: string|null}]`, max 50, no URLs or tokens.
- Palette: `#e5161d` red, `#0b0b0b` black, `#f4f1ea` paper, `#8a0d12` dark red, white.
- Tests with `node --test` for all pure logic. `herdr-app check` for each mod. Nothing is installed into
  `~/.config/herdr-app` without the person's go-ahead.

## Approaches considered
1. **New pure modules plus overlay components inside `phantom-office` (chosen).** `lib/events.js` (status
   transitions to cards, All-Out detection, sound throttle), `lib/targets.js` (dots and urgency), `cards.js`,
   `allout.js`, `board.js` (rendering), and small hooks in `main.js`. Testable, few merge conflicts.
2. A separate overlay mod (`phantom-fx`) drawn over the strip: cleaner separation, but a mod cannot draw outside
   its own block, so the overlay would need its own block in the layout and would not sit on the strip.
3. Everything inside `main.js`: fewest files, but it is 889 lines already and the other session edits it.

## The parts they decided
- Calling card look: as the mock-up (torn top and bottom edge, slanted -5°, red left edge, mask icon).
- All-Out Attack look: as the mock-up (diagonal red/black, white bar, slanted title with hard shadow).
- Board: small plate, dots only, urgency colours; names on hover.

## Decisions after the builder check (the author's calls, open to the person's correction)
1. **`phantom.targets` is new work in `phantom-tasks`.** Nothing publishes it today (it caches under
   `phantom.tasks`). After each successful refresh `phantom-tasks/main.js` calls
   `setShared("phantom.targets", list)` with the shape above; `bucket` keeps the values of `lib/tasks.js`
   (`in_progress`, `to_start`, `blocked`, `review`, `other`); `priority` is the raw value of the configured priority
   field or `null`.
2. **TASK STOLEN** fires only from a *successful, complete* refresh: not on a failed, empty or capped (50) list,
   and never for the first list read after a restart (that is the baseline, stored with the cache). A task counts
   as stolen when its id was in the previous successful list and is absent from the new one (finished, reassigned or
   removed all look the same to us); a task that only changed section is still present.
3. **Dot colour, in this order:** red if overdue, or `priority` is high (case-insensitive "high", "haute" or
   "urgent"); grey if the bucket is `other`, or there is no due date, or it is due more than 7 days from today and
   not `in_progress`; white otherwise. `blocked` and `review` follow the same rules. Pure function in
   `lib/targets.js`, tested with this table.
4. **All-Out Attack** counts the agents the strip draws (the same list as the tally on the wall board). One
   "update" is one comparison of the statuses seen on this render against the previous render. It fires when
   that comparison shows at least one agent newly `done`, after which every drawn agent is `done` and there are at
   least 2, and the round is armed; it re-arms when any drawn agent is not `done`. Agents added or removed
   change the list but do not by themselves fire it.
5. **`playSound` is real:** `herdr.d.ts` exports `playSound(sound: string): null` and the guide lists
   `playSound("done" | "blocked" | file)`. The sound setting is `settings().phantom.sounds` (default on; `false`
   mutes).
6. **No cards for what was already true at launch.** Like the existing `this.started` guard in
   `phantom-office/main.js` for finishes, cards, sounds and All-Out react only to transitions seen after the first
   snapshot.

## Left to the builder
Exact sizes and timings inside the stated ranges, easing, the mask icon path, the bubble lines for the board,
where the plate goes on the wall (it must not overlap the heist board or the calling card already there), the
settings key for sounds, and how the status bar slant is drawn with the existing `slantChip`.
