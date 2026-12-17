// Bottom chip bar: agents, model, branch, spend windows, context, stats, timer, actions.
import { View, div, PathBuilder } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, agents, terminals, focused, spaces, settings, shared, setShared, run, exec, appHome, checking, window, playSound } from "herdr";
import { slantChip, meter, DISPLAY_FONT } from "./kit/ui.js";
import { agentCountLabel, withPending, alertsFor, ctxLabel, budgetMeter, elapsed, money, singleFlight, planUsage } from "./lib/chips.js";
import { IDLE, RECORDING, TRANSCRIBING, nextAction, messageFor, reconcile } from "./lib/voice.js";
import { MUSIC_SCRIPT, parseNowPlaying, musicLabel } from "./lib/music.js";

// What Spotify plays, shared with the hideout (its record player); polled every few seconds.
const MUSIC_KEY = "phantom.music";
const MUSIC_MS = 3000;

const REFRESH_MS = 60000;
const TIMER_KEY = "phantom.timer";
const SOURCE_URL = "https://app.asana.com";
const VOICE_KEY = "phantom.voice";
const VOICE_MSG_MS = 6000;
// Herdr's own "blocked" sound is silence (settings.json sounds.blocked -> sounds/silence.mp3):
// this bar plays one sound for a permission and another for a question instead. It waits a beat
// so a question's label (set by Claude Code's hook) has landed before it picks.
const ALERT_DELAY_MS = 500;
// Written by ~/.claude/statusline-usage.sh, Claude Code's status line command.
const PLAN_FILE = '"$HOME/.cache/claude-usage.json"';

/** A 16px donut: a grey track and a red arc clockwise from the top, `ratio` 0..1 of the way round. */
function ring(t, ratio) {
  const c = 8, r = 6, w = 2.5;
  const paint = (path, color) => globalThis.window.paint_path(path, color).absolute().top(0).left(0).size_full();
  const track = PathBuilder.stroke(w).move_to(c, c - r).arc_to(r, r, 0, false, true, c, c + r).arc_to(r, r, 0, false, true, c, c - r).build();
  const box = div().relative().w(16).h(16).flex_none().child(paint(track, t.border));
  if (!ratio || ratio <= 0) return box;
  if (ratio >= 0.999) return box.child(paint(track, t.accent));
  const a = ratio * 2 * Math.PI;
  const arc = PathBuilder.stroke(w).move_to(c, c - r).arc_to(r, r, 0, ratio > 0.5, true, c + r * Math.sin(a), c - r * Math.cos(a)).build();
  return box.child(paint(arc, t.accent));
}

export default class PhantomStatus extends View {
  init(_props, cx) {
    this.usage = null; // {summary, current}
    this.cwd = null;
    this.planJson = null; // the status line's last rate_limits, as text
    if (checking()) return;
    // The saved voice state may outlive the work (Herdr quit mid-transcription): trust voice.sh instead.
    cx.spawn(async (cx) => {
      try {
        const r = await exec("sh", [`${appHome()}/mods/phantom-status/bin/voice.sh`, "status"], { timeout: 5000 });
        setShared(VOICE_KEY, reconcile(shared(VOICE_KEY), r.stdout.trim()));
      } catch { setShared(VOICE_KEY, IDLE); }
      cx.notify();
    });
    this.refresh(cx);
    cx.timer.every(REFRESH_MS, (cx) => { if (window()?.visible) this.refresh(cx); });
    this.music = null;
    this.pollMusic(cx);
    cx.timer.every(MUSIC_MS, (cx) => { if (window()?.visible) this.pollMusic(cx); });
  }

  // Ask the Spotify app what it plays (never starts it). Shared, so the hideout's record player follows.
  pollMusic(cx) {
    if (this.musicBusy) return;
    this.musicBusy = true;
    cx.spawn(async (cx) => {
      let now = null;
      try { now = parseNowPlaying((await exec("osascript", ["-e", MUSIC_SCRIPT], { timeout: 4000 })).stdout); } catch { now = null; }
      this.musicBusy = false;
      const at = now ? { ...now, at: Date.now() } : null;
      const was = this.music;
      this.music = at;
      if (JSON.stringify(was && { ...was, at: 0, position: 0 }) !== JSON.stringify(at && { ...at, at: 0, position: 0 })) setShared(MUSIC_KEY, at && { state: at.state, title: at.title, artist: at.artist, album: at.album });
      cx.notify();
    });
  }

  // Play/pause or skip, then look again right away.
  musicDo(cx, verb) {
    cx.spawn(async (cx) => {
      try { await exec("osascript", ["-e", `if application "Spotify" is running then tell application "Spotify" to ${verb}`], { timeout: 4000 }); } catch {}
      this.pollMusic(cx);
    });
  }

  refresh(cx) {
    const cwd = focused()?.cwd ?? null;
    this.cwd = cwd;
    cx.spawn(async (cx) => {
      await this.load(cwd);
      cx.notify();
    });
  }

