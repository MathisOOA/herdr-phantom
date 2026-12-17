// All-Out Attack: when the whole crew has finished, the strip splits on a diagonal, red and black,
// with the crew as white-outlined silhouettes. Our own drawing; no art or text from any game.

import { div } from "gpui-kit";
import { slab, RED, INK } from "./cards.js";
import * as A from "./art.js";

const ROW = 4;
const FONT = "Anton";

const emblemK = (H) => Math.max(2, Math.min(6, Math.floor(H * 0.38 / 17)));

/** `count`: how many agents are done. Covers the whole strip; draws no click targets. */
export function allOutLayer(W, H, count) {
  const rows = Math.ceil(H / ROW);
  const edge = (i) => Math.round(W * 0.14 + W * 0.62 * (1 - i / Math.max(1, rows - 1))); // right end of the red
  const diagonal = Array.from({ length: rows }, (_, i) => [
    div().absolute().left(0).top(i * ROW).w(edge(i)).h(ROW).bg(RED),
    div().absolute().left(edge(i)).top(i * ROW).w(10).h(ROW).bg("#ffffff"),
  ]).flat();
  const crew = Math.min(count, 6);
  const sil = Array.from({ length: crew }, (_, k) => {
    const w = 34 + (k % 3) * 6, h = Math.round(H * (0.42 + ((k * 37) % 5) * 0.06));
    return div().absolute().left(Math.round(W - 40 - (k + 1) * (w + 14))).top(H - h + 4).w(w).h(h)
      .rounded(w / 2).bg(INK).border(3).border_color("#ffffff");
  });
  const title = (dx, color) => div().absolute().left(Math.round(W * 0.06) + dx).top(Math.round(H * 0.16) + dx)
    .font_family(FONT).text_size(Math.max(28, Math.min(54, Math.round(H * 0.2)))).text_color(color).child("ALL-OUT ATTACK!");
  return [
    div().absolute().left(0).top(0).w(W).h(H).bg(INK),
    ...diagonal,
    ...sil,
    title(3, INK),
    title(0, "#ffffff"),
    // the crew's emblem, big, on the black half
    div().absolute().left(Math.round(W * 0.52)).top(Math.round(H * 0.5)).w(34 * emblemK(H)).h(17 * emblemK(H))
      .child(A.still("emblem-mask", 0, 17 * emblemK(H), emblemK(H))),
    div().absolute().right(14).top(8).text_size(11).text_color("#ffffff").child(`${count} / ${count} DONE`),
  ];
}
