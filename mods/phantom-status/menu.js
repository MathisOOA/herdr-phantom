// The MODEL chip's popup: a slanted black card on a red one, a cut-out title, and two columns of
// choices for the focused Claude Code agent. It slides up as it opens and its rows sweep in one
// after another. A click flashes the row, then asks the status bar (SWITCH_KEY) to type /model or
// /effort, and closes. The kit cannot rotate, so slants are stacks of thin shifted rows.
import { div } from "gpui-kit";
import { closeOverlay, setShared } from "herdr";
import { DISPLAY_FONT, cutout } from "./kit/ui.js";
import { MODELS, EFFORTS } from "./lib/switch.js";

export const SWITCH_KEY = "phantom.switch";
const W = 360, H = 300;
export const MENU_SIZE = { width: W, height: H, frame: "none" };

const RED = "#e5161d", INK = "#0b0b0b", PAPER = "#f4f1ea", DIM = "#8a8a8a";
const STRIP = 3;
const ROW_H = 30, ROW_W = 132, ROW_GAP = 4, ROW_SLANT = 8;
const COLS = { model: 26, effort: 190 };
const ROWS_TOP = 78;
const PICK_FLASH_MS = 150;

/** A parallelogram `w` x `h` at (x, y), its top edge `slant` px right of its bottom edge. */
function slab(x, y, w, h, slant, bg) {
  const n = Math.ceil(h / STRIP);
  return Array.from({ length: n }, (_, i) =>
    div().absolute().left(x + Math.round(slant * (1 - i / Math.max(1, n - 1)))).top(y + i * STRIP).w(w).h(STRIP).bg(bg));
}

export class ModelMenu {
  constructor(options, cx) {
    this.options = options; // { overlay, agent, model, effort, busy }
    this.open = false;
    this.hot = null;
    this.picked = null;
    // One frame closed, then open: the transitions below run from the closed places.
    cx.timer.after(16, (cx) => { this.open = true; cx.notify(); });
  }

  pick(cx, kind, value) {
    if (this.picked || this.options.busy) return;
    this.picked = `${kind}:${value}`;
    cx.notify();
    cx.timer.after(PICK_FLASH_MS, () => {
      setShared(SWITCH_KEY, { agent: this.options.agent, kind, value, at: Date.now() });
      closeOverlay(this.options.overlay);
    });
  }

  row(kind, id, label, i) {
    const key = `${kind}:${id}`;
    const current = this.options[kind] === id;
    const flash = this.picked === key;
    const hot = !this.options.busy && !this.picked && this.hot === key;
    const x = COLS[kind], y = ROWS_TOP + i * (ROW_H + ROW_GAP);
    const bg = flash ? PAPER : current ? RED : hot ? "#2a2a2a" : null;
    const fg = flash ? INK : current || hot ? "#ffffff" : this.options.busy ? "#555555" : "#d8d4cc";
    const delay = 60 + i * 35 + (kind === "effort" ? 40 : 0);
    return div().id(`sw-${key}`).absolute().top(y).w(ROW_W + ROW_SLANT).h(ROW_H)
      .left(this.open ? x : x - 40).opacity(this.open ? 1 : 0)
      .transition("left", { duration: 220, delay, easing: "ease-out" })
      .transition("opacity", { duration: 180, delay })
      .when(!this.options.busy, (e) => e.cursor_pointer()
        .on_hover((on, cx) => { this.hot = on ? key : this.hot === key ? null : this.hot; cx.notify(); })
        .on_click((_e, cx) => this.pick(cx, kind, id)))
      .children([
        ...(bg ? slab(0, 0, ROW_W, ROW_H, ROW_SLANT, bg) : []),
        // A red tick on the hovered row's edge; the current one is all red already.
        ...(hot && !current ? [div().absolute().left(ROW_SLANT - 2).top(4).w(4).h(ROW_H - 8).bg(RED)] : []),
        div().absolute().left(ROW_SLANT + 12).top(3).font_family(DISPLAY_FONT).text_size(17).text_color(fg).child(label),
        ...(current && !flash ? [div().absolute().left(ROW_W - 18).top(7).text_size(12).text_color("#ffffff").child("★")] : []),
      ]);
  }

  render(t) {
    const { busy } = this.options;
    const heading = (kind, text) => div().absolute().left(COLS[kind] + ROW_SLANT + 12).top(ROWS_TOP - 22)
      .font_family(DISPLAY_FONT).text_size(13).text_color(RED).child(text);
    return div().id("phantom-model-menu").relative().w(W).h(H)
      .child(div().absolute().left(0).w(W).h(H).top(this.open ? 0 : 24).opacity(this.open ? 1 : 0)
        .transition("top", { duration: 200, easing: "ease-out" })
        .transition("opacity", { duration: 160 })
        .children([
          // A red card under a white-edged black one, offset down and right like a cast shadow.
          ...slab(16, 12, W - 30, H - 16, 16, RED),
          ...slab(2, 2, W - 30, H - 16, 16, PAPER),
          ...slab(5, 5, W - 36, H - 22, 16, INK),
          div().absolute().left(30).top(12).child(cutout(t, "SWITCH", 22)),
          div().absolute().left(200).top(24).font_family(DISPLAY_FONT).text_size(12).text_color(DIM).child("YOUR TOOLS"),
          heading("model", "MODEL"),
          heading("effort", "EFFORT"),
          ...MODELS.map((m, i) => this.row("model", m.id, m.label.toUpperCase(), i)),
          ...EFFORTS.map((e, i) => this.row("effort", e, e.toUpperCase(), i)),
          div().absolute().left(36).top(H - 40).font_family(DISPLAY_FONT).text_size(12)
            .text_color(busy ? RED : DIM)
            .child(busy ? "WORKING — WAIT FOR ITS TURN TO END" : "THIS AGENT ONLY · ESC TO CLOSE"),
        ]));
  }
}