  // One usage.mjs at a time: focus changes while it runs collapse into one rerun.
  load = singleFlight(async (cwd) => {
    const args = [`${appHome()}/mods/phantom-stats/bin/usage.mjs`];
    if (cwd) args.push("--cwd", cwd);
    try {
      const r = await exec("node", args, { timeout: 120000 });
      if (r.code === 0) this.usage = JSON.parse(r.stdout);
    } catch { /* keep the last numbers */ }
    try {
      const r = await exec("sh", ["-c", `cat ${PLAN_FILE}`], { timeout: 5000 });
      if (r.code === 0) this.planJson = r.stdout;
    } catch { /* keep the last reading */ }
  });

  // Voice dictation: one click records, the next transcribes locally and pastes into the focused terminal.
  say(cx, msg) {
    if (!msg) return;
    this.voiceMsg = msg;
    const mine = msg;
    cx.spawn(async (cx) => {
      await exec("sleep", [String(VOICE_MSG_MS / 1000)], { timeout: 15000 });
      if (this.voiceMsg === mine) { this.voiceMsg = null; cx.notify(); }
    });
  }

  voiceClick(cx) {
    const action = nextAction(shared(VOICE_KEY) ?? IDLE);
    if (action === "ignore") return;
    this.voiceMsg = null;
    const script = `${appHome()}/mods/phantom-status/bin/voice.sh`;
    cx.spawn(async (cx) => {
      try {
        if (action === "start") {
          const r = await exec("sh", [script, "start"], { timeout: 15000 });
          if (r.code === 0) setShared(VOICE_KEY, RECORDING); else this.say(cx, messageFor(r.code));
        } else {
          setShared(VOICE_KEY, TRANSCRIBING);
          cx.notify();
          const r = await exec("sh", [script, "stop"], { timeout: 120000 });
          if (r.code === 0) {
            run("terminal.paste", {}); // returns at once; with no terminal focused the text goes nowhere
            await exec("sh", ["-c", 'sleep 0.6; exec sh "$0" restore', script], { timeout: 10000 });
          } else this.say(cx, messageFor(r.code));
          if (r.code !== 6) setShared(VOICE_KEY, IDLE);
        }
      } catch {
        this.say(cx, messageFor(-1));
        setShared(VOICE_KEY, IDLE);
      }
      cx.notify();
    });
  }

  // Agents that just started needing the person: ring once each, by why.
  alert(cx, all) {
    const prev = this.seen ?? null;
    this.seen = Object.fromEntries(all.map((a) => [a.address, a.status]));
    this.ringing ??= new Set();
    for (const { address } of alertsFor(prev, all)) {
      if (this.ringing.has(address)) continue;
      this.ringing.add(address);
      cx.timer.after(ALERT_DELAY_MS, () => {
        this.ringing.delete(address);
        const a = withPending(agents(), terminals()).find((x) => x.address === address);
        const sound = a?.status === "pending" ? "question" : a?.status === "blocked" ? "permission" : null;
        if (sound && settings().sounds?.enabled !== false) playSound(`${appHome()}/mods/phantom-status/sounds/${sound}.mp3`);
      });
    }
  }

