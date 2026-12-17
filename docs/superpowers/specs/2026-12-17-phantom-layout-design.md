# Phantom Heist: a Herdr layout — design

Date: 2026-12-17 · Status: draft for approval

## Intent

A personal Herdr layout (to be open-sourced later) that keeps the structure of the
reference screenshot the person shared (sidebar with spaces / "needs you" / tasks,
an "office" strip of agents on top, terminal in the middle, Files + Git on the right,
a chip status bar at the bottom, and a Stats page) and dresses it in a bold
"phantom thief heist" style: red, black and white, sharp diagonal cuts, cut-out
"ransom note" titles, calling cards, halftone dots.

Why: the person wants one window where their **job tasks are always clearly in view**
next to their agents, and enjoys a strong, playful look while working.

References: `docs/reference/layout.png` (the main window) and `docs/reference/stats.png`
(the Stats page). "The reference" below means these two images.

## Goals

1. A layout `phantom` the person can switch to (`layout.switch`), next to Herdr's own.
2. **Tasks panel** listing the person's own assigned tasks, with Asana as the source now and
   Jira added about a week later without rebuilding the panel.
3. **Office strip**: one desk per agent with an original masked-thief character whose
   pose follows the agent's status.
4. **Stats page** (AI usage from local Claude Code logs) and a **status bar** of chips.
5. A full theme (`themes/phantom.json`) plus a bundled display font.

## Non-goals

- Rewriting Herdr's shipped spaces / agents / tabs / pane / Files / Changes mods (approach A).
- Two-way task editing (no creating, completing or moving tasks in v1, apart from opening them
  in the browser and running the local timer).
