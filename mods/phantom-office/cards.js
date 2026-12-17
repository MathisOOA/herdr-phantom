// Calling cards: torn black/red cut-ins that sweep across the strip when an agent finishes or
// gets stuck, and the TASK STOLEN banner. Drawn here in our own way: no art or text from any game.
// The kit has no rotation, so the slant is a stack of thin rows, each shifted a little further.

import { div } from "gpui-kit";
import * as A from "./art.js";

export const RED = "#e5161d", INK = "#0b0b0b", PAPER = "#f4f1ea";
const FONT = "Anton";
const ROW = 4;

const LOOK = {
  done: { bg: INK, edge: RED, fg: "#ffffff", sub: "#ff6b70", title: "MISSION CLEAR" },
  blocked: { bg: RED, edge: INK, fg: "#ffffff", sub: "#ffd9da", title: "NEED HELP" },
  stolen: { bg: RED, edge: INK, fg: "#ffffff", sub: "#ffd9da", title: "TASK STOLEN" },
};

/** A parallelogram of `w` x `h` slanting right by `slant` px, built from thin rows. */
export function slab(w, h, slant, bg) {
  const rows = Math.ceil(h / ROW);
  return Array.from({ length: rows }, (_, i) =>
    div().absolute().left(Math.round(slant * (1 - i / Math.max(1, rows - 1)))).top(i * ROW).w(w).h(ROW).bg(bg));
}

/** The crew's emblem (assets/emblem-mask.png); on a red card it sits on a black badge. */
function mask(x, y, onRed) {
  const k = 1.1, w = 34 * k, h = 17 * k;
  const emblem = div().absolute().left(x).top(y).w(w).h(h).child(A.still("emblem-mask", 0, h, k));
  if (!onRed) return [emblem];
  return [div().absolute().left(x - 4).top(y - 4).w(w + 8).h(h + 8).rounded(6).bg(INK).border_1().border_color("#ffffff"), emblem];
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** One card. `card`: { kind, name, title, phase (0 waiting, 1 shown, 2 leaving), idx }. */
export function cardEl(card, W) {
  const look = LOOK[card.kind] ?? LOOK.done;
  const w = Math.min(W - 40, 300), h = 46, slant = 14;
  const x = card.phase === 1 ? 10 : -(w + 40);
  const top = 8 + card.idx * (h + 6);
  const sub = card.kind === "stolen" ? clip(card.title, 34) : `${card.name} · ${clip(card.title, 22)}`;
  const jag = Array.from({ length: Math.floor(w / 12) }, (_, i) =>
    div().absolute().left(i * 12 + 6).top(i % 2 ? h - 1 : h - 4).w(8).h(4).bg(look.bg));
  return div().absolute().left(x).top(top).w(w + slant).h(h + 2)
    .transition("left", { duration: 260, easing: "ease-out" })
    .children([
      ...slab(w, h, slant, look.bg),
      div().absolute().left(slant).top(0).w(8).h(h).bg(look.edge),
      ...jag,
      ...mask(slant + 14, 13, look.bg !== INK),
      div().absolute().left(slant + 60).top(3).font_family(FONT).text_size(21).text_color(look.fg).child(look.title),
      div().absolute().left(slant + 62).top(28).w(w - 76).truncate().text_size(10).text_color(look.sub).child(sub),
    ]);
}

export function cardLayer(cards, W) {
  return cards.map((c, i) => cardEl({ ...c, idx: i }, W));
}
