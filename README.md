# Phantom Heist for Herdr

A black-and-red heist layout for Herdr: your agents as a crew of masked chibi thieves in a
pixel-art hideout, your sessions in a Claude Desktop-style panel, your Asana tasks as targets,
and your Claude Code spend in the status bar. The look is inspired by the heist-crew style of the
Persona 5 video game (red, black, white, torn paper, ransom-note letters), drawn our own way: no art,
logo, character or music is taken from the game.

![The Hideout strip: the cat clock over the door, the safe, the press about the crew, the calling card, the day calendar, the heist board, the heist table, the bar and the lounge with the cat tree](preview.png)

## What you get

- **The Hideout:** every agent is a thief in a domino mask round one heist table, typing on a laptop.
  Each thief has their own look (masks, coats, a cat burglar, a fighter, a leader in a white mask), and the
  wall is covered in the press about the crew (PHANTOM THIEVES, WHO ARE THEY?, NO TRACE, JAPAN SAVIORS).
  **The room is sized to the crew:** the table has at least five seats and gets a chair longer for each agent
  past that, the room widens with it, and when the strip runs out of width the whole scene scales down to fit,
  so everyone always has a seat.
  Working agents type; blocked ones raise a hand. Idle ones lay low and move on every 90 s or so: a drink
  at the bar, a chat at the water cooler, a nap or their phone on the couch, playing with the cat, opening
  the safe to look at the haul, or going through the gear locker. The safe opens on hover too, and fills
  as agents finish. Three finishes in five minutes and a pizza lands on the coffee table.
  On the wall: a cat clock over the door, a day calendar (the date big, the weekday and the part of the day),
  and a dartboard when the room is wide enough for both. After dark the room dims and lamps, candles,
  laptops and the string lights glow.
- **The crew's cat:** a black cat with gold eyes and a red scarf roams the hideout. It naps on empty desks
  or the couch, keeps watch from the heist table, climbs its cat tree to sleep in the bed on top or sit on
  its ledge, and chases its yarn round the room. **Grab the yarn with the mouse** and the cat follows it
  under your pointer; let go with a flick and it flies, drops and rolls, and the cat runs after it (whoever
  was playing with the cat calls it back).
- **Alarms:** a question from an agent sets it off at once: it goes back to its desk, hand up, under a
  rotating beacon, counted in NEED INTEL on the heist board, and the calling card on the wall flashes a
  violet `?`. A permission prompt gets the same beacon and a red `!` (CORNERED comes before a question).
- **Calling cards and ALL-OUT ATTACK!** slide across the strip when an agent finishes or gets stuck.
- **Agents list** in the sidebar: an agent waiting on your answer shows as Pending, whether it asked
  through a question prompt or just ended its turn on a question.
- **SESSIONS** (the `S` button, bottom right): each space as a folder, its agents as sessions with their
  state (working, blocked, asking, done, unread), the helpers they started nested under them. Click to go there.
- **FILES and CHANGES** on the right, titled in the crew's ransom-note letters.
- **TARGETS:** your Asana tasks in the sidebar, with due dates and a timer.
- **Status bar:** agents, model, branch, 5-hour/7-day/30-day spend, context use, voice dictation.
- **MUSIC** (the `♪` button, bottom right): what the Spotify app on this Mac plays, with its cover, a time line,
  and previous / play-pause / next. The hideout's record player gives off notes only while it plays and shows
  the song on hover. No Spotify account or token: it asks the app, and never starts it.

See [RECIPE.md](RECIPE.md) for everything it shows and does.

## Install

Needs Herdr 0.1.21+ and Node 20+.

```sh
./install.sh          # copies theme, layout and mods into ~/.config/herdr-app
./install.sh --link   # symlink instead (edits won't hot-reload)
herdr-app do layout.switch '{"name":"phantom"}'
```

Rerun `./install.sh` after changing anything here.

## Connect Asana

```sh
cp mods/phantom-tasks/config.example.json ~/.config/herdr-app/mods/phantom-tasks/config.local.json
```

