# Phantom Heist: recipe

## What you see

A black, red and paper-white Herdr layout styled like a heist crew's hideout.

- **Sidebar (280 px):** search, spaces, agents, then **TARGETS**: your Asana tasks from one
  project, grouped by the board's columns (In progress, To do, Blocked, Review), with filter
  chips, due dates in red when overdue, and a timer button on each card.
- **The Hideout (top strip, 250 px, resizable 170 to 520):** DustyPolk's Office scene, turned into a thieves'
  hideout: an attic over a back-alley café, with rafters, near-black striped wallpaper and a red-trimmed black wainscot, newspaper clippings about the crew pinned up, warm string lights, red
  curtains and windows onto the city across the alley (lit windows, a flickering neon sign). Every agent is a chibi
  thief in a domino mask, a long coat in their own colour (crimson, black, navy, plum, leather, forest; hoods
  included) and red gloves. Jazz is the crew's cat burglar instead: a fitted scarlet catsuit, the red mask, cat ears dark
  like the hair with a red rim and a pink inside, black gloves, a curled tail (`CATS` in `tools/thief-sprites.py`) and hair to the shoulders
  (`tools/long-hair-jazz.py`, run on the originals before `thief-sprites.py`). Ribbit keeps her frog-shaped hood, but plain and in a green so dark it reads black, with dark brown hair and the red mask (`FROGS`). Kuma is the crew's fighter: no hood, a short bob in blue-black with a sheen (so her head shows against the dark wallpaper), a wine top and wrapped fists (`tools/kuma-fighter.py` before `thief-sprites.py`, then `tools/kuma-hair.py` `tools/kuma-crown.py`, which raises a rounded skull into the hood's old headroom, and `tools/kuma-skull.py`, which gives her head back the hood's volume minus the ears, last; then `mirror-sprites.py` again for type-l). Biscuit is the crew's leader: a white domino mask, near-black hair, a black outfit and red gloves
  (`tools/biscuit-white-mask.py`; not the rider look, which was dropped on purpose). The furniture is lacquer, leather and crimson. On the wall: THE HEIST BOARD (black, in a red frame like the calling card: on the
  job, stolen, cornered, laying low), the crew's calling card pinned to the wall over a red card (red pixel corners, the crew's emblem, a red
  pixel-art masquerade mask (`tools/emblem.py`), between ransom-note letters, "YOUR BUGS ARE OURS"; a CAUGHT! stamp
  flashes in its corner while an agent is blocked), and a WANTED poster of the busiest agent. The cat clock hangs over the door, above the EXIT sign; between the calling card and the heist board, the crew's dartboard (a pixel sprite with three darts in it) and a tear-off wall calendar showing today big, like a game's day screen: the month on a red header, the day in black with a red shadow, the weekday on a black tab and the part of the day (MORNING, DAYTIME, EVENING, NIGHT).
  The windows keep evening hours: dusk by day, deep night with stars after 9 pm. Name plates are black with a red edge.
  **No desks: the crew works round one heist table** (red runner, the plans, a candle). One thief sits at each end,
  side-on, typing in a chair; everyone else sits behind it facing the room, in one of the crew's cat-eared office chairs
  turned to face the room, whose back, ears and armrests show over the table (and round them), over a laptop seen from the back (its top edge glows blue, red or green with their
  status). There are always three chairs behind, so the table has at least 5 seats; **the room is sized to the crew**: each
  agent past five adds a chair behind (`tableLength` in `table.js`), the room widens with the table, and when the strip is
  too narrow the whole scene steps down in scale by halves (`fitScale` in `fit.js`, never below 2) rather than drop a seat.
  Round it, activity corners: a gear locker against the back wall just left of the heist table (the floor leaves it room), WHO ARE THEY? over it with a front page (THE DAILY LEDGER, PHANTOM THIEVES) pinned down to its right (open doors, spare masks, a coil of rope, a grappling hook, a crowbar, a flashlight and a lockpick roll, a duffel bag at its foot; `tools/gear-locker.py`), the safe by the door, bevelled steel with rivets, big hinges, a dial in a brass bezel, a three-spoke handle and a keyhole plate (`tools/safe.py`; hover it: its thick door swings out, bolts showing, on the day's haul), the café counter and the water cooler,
  then the lounge (couch, a coffee table, lamp, cat tree). The record player on the bar gives off notes only while Spotify
  plays, and shows the song on hover. The extras (umbrellas, lamp, cat tree) go first on a narrow
  strip; after that the scene shrinks rather than drop the gear locker or the safe.
  Behaviour is upstream's: working agents type; idle ones walk to the water cooler and nap on the couch after 10
  minutes; a blocked agent waves with a "!" bubble (alarm after 5 minutes); a finished one jumps in confetti.
  Sub-agents are tiny animals in neckties, remote agents join on a video-call screen, and the crew's cat roams: a black cat with gold eyes and a red scarf with a gold bell (`tools/crew-cat.py`, from the upstream cat; asleep, eyes shut, it goes without the scarf). It climbs its tree, to sleep in the bed on top or keep watch from the ledge, and chases its yarn round the lounge: it swats it, the ball rolls off and stays where it stops, and the chase goes on a few swats. It walks along the floor, then hops up or down (`lib/cat.js`), never gliding through the air. Grab the yarn with the mouse and the cat follows it about under it; let go with a flick and it flies on with the pointer's speed, drops, rolls, and the cat runs after it.
  Full behaviour: github.com/DustyPolk/herdr-office RECIPE.md.
- **Work area:** the terminal pane with a 2 px red focus ring, and Files/Changes/Sessions/Music on the right.
- **SESSIONS (the `S` button, bottom right):** Claude Desktop's sidebar in the hideout's colours. Each space is a
  folder, its agents the sessions in it, with their state on the right (spinner, red cross when blocked, violet ? when
  asking you a question, green check when done, a blue dot until you look) and a branch mark off the main branch; the
  helpers they started nest under them. Click to go there; chevrons fold; + on a folder starts a new Claude session.
- **MUSIC (the `♪` button, bottom right):** what the Spotify app on this Mac plays: the cover in a black frame on a red
  offset, the title, artist and album, a time line, and previous / play-pause / next. The status bar polls Spotify every
  3 s through AppleScript (only if it is running; no account, no token) and shares the song as `phantom.music`; covers are
  fetched once per track into `data/phantom-music/`. The helpers live in `mods/phantom-kit/lib/music.js`.
- **Status bar (44 px):** chips for agents, model, branch, 5-hour, 7-day and 30-day spend,
  and context use; then Stats, the task timer, and red buttons for voice dictation (`●`), the palette, Files,
  Changes, Music (`♪`), Sessions and opening the task in Asana.
- **HEIST REPORT (palette: "Phantom: heist report", or the Stats chip):** a tab with your Claude Code spend over 30
  days, the most expensive days, how you work, and a per-model and per-project table.

Titles use a ransom-note cut-out style built from the Anton font.

## Phantom Thieves touches

Drawn here in our own way (red, black, white, torn paper); nothing is copied from any game.

- **Calling cards:** when an agent finishes or gets stuck, a black ("MISSION CLEAR") or red ("NEED HELP") card with
  a domino mask and the agent's name slides across the strip for about 2 s (at most 3 at once).
- **ALL-OUT ATTACK!:** when every agent (at least 2) is done, the strip splits red and black on a diagonal with the crew
  as outlined silhouettes for 3 s. Once per round; it re-arms when any agent is no longer done.
- **TASK STOLEN:** a red banner when one of your Asana targets leaves the list (finished, reassigned or removed all
  look the same). Never on the first list after a restart, nor after a failed, empty or 50-task (capped) refresh.
- **Sounds:** Herdr's own `done` and `blocked` sounds with the cards, at most one per 2 s. Mute with
  `settings.phantom.sounds = false`.
- **Objectives board:** a small black plate next to the heist board, one dot per target (red overdue or high priority,
  white to do, grey later or undated); hover to read the titles. Every 45 s, if two or more thieves are idle, up to three
  walk over for 6 s and comment. It is skipped when the strip is too narrow or there are no targets.
- **Status bar:** chips and buttons are slanted. The kit cannot skew, so dark wedges at both ends cut the corners.
- **Not done:** the sidebar headers and tabs belong to Herdr's shipped mods and keep their look.

Events only fire for changes seen after the strip has started: an agent already blocked at launch gets no card.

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
| Hideout strip | `mods/phantom-office/` (`main.js`, `art.js`, `decor.js`, `fit.js`, `sprites.js`, `assets/`; from DustyPolk's Office, MIT, see its `LICENSE`). The thieves and the dark furniture are made from the Office sprites by `tools/thief-sprites.py` and `tools/hideout-props.py` (run them on the original assets, never twice on the same files); `tools/mirror-sprites.py` makes the left-facing typing loops and chairs for the table's right end, and the front-facing chairs behind it (`chair-front-crimson`, `chair-front-black`). Seats round the table: `table.js` |
| Status bar | `mods/phantom-status/` (`lib/voice.js` is the mic button's logic, `bin/voice.sh` does the recording; `sounds/` holds the attention sounds `tools/make-sounds.py` synthesises: point herdr's `settings.json` `sounds.blocked` at `mods/phantom-status/sounds/silence.mp3` so the bar plays one for a permission and another for a question) |
| Heist report | `mods/phantom-stats/` (`bin/usage.mjs`, `lib/usage.js`) |

## Watch out

- **Network:** TARGETS calls the Asana API with your personal access token. The token lives in
  `mods/phantom-tasks/config.local.json`, which is git-ignored. Never commit it.
- **Runs programs:** the status bar and report run `node` (the usage script); the Asana button
  runs `open` with the task's URL. Voice dictation runs `sh bin/voice.sh`, which runs `ffmpeg` (microphone),
  `whisper-cli`, `pbcopy` and `pbpaste`. The Hideout strip runs no programs.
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
- **Herdr's zoom:** the strip's size comes in window px and is divided by `settings().zoom` (1.1 here), so the
  room lays out in the px it is drawn in. Upstream Office does not do this, which is why its right end hung off.
- **Narrow strips:** when the whole room (door to couch) does not fit across the strip, the scene shrinks in
  half steps (down to scale 2) instead of cutting the couch off. Sprites are a little softer at the in-between
  scales. Folding the sidebar (`cmd-b`) gives the room 280 px back.
- **Masks:** each thief's mask is placed from their eye line, read off their still. In one frame of Plum's jump
  the mask slips off.
- Images load a moment after a mod first appears: a screenshot taken right after switching can show an empty room.
- The Hideout strip makes no network call: `WEATHER` is `false` in `mods/phantom-office/main.js`. Setting it to `true` sends your IP to ipapi.co and Open-Meteo.
- `install.sh` only copies. After replacing a mod, delete its folder in `~/.config/herdr-app/mods/` first, or old files stay.
- Jira support is not in yet: `sources/` is where a `jira.js` would go.

## Done when

- `npm test` passes and `herdr-app check` passes for all four mods.
- `herdr-app do layout.switch '{"name":"phantom"}'` shows the sidebar, Office strip, terminal and
  status bar with no `layout.error`.
- With `config.local.json` filled in, TARGETS lists the "P3 - Le Lab" tasks by column.
