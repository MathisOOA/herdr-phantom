# Phantom Heist Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Herdr layout `phantom` (theme, tasks panel on Asana "P3 - Le Lab", office strip of original thieves, stats page, chip status bar), developed in `~/Desktop/Dev/herdr-phantom` and installed into `~/.config/herdr-app`.

**Architecture:** Clone of Herdr's `main` layout tree, reusing the shipped `sheet-side`, `sheet-tabs`, `files` and `changes` mods, plus four new `phantom-*` GPUI mods and a shared `phantom-kit`. Every piece of logic that can be pure lives in plain ES modules (`lib/*.js`, no `herdr` import) tested with `node --test`. The mods' `main.js` files only render and wire. Log aggregation runs out of process (`node bin/usage.mjs`) through `exec`.

**Tech Stack:** Herdr 0.1.21 mods (gpui-kit JS, `herdr` module), Node 22 (`node --test`, ESM), Asana REST v1, SVG pixel art.

**Spec:** `docs/superpowers/specs/2026-12-17-phantom-layout-design.md` (read it with this plan). Visual references: `docs/reference/layout.png`, `docs/reference/stats.png`.

## Global Constraints

- **No Persona 5 / Atlus material:** no character likenesses, names, logos, catchphrases, game fonts, music or sounds. The crew is Ace, Brute, Lynx and Pip, all original. Copy strings: "THE HIDEOUT", "TARGETS", "HEIST REPORT", "MISSION CLEAR!", "FREE DESK".
- **Tokens:** never committed. `mods/phantom-tasks/config.local.json` and `data/` are git-ignored.
- **Animation:** no `cx.timer`-driven animation. Use `.frames`, `.loop` and `.transition` only. Timers are for data, and stop when `window()?.visible` is false.
- **Herdr's shipped files:** never edit them. Mod names all start with `phantom-`.
- **Every mod** passes `herdr-app check ~/.config/herdr-app/mods/<name>`. Guard side effects with `if (checking()) return;`.
- **Theme colors:** canvas `#0b0b0b`, chrome `#000000`, surface `#151515`, foreground `#f4f1ea`, accent `#e5161d`, accent_foreground `#ffffff`, border `#2b2b2b`, working `#e5161d`, blocked `#e5161d` (white text), done `#ffd21f`, idle `#7a7a7a`.
- **Display font:** an OFL-licensed one (Anton), bundled in `mods/phantom-kit/fonts/` along with its `OFL.txt`.
- **Test data:** fixture inputs and expected values are fields in the test code, never only comments.
- **Commits:** commit when each task is done and green, with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No push.
- **Paths:** the repo is `~/Desktop/Dev/herdr-phantom` (REPO), Herdr's home is `~/.config/herdr-app` (HOME_H).

## Review Focus

1. **No `config.local.json` or an invalid token (401):** the tasks panel shows the setup card or an "auth failed" card. It never throws or shows a blank panel. Test in Task 3 (`fetchAsana` maps a 401 to `{error:"auth"}`).
2. **Network down or Asana 429:** the last cached list stays visible with an "offline" tag. Test in Task 3 (`fetchAsana` maps a 429 or network rejection to `{error:"offline"}`).
3. **A log file being written right now (last line partial):** the partial line is skipped, and the offset stays at the last complete newline so the line is counted next run. Test in Task 5.
4. **A log file shrunk or replaced (size < stored offset):** the file is re-read from 0 and not double counted. Test in Task 5.
5. **Day buckets:** days use the machine's local date, not UTC. A 23:30 local message counts on that local day. Test in Task 5.

---

### Task 1: Repo, install script, theme

**Files:**
- Create: `REPO/.gitignore`, `REPO/package.json`, `REPO/install.sh`, `REPO/themes/phantom.json`, `REPO/tests/theme.test.js`

**Interfaces:**
- Produces: theme name `phantom`; `install.sh [--copy]` links (default) or copies `layouts/phantom.*`, `themes/phantom.json`, `mods/phantom-*` into HOME_H.

