# Office-style agents strip for Phantom — design (short, approved 2026-12-17)

**Why:** the person dislikes the thief sprites. They want Phantom's layout kept, but the
agents section (the strip under the tabs) to look and behave like the Office layout
(github.com/DustyPolk/herdr-office): chibi coworkers at desks, cooler, couch, cat.

**Goals:** the `phantom-office` mod renders Office's scene; everything else in Phantom is unchanged
(black/red theme, Anton font, sidebar, Asana targets, tabs, status bar).

**Non-goals:** redrawing art; changing the other mods; the earlier "hideout scene" spec
(`2026-12-17-hideout-scene-design.md`) and the thief sprites, which are superseded.

**Anti-goals:** losing the person's uncommitted work; any network call (weather stays off);
pushing to GitHub.

## Approaches
1. **Copy Office's mod into `mods/phantom-office/` (chosen).** MIT licence, same code, same assets,
   keeps the layout's `mod: phantom-office` reference and `install.sh` working.
2. Ship it as a separate `mods/office` and point the layout at it: cleaner provenance but leaves the
   dead `phantom-office` mod and needs `install.sh` and the layout edited.
3. Redraw the scene in Phantom's palette: wanted by nobody, very large.

## Decisions
- Keep the sidebar's agents list (Office removed it; Phantom uses it). Person can ask to remove it.
- Strip stays cream/pastel on the black/red frame; tint later only if it looks wrong on screen.
- Keep `LICENSE` text for DustyPolk's MIT and credit it in the README.
- Park the uncommitted work on branch `wip-hideout-scene` before replacing anything.
- Commit locally as the repo's own identity (MathisOOA account), no push.

## Left to the builder
Strip height (Office default 250 px vs Phantom's 210 px), the `keys.json` entry, README/RECIPE wording,
`.gitignore` for generated `gpui-kit.d.ts`/`jsconfig.json`, preview.png refresh.
