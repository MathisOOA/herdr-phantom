# Phantom Heist: recipe

## What you see

A black, red and paper-white Herdr layout styled like a heist crew's hideout.

- **Sidebar (280 px):** search, spaces, agents, then **TARGETS**: your Asana tasks from one
  project, grouped by the board's columns (In progress, To do, Blocked, Review), with filter
  chips, due dates in red when overdue, and a timer button on each card.
- **The Office (top strip, 250 px, resizable 170 to 520):** the Office scene by DustyPolk, unchanged: a cream
  room where every agent is a chibi coworker (Berry, Biscuit, Jazz, Kuma, Mochi, Plum, Pops, Ribbit) with a desk.
  Working agents type; idle ones walk to the water cooler and nap on the couch after 10 minutes; a blocked
  agent waves with a "!" bubble (fire alarm after 5 minutes); a finished one jumps in confetti. Sub-agents are
  tiny animals in neckties, remote agents join on a video-call screen, and a cat roams. The room is cream and
  pastel on purpose, against the black and red frame. Full behaviour: github.com/DustyPolk/herdr-office RECIPE.md.
- **Work area:** the terminal pane with a 2 px red focus ring, and Files/Changes on the right.
- **Status bar (44 px):** chips for agents, model, branch, 5-hour, 7-day and 30-day spend,
  and context use; then Stats, the task timer, and red buttons for voice dictation (`●`), the palette, Files,
  Changes and opening the task in Asana.
- **HEIST REPORT (palette: "Phantom: heist report", or the Stats chip):** a tab with your Claude Code spend over 30
  days, the most expensive days, how you work, and a per-model and per-project table.

Titles use a ransom-note cut-out style built from the Anton font.

## How it behaves

- Clicking a coworker or their desk focuses that agent's terminal.
- Targets refresh every 5 minutes (or with the ↻ button / "Phantom: refresh targets"),
  and show the last good list when offline.
- **Voice dictation.** Click `●` to record (the button turns white and pulses red, `■`). Click again: it shows `…`
  while Whisper transcribes, then pastes the text into the focused terminal without pressing Enter. Problems show
  as a short red message next to the button for 6 seconds (no speech heard, model missing, microphone refused,
  still transcribing). Recording ends by itself after 120 s; the next click still transcribes it.
- The timer is shared: start it on a task card and the status bar shows the running time.
- Usage numbers come from your local Claude Code logs, priced with `bin/prices.json`, and are
  read incrementally (first run ~2 s, then ~0.1 s), every 60 s and when the folder changes.
- Set `phantom.budget5h` / `phantom.budget7d` in Herdr settings to turn the 5H/7D chips into meters.

## Built from

| Part | Where |
|---|---|
| Theme | `themes/phantom.json` |
| Layout + preview | `layouts/phantom.json`, `layouts/phantom.svg` |
| Shared UI kit (cut-out, slant chips, meters, Anton) | `mods/phantom-kit/` (copied into each mod's `kit/` by `install.sh`) |
| Targets | `mods/phantom-tasks/` (`sources/asana.js`, `lib/tasks.js`) |
| Office strip | `mods/phantom-office/` (`main.js`, `art.js`, `decor.js`, `sprites.js`, `assets/`; copied from DustyPolk's Office, MIT, see its `LICENSE`) |
| Status bar | `mods/phantom-status/` (`lib/voice.js` is the mic button's logic, `bin/voice.sh` does the recording; `sounds/` holds the attention sounds `tools/make-sounds.py` synthesises: point herdr's `settings.json` `sounds.blocked` at `mods/phantom-status/sounds/silence.mp3` so the bar plays one for a permission and another for a question) |
| Heist report | `mods/phantom-stats/` (`bin/usage.mjs`, `lib/usage.js`) |

## Watch out

- **Network:** TARGETS calls the Asana API with your personal access token. The token lives in
  `mods/phantom-tasks/config.local.json`, which is git-ignored. Never commit it.
- **Runs programs:** the status bar and report run `node` (the usage script); the Asana button
  runs `open` with the task's URL. Voice dictation runs `sh bin/voice.sh`, which runs `ffmpeg` (microphone),
  `whisper-cli`, `pbcopy` and `pbpaste`. The Office strip runs no programs.
- **Reads your logs:** usage reads `~/.claude/projects/**/*.jsonl` and keeps a cache in
  `~/.config/herdr-app/data/phantom-stats/cache.json`. Nothing leaves your machine.
- **Voice stays local.** Audio and text never leave the machine. State lives in
  `~/.config/herdr-app/data/phantom-voice/` (the Whisper model `ggml-small.bin`, a pid file, a lock folder while
  transcribing, `clip.prev` holding your previous text clipboard until it is put back (readable only by you), and
  the wav, which is deleted after transcribing). If no terminal is focused when the text is pasted, it goes nowhere
  and your old clipboard comes back. The button's state is re-read from `voice.sh status` whenever the status bar loads. The text clipboard is overwritten for about a second and restored; an image in the
  clipboard is lost. The mic is device `:0` (override with `VOICE_MIC`); if the wrong input is used, list devices
  with `ffmpeg -f avfoundation -list_devices true -i ""`.
- Prices are list prices per million tokens; your plan may bill differently.
- **The room is wider than the strip on a normal window.** The strip is the window width minus the 280 px sidebar,
  and the room needs about 1240 px for 3 desks, 1430 for 4, 1630 for 5 and 1820 for 6. On a window around 1500 px
  wide the couch is cut off, and with 5 or more agents the water cooler and the last desks are off-screen (idle
  agents walk out of view and cannot be clicked). Fold the sidebar (`cmd-b`) to gain 280 px. A 200 px strip does
  not help: the width stays the same and the top of the room gets cropped. This is how upstream Office behaves too.
- Images load a moment after a mod first appears: a screenshot taken right after switching can show an empty room.
- The Office strip makes no network call: `WEATHER` is `false` in `mods/phantom-office/main.js`. Setting it to `true` sends your IP to ipapi.co and Open-Meteo.
- `install.sh` only copies. After replacing a mod, delete its folder in `~/.config/herdr-app/mods/` first, or old files stay.
- Jira support is not in yet: `sources/` is where a `jira.js` would go.

## Done when

- `npm test` passes and `herdr-app check` passes for all four mods.
- `herdr-app do layout.switch '{"name":"phantom"}'` shows the sidebar, Office strip, terminal and
  status bar with no `layout.error`.
- With `config.local.json` filled in, TARGETS lists the "P3 - Le Lab" tasks by column.
