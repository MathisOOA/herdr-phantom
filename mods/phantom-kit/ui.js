// Shared Phantom Heist UI pieces. Import with a relative path:
//   import { cutout, slantChip, card, meter } from "../phantom-kit/ui.js";
import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { cutoutStyle } from "./lib/cutout.js";

export const DISPLAY_FONT = "Anton";
export const INK = "#000000";
export const PAPER = "#f4f1ea";

const fill = (t, bg) => (bg === "red" ? t.accent : bg === "paper" ? PAPER : INK);
const ink = (t, bg) => (bg === "paper" ? INK : bg === "red" ? "#ffffff" : PAPER);

/** A ransom-note style title: every letter on its own scrap. */
export function cutout(t, text, baseSize = 22) {
  return h_flex().items_end().gap(1).children(
    cutoutStyle(text).map((l, i) =>
      l.bg === null
        ? div().w(Math.round(baseSize * 0.35))
        : div()
            .relative()
            .top(l.dy)
            .px(Math.max(2, Math.round(baseSize * 0.12)))
            .bg(fill(t, l.bg))
            .text_color(ink(t, l.bg))
            .border(1)
            .border_color(l.bg === "ink" ? "#3a3a3a" : INK)
            .font_family(DISPLAY_FONT)
            .text_size(Math.round(baseSize * l.size))
            .child(l.ch)));
}

/** A slanted (parallelogram-looking) chip. Slant is faked with dark wedges on both ends. */
export function slantChip(t, { id, label, icon = null, active = false, onClick = null, tone = null }) {
  const bg = active ? t.accent : tone ?? t.raised;
  const fg = active ? t.accent_foreground : t.foreground;
  const wedge = (side) => div().w(5).h_full().bg(t.chrome)
    .when(side === "l", (e) => e.border_r(2).border_color(bg))
    .when(side === "r", (e) => e.border_l(2).border_color(bg));
  let chip = h_flex().id(id).self_start().flex_none().h(30).items_center().bg(bg).text_color(fg)
    .child(wedge("l"))
    .child(h_flex().px(10).gap(6).items_center()
      .when(icon !== null, (e) => e.child(svg(icon).size(14).text_color(active ? fg : t.accent)))
      .child(div().font_family(DISPLAY_FONT).text_size(14).child(label)))
    .child(wedge("r"));
  if (onClick) chip = chip.hover((s) => s.bg(active ? t.accent : t.hover)).on_click(onClick);
  return chip;
}

/** A card: black surface, thin border, a red corner notch. */
export function card(t, children, { id = null, accentBar = null } = {}) {
  let c = div().relative().bg(t.surface).border(1).border_color(t.border).p(12);
  if (id) c = c.id(id);
  if (accentBar) c = c.border_l(4).border_color(accentBar);
  return c.child(div().absolute().top(0).right(0).w(10).h(10).bg(t.accent))
    .children(Array.isArray(children) ? children : [children]);
}

/** A segmented meter, 0..1. null ratio draws nothing. */
export function meter(t, ratio, cells = 10) {
  if (ratio === null || ratio === undefined) return div();
  const on = Math.round(Math.max(0, Math.min(1, ratio)) * cells);
  return h_flex().gap(2).items_center().children(
    Array.from({ length: cells }, (_, i) =>
      div().w(5).h(10).bg(i < on ? (ratio >= 0.85 ? t.accent : t.foreground) : t.border)));
}

/** A small uppercase label in the display font. */
export function label(t, text, size = 12, color = null) {
  return div().font_family(DISPLAY_FONT).text_size(size).text_color(color ?? t.muted).child(text.toUpperCase());
}
