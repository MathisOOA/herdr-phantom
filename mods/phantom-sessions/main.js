// Sessions: Claude Desktop's sidebar, in the hideout's colours. Each space is a folder; under it,
// its agents (sessions) with their state on the right (a spinner while working, a red cross when
// blocked, a violet ? when asking you a question, a green check when done, a blue dot until you
// look), a branch mark when it works off the main branch, and the helpers it started nested
// under it. Click a session to go to it; fold a folder or a session's helpers with its chevron;
// + on a folder starts a new Claude session there.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, terminals, panes, spaces, run, theme } from "herdr";
import { sessionTree } from "./lib/tree.js";
import { cutout } from "./kit/ui.js";

const ICON = (name) => `mods/phantom-sessions/${name}.svg`;
const ASK = "#b07cff";
const UNREAD = "#4c8dff";
const MAIN_BRANCHES = new Set(["main", "master", "trunk", "develop"]);

export default class Sessions extends View {
  init() {
    this.folded = this.load("folded"); // { spaceId | address: true }
    this.hover = null;
  }

  load(key) {
    try { return JSON.parse(localStorage.getItem(key) ?? "{}"); } catch { return {}; }
  }

  toggle(key, cx) {
    if (this.folded[key]) delete this.folded[key]; else this.folded[key] = true;
    localStorage.setItem("folded", JSON.stringify(this.folded));
    cx.notify();
  }

  // The state mark on the right of a row.
  mark(t, status, unread) {
    const icon = (name, color) => svg(ICON(name)).size(15).flex_none().text_color(color);
    const els = [];
    if (status === "working") els.push(svg(ICON("spinner")).size(13).mx(1).flex_none().text_color(t.working ?? t.muted).spin(900));
    else if (status === "blocked") els.push(icon("cross", t.blocked ?? "#ff5a5a"));
    else if (status === "pending") els.push(icon("ask", ASK).loop("opacity", { from: 0.55, to: 1, period: 900 }));
    else if (status === "done") els.push(icon("check", t.done ?? "#3fb950"));
    if (unread) els.push(div().w(7).h(7).rounded_full().bg(UNREAD).flex_none());
    return h_flex().gap(8).items_center().flex_none().children(els);
  }

  render(cx) {
    const t = theme();
    const tree = sessionTree({ spaces: spaces(), agents: agents(), terminals: terminals() });
    const branchOf = new Map(panes().map((p) => [p.pane, p.branch]));
    const count = tree.reduce((n, s) => n + s.sessions.length, 0);

    const row = (id, indent, kids, { selected = false, dim = false, onClick, right = [] }) =>
      h_flex().id(id).h(30).pl(8 + indent).pr(10).gap(8).items_center().rounded(8).flex_none()
        .text_color(dim ? t.dim : t.foreground)
        .when(selected, (e) => e.bg(t.raised))
        .hover((s) => s.bg(t.hover ?? t.raised))
        .on_hover((h, cx) => { this.hover = h ? id : this.hover === id ? null : this.hover; cx.notify(); })
        .on_click(onClick)
        .children(kids)
        .children(right);

    const chevron = (key, open, has) => has
      ? div().id(`fold-${key}`).w(14).flex_none().flex().justify_center()
        .on_click((_e, cx) => { cx.stop_propagation(); this.toggle(key, cx); })
        .child(svg(ICON(open ? "chevron-down" : "chevron")).size(11).text_color(t.muted))
      : div().w(14).flex_none();

    const helperRows = (k, depth) => {
      const open = !this.folded[k.address];
      const rows = [row(`h-${k.address}`, 28 + depth * 16, [
        chevron(k.address, open, k.kids.length > 0),
        div().flex_1().min_w(0).truncate().text_size(12.5).text_color(t.muted).child(k.title),
      ], {
        onClick: () => (k.pane ? run("pane.focus", { pane: k.pane }) : run("terminal.peek", { terminal: k.address })),
        right: [this.mark(t, k.status, false)],
      })];
      if (open) for (const kk of k.kids) rows.push(...helperRows(kk, depth + 1));
      return rows;
    };

    const body = [];
    for (const sp of tree) {
      const open = !this.folded[sp.id];
      const hovered = this.hover === `sp-${sp.id}`;
      body.push(row(`sp-${sp.id}`, 0, [
        svg(ICON(open && sp.sessions.length ? "folder-open" : "folder")).size(17).flex_none().text_color(sp.active ? t.foreground : t.muted),
        div().flex_1().min_w(0).truncate().text_size(13.5).when(sp.active, (e) => e.font_semibold()).child(sp.name),
      ], {
        selected: sp.active,
        dim: !sp.sessions.length,
        onClick: (_e, cx) => { run("space.select", { id: sp.id }); if (sp.sessions.length) this.toggle(sp.id, cx); },
        right: [
          !open && sp.sessions.length ? div().text_size(12).text_color(t.dim).child(String(sp.sessions.length)) : null,
          div().id(`new-${sp.id}`).w(18).h(18).flex().items_center().justify_center().rounded(4).flex_none()
            .when(!hovered, (e) => e.opacity(0))
            .hover((s) => s.bg(t.raised))
            .on_click((_e, cx) => { cx.stop_propagation(); run("tab.new", { space: sp.id, argv: ["claude"] }); })
            .child(svg(ICON("plus")).size(14).text_color(t.foreground)),
        ].filter(Boolean),
      }));
      if (!open) continue;
      for (const s of sp.sessions) {
        const kidsOpen = !this.folded[s.address];
        const branch = branchOf.get(s.pane);
        body.push(row(`se-${s.address}`, 14, [
          chevron(s.address, kidsOpen, s.kids.length > 0),
          div().flex_1().min_w(0).truncate().text_size(13).text_color(s.status === "idle" && !s.focused ? t.muted : t.foreground).child(s.title),
        ], {
          selected: s.focused,
          onClick: () => run("pane.focus", { pane: s.pane }),
          right: [
            this.mark(t, s.status, s.unread),
            branch && !MAIN_BRANCHES.has(branch) ? svg(ICON("branch")).size(14).flex_none().text_color(ASK) : null,
            !kidsOpen && s.kids.length ? div().text_size(12).text_color(t.dim).child(String(s.kids.length)) : null,
          ].filter(Boolean),
        }));
        if (kidsOpen) for (const k of s.kids) body.push(...helperRows(k, 0));
      }
    }

    return v_flex().id("phantom-sessions").size_full().bg(t.chrome).text_color(t.foreground)
      .child(h_flex().h(44).px(12).items_center().justify_between().flex_none()
        .child(cutout(t, "SESSIONS", 13))
        .child(div().text_size(12).text_color(t.dim).child(`${count}`)))
      .child(v_flex().id("sessions-list").flex_1().min_h(0).px(6).pb(8).gap(1).overflow_y_scrollbar().children(body));
  }
}