Fill in `token` (an Asana personal access token from the Asana developer console),
`workspace` (the workspace gid) and `project` (the project name, `P3 - Le Lab` by default).
`estimateField` and `priorityField` name optional custom fields. The file is git-ignored;
keep the token out of commits and chat.

## Voice dictation

A `●` button in the status bar: click to record, click again to transcribe and paste the text into the
focused agent's terminal (it does not press Enter). Everything runs on your Mac, nothing is uploaded.

```sh
brew install whisper-cpp          # also needs ffmpeg
mkdir -p ~/.config/herdr-app/data/phantom-voice
curl -L -o ~/.config/herdr-app/data/phantom-voice/ggml-small.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin    # 487 MB
```

The first click makes macOS ask for microphone access for Herdr. The transcript goes through your clipboard
for a moment and the previous text clipboard content is put back afterwards (images in the clipboard are not
kept). Recording stops by itself after 120 s. The language is detected automatically.

## Spending budgets

In Herdr settings, add `"phantom": { "budget5h": 50, "budget7d": 400 }` (dollars) to show
meters on the 5H and 7D chips.

## Asking questions sets the alarm off

The NEED INTEL state comes from a Claude Code hook that labels the terminal while a question is up
(`hc label "$HC_TERMINAL_ID" claude.ask=1`; it does nothing outside Herdr). Copy it, then hook it up:

```sh
mkdir -p ~/.claude/hooks && cp hooks/herdr-ask.sh ~/.claude/hooks/
```

In `~/.claude/settings.json`, run `$HOME/.claude/hooks/herdr-ask.sh set` on `PreToolUse` with the matcher
`AskUserQuestion`, `$HOME/.claude/hooks/herdr-ask.sh clear` on `PostToolUse` (same matcher) and
`UserPromptSubmit`, and `$HOME/.claude/hooks/herdr-ask.sh stop` on `Stop`. With `stop`, a turn whose last
line ends with a question mark stays NEED INTEL until you reply, instead of counting as STOLEN.
The sidebar's Agents list (`mods/phantom-side`, a clone of Herdr's `sheet-side`) shows it as Pending too.

## Development

```sh
npm test
herdr-app check ~/.config/herdr-app/mods/phantom-office   # and the other mods
```

The pixel art is made by scripts in `tools/` (PIL, 4x upscaled), each one named after what it draws:
`thief-sprites.py` dresses the crew from the original sprites, `mirror-sprites.py` makes the left-facing
loops, and the props have their own (`gear-locker.py`, `hideout-bar.py`, `coffee-table.py`, `alarm-beacon.py`,
`cattree-colors.py`, `crew-cat.py`, `safe.py`, `dartboard.py`, ...). Run them on the original assets, never twice on the same files.

## Credits and license

- The agents strip (`mods/phantom-office/`: code and pixel art) is the Office scene from
  [DustyPolk/herdr-office](https://github.com/DustyPolk/herdr-office), MIT, restyled as a thieves' hideout:
  the coworkers and furniture are recoloured by `tools/thief-sprites.py` and `tools/hideout-props.py`, the
  room is redrawn, and the scene scales down to fit narrow strips. Its art was made with [PixelLab](https://pixellab.ai). Licence text:
  `mods/phantom-office/LICENSE`.
- `mods/phantom-files/` and `mods/phantom-changes/` are copies of Herdr's shipped `files` and `changes` mods
  with only their titles restyled; refresh them from `~/.config/herdr-app/mods/` when Herdr updates them.
- `mods/phantom-side/` is a copy of Herdr's shipped `sheet-side` (the sidebar) where an agent waiting on
  your answer is Pending whatever Herdr reports; it no longer follows Herdr's updates to the sidebar.
- The rest of the layout (theme, sidebar, sessions, targets, status bar, report) is original.
- [Anton](https://fonts.google.com/specimen/Anton) by Vernon Adams is under the SIL Open Font
  License 1.1, see `mods/phantom-kit/fonts/OFL.txt`.