- [ ] **Step 1:** `git init` in REPO (the spec and docs already exist there). Add a `.gitignore` with `node_modules/`, `mods/phantom-tasks/config.local.json`, `*.local.json`, `.DS_Store`. Add a `package.json` with `{"type":"module","scripts":{"test":"node --test tests/"}}`.
- [ ] **Step 2: Write the failing test** `tests/theme.test.js`:
  - `theme has 16 ansi #rrggbb colors`
  - `theme colors match spec`: assert `colors.accent === "#e5161d"`, `colors.done === "#ffd21f"`, `background === "#0b0b0b"`, `colors.chrome === "#000000"`
  - every value in the file matches `/^#[0-9a-f]{6}$/i`
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (the file is missing).
- [ ] **Step 4:** Write `themes/phantom.json` in the AGENTS.md theme format, with the Global Constraints colors. Pick ANSI colors readable on black, with ansi1/9 in the red family.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Write `install.sh`, which uses `ln -sfn` per item, or `cp -R` with `--copy`. Run it.
  - Check that `herdr-app do app.theme '{"name":"phantom"}'` applies and that no `*.error` file appears in HOME_H.
  - Then switch back to the previous theme.
  - If Herdr ignores symlinked folders (no live reload or no assets), make `--copy` the default and note it in the script header.
- [ ] **Step 7:** Commit with "chore: scaffold repo, install script and phantom theme".

### Task 2: phantom-kit (shared look)

**Files:**
- Create: `REPO/mods/phantom-kit/lib/cutout.js`, `mods/phantom-kit/ui.js`, `mods/phantom-kit/mod.json` (`{"place":"none"}`), `mods/phantom-kit/fonts/Anton-Regular.ttf` + `OFL.txt` (from Google Fonts), `mods/phantom-kit/art/halftone.svg`, `tests/cutout.test.js`

**Interfaces:**
- Produces:
  - `cutoutStyle(text: string) → Array<{ch, bg: "ink"|"paper"|"red", size: number, dy: number}>` in `lib/cutout.js`
  - `ui.js` exports:
    - `cutout(t, text, baseSize)`: an element
    - `slantChip(t, {label, icon?, active?, onClick?, id})`
    - `card(t, children)`
    - `meter(t, ratio, cells=10)`
- Other mods import these with a relative path (`../phantom-kit/ui.js`). If Herdr doesn't allow cross-mod imports (check with `herdr-app check`), copy `ui.js` into each mod at install time from `install.sh` and note that.

- [ ] **Step 1: Write the failing tests:**
  - `cutoutStyle is deterministic`: two calls on "TARGETS" are deep-equal.
  - `spaces stay plain`: `cutoutStyle("A B")[1].bg === null`.
  - `bg cycles and never repeats twice in a row` on "HEIST REPORT".
  - `size within ±15% and dy within ±3`: `baseSize=1` scale, `size ∈ [0.85,1.15]`, `dy ∈ [-3,3]`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `cutoutStyle` with a string-hash seeded PRNG (mulberry32 on an FNV-1a hash of the text). Then implement `ui.js` with gpui-kit:
  - Each letter is a boxed `div` with ink/paper/red background, `font_family("Anton")`, and offsets from `dy`.
  - Fake the slant with a 6px darker wedge on each end. If `gpui-kit.d.ts` offers a rotation or skew, use that instead.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Run `herdr-app check HOME_H/mods/phantom-kit`. Expected: no errors (place none, no view needed; if check demands a `main.js`, add a tiny demo view rendering `cutout(theme(),"THE HIDEOUT",28)`).
- [ ] **Step 5:** Commit with "feat(kit): cut-out titles, chips, meter, display font".

### Task 3: Tasks logic (Asana source)

**Files:**
- Create: `REPO/mods/phantom-tasks/lib/tasks.js`, `mods/phantom-tasks/sources/asana.js`, `mods/phantom-tasks/config.example.json`, `tests/tasks.test.js`, `tests/asana.test.js`

