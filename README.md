# Phantom Heist for Herdr

A black-and-red heist layout for Herdr: your agents as chibi coworkers in a pixel-art office,
your Asana tasks as targets, and your Claude Code spend in the status bar.

![Phantom Heist with the Hideout strip](preview.png)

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

## Development

```sh
npm test
herdr-app check ~/.config/herdr-app/mods/phantom-office   # and the other mods
```

## Credits and license

- The agents strip (`mods/phantom-office/`: code and pixel art) is the Office scene from
  [DustyPolk/herdr-office](https://github.com/DustyPolk/herdr-office), MIT, restyled as a thieves' hideout:
  the coworkers and furniture are recoloured by `tools/thief-sprites.py` and `tools/hideout-props.py`, the
  room is redrawn, and the scene scales down to fit narrow strips. Its art was made with [PixelLab](https://pixellab.ai). Licence text:
  `mods/phantom-office/LICENSE`.
- The rest of the layout (theme, sidebar, targets, status bar, report) is original.
- [Anton](https://fonts.google.com/specimen/Anton) by Vernon Adams is under the SIL Open Font
  License 1.1, see `mods/phantom-kit/fonts/OFL.txt`.
