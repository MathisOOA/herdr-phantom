// The room's fixtures: wall pieces, the door, weather in the windows, seasonal touches.
// Each function returns elements positioned in the scene's px.
import { div } from "gpui-kit";
import { run } from "herdr";
import * as A from "./art.js";
import { cutout } from "./kit/ui.js";

const TRIM = "#4a2c1c";
const TRIM_SHADE = "#2a170d";
const INK = "#5b4a5e";
const PAPER = "#fffdf8";
const CURTAINS = [["#8e1a28", "#5a0f1b"], ["#2a2030", "#151018"], ["#8e1a28", "#5a0f1b"], ["#4a2a5a", "#2c1838"]];
const NEON = ["#ff3b5c", "#ff9f1c", "#36e2ff", "#ff4fd8"];
const SILL_POTS = ["pot-tulip", "pot-sunflower", "pot-succulent"];

// A window: sky and weather behind white trim, curtains tied back, a flower on the sill.
export function windowPane(x, y, w, h, sky, weather, k = 0) {
  const dayish = !sky.stars && (weather === "clear" || weather === "clouds" || !weather);
  const [cloth, fold] = CURTAINS[k % CURTAINS.length];
  const pot = SILL_POTS[k % SILL_POTS.length];
  const glass = div().absolute().left(4).top(4).w(w - 8).h(h - 8).rounded(3).bg(sky.bottom).overflow_hidden()
    .child(div().absolute().left(0).top(0).w_full().h(h * 0.55).bg(weather === "rain" || weather === "storm" ? "#8fa3b8" : sky.top))
    .when(Boolean(sky.stars) && weather !== "fog", (el) => el.children([[14, 10], [70, 18], [96, 6], [40, 26]].map(([sx, sy]) =>
      div().absolute().left(sx).top(sy).size(2).bg("#fff7d6").loop("opacity", { from: 0.3, to: 1, period: 1800 + sx * 20 }))))
    .when(Boolean(sky.stars) || dayish, (el) => el.child(div().absolute().left(w - 44).top(8).size(14).rounded_full().bg(sky.stars ? "#f6f0d2" : "#ffe58a")))
    .when(dayish && weather !== "clouds", (el) => el.children(cloud(18, 14, 0.9)))
    .children(skyline(w, h, k, Boolean(sky.stars)))
    .children(weatherIn(weather, w, h))
    .child(div().absolute().left((w - 8) / 2 - 2).top(0).w(4).h_full().bg(TRIM))
    .child(div().absolute().left(0).top((h - 8) / 2 - 2).w_full().h(4).bg(TRIM));
  const drape = (left) => div().absolute().left(left ? 4 : w - 22).top(4).w(18).h(h - 14).bg(cloth)
    .rounded_b(9).child(div().absolute().left(left ? 11 : 4).top(0).w(3).h_full().bg(fold).opacity(0.7));
  const valance = div().absolute().left(0).top(0).w(w).h(12).rounded(4).bg(cloth)
    .children(Array.from({ length: Math.floor(w / 15) }, (_, i) => div().absolute().left(i * 15 + (w % 15) / 2).top(6).w(15).h(11).rounded_b(8).bg(cloth)));
  return div().absolute().left(x).top(y).w(w).h(h)
    .child(div().absolute().left(0).top(0).w(w).h(h).rounded(6).bg(TRIM).border_1().border_color(TRIM_SHADE))
    .child(glass).child(drape(true)).child(drape(false)).child(valance)
    .child(div().absolute().left(-6).top(h - 4).w(w + 12).h(7).rounded(3).bg(TRIM).border_1().border_color(TRIM_SHADE))
    .child(A.still(pot, w - A.w(pot) - 16, h - 3));
}

