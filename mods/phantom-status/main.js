// Bottom chip bar: agents, model, branch, spend windows, context, stats, timer, actions.
import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, agents, focused, spaces, settings, shared, setShared, run, exec, appHome, checking, window } from "herdr";
import { slantChip, meter, DISPLAY_FONT } from "./kit/ui.js";
import { agentCountLabel, ctxLabel, budgetMeter, elapsed, money, singleFlight } from "./lib/chips.js";

const REFRESH_MS = 60000;
const TIMER_KEY = "phantom.timer";
const SOURCE_URL = "https://app.asana.com";

export default class PhantomStatus extends View {
  init(_props, cx) {
    this.usage = null; // {summary, current}
    this.cwd = null;
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(REFRESH_MS, (cx) => { if (window()?.visible) this.refresh(cx); });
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
  });

  render(cx) {
    const t = theme();
    const f = focused();
    if (!checking() && (f?.cwd ?? null) !== this.cwd) this.refresh(cx);
    const all = agents();
    const focusedAgent = all.find((a) => a.address === f?.agent) ?? null;
    const isClaude = (focusedAgent?.app ?? "").toLowerCase().includes("claude");
    const current = isClaude ? this.usage?.current ?? null : null;
    const space = spaces().find((s) => s.id === f?.space);
    const s = this.usage?.summary;
    const budgets = settings().phantom ?? {};
    const ctx = ctxLabel(current);
    const timer = shared(TIMER_KEY);

    const text = (v, color = t.foreground) => div().font_family(DISPLAY_FONT).text_size(13).text_color(color).child(v);
    const dim = (v) => div().text_size(11.5).text_color(t.dim).child(v);
    const chip = (id, ...kids) => h_flex().id(id).flex_none().h(30).px(8).gap(6).items_center().bg(t.surface).border(1).border_color(t.border).children(kids);
    const square = (id, glyph, onClick) => div().id(id).w(32).h(30).flex().items_center().justify_center()
      .bg(t.accent).text_color(t.accent_foreground).font_family(DISPLAY_FONT).text_size(14)
      .hover((st) => st.bg("#ff2a31")).child(glyph).on_click(onClick);

    const left = h_flex().flex_1().min_w(0).gap(6).items_center().overflow_hidden()
      .child(chip("st-agents", dim("AGENTS"), text(agentCountLabel(all))))
      .child(chip("st-model", dim("MODEL"), text(current?.model?.replace(/^claude-/, "") ?? "—")))
      .when(!!space?.branch, (e) => e.child(chip("st-branch", dim("BRANCH"), div().max_w(140).truncate().text_size(12.5).child(space.branch))))
      .child(chip("st-5h", dim("5H"), meter(t, budgetMeter(s?.last5h.cost ?? 0, budgets.budget5h), 8), text(s ? money(s.last5h.cost) : "…")))
      .child(chip("st-7d", dim("7D"), meter(t, budgetMeter(s?.last7d.cost ?? 0, budgets.budget7d), 8), text(s ? money(s.last7d.cost) : "…")))
      .child(chip("st-30d", dim("30D"), text(s ? money(s.last30d.cost) : "…", t.done)))
      .child(chip("st-ctx", dim("CTX"), meter(t, ctx.ratio, 8), text(ctx.text)));
    const right = h_flex().flex_none().gap(6).items_center()
      .child(slantChip(t, { id: "st-stats", label: "Stats", onClick: () => run("tab.new", { mod: "phantom-stats" }) }))
      .child(slantChip(t, {
        id: "st-timer",
        label: timer ? `⏱ ${elapsed(timer.startedAt, Date.now())} · ${timer.title.slice(0, 14)}` : "⏱ Timer",
        active: !!timer,
        onClick: () => { if (timer) setShared(TIMER_KEY, null); },
      }))
      .child(square("st-palette", "⌘", () => run("app.palette", {})))
      .child(square("st-files", "F", () => { run("layout.select", { stack: "panel-body", child: "files" }); run("layout.show", { id: "panel" }); }))
      .child(square("st-changes", "±", () => { run("layout.select", { stack: "panel-body", child: "changes" }); run("layout.show", { id: "panel" }); }))
      .child(square("st-source", "★", () => { exec("open", [SOURCE_URL]); }));
    return h_flex().id("phantom-status").size_full().px(10).gap(10).items_center().bg(t.chrome).text_color(t.foreground)
      .child(left).child(right);
  }
}