**Interfaces:**
- Produces:
  - `type Task = {id, title, url, due: "YYYY-MM-DD"|null, estimateMinutes: number|null, priority: "high"|"normal"|"low"|null, bucket: "in_progress"|"to_start"|"blocked"|"review"|"other", source: "asana"|"jira"}`
  - `bucketFor(sectionName: string|null, bucketMap: Record<string,string>) → bucket`. The default map is `DEFAULT_BUCKET_MAP = {progress:"in_progress", start:"to_start", "to do":"to_start", todo:"to_start", block:"blocked", review:"review"}`, matched case-insensitively by substring, first match in key order.
  - `filterTasks(tasks, filter: "active"|"blocked"|"review"|"all") → Task[]`, where active means in_progress + to_start.
  - `counts(tasks) → {active, blocked, review, all}`
  - `groupForDisplay(tasks) → Array<{bucket, label, tasks}>`, ordered in_progress ("IN PROGRESS"), to_start ("TO START"), blocked ("BLOCKED"), review ("REVIEW"), other ("OTHER"), with empty groups dropped. Inside a group, sort by due ascending, nulls last.
  - `isOverdue(task, today: "YYYY-MM-DD") → boolean`
  - `normalizeAsana(raw, {projectGid, bucketMap, estimateField, priorityField}) → Task`
  - `async fetchAsana(config, fetchFn) → {tasks: Task[], sections: string[]} | {error: "auth"|"offline"|"config", detail}`. It resolves the project gid by name from `/workspaces/{ws}/projects`, lists `/projects/{gid}/sections` for `sections`, then pages `/tasks?assignee=me&workspace=…&completed_since=now&opt_fields=…&limit=100` through `next_page.offset`.
  - Config file shape: `{source:"asana", token, workspace, project:"P3 - Le Lab", bucketMap?, estimateField?, priorityField?}`

- [ ] **Step 1: Write the failing tests** with fixtures as constants in the test file:
  - **Bucket mapping:** `bucketFor("In Progress") === "in_progress"`, `bucketFor("À faire / To do") === "to_start"`, `bucketFor("Blocked 🚧") === "blocked"`, `bucketFor("Code review") === "review"`, `bucketFor("Backlog") === "other"`, `bucketFor(null) === "other"`.
  - **Normalizing a task in two projects:** the membership whose `project.gid === "P3"` decides, so a task with memberships `[{project:{gid:"X"},section:{name:"Review"}},{project:{gid:"P3"},section:{name:"In progress"}}]` becomes `"in_progress"`. A task without a P3 membership becomes `"other"`.
  - **Priority and estimate custom fields:**
    - enum "High" or "Haute" → `"high"`
    - number estimate `8` with unit hours → `estimateMinutes: 480` (assume hours when `estimateField` names a number field)
    - fields missing → `null`
  - **Filters, counts and grouping** on a 6-task fixture: `counts` gives `{active:3, blocked:1, review:1, all:6}`. Grouping order and the due-date sort are as above.
  - **isOverdue:** due `"2026-12-16"` with today `"2026-12-17"` → true; null → false.
  - **fetchAsana with a fake `fetchFn`:** two pages get concatenated; 401 → `{error:"auth"}`; 429 → `{error:"offline"}`; rejected promise → `{error:"offline"}`; project name not found → `{error:"config", detail}` listing the available project names; missing token → `{error:"config"}` without calling fetch.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `lib/tasks.js` and `sources/asana.js` (base `https://app.asana.com/api/1.0`, header `Authorization: Bearer <token>`). Write `config.example.json` with placeholders and `"project": "P3 - Le Lab"`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with "feat(tasks): Asana source and task bucketing".

### Task 4: Tasks panel UI

**Files:**
- Create: `REPO/mods/phantom-tasks/main.js`, `mods/phantom-tasks/mod.json` (`{"place":"none","palette":[{"title":"Phantom: refresh targets","command":"phantom-tasks.refresh"}]}`)

**Interfaces:**
- Consumes:
  - `fetchAsana`, `filterTasks`, `counts`, `groupForDisplay` and `isOverdue` (Task 3)
  - `cutout`, `slantChip`, `card` (Task 2)
- Produces: shared key `"phantom.timer"` = `{taskId, title, url, startedAt: epochMs} | null`, which Task 7 reads.

