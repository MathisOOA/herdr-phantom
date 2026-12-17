# Phantom Heist for Herdr

A heist-crew layout for Herdr: your agents as a crew of pixel thieves,
your Asana tasks as targets, and your Claude Code spend in the status bar.

![The Hideout](preview.png)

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

## Spending budgets

In Herdr settings, add `"phantom": { "budget5h": 50, "budget7d": 400 }` (dollars) to show
meters on the 5H and 7D chips.

## Your own crew art

Replace or add sprites in `mods/phantom-office/sprites/`; see its
[README](mods/phantom-office/sprites/README.md). `node tools/make-sprites.mjs` regenerates
the default crew.

## Development

```sh
npm test
herdr-app check ~/.config/herdr-app/mods/phantom-office   # and the other mods
```

## Credits and license

- The crew, sprites and layout are original. No characters, logos or art from any game are included.
- [Anton](https://fonts.google.com/specimen/Anton) by Vernon Adams is under the SIL Open Font
  License 1.1, see `mods/phantom-kit/fonts/OFL.txt`.
