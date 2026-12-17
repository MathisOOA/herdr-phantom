// TARGETS: the person's job tasks, grouped by board column.
import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, appHome, readTextFile, exec, checking, window, shared, setShared, nextCommand } from "herdr";
import { cutout, slantChip, label, DISPLAY_FONT, PAPER } from "./kit/ui.js";
import { filterTasks, counts, groupForDisplay, isOverdue, panelView, isComplete } from "./lib/tasks.js";
import { fetchAsana } from "./sources/asana.js";

const SOURCES = { asana: fetchAsana };
const CACHE_KEY = "phantom.tasks";
const TIMER_KEY = "phantom.timer";
const REFRESH_MS = 300000;
const FILTERS = [["active", "Active"], ["blocked", "Blocked"], ["review", "Review"], ["all", "All"]];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const shortDate = (iso) => iso.slice(5); // "12-15", as in the reference
const estimate = (m) => (m >= 60 ? `est ${Math.round(m / 6) / 10}h`.replace(".0h", "h") : `est ${m}m`);

export default class PhantomTasks extends View {
  init(_props, cx) {
    this.filter = "active";
    this.launch = Date.now(); // lets the strip tell this launch's lists from a stale one saved by the last run
    this.state = "loading"; // loading | ready | setup
    this.error = null; // null | {error, detail}
    this.sections = [];
    const cached = localStorage.getItem(CACHE_KEY);
    this.cache = cached ? JSON.parse(cached) : null; // {tasks, at}
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(REFRESH_MS, (cx) => { if (window()?.visible) this.refresh(cx); });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "refresh") this.refresh(cx);
      }
    });
  }

  refresh(cx) {
    cx.spawn(async (cx) => {
      const text = await readTextFile(`${appHome()}/mods/phantom-tasks/config.local.json`);
      if (!text) { this.state = "setup"; this.error = null; cx.notify(); return; }
      let config;
      try { config = JSON.parse(text); } catch (e) {
        this.state = "setup"; this.error = { error: "config", detail: `config.local.json is not valid JSON: ${e.message}` }; cx.notify(); return;
      }
      const source = SOURCES[config.source ?? "asana"];
      if (!source) { this.state = "setup"; this.error = { error: "config", detail: `Unknown source "${config.source}"` }; cx.notify(); return; }
      const r = await source(config, (url, init) => fetch(url, init));
      if (r.error) {
        this.error = r;
        this.state = r.error === "config" ? "setup" : "ready";
      } else {
        this.error = null;
        this.state = "ready";
        this.sections = r.sections;
        this.cache = { tasks: r.tasks, at: Date.now() };
        localStorage.setItem(CACHE_KEY, JSON.stringify(this.cache));
        if (isComplete(r.tasks)) setShared("phantom.targets.launch", this.launch);
        if (isComplete(r.tasks)) setShared("phantom.targets", r.tasks.map((t) => ({ id: t.id, title: t.title, due: t.due, bucket: t.bucket, priority: t.priority ?? null })));
      }
      cx.notify();
    });
  }

  toggleTimer(task) {
    const running = shared(TIMER_KEY);
    setShared(TIMER_KEY, running?.taskId === task.id ? null : { taskId: task.id, title: task.title, url: task.url, startedAt: Date.now() });
  }

  render(cx) {
    const t = theme();
    const tasks = this.cache?.tasks ?? [];
    const c = counts(tasks);
    return v_flex().id("phantom-tasks").size_full().bg(t.chrome).text_color(t.foreground)
      .child(this.header(t, c.all, cx))
      .child(this.body(t, tasks, c));
  }

  body(t, tasks, c) {
    const view = panelView({ state: this.state, error: this.error, hasCache: !!this.cache });
    if (view === "setup") return this.setupCard(t);
    if (view === "loading") return div().p(16).text_color(t.dim).child("Casing the joint…");
    if (view === "error") return this.errorCard(t);
    return this.list(t, tasks, c);
  }

  header(t, total, cx) {
    const tag = this.error?.error === "offline" ? "OFFLINE" : this.error?.error === "auth" ? "AUTH FAILED" : null;
    return h_flex().px(12).pt(12).pb(8).gap(8).items_center()
      .child(cutout(t, "TARGETS", 18))
      .child(div().px(6).bg(t.raised).text_size(12).text_color(t.muted).child(String(total)))
      .when(tag !== null, (e) => e.child(div().px(6).bg(t.accent).text_color(t.accent_foreground).font_family(DISPLAY_FONT).text_size(11).child(tag)))
      .child(div().flex_1())
      .child(div().id("tasks-refresh").w(26).h(26).items_center().justify_center().flex()
        .bg(t.raised).hover((s) => s.bg(t.hover)).text_color(t.muted).child("↻")
        .on_click((_e, cx) => this.refresh(cx)));
  }

  errorCard(t) {
    const auth = this.error?.error === "auth";
    return v_flex().m(12).p(12).gap(8).bg(t.surface).border_l(4).border_color(t.accent).text_size(12.5)
      .child(label(t, auth ? "Asana refused the token" : "Can't reach Asana", 14, t.foreground))
      .child(div().text_color(t.muted).child(auth
        ? "Check the token in config.local.json (it may have expired), then press ↻."
        : "No connection, or Asana is rate-limiting. Targets will load on the next refresh."))
      .when(this.error?.detail != null, (e) => e.child(div().text_color(t.dim).text_size(11.5).child(String(this.error.detail))));
  }

  setupCard(t) {
    const path = `${appHome()}/mods/phantom-tasks/config.local.json`;
    return v_flex().m(12).p(12).gap(8).bg(t.surface).border_l(4).border_color(t.accent).text_size(12.5)
      .child(label(t, "Set up your targets", 14, t.foreground))
      .child(div().text_color(t.muted).child("Copy config.example.json to config.local.json in this mod's folder and fill in your Asana token and workspace gid:"))
      .child(div().text_color(t.dim).font_family("JetBrains Mono").text_size(11).child(path))
      .when(this.error?.detail != null, (e) => e.child(div().text_color(t.accent).child(this.error.detail)))
      .when(this.sections.length > 0, (e) => e.child(div().text_color(t.muted).child(`Columns in your board: ${this.sections.join(" · ")}`)));
  }

  list(t, tasks, c) {
    const shown = filterTasks(tasks, this.filter);
    return v_flex().flex_1().min_h(0)
      .child(h_flex().px(12).pb(8).gap(4).flex_wrap().children(FILTERS.map(([key, name]) =>
        slantChip(t, { id: `f-${key}`, label: `${name} ${c[key]}`, active: this.filter === key,
          onClick: (_e, cx) => { this.filter = key; cx.notify(); } }))))
      .child(v_flex().id("tasks-scroll").flex_1().min_h(0).overflow_y_scrollbar().px(12).pb(12).gap(6)
        .children(groupForDisplay(shown).flatMap((g) => [
          h_flex().pt(8).gap(8).items_center()
            .child(label(t, g.label, 11, t.dim))
            .child(div().flex_1().h(1).bg(t.border)),
          ...g.tasks.map((task) => this.taskCard(t, task)),
        ]))
        .when(shown.length === 0, (e) => e.child(div().py(16).text_color(t.dim).text_size(12.5).child("No targets here. Clean getaway."))));
  }

  taskCard(t, task) {
    const bar = { in_progress: t.accent, to_start: PAPER, blocked: t.dim, review: t.done, other: t.border }[task.bucket];
    const running = shared(TIMER_KEY)?.taskId === task.id;
    const chip = (text, color = t.muted) => div().px(6).py(1).bg(t.raised).text_size(11.5).text_color(color).child(text);
    const square = (id, child, active, onClick) => div().id(id).w(30).h(30).flex().items_center().justify_center()
      .bg(active ? t.accent : t.raised).text_color(active ? t.accent_foreground : t.foreground)
      .hover((s) => s.bg(active ? t.accent : t.hover)).child(child).on_click(onClick);
    return h_flex().id(`task-${task.id}`).gap(8).p(8).items_center().bg(t.surface).border_l(4).border_color(bar)
      .child(v_flex().flex_1().min_w(0).gap(5)
        .child(div().truncate().text_size(13).child(task.title))
        .child(h_flex().gap(4)
          .when(task.due !== null, (e) => e.child(chip(shortDate(task.due), isOverdue(task, today()) ? t.accent : t.done)))
          .when(task.estimateMinutes !== null, (e) => e.child(chip(estimate(task.estimateMinutes))))
          .when(task.priority === "high", (e) => e.child(chip("HIGH", t.accent)))))
      .child(square(`timer-${task.id}`, svg("mods/workspace-chrome/clock.svg").size(14), running, () => this.toggleTimer(task)))
      .child(square(`open-${task.id}`, "▶", false, () => { exec("open", [task.url]); }));
  }
}