- [ ] **Step 1:** Build `main.js`:
  - **Loading:** read config with `readTextFile(appHome()+"/mods/phantom-tasks/config.local.json")`. A missing file shows the setup card. The card explains the token, workspace gid and project, and lists `sections` once a fetch succeeds.
  - **Refresh:** on init (skipped when `checking()`), every 300 000 ms while `window()?.visible`, on the refresh button and on the `phantom-tasks.refresh` command.
  - **Cache:** the last good `{tasks, at}` goes in `localStorage["phantom.tasks"]`. On error, render the cache plus a tag: "offline" or "auth failed".
  - **Layout** as in the reference: header `cutout("TARGETS")` + count + refresh button; filter chips Active/Blocked/Review/All with counts (active filter = accent fill); groups with rules; cards with a left bar colored by bucket (in_progress accent, to_start `#f4f1ea`, blocked `#7a7a7a`, review done-gold), a truncated title, chips for due (accent when overdue), estimate "est 8h"/"est 15m" and "HIGH" in accent.
  - **Card buttons:** the timer button toggles `setShared("phantom.timer", …)`, keeping only one running. The ▶ button runs `exec("open", [task.url])`.
- [ ] **Step 2:** Run `./install.sh` and `herdr-app check HOME_H/mods/phantom-tasks`. Expected: pass.
- [ ] **Step 3: Manual check.** Open the mod with `herdr-app do tab.new '{"mod":"phantom-tasks"}'` and run `herdr-app shot /tmp/…/tasks.png`. With no config, the setup card shows. With the person's real config, the tasks group correctly. (The person creates `config.local.json` with their Asana token; don't ask for the token in chat. Point them at the file.)
- [ ] **Step 4:** Commit with "feat(tasks): targets panel UI with timer".

### Task 5: Usage aggregator

**Files:**
- Create: `REPO/mods/phantom-stats/lib/usage.js`, `mods/phantom-stats/bin/usage.mjs`, `mods/phantom-stats/bin/prices.json`, `tests/usage.test.js`

**Interfaces:**
- Produces:
  - `parseLine(line: string) → null | {ts: number, day: "YYYY-MM-DD" (local), model, sessionId, cwd, input, output, cacheRead, cacheWrite, toolUses: number, isUserPrompt: boolean}`. Assistant lines with `message.usage` count. User lines whose content is not a tool_result set `isUserPrompt`. `toolUses` is the number of `tool_use` blocks.
  - `costOf(rec, prices) → number` (USD). `prices[model] = {input, output, cacheRead, cacheWrite}` per million tokens. An unknown model costs 0 and adds the model to `unknownModels`.
  - `readIncrement(text: string, fromOffset: number) → {lines: string[], nextOffset: number}`. Only complete newline-terminated lines are returned, and `nextOffset` stays at the last newline.
  - `encodeProjectDir(cwd: string) → string`. Every char outside `[A-Za-z0-9-]` becomes `-` (`/Users/a/.b` → `-Users-a--b`), which matches the folders in `~/.claude/projects`.
  - `aggregate(records, now: number) → Summary`, where `Summary = {days: {[day]: {cost, sessions:Set→count, messages, input, output, cacheRead, cacheWrite}}, byModel, byProject, last5h:{cost}, last7d:{cost}, last30d:{cost, sessions, activeDays, cacheHitRate, toolCallsPerPrompt}, topDays: [{day,cost}]×6, unknownModels: string[]}`
    - cacheHitRate = cacheRead / (cacheRead + input + cacheWrite)
  - `currentSession(projectsDir, cwd) → {model, contextTokens, contextWindow, file} | null`. It takes the newest `.jsonl` in `projectsDir/encodeProjectDir(cwd)`. `contextTokens` = the last assistant usage's input + cacheRead + cacheWrite. `contextWindow` comes from `prices[model].context`, default 200000.
  - CLI: `node bin/usage.mjs [--cwd <dir>]` prints `JSON.stringify({summary, current})` with Sets turned into counts. The cache lives in `~/.config/herdr-app/data/phantom-stats/cache.json` as `{files: {[path]: {offset, size}}, records: [...]}`, pruned to 35 days.
