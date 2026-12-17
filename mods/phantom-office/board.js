// The objectives board: a small black plate on the wall with one dot per Asana target.
// Red = overdue or high priority, white = to do, grey = later. Hover to read the titles.

import { div } from "gpui-kit";
import { RED, INK, PAPER } from "./cards.js";

const DOT = { red: RED, white: "#ffffff", grey: "#5a5a5a" };

export function boardPlate(rect, tones, total, titles, hovered, onHover) {
  return div().id("office-board").absolute().left(rect.x).top(rect.y).w(rect.w).h(rect.h)
    .bg(INK).border(2).border_color("#5a1015").px(6).py(3)
    .on_hover(onHover)
    .child(div().font_family("Anton").text_size(11).text_color(RED).child(`TARGETS · ${total}`))
    .child(div().flex().gap(4).mt(3).children(tones.map((t) => div().size(10).rounded_full().bg(DOT[t]).border(1).border_color(INK))))
    .when(hovered, (e) => e.child(div().absolute().left(0).top(rect.h + 4).w(190).p(6).bg(PAPER).text_color(INK).text_size(10)
      .border(2).border_color(INK)
      .children(titles.slice(0, 5).map((t) => div().truncate().child(`· ${t}`)))));
}
