// HEIST REPORT: AI usage from local Claude Code logs.
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, appHome, exec, checking } from "herdr";
import { cutout, slantChip, label, DISPLAY_FONT } from "./kit/ui.js";

const TABS = [["overview", "Overview"], ["models", "Models & Projects"], ["habits", "Habits"], ["trends", "Trends"], ["time", "Time"]];
const money = (n) => (n >= 10 ? `$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}` : `$${n.toFixed(2)}`);
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pretty = (key) => { const [, m, d] = key.split("-"); return `${MONTHS[Number(m) - 1]} ${Number(d)}`; };

export default class PhantomStats extends View {
  init(_props, cx) {
    this.tab = "overview";
    this.data = null;
    this.error = null;
    this.loading = false;
    this.hover = null;
    if (checking()) return;
    this.refresh(cx);
  }

  refresh(cx) {
    this.loading = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("node", [`${appHome()}/mods/phantom-stats/bin/usage.mjs`], { timeout: 120000 });
        if (r.code !== 0) throw new Error(r.stderr.trim() || `usage.mjs exited ${r.code}`);
        this.data = JSON.parse(r.stdout);
        this.error = null;
      } catch (e) {
        this.error = String(e?.message ?? e);
      }
      this.loading = false;
      cx.notify();
    });
  }

  render() {
    const t = theme();
    return v_flex().id("phantom-stats").size_full().bg(t.canvas).text_color(t.foreground).overflow_y_scrollbar().p(24).gap(18)
      .child(h_flex().items_start()
        .child(v_flex().gap(8).flex_1()
          .child(cutout(t, "HEIST REPORT", 30))
          .child(div().text_size(13).text_color(t.muted).child("Last 30 days · spend is API-equivalent, from your local logs")))
        .child(slantChip(t, { id: "stats-refresh", label: this.loading ? "Counting…" : "↻ Refresh", onClick: (_e, cx) => this.refresh(cx) })))
      .child(h_flex().gap(6).flex_wrap().children(TABS.map(([key, name]) =>
        slantChip(t, { id: `tab-${key}`, label: name, active: this.tab === key, onClick: (_e, cx) => { this.tab = key; cx.notify(); } }))))
      .when(this.error !== null, (e) => e.child(div().p(12).bg(t.surface).border_l(4).border_color(t.accent).text_size(12.5).child(`Couldn't read the logs: ${this.error}`)))
      .when(this.data === null && this.error === null, (e) => e.child(div().text_color(t.dim).child("Counting the loot…")))
      .when(this.data !== null, (e) => e.child(this.body(t, this.data.summary)));
  }

  body(t, s) {
    if (this.tab === "overview") return this.overview(t, s);
    if (this.tab === "models") return this.models(t, s);
    return v_flex().p(24).bg(t.surface).border(1).border_color(t.border).gap(6)
      .child(label(t, "Coming soon", 16, t.foreground))
      .child(div().text_size(13).text_color(t.muted).child("This part of the report is still being planned."));
  }

  statCard(t, title, value, sub, valueColor = null) {
    return v_flex().flex_1().min_w(0).p(16).gap(6).bg(t.surface).border(1).border_color(t.border)
      .child(label(t, title, 12, t.muted))
      .child(div().font_family(DISPLAY_FONT).text_size(32).truncate().text_color(valueColor ?? t.foreground).child(value))
      .child(div().text_size(12.5).text_color(t.muted).truncate().child(sub));
  }

  overview(t, s) {
    const w = s.last30d;
    const perSession = w.sessions ? w.cost / w.sessions : 0;
    return v_flex().gap(16)
      .child(h_flex().gap(12)
        .child(this.statCard(t, "Spend, 30d", money(w.cost), `${money(s.last7d.cost)} in last 7d`))
        .child(this.statCard(t, "Sessions", String(w.sessions), `${money(perSession)} per session`))
        .child(this.statCard(t, "Active days", `${w.activeDays}/30`, w.activeDays >= 25 ? "always on the job" : "room for a day off"))
        .child(this.statCard(t, "Cache hit rate", `${Math.round(w.cacheHitRate * 100)}%`, "served from cache", w.cacheHitRate >= 0.9 ? t.done : null))
        .child(this.statCard(t, "Tool calls", String(w.toolCallsPerPrompt), "per prompt")))
      .child(this.chart(t, s))
      .child(h_flex().gap(12).items_start()
        .child(v_flex().flex_1().min_w(0).p(16).gap(8).bg(t.surface).border(1).border_color(t.border)
          .child(label(t, "Most expensive days", 14, t.foreground))
          .children(s.topDays.map((d, i) => h_flex().id(`top-${i}`).justify_between().text_size(13)
            .child(div().text_color(t.muted).child(pretty(d.day)))
            .child(div().text_color(i === 0 ? t.accent : t.foreground).child(money(d.cost))))))
        .child(v_flex().flex_1().min_w(0).p(16).gap(8).bg(t.surface).border(1).border_color(t.border)
          .child(label(t, "How you work", 14, t.foreground))
          .child(div().text_size(13).text_color(t.muted).child(
            `${w.sessions} sessions over ${w.activeDays} days. About ${w.toolCallsPerPrompt} tool calls for every prompt you write, and ${Math.round(w.cacheHitRate * 100)}% of what Claude reads comes from cache.`))))
      .when(s.unknownModels.length > 0, (e) => e.child(div().text_size(11.5).text_color(t.dim)
        .child(`Not priced (counted as $0): ${s.unknownModels.join(", ")}`)));
  }

  chart(t, s) {
    const today = new Date();
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - 29 + i);
      const key = dayKey(d);
      return { key, cost: s.days[key]?.cost ?? 0 };
    });
    const max = Math.max(1, ...days.map((d) => d.cost));
    const H = 220;
    const hovered = this.hover !== null ? days[this.hover] : null;
    return v_flex().p(16).gap(10).bg(t.surface).border(1).border_color(t.border)
      .child(h_flex().gap(10).items_center()
        .child(label(t, "Daily spend", 14, t.foreground))
        .child(div().text_size(12.5).text_color(t.dim).child(`max ${money(max)} · API-equivalent`))
        .child(div().flex_1())
        .child(div().text_size(12.5).text_color(hovered ? t.foreground : t.dim)
          .child(hovered ? `${pretty(hovered.key)} · ${money(hovered.cost)}` : "Hover a bar")))
      .child(h_flex().id("bars").h(H).items_end().gap(4).border_b(1).border_color(t.border)
        .children(days.map((d, i) => div().id(`bar-${i}`).flex_1().h_full().flex().items_end()
          .on_hover((on, cx) => { this.hover = on ? i : (this.hover === i ? null : this.hover); cx.notify(); })
          .child(div().w_full().h(Math.max(d.cost > 0 ? 3 : 0, Math.round((d.cost / max) * H)))
            .bg(i === 29 ? t.accent : this.hover === i ? "#8a1a1f" : "#5a1013")))))
      .child(h_flex().justify_between().text_size(12).text_color(t.dim)
        .child(pretty(days[0].key)).child(pretty(days[15].key)).child("Today"));
  }

  models(t, s) {
    const rows = (entries, fmt) => entries.map(([k, v], i) => h_flex().id(`row-${i}-${k}`).justify_between().py(4).border_b(1).border_color(t.border).text_size(13)
      .child(div().truncate().text_color(t.muted).child(k)).child(div().child(fmt(v))));
    const models = Object.entries(s.byModel).sort((a, b) => b[1].cost - a[1].cost);
    const projects = Object.entries(s.byProject).sort((a, b) => b[1].cost - a[1].cost).slice(0, 12);
    return h_flex().gap(12).items_start()
      .child(v_flex().flex_1().min_w(0).p(16).gap(4).bg(t.surface).border(1).border_color(t.border)
        .child(label(t, "Models", 14, t.foreground)).children(rows(models, (v) => `${money(v.cost)} · ${v.messages} msgs`)))
      .child(v_flex().flex_1().min_w(0).p(16).gap(4).bg(t.surface).border(1).border_color(t.border)
        .child(label(t, "Projects", 14, t.foreground)).children(rows(projects, (v) => `${money(v.cost)} · ${v.sessions} sessions`)));
  }
}