- [ ] **Step 1: Write the failing tests** (fixtures are JSON line strings in the test):
  - `parseLine` on a real-shaped assistant line (fields like the `usage` object recorded in the spec's research: `input_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`, `output_tokens`) gives the numbers. Non-JSON and lines without usage → null.
  - **Local day:** with `TZ=America/Toronto` set in the test (`process.env.TZ` before import), timestamp `2026-12-17T04:30:00Z` → day `"2026-12-16"`.
  - **Partial line:** `readIncrement("a\nb\nc", 0)` → lines `["a","b"]`, nextOffset 4.
  - **Truncation:** the CLI helper `planRead({offset: 500, size: 100})` → `{from: 0, reset: true}` (export `planRead` from `lib/usage.js`).
  - `encodeProjectDir("/Users/mathisada/.config/herdr-app") === "-Users-mathisada--config-herdr-app"`
  - **Windows:** with records at now-1h, now-6h and now-3d, `last5h` has 1 record and `last7d` has 3.
  - **costOf:** with prices `{m:{input:3,output:15,cacheRead:0.3,cacheWrite:3.75}}`, 1M input + 1M output → 18. An unknown model → 0 and is listed.
  - **cacheHitRate** on a fixture where `cacheRead 98, input 1, cacheWrite 1` → 0.98.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `lib/usage.js` and the CLI. Fill `prices.json` from current Anthropic pricing: load the `claude-api` skill reference for model ids and $/MTok, include `context` per model, and cover every model id seen in the person's logs (`grep -ho '"model":"[^"]*"' ~/.claude/projects/*/*.jsonl | sort -u`).
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Then time `node mods/phantom-stats/bin/usage.mjs`. Expected: first run under 60 s, second run under 2 s, valid JSON on stdout.
- [ ] **Step 5:** Commit with "feat(stats): incremental Claude log aggregator".

### Task 6: Stats page UI

**Files:**
- Create: `REPO/mods/phantom-stats/main.js`, `mods/phantom-stats/mod.json` (`{"place":"none","palette":[{"title":"Phantom: heist report","command":"tab.new","args":{"mod":"phantom-stats"},"words":"stats usage cost"}]}`)

**Interfaces:**
- Consumes:
  - the CLI JSON (Task 5), via `exec("node", [appHome()+"/mods/phantom-stats/bin/usage.mjs"], {timeout: 120000})`
  - kit helpers (Task 2)

- [ ] **Step 1:** Build the page to mirror `docs/reference/stats.png` in the phantom look:
  - **Header:** `cutout("HEIST REPORT")` with the subtitle "Last 30 days · spend is API-equivalent, from your local logs" and a Refresh chip.
  - **Tabs** (slant chips): Overview / Models & Projects / Habits / Trends / Time.
  - **Overview, five stat cards:**
    - SPEND, 30D: `$` + "$X in last 7d"
    - SESSIONS: "$Y per session"
    - ACTIVE DAYS: "n/30"
    - CACHE HIT RATE: %, in done-gold when ≥ 90%
    - TOOL CALLS: per prompt
  - **Daily spend:** 30 bars, `div` heights scaled to the max, today's bar in accent and the others in `#5a1013`. Hovering a bar shows "day · $".
  - **Most expensive days:** top 6.
  - **Models & Projects:** two simple tables.
  - **Habits / Trends / Time:** a "coming soon" card.
  - **Unknown models:** a footnote when `unknownModels` isn't empty.
  - **Loading:** run on init (not when checking) and on Refresh, with a loading state.
- [ ] **Step 2:** Run `herdr-app check HOME_H/mods/phantom-stats`. Expected: pass. Open it from the palette entry and take a `herdr-app shot`. Compare against the reference: cards row, chart, and both bottom sections present.
- [ ] **Step 3:** Commit with "feat(stats): heist report page".

### Task 7: Status bar

**Files:**
- Create: `REPO/mods/phantom-status/main.js`, `mods/phantom-status/mod.json` (`{"place":"none"}`), `mods/phantom-status/lib/chips.js`, `tests/chips.test.js`

**Interfaces:**
- Consumes:
  - CLI `--cwd` output (Task 5)
  - shared `"phantom.timer"` (Task 4)
  - `agents()`, `focused()`, `spaces()`, `panes()`
- Produces: none.