// The city across the alley: dark blocks with lit windows, and a neon sign that flickers.
function skyline(w, h, k, night) {
  const r = (n) => ((k + 3) * 2654435761 * (n + 1)) >>> 0;
  const els = [];
  for (let x = -4, i = 0; x < w; i++) {
    const bw = 14 + (r(i) % 14), bh = h * (0.25 + (r(i + 9) % 40) / 100);
    const top = h - bh;
    const block = div().absolute().left(x).top(top).w(bw).h(bh).bg(i % 2 ? "#1a1424" : "#221a2e");
    for (let wy = top + 4; wy < h - 4; wy += 6)
      for (let wx = x + 3; wx < x + bw - 3; wx += 5)
        if (r(wx * 31 + wy) % 3 === 0) els.push(div().absolute().left(wx).top(wy).w(2).h(2).bg(night ? "#ffd46b" : "#8a8098").opacity(night ? 0.9 : 0.6));
    els.unshift(block);
    if (i === 1 + (k % 2)) {
      const c = NEON[k % NEON.length];
      els.push(div().absolute().left(x + 2).top(top - 9).w(bw - 4).h(7).rounded(2).border_1().border_color(c).bg("#00000066")
        .loop("opacity", { from: 0.45, to: 1, period: 2300 + k * 400 }));
    }
    x += bw + 1;
  }
  return els;
}

// A small puffy cloud at (x, y).
function cloud(x, y, opacity) {
  return [[0, 5, 30, 9], [6, 0, 12, 12], [15, 2, 10, 10]].map(([cx, cy, cw, ch]) =>
    div().absolute().left(x + cx).top(y + cy).w(cw).h(ch).rounded_full().bg("#ffffff").opacity(opacity));
}

function weatherIn(kind, w, h) {
  const n = (k, a, b) => a + ((k * 7919) % (b - a));
  if (kind === "rain" || kind === "storm") {
    const drops = Array.from({ length: 9 }, (_, k) => div().absolute().left(n(k, 4, w - 6)).w(1).h(7).bg("#e3eeff")
      .loop("top", { from: -10 - (k % 3) * 9, to: h, period: 520 + (k % 4) * 90, easing: "linear" }));
    if (kind === "storm") drops.push(div().absolute().left(0).top(0).w(w).h(h).bg("#ffffff")
      .loop("opacity", { from: 0, to: 0.45, period: 3800, easing: "ease-in" }));
    return drops;
  }
  if (kind === "snow") {
    return Array.from({ length: 11 }, (_, k) => {
      const x = n(k, 4, w - 6);
      return div().absolute().left(x).size(3).rounded_full().bg("#ffffff")
        .loop("top", { from: -6 - (k % 4) * 10, to: h, period: 3000 + (k % 5) * 400, easing: "linear" })
        .loop("left", { from: x - 3, to: x + 3, period: 1400 + (k % 3) * 300 });
    });
  }
  if (kind === "clouds") {
    return [0, 1].map((k) => div().absolute().top(8 + k * 16).w(38 - k * 8).h(12).rounded_full().bg(k ? "#eef2f6" : "#ffffff")
      .loop("left", { from: -40, to: w, period: 26000 + k * 9000, easing: "linear" }));
  }
  if (kind === "fog") return [div().absolute().left(0).top(0).w(w).h(h).bg("#e8eef2").opacity(0.6)];
  return [];
}

// A framed picture, with a brass plate under it when it has something to say.
export function picture(x, y, [name, caption]) {
  const w = A.w(name), h = A.h(name);
  return div().absolute().left(x).top(y).w(w).flex().flex_col().items_center()
    .child(div().relative().w(w).h(h).child(A.still(name, 0, h)))
    .when(Boolean(caption), (el) => el.child(div().mt(3).px(4).py(1).rounded(3).bg("#f6d98a").border_1().border_color("#d9b45a")
      .flex().flex_col().items_center().text_size(7).font_bold().text_color("#6b4a1e").whitespace_nowrap()
      .children(caption.split("\n").map((l) => div().child(l)))));
}

// Something tall, standing against the wall with its bottom-left corner at (x, base).
export const against = (name, x, base) => A.still(name, x, base);

// A plant hanging from the ceiling.
export const hanging = (name, x) => A.still(name, x, A.h(name));

