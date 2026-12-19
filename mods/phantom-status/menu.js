// The MODEL chip's popup: two columns of choices for the focused Claude Code agent. A click
// asks the status bar (SWITCH_KEY) to type /model or /effort, then the popup closes.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, props, setShared } from "herdr";
import { DISPLAY_FONT } from "./kit/ui.js";
import { MODELS, EFFORTS } from "./lib/switch.js";

export const SWITCH_KEY = "phantom.switch";
export const MENU_SIZE = { width: 300, height: 232 };

export function modelMenu(t, { agent, model, effort, busy }) {
  const close = () => closeOverlay(props().overlay);
  const pick = (kind, value) => {
    setShared(SWITCH_KEY, { agent, kind, value, at: Date.now() });
    close();
  };
  const row = (kind, id, label, current) =>
    h_flex().id(`sw-${kind}-${id}`).h(30).px(10).gap(8).items_center()
      .bg(current ? t.accent : "#00000000").text_color(current ? t.accent_foreground : t.foreground)
      .when(!busy, (e) => e.cursor_pointer().hover((s) => s.bg(current ? t.accent : t.hover)).on_click(() => pick(kind, id)))
      .when(busy && !current, (e) => e.opacity(0.4))
      .child(div().w(10).text_size(11).child(current ? "▶" : ""))
      .child(div().font_family(DISPLAY_FONT).text_size(14).child(label));
  const column = (title, rows) => v_flex().flex_1().gap(2)
    .child(div().px(10).pb(4).text_size(11).text_color(t.dim).child(title))
    .children(rows);

  return v_flex().id("phantom-model-menu").size_full().p(8).gap(6).bg("#111111").border_t(3).border_color(t.accent)
    .child(h_flex().items_start().gap(8)
      .child(column("MODEL", MODELS.map((m) => row("model", m.id, m.label.toUpperCase(), m.id === model))))
      .child(column("EFFORT", EFFORTS.map((e) => row("effort", e, e.toUpperCase(), e === effort)))))
    .child(div().px(10).text_size(11).text_color(busy ? t.accent : t.dim)
      .child(busy ? "Working — wait for its turn to end" : "This agent only"));
}
