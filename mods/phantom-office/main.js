// THE HIDEOUT: one desk per agent, each manned by an original masked thief.
import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, agents, run, exec, appHome, checking } from "herdr";
import { cutout, label, DISPLAY_FONT, PAPER } from "./kit/ui.js";
import { CREW, assignThieves, spritePath, deskSlots, tally } from "./lib/crew.js";

const CREW_KEY = "phantom.crew";
const STATUS_TEXT = { idle: "IDLE", working: "ON THE JOB", blocked: "NEEDS YOU", done: "MISSION CLEAR!" };
const SPRITE = 72;

const since = (ms) => {
  if (!ms) return "";
  const s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
};

export default class PhantomOffice extends View {
  init(_props, cx) {
    this.pngs = new Set(); // relative paths of png overrides that exist
    if (checking()) return;
    cx.spawn(async (cx) => {
      for (const thief of CREW) for (const status of ["idle", "working", "blocked", "done"]) {
        const rel = `mods/phantom-office/sprites/${thief}/${status}.png`;
        const r = await exec("test", ["-f", `${appHome()}/${rel}`]).catch(() => ({ code: 1 }));
        if (r.code === 0) this.pngs.add(rel);
      }
      cx.notify();
    });
    cx.timer.every(30000, (cx) => cx.notify()); // refresh the "since" clocks twice a minute
  }

  crew(list) {
    const saved = JSON.parse(localStorage.getItem(CREW_KEY) ?? "{}");
    const next = assignThieves(list.map((a) => a.address), saved);
    if (!checking() && JSON.stringify(next) !== JSON.stringify(saved)) localStorage.setItem(CREW_KEY, JSON.stringify(next));
    return next;
  }

  render() {
    const t = theme();
    const list = agents();
    const crew = this.crew(list);
    const n = tally(list);
    const slots = deskSlots(list.length);
    return h_flex().id("phantom-office").size_full().bg(t.chrome).text_color(t.foreground).px(14).gap(14).items_center()
      .child(v_flex().w(150).flex_none().gap(6)
        .child(cutout(t, "THE HIDEOUT", 17))
        .child(div().h(3).w(40).bg(t.accent))
        .child(div().text_size(12.5).text_color(n.working ? t.accent : t.muted).child(`${n.working} working`))
        .child(div().text_size(12.5).text_color(n.blocked ? t.foreground : t.muted).child(n.blocked ? `${n.blocked} need you` : "all quiet"))
        .child(div().text_size(12.5).text_color(n.done ? t.done : t.muted).child(`${n.done} done`)))
      .child(h_flex().id("desks").flex_1().min_w(0).h_full().py(10).gap(10).items_center().overflow_x_scrollbar()
        .children(Array.from({ length: slots }, (_, i) => (list[i] ? this.desk(t, list[i], crew[list[i].address], i) : this.freeDesk(t, i)))));
  }

  desk(t, agent, thief, i) {
    const status = agent.status ?? "idle";
    const sprite = image(spritePath(thief, status, (p) => this.pngs.has(p))).w(SPRITE).h(SPRITE);
    const figure = div().relative().w(SPRITE).h(SPRITE).child(sprite)
      .when(status === "working", (e) => e.loop("top", { from: 0, to: -3, period: 500 }));
    const border = status === "blocked" ? t.accent : status === "done" ? t.done : t.border;
    return v_flex().id(`desk-${i}`).relative().flex_none().w(150).h_full().p(8).gap(4).bg(t.surface).border(2).border_color(border)
      .hover((s) => s.bg(t.raised))
      .on_click(() => run("agent.focus", { terminal: agent.address }))
      .child(v_flex().relative().items_center()
        .child(figure)
        .child(image("mods/phantom-office/sprites/desk.svg").w(128).h(48).mt(-30)))
      .when(status === "blocked", (e) => e.child(div().absolute().top(6).right(6)
        .child(image("mods/phantom-office/sprites/calling-card.svg").w(26).h(34))
        .loop("opacity", { from: 0.5, to: 1, period: 900 })))
      .when(status === "done", (e) => e.child(div().absolute().top(6).left(6).px(4).bg(t.done).text_color("#000000")
        .font_family(DISPLAY_FONT).text_size(11).child("MISSION CLEAR!")))
      .child(h_flex().gap(6).items_center()
        .child(div().font_family(DISPLAY_FONT).text_size(12).text_color(t.accent).child(thief.toUpperCase()))
        .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.muted).child(agent.title || agent.app || agent.address)))
      .child(h_flex().justify_between()
        .child(label(t, STATUS_TEXT[status] ?? "IDLE", 11, status === "blocked" ? PAPER : t.dim))
        .child(div().text_size(11).text_color(t.dim).child(since(agent.since))));
  }

  freeDesk(t, i) {
    return v_flex().id(`free-${i}`).flex_none().w(150).h_full().p(8).gap(4).items_center().justify_end().bg(t.chrome).border(1).border_color(t.border)
      .child(image("mods/phantom-office/sprites/free-desk.svg").w(128).h(48))
      .child(label(t, "Free desk", 11, t.dim));
  }
}