// The cat clock: the time where its hands would be.
export function clock(x, y, text) {
  const S = A.S;
  return div().absolute().left(x).top(y).w(A.w("clock-cat")).h(A.h("clock-cat"))
    .child(A.still("clock-cat", 0, A.h("clock-cat")))
    .child(div().absolute().left(3 * S).top(9 * S).w(17 * S).h(11 * S).flex().items_center().justify_center()
      .text_size(S >= 3 ? 11 : 8).font_bold().text_color(INK).child(text));
}

// The heist board: cork, pinned index cards, and red string between the pins.
export function whiteboard(x, y, rows) {
  const shown = rows.filter(([, , show]) => show !== false);
  return div().absolute().left(x).top(y).w(156)
    .child(div().w(156).p(6).pt(9).bg("#8a5a36").border_3().border_color("#3e2414").rounded(3)
      .flex().flex_col().gap(1).text_size(10).font_bold()
      .child(div().text_size(8).text_color("#fff3d6").child("THE HEIST BOARD"))
      .children(shown.map(([color, text], k) => div().px(4).bg(k % 2 ? "#fff8e8" : "#f3e6c8").text_color(color).child(text))))
    .child(div().absolute().left(12).top(4).size(6).rounded_full().bg("#e02a3a"))
    .child(div().absolute().left(138).top(4).size(6).rounded_full().bg("#e02a3a"))
    .child(div().absolute().left(15).top(6).w(126).h(1).bg("#e02a3a"));
}

// The crew's calling card, stuck to the wall with a dagger over a red card behind it: red
// corners, a domino mask between two lines of ransom-note letters, and the crew's signature.
// While someone is blocked a CAUGHT! stamp flashes across it.
const CARD_THEME = { accent: "#d01e2c" };
const CARD_RED = "#d01e2c";
const CARD_INK = "#121014";

// A pixel staircase triangle filling one corner of a w-by-w square.
function corner(w, steps, flip) {
  const st = w / steps;
  return Array.from({ length: steps }, (_, k) => {
    const len = w - k * st;
    const el = div().absolute().h(st).w(len).bg(CARD_RED);
    return flip ? el.right(0).bottom(k * st) : el.left(0).top(k * st);
  });
}

function domino() {
  const eye = (left) => div().absolute().left(left).top(5).w(12).h(7).rounded_full().bg(CARD_INK)
    .child(div().absolute().left(left < 20 ? 7 : 2).top(1).size(2).bg("#f4f1ea"));
  return div().relative().w(56).h(20).flex_none()
    .child(div().absolute().left(0).top(12).w(9).h(3).bg(CARD_RED))
    .child(div().absolute().left(2).top(15).w(5).h(3).bg("#8e1a28"))
    .child(div().absolute().left(47).top(12).w(9).h(3).bg(CARD_RED))
    .child(div().absolute().left(49).top(15).w(5).h(3).bg("#8e1a28"))
    .child(div().absolute().left(5).top(0).w(46).h(18).rounded(9).bg("#000000").p(1)
      .child(div().size_full().rounded(8).bg(CARD_RED)
        .child(div().absolute().left(6).top(2).w(14).h(2).rounded(1).bg("#ff6b78"))
        .child(eye(7)).child(eye(25))));
}