- [ ] **Step 1: Write the failing tests** for `lib/chips.js`:
  - `agentCountLabel([{status:"idle"},{status:"working"},{status:"idle"}]) === "1 working · 2 idle"`; `[]` → `"no agents"`.
  - `ctxLabel({contextTokens: 40000, contextWindow: 200000}) === {text:"20%", ratio:0.2}`; null → `{text:"—", ratio:null}`.
  - `budgetMeter(30, undefined) === null`; `budgetMeter(30, 100) === 0.3`; capped at 1.
  - `elapsed(startedAt, now)` → `"12m"`, `"1h 05m"`.
  - `money(1867.4) === "$1,867"`; `money(17.2) === "$17"`; `money(0.4) === "$0.40"`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `lib/chips.js`. Then build `main.js`, a horizontal row of slant chips as in the reference's bottom bar:
  - **agents:** the label
  - **model:** `current.model`, or "—" when the focused agent's `app` isn't Claude
  - **branch:** the focused space's `branch`
  - **5h:** $ + meter (budget from `settings().phantom?.budget5h`, read as optional)
  - **7d:** $ + meter (`budget7d`)
  - **30d $**
  - **ctx:** % + meter
  - **Stats:** runs `tab.new {mod:"phantom-stats"}`
  - **Timer:** the shared timer's elapsed time; a click sets it to null; "Timer" when none is running
  - **Square accent buttons on the right:** palette `app.palette` (verify the command name with `herdr-app commands`), Files and Changes (the same commands the shipped `sheet-tabs` uses for its Files/Changes buttons, found by reading `mods/sheet-tabs/main.js`), and Asana (`exec("open", ["https://app.asana.com"])`)
  - **Refresh:** the CLI every 60 000 ms while visible and whenever `focused().cwd` changes. Timer text updates once a minute.
- [ ] **Step 4:** Run `npm test` (PASS) and `herdr-app check HOME_H/mods/phantom-status` (pass).
- [ ] **Step 5:** Commit with "feat(status): chip status bar".

### Task 8: Office strip and the crew

**Files:**
- Create:
  - `REPO/mods/phantom-office/lib/crew.js`
  - `mods/phantom-office/main.js`
  - `mods/phantom-office/mod.json` (`{"place":"none"}`)
  - `mods/phantom-office/sprites/{ace,brute,lynx,pip}/{idle,working,blocked,done}.svg`
  - `mods/phantom-office/sprites/desk.svg`
  - `mods/phantom-office/sprites/free-desk.svg`
  - `mods/phantom-office/sprites/calling-card.svg`
  - `mods/phantom-office/sprites/README.md`
  - `tests/crew.test.js`

**Interfaces:**
- Produces:
  - `CREW = ["ace","brute","lynx","pip"]`
  - `assignThieves(addresses: string[], saved: Record<string,string>) → Record<string,string>`: keeps saved assignments for live addresses, drops dead ones, and gives each new address the least-used thief (ties go in CREW order).
  - `spritePath(thief, status, exists: (p)=>boolean) → string`: returns `mods/phantom-office/sprites/<thief>/<status>.png` when it exists, else `.svg`. A null or unknown status maps to `idle`.
  - `deskSlots(n) → number` = `max(4, n)`.
  - `tally(agents) → {working, blocked, done, idle}`

- [ ] **Step 1: Write the failing tests:**
  - Stable assignment: `assignThieves(["t1","t2"], {t1:"lynx"})` → `{t1:"lynx", t2:"ace"}`.
  - A dead address is dropped.
  - A 5th agent gets the least-used thief.
  - `spritePath` picks the png when it exists, otherwise the svg, and handles a null status.
  - `deskSlots(0)===4`, `deskSlots(6)===6`.
  - `tally`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `lib/crew.js`.
- [ ] **Step 4: Draw the sprites** as 64×64 SVG pixel grids (`<rect>` per pixel block, `shape-rendering="crispEdges"`), palette black/paper/red plus one accent per thief (Ace red gloves, Brute gunmetal `#6b6f78`, Lynx `#e5161d` suit, Pip gold `#ffd21f`).
  - **Silhouettes,** all original:
    - **Ace:** a tall figure in a long tailcoat with a domino mask
    - **Brute:** broad, with a spiked iron mask and bomber jacket
    - **Lynx:** cat-eared hood, slim bodysuit with a zipper line
    - **Pip:** a small round body with a bandit mask
  - **Poses per status:** idle = seated, mask up; working = hands on keys; blocked = standing, arms up; done = fist raised.
  - **Shared art:** `desk.svg`, `free-desk.svg` (desk only, dimmed), `calling-card.svg` (a red card with a black top-hat-and-star silhouette, not any game logo).
  - **README:** document size, states and the png override.