- Exact plan-quota percentages (the local logs don't contain them; see Stats).

## Anti-goals (a failure even if it works)

- **Any Persona 5 / Atlus material**: no character likenesses (Joker, Skull, Panther, Morgana, …),
  names, logos, catchphrases, fonts ripped from the game, music or sounds. The crew,
  their codenames and all copy are original. The style vocabulary (red/black/white,
  diagonal cuts, cut-out letters, calling cards, halftone) is fair game.
- Secrets in the repo: the Asana/Jira token must never be committed.
- Battery-eating animation: no `cx.timer`-driven animation (AGENTS.md "Animate natively").
- Editing Herdr's shipped files (they get reset on every start).

## Constraints (from `~/.config/herdr-app/AGENTS.md`, Herdr 0.1.21)

- Layout = JSON tree in `layouts/<name>.json`; mods = GPUI JavaScript in `mods/<name>/`
  (no HTML/CSS/DOM, no `setTimeout`); live reload; `<name>.error` files on bad edits.
- Mods can `exec`, `fetch`, read files in home, write under `~/.config/herdr-app`.
- Every mod must pass `herdr-app check mods/<name>` (use `checking()` to skip side effects).
- `herdr-app shot` gives a PNG of the window to verify the look.
- Shared-layout convention (herdr.dev): folder with `layouts/`, `mods/`, `RECIPE.md`, `preview.png`.

## Approaches considered

- **A. Clone `main`, restyle, add new mods (chosen by the person).** Shipped panels
  (spaces, agents, terminal, Files, Changes) stay Herdr's and follow the theme; four new
  mods carry the bold look. Trade-off: shipped panels keep their rounded, regular shapes.
- B. Rewrite every panel like Herdr 98: full look everywhere, about double the work, and
  Herdr updates no longer fix those panels.
- C. Theme + floating widgets on `main`: cheap, but doesn't match the reference layout.

## The design

### Repository and install

Source repo: `~/Desktop/Dev/herdr-phantom/`, laid out like a Herdr home so it can be
shared as-is:

```
layouts/phantom.json        layouts/phantom.svg (preview)
themes/phantom.json
mods/phantom-kit/           shared UI helpers (cut-out title, diagonal chip, card) + fonts/
mods/phantom-office/        office strip + sprites/
mods/phantom-tasks/         tasks panel + sources/asana.js (+ jira.js later)
mods/phantom-stats/         stats page + bin/usage.mjs (log aggregator)
mods/phantom-status/        bottom chip bar
tests/                      node --test for pure logic
RECIPE.md  preview.png  install.sh
```

`install.sh` copies or symlinks `layouts/`, `themes/` and `mods/phantom-*` into
`~/.config/herdr-app`. Builder: try symlinks first. If Herdr doesn't follow them for
live reload or assets, copy instead. All mod names are prefixed `phantom-` so they
can't clash.

### Layout tree (`phantom`, built from `layout.clone main`)

```
root row  (titlebar none, traffic lights, theme "phantom")
├─ sidebar column 280px
│   ├─ shipped sheet-side top (search/run)
│   ├─ shipped sheet-side spaces
│   ├─ shipped sheet-side agents       ("Needs you" equivalent)
│   ├─ phantom-tasks                   weight 2
│   └─ shipped sheet-side foot
└─ work column
    ├─ shipped sheet-tabs              46px
    ├─ phantom-office                  ~190px, hideable
    ├─ work-body row
    │   ├─ main  {tab: active}  pane frames: 2px border, red focus line
    │   └─ panel stack (shipped files | changes), 368px
    └─ phantom-status                  44px
```

Stats opens as its own tab (`tab.new {mod: "phantom-stats"}`), from the status bar's
Stats chip and a palette entry, like the "Stats" tabs in the reference.

### Theme and look

- `themes/phantom.json`: near-black canvas (`#0b0b0b`), chrome `#000000`, surface `#151515`,
  foreground `#f4f1ea` (paper white), accent `#e5161d` (thief red), accent_foreground white,
  border `#2b2b2b`. Status colors: working = red, blocked = white text on red,
  done = `#ffd21f` (gold), idle = `#7a7a7a`. ANSI palette readable on black.
- Font: one bold condensed display font under an open license (e.g. Anton or Bebas Neue, OFL)
  bundled in `mods/phantom-kit/fonts/`, used for titles and chips. Body text stays Geist,
  and terminals stay JetBrains Mono.
- `phantom-kit` helpers:
  - **cutout(text):** each letter in its own box, alternating black/white/red with
    small offsets and size jitter, deterministic per string.
  - **slant chip:** a parallelogram look, faked with skewed edge blocks if GPUI has no
    transforms (builder's call).
  - **calling-card** notification style.
  - **halftone dot** background as an SVG asset.

### Office strip (`phantom-office`)

- One desk per agent from `agents()` **across all spaces** (as the reference's office shows
  every agent), in the shared navigation order. *(Builder's call, settled in review.)* Always at least
  4 desks: the empty ones read "FREE DESK", as in the reference. The strip scrolls
  horizontally past the visible width.
- On the left: a cut-out "THE HIDEOUT" title, plus working / blocked / done counts.
- Each desk shows its thief, the agent/tab name, its status and how long it has been in
  that status (`since`). Clicking a desk runs `agent.focus` on that agent.
- **The crew:** 4 original thieves. A thief stays with its agent for the agent's whole
  life: the agent address → thief mapping is kept in `localStorage`, and a new agent gets
  the least-used thief. *(Builder's call, settled in review.)* The four:
  - **Ace:** red-gloved leader in a long tailcoat with a domino mask
  - **Brute:** spiked iron mask, bomber jacket
  - **Lynx:** cat-eared acrobat, red bodysuit with zipper detail
  - **Pip:** small round mascot in a bandit mask
  Codenames and designs are placeholders the person may rename. None may resemble
  game characters.
- **Poses per status:**
  - **idle:** seated, mask pushed up
  - **working:** typing, with a 2-frame bob through `.loop("top")`
  - **blocked:** a calling card slams in over the desk and pulses
  - **done:** a victory pose with a gold "MISSION CLEAR!" burst
- **Sprites:** pixel art authored as SVG (rect grids), 64×64 logical, at
  `mods/phantom-office/sprites/<thief>/<status>.svg`. A `.png` with the same name wins
  if it exists. `sprites/README.md` documents the sizes and states so the person can
  swap in their own art. This is the "swappable sprites" feature.

### Tasks panel (`phantom-tasks`)

- **Normalized task:** `{ id, title, url, due, estimateMinutes, priority: high|normal|low|null,
  bucket: in_progress|to_start|blocked|review|other, source }`.
- **Sources** in `sources/<name>.js`, each exporting `async list(config) → Task[]`.
  - **Asana (v1):** the buckets are the **sections (columns) of the shared project
    board "P3 - Le Lab"** (the person's answer).
    - Fetch the person's incomplete tasks in the configured workspace with REST: first
      `GET /users/me`, then `GET /tasks?assignee=me&workspace=…&completed_since=now` (paginated).
      Fields: name, due_on, permalink_url, memberships.project.name, memberships.section.name,
      custom_fields.
    - A task's bucket comes from its membership in the configured project (matched by gid,
      resolved once from the name "P3 - Le Lab"). That section's name goes through `bucketMap`.
    - A task assigned to the person but not in that project gets bucket `other`, so it shows
      only under "All".
    - The default `bucketMap` matches section names case-insensitively on "progress" →
      in_progress, "start"/"to do"/"todo" → to_start, "block" → blocked, "review" → review.
    - The setup card lists the project's real section names, so the person can correct the
      map. *(Exact section names are unknown until the token exists: builder's call.)*
    - One workspace, set in config *(builder's call)*.
  - **Jira (next week):** same interface, `/rest/api/3/search` with
    `assignee = currentUser() AND statusCategory != Done`.
- **Config:** `mods/phantom-tasks/config.local.json`, which is git-ignored and holds
  `{ source, token, workspace, project, bucketMap, estimateField, priorityField }`, with
  `project` set to "P3 - Le Lab" for Asana.
  - `bucketMap` maps a section or status name to a bucket.
  - The defaults match the reference: In progress, To start, Blocked, Review.
  - If the file is missing, the panel shows a short setup card explaining what to put in it.
- **UI** (mirrors the reference):
  - a header with a cut-out "TARGETS" title, the count and a refresh button
  - filter chips: Active (= in progress + to start) / Blocked / Review / All, with counts
  - grouped lists with section rules
  - each card: a colored left bar by bucket, a truncated title, chips for due date
    (red if overdue), estimate and priority (HIGH in red), a timer button and a ▶ open button
- **Refresh** on open, every 5 minutes while the window is visible, and on click.
  On a network error, keep the last list (cached in `localStorage`) and show a small
  "offline" tag.
- **Timer:** one running timer at a time. Its state goes in `setShared("phantom.timer",
  {taskId, title, startedAt})` so the status bar can show it. Elapsed time is computed
  from `startedAt` and rendered at most once a minute. No time is sent to Asana in v1.

### Stats (`phantom-stats`) and status bar (`phantom-status`)

- **Aggregator:** `bin/usage.mjs` (Node, run via `exec("node", …)`). It reads
  `~/.claude/projects/*/*.jsonl` (about 1 GB today, so it must be incremental). It caches
  per-file byte offsets and daily totals in `~/.config/herdr-app/data/phantom-stats/cache.json`
  and prints JSON:
  - per day, model, project and session: input/output/cache tokens, message count and
    API-equivalent cost
  - rolling 5h and 7d totals
  - the current session's last-turn context tokens
- **"Current session"** *(builder's call, settled in review)*: Herdr's agent data doesn't link
  an agent to a log file. So the current session is the most recently written `.jsonl` in the
  project folder matching the focused pane's `cwd` (encoded the way Claude Code does:
  `/` → `-`). The model and ctx chips show "—" when the focused agent isn't Claude Code
  (`app`), when nothing is focused, or when no log matches. With two Claude agents in the
  same folder, they may show the more recently active one. This limit is accepted.
- **Prices:** a per-model table in `bin/prices.json`, which the builder fills from current
  Anthropic pricing (use the claude-api reference). An unknown model counts as $0 and is
  flagged.
- **Stats page** (mirrors reference image 2), with a cut-out "HEIST REPORT" title:
  - tabs: Overview / Models & Projects / Habits / Trends / Time
  - v1 fully builds **Overview**:
    - stat cards: spend 30d, sessions, active days, cache hit rate, tool calls per prompt
    - a 30-day daily spend bar chart, with the hovered bar showing day and amount
    - most expensive days (top 6)
  - Models & Projects is a simple table. Habits, Trends and Time show
    "coming soon" in v1 (builder may build them if cheap).
- **Status bar chips:**
  - agents idle/working count
  - model of the focused agent's session
  - git branch (from `spaces()`)
  - **5h** and **7d**: spend in the window, with a meter against an optional
    `budget5h`/`budget7d` set in `settings`. Without a budget, the meter is omitted and only $
    shows. Real plan-quota % isn't in the logs.
  - total $ over 30d
  - **ctx**: last-turn context tokens ÷ the model's context window
  - Stats (opens the page)
  - Timer (the running task timer, click stops it)
  - square action buttons on the right for palette, files, changes and the task source's
    web page
- **Refresh:** the status bar runs the aggregator every 60 s while visible, and the Stats
  page runs it on open and on Refresh.

## Testing

Pure logic lives in plain ES modules with no `herdr` imports, tested with `node --test` first
(the person works test-first):

- Asana/Jira response → normalized tasks and buckets
- bucket filter counts
- log lines → daily totals and cost
- incremental offsets
- the rolling 5h/7d windows
- ctx %
- the sprite file resolution (png beats svg)

Fixture inputs and expected values go in test fields, not comments. UI mods must pass
`herdr-app check`, and the look is verified with `herdr-app shot` against the reference.

## Left to the builder

- Exact pixel art, spacing and the font choice among OFL options
- How to fake skew in GPUI
- The aggregator's cache format
- Asana pagination details
- The palette entries
- The `preview.svg` and the RECIPE.md text (written from the real files at the end)