export function callingCard(x, y, h, caught) {
  const ch = Math.min(h, 100);
  const small = ch < 76;
  const W = 124;
  const card = div().absolute().left(0).top(8).w(W).h(ch).bg(CARD_INK).shadow_lg().overflow_hidden()
    .children(corner(22, 6, false)).children(corner(22, 6, true))
    .child(div().absolute().left(3).top(3).w(W - 6).h(ch - 6).border_1().border_color("#f4f1ea55"))
    .child(div().absolute().left(0).top(0).size_full().flex().flex_col().items_center().justify_center().gap(small ? 1 : 3)
      .child(cutout(CARD_THEME, "YOUR BUGS", small ? 9 : 11))
      .child(domino())
      .child(cutout(CARD_THEME, "ARE OURS", small ? 9 : 11))
      .when(!small, (el) => el.child(div().text_size(7).font_bold().text_color("#f4f1eaaa").child("— THE PHANTOM CREW"))));
  const dagger = [
    div().absolute().left(W / 2 - 3).top(-9).size(6).rounded_full().bg("#d4a72c"),
    div().absolute().left(W / 2 - 2).top(-4).w(4).h(9).bg("#3a0a10"),
    div().absolute().left(W / 2 - 2).top(-2).w(4).h(1).bg("#8e1a28"),
    div().absolute().left(W / 2 - 2).top(1).w(4).h(1).bg("#8e1a28"),
    div().absolute().left(W / 2 - 9).top(5).w(18).h(3).rounded(1).bg("#d4a72c"),
    div().absolute().left(W / 2 - 2).top(8).w(4).h(12).bg("#c9ccd4"),
    div().absolute().left(W / 2 - 2).top(8).w(1).h(12).bg("#ffffff"),
    div().absolute().left(W / 2 - 1).top(20).w(2).h(2).bg("#c9ccd4"),
  ];
  return div().absolute().left(x).top(y).w(W + 6).h(ch + 14)
    .child(div().absolute().left(5).top(12).w(W).h(ch).bg("#8e1a28"))
    .child(card)
    .children(dagger)
    .when(caught, (el) => el.child(div().absolute().left(W - 66).top(ch - 8).px(4).rounded(2).bg("#121014ee")
      .border_2().border_color("#ff3b4e").text_size(12).font_bold().text_color("#ff3b4e").child("CAUGHT!")
      .loop("opacity", { from: 0.35, to: 1, period: 600 })));
}

// A person's face in a box w wide: the top of their portrait sprite, `s` px per sprite pixel.
function face(who, w, s) {
  const name = `p-${who}`;
  return A.still(name, (w - A.w(name, s)) / 2, 2 * s + A.h(name, s), s);
}

// A wanted poster for the busiest agent, pinned up by the crew itself.
export function portrait(x, y, h, who) {
  const inner = Math.min(h - 34, 56);
  return div().absolute().left(x - 6).top(y).w(84).py(3).bg("#efe0bd").border_1().border_color("#a8885a")
    .flex().flex_col().items_center().gap(2).text_color("#3a1d12")
    .child(div().text_size(11).font_bold().child("WANTED"))
    .child(div().relative().w(60).h(inner).overflow_hidden().bg("#c9b48a").border_1().border_color("#3a1d12")
      .child(who ? face(who.who, 60, 2) : div().size_full().flex().items_center().justify_center().text_size(18).text_color("#3a1d12").child("?")))
    .child(div().max_w(78).truncate().text_size(8).font_bold().child(who?.name ?? "at large"))
    .child(div().absolute().left(38).top(-3).size(6).rounded_full().bg("#d01e2c"));
}