- [ ] **Step 5:** Build `main.js`:
  - **Left block:** `cutout("THE HIDEOUT")` with the tally lines "n working / n blocked / n done".
  - **Desk strip:** a horizontal scroll strip of `deskSlots` desk cards, 150×200. Each card shows the sprite over the desk, the agent's tab title, a status label, and elapsed time since `since`.
    - working: `.loop("top",{from:0,to:-3,period:500})` on the sprite
    - blocked: calling card with `.loop("opacity",{from:0.5,to:1,period:900})` and an accent card border
    - done: a gold "MISSION CLEAR!" burst
  - **Interaction:** clicking a desk runs `agent.focus {address}` (verify the arg name in `herdr-app commands`). Empty desks say "FREE DESK".
  - **State:** assignments persist in `localStorage["phantom.crew"]`. The `exists` check uses `readTextFile` on the png path once per thief/status, cached.
- [ ] **Step 6:** Run `npm test` (PASS) and `herdr-app check HOME_H/mods/phantom-office` (pass). Start two test agents with `hc run --keep --label herdr.space=<id> --label herdr.tab=<id> -- claude`, take a `herdr-app shot`, and check two thieves plus two free desks.
- [ ] **Step 7:** Commit with "feat(office): hideout strip with original crew".

### Task 9: The layout

**Files:**
- Create: `REPO/layouts/phantom.json`, `REPO/layouts/phantom.svg`

**Interfaces:**
- Consumes: every mod above, plus shipped `sheet-side` (parts `top`, `spaces`, `agents`, `foot`), `sheet-tabs`, `files` and `changes` with `{bare:true}`.

- [ ] **Step 1:** Run `herdr-app do layout.clone '{"name":"main","as":"phantom"}'`, then move `HOME_H/layouts/phantom.json` into REPO and re-link it with `install.sh`. Edit it to the spec's tree:
  - Root: `"title":"Phantom Heist"`, `"theme":"phantom"`, `"preview":"layouts/phantom.svg"`, `"ui_font":"Geist"`.
  - Sidebar column 280px: sheet-side top, spaces, agents, then the `phantom-tasks` block (`weight 2`), then foot.
  - Work column: `sheet-tabs` 46px, then `phantom-office` (`id:"office"`, 210px, `min:140`), then the work-body row (`main` tab block with pane `border {width:2,color:"border"}` and `focus {width:2,color:"accent"}`, plus the `panel` stack of files/changes at 368px), then `phantom-status` (`id:"status"`, 44px).
  - Keep the cloned `options` that still match ids. Remove the `set` entries for ids that no longer exist.
- [ ] **Step 2:** Draw `phantom.svg`, a 320×200 schematic of the tree in phantom colors.
- [ ] **Step 3:** Run `install.sh` and `herdr-app do layout.switch '{"name":"phantom"}'`. Check that `HOME_H/layout.error` is absent and `herdr-app status` shows no mod errors. Take a `herdr-app shot` and compare against `docs/reference/layout.png`: every region present and in the same places.
- [ ] **Step 4:** Commit with "feat: phantom layout".

### Task 10: Share-ready docs

**Files:**
- Create: `REPO/RECIPE.md`, `REPO/preview.png`, `REPO/README.md`

- [ ] **Step 1:** Write `RECIPE.md` in the AGENTS.md order (What you see / How it behaves / Built from / Watch out / Done when), from the real files. Note in Watch out that it needs a network (Asana), runs `node` and `open`, and reads `~/.claude/projects`.
- [ ] **Step 2:** Save a `herdr-app shot` of the working layout as `preview.png` (crop out any private task titles or ask the person first). Write a `README.md` with install, config (`config.example.json`), the sprite swap pointer, and a license note for Anton (OFL).
- [ ] **Step 3:** Run `npm test` (all PASS) and `herdr-app check` on all four mods (pass). Commit with "docs: recipe, readme, preview".