  render(cx) {
    const t = theme();
    const f = focused();
    if (!checking() && (f?.cwd ?? null) !== this.cwd) this.refresh(cx);
    const all = withPending(agents(), terminals());
    if (!checking()) this.alert(cx, all);
    const focusedAgent = all.find((a) => a.address === f?.agent) ?? null;
    const isClaude = (focusedAgent?.app ?? "").toLowerCase().includes("claude");
    const current = isClaude ? this.usage?.current ?? null : null;
    const space = spaces().find((s) => s.id === f?.space);
    const s = this.usage?.summary;
    const budgets = settings().phantom ?? {};
    const ctx = ctxLabel(current);
    const plan = planUsage(this.planJson, Date.now() / 1000);
    const timer = shared(TIMER_KEY);

    const text = (v, color = t.foreground) => div().font_family(DISPLAY_FONT).text_size(13).text_color(color).child(v);
    const dim = (v) => div().text_size(11.5).text_color(t.dim).child(v);
    // Game-style slanted chips: the kit cannot skew, so dark wedges at both ends cut the corners.
    const wedge = (side, bg) => div().w(5).h_full().bg(t.chrome)
      .when(side === "l", (e) => e.border_r(2).border_color(bg))
      .when(side === "r", (e) => e.border_l(2).border_color(bg));
    const slanted = (id, bg, fg, kids) => h_flex().id(id).flex_none().h(30).items_center().bg(bg).text_color(fg)
      .child(wedge("l", bg)).child(h_flex().px(5).gap(6).items_center().children(kids)).child(wedge("r", bg));
    const chip = (id, ...kids) => slanted(id, "#1a1a1a", t.foreground, kids);
    const square = (id, glyph, onClick, bg = t.accent, fg = t.accent_foreground) =>
      slanted(id, bg, fg, [div().w(14).flex().justify_center().font_family(DISPLAY_FONT).text_size(14).child(glyph)]).on_click(onClick);

    const voice = shared(VOICE_KEY) ?? IDLE;
    const micBg = voice === RECORDING ? t.foreground : voice === TRANSCRIBING ? "#1a1a1a" : t.accent;
    const micFg = voice === RECORDING ? "#ff2a31" : voice === TRANSCRIBING ? t.dim : t.accent_foreground;
    const mic = square("st-voice", voice === TRANSCRIBING ? "…" : voice === RECORDING ? "■" : "●", (_e, cx) => this.voiceClick(cx), micBg, micFg)
      .when(voice === RECORDING, (e) => e.loop("opacity", { from: 0.45, to: 1, period: 900 }));

    const left = h_flex().flex_1().min_w(0).gap(6).items_center().overflow_hidden()
      .child(chip("st-agents", dim("AGENTS"), text(agentCountLabel(all))))
      .child(chip("st-model", dim("MODEL"), text(current?.model?.replace(/^claude-/, "") ?? "—")))
      .when(!!space?.branch, (e) => e.child(chip("st-branch", dim("BRANCH"), div().max_w(140).truncate().text_size(12.5).child(space.branch))))
      .child(chip("st-5h", dim("5H"), meter(t, budgetMeter(s?.last5h.cost ?? 0, budgets.budget5h), 8), text(s ? money(s.last5h.cost) : "…")))
      .child(chip("st-7d", dim("7D"), meter(t, budgetMeter(s?.last7d.cost ?? 0, budgets.budget7d), 8), text(s ? money(s.last7d.cost) : "…")))
      .child(chip("st-30d", dim("30D"), text(s ? money(s.last30d.cost) : "…", t.done)))
      .child(chip("st-ctx", dim("CTX"), meter(t, ctx.ratio, 8), text(ctx.text)));
    // Spotify: ♪ title · artist over a thin progress line; click to pause or play, ⏭ to skip.
    const m = this.music;
    const tune = m && musicLabel({ ...m, position: m.position + (m.state === "playing" ? (Date.now() - m.at) / 1000 : 0) }, 34);
    const music = !m ? null : h_flex().gap(2).items_center()
      .child(slanted("st-music", "#1a1a1a", t.foreground, [
        div().text_size(13).text_color(m.state === "playing" ? t.accent : t.dim).child(m.state === "playing" ? "♪" : "❚❚"),
        div().flex().flex_col().gap(2)
          .child(div().max_w(220).truncate().text_size(12).text_color(m.state === "playing" ? t.foreground : t.dim).child(tune.text))
          .child(div().w(Math.min(220, tune.text.length * 6.4)).h(2).bg("#333").child(div().h_full().w(Math.min(220, tune.text.length * 6.4) * tune.ratio).bg(t.accent))),
      ]).cursor_pointer().on_click((_e, cx) => this.musicDo(cx, "playpause")))
      .child(slanted("st-music-next", "#1a1a1a", t.dim, [div().text_size(11).child("⏭")]).cursor_pointer().on_click((_e, cx) => this.musicDo(cx, "next track")));
    const right = h_flex().flex_none().gap(6).items_center()
      .when(!!music, (e) => e.child(music))
      .child(chip("st-plan", ring(t, plan.ratio), text(plan.text, plan.ratio >= 0.85 ? t.accent : t.foreground)))
      .child(slantChip(t, { id: "st-stats", label: "Stats", onClick: () => run("tab.new", { mod: "phantom-stats" }) }))
      .child(slantChip(t, {
        id: "st-timer",
        label: timer ? `⏱ ${elapsed(timer.startedAt, Date.now())} · ${timer.title.slice(0, 14)}` : "⏱ Timer",
        active: !!timer,
        onClick: () => { if (timer) setShared(TIMER_KEY, null); },
      }))
      .when(!!this.voiceMsg, (e) => e.child(chip("st-voice-msg", div().max_w(300).truncate().text_size(12).text_color("#ff2a31").child(this.voiceMsg))))
      .child(mic)
      .child(square("st-palette", "⌘", () => run("app.palette", {})))
      .child(square("st-files", "F", () => { run("layout.select", { stack: "panel-body", child: "files" }); run("layout.show", { id: "panel" }); }))
      .child(square("st-changes", "±", () => { run("layout.select", { stack: "panel-body", child: "changes" }); run("layout.show", { id: "panel" }); }))
      .child(square("st-sessions", "S", () => { run("layout.select", { stack: "panel-body", child: "sessions" }); run("layout.show", { id: "panel" }); }))
      .child(square("st-source", "★", () => { exec("open", [SOURCE_URL]); }));
    return h_flex().id("phantom-status").size_full().px(10).gap(10).items_center().bg(t.chrome).text_color(t.foreground)
      .child(left).child(right);
  }
}