// A call on the wall with everyone working from another machine: each tile shows how
// they're doing, and clicking one goes to their terminal.
export function videoWall(x, y, h, remotes) {
  const ring = { working: "#6aa9f0", blocked: "#f07a7a", done: "#7ad68f", idle: "#8a90a0" };
  const tile = (r) => {
    const st = r.status;
    return div().id(`call-${r.address}`).w(48).h(48).relative().overflow_hidden().rounded(6).bg("#cfe6f5")
      .border_2().border_color(ring[st] ?? ring.idle).cursor_pointer().tooltip(r.title)
      .on_click(() => run("pane.focus", { pane: r.pane }))
      .child(div().absolute().left(0).top(0).w(44).h(60).child(face(r.who, 44, 1.5))
        .when(st === "working", (el) => el.loop("top", { from: 0, to: -2, period: 320 })))
      .when(st === "idle", (el) => el.child(div().absolute().left(0).top(0).size_full().bg("#2a2440").opacity(0.45))
        .child(div().absolute().right(3).top(1).text_size(8).font_bold().text_color("#e4dcff").frames(["z", "zZ", "zZz"], 900)))
      .when(st === "blocked", (el) => el.child(div().absolute().right(2).top(1).px(3).rounded(3).bg("#e05252")
        .text_size(9).font_bold().text_color("#ffffff").child("!").loop("opacity", { from: 0.4, to: 1, period: 600 })))
      .when(st === "done", (el) => el.child(div().absolute().right(2).top(1).px(3).rounded(3).bg("#2f9a50")
        .text_size(9).font_bold().text_color("#ffffff").child("✓")))
      .child(div().absolute().left(0).bottom(0).w_full().h(10).bg("#3b3350cc").px(2).flex().items_center()
        .text_size(7).text_color("#ffffff").child(div().truncate().child(r.name)));
  };
  const machines = [...new Set(remotes.map((r) => r.machine))].join(", ");
  return div().absolute().left(x).top(y).p(4).bg("#4a3f5c").rounded(8).border_2().border_color("#6b5d80").flex().flex_col().gap(3)
    .child(div().flex().items_center().gap(4).max_w(48 * 3 + 6).text_size(8).font_bold()
      .child(div().size(5).flex_none().rounded_full().bg("#ff8a8a").loop("opacity", { from: 0.3, to: 1, period: 1200 }))
      .child(div().truncate().text_color("#efe8ff").child(`REMOTE · ${machines}`)))
    .child(div().flex().flex_wrap().gap(3).max_w(48 * 3 + 6).max_h(h - 22).overflow_hidden().children(remotes.slice(0, 6).map(tile)));
}

// The way in and out, on the back wall. Open while someone passes through.
export function door(x, base, open) {
  const S = A.S;
  const w = A.w("door"), h = A.h("door");
  return div().absolute().left(x).top(base - h).w(w).h(h)
    .child(div().absolute().left(w / 2 - 22).top(-24).w(44).h(18).rounded(3).bg("#1a0a0d").border_2().border_color("#ff3b4e")
      .flex().items_center().justify_center().text_size(10).font_bold().text_color("#ff6b7a").child("EXIT").loop("opacity", { from: 0.7, to: 1, period: 2600 }))
    .child(A.still("door", 0, h))
    .when(open, (el) => el
      .child(div().absolute().left(4 * S).top(4 * S).w(26 * S).h(54 * S).bg("#3a2c36"))
      .child(div().absolute().left(4 * S).top(50 * S).w(26 * S).h(8 * S).bg("#5a4650")));
}

export function stringLights(W, y, colors = ["#f07a7a", "#f6cf5a", "#7ad68f", "#6aa9f0"]) {
  const els = [div().absolute().left(0).top(y).w(W).h(1).bg("#2a1a12")];
  for (let x = 14, k = 0; x < W; x += 28, k++)
    els.push(div().absolute().left(x).top(y + 1).w(5).h(7).rounded(3).bg(colors[k % 4])
      .loop("opacity", { from: k % 2 ? 0.35 : 1, to: k % 2 ? 1 : 0.35, period: 1600 }));
  return els;
}

export function banner(W, y, text, bg) {
  return div().absolute().left(W / 2 - 110).top(y).w(220).h(22).rounded(11).bg(bg).flex().items_center().justify_center()
    .text_size(12).font_bold().text_color("#fffaf0").child(text);
}

// A spinning red light over the desk, and the whole room washed red in time.
export function alarm(W, H, x) {
  return [
    div().absolute().left(0).top(0).w(W).h(H).bg("#ff2a2a").loop("opacity", { from: 0, to: 0.13, period: 900 }),
    div().absolute().left(x - 40).top(0).w(80).h(30).rounded_full().bg("#ff5a5a").loop("opacity", { from: 0, to: 0.35, period: 450 }),
    A.still("t-siren", x - A.w("t-siren") / 2, A.h("t-siren")).loop("opacity", { from: 0.55, to: 1, period: 450 }),
  ];
}
