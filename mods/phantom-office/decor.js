// The room's fixtures: wall pieces, the door, weather in the windows, seasonal touches.
// Each function returns elements positioned in the scene's px.
import { div, PathBuilder } from "gpui-kit";
import { run } from "herdr";
import * as A from "./art.js";
import { cutout, DISPLAY_FONT } from "./kit/ui.js";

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
  return div().absolute().left(x).top(y).w(A.w("clock-cat-red")).h(A.h("clock-cat-red"))
    .child(A.still("clock-cat-red", 0, A.h("clock-cat-red")))
    .child(div().absolute().left(3 * S).top(9 * S).w(17 * S).h(11 * S).flex().items_center().justify_center()
      .text_size(S >= 3 ? 11 : 8).font_bold().text_color(INK).child(text));
}

// Rows are [colour, label, count, shown]: a black board in a red frame, like the calling card,
// each row a dark strip with a coloured tab, the label in chalk white and the count in its colour.
export function whiteboard(x, y, rows) {
  const shown = rows.filter(([, , , show]) => show !== false);
  const row = ([color, label, count], k) => div().h(13).flex().items_center().gap(4).pr(5)
    .bg(k % 2 ? "#1c161b" : "#231b21")
    .child(div().w(3).h_full().bg(color))
    .child(div().flex_1().text_color("#efe8d8").child(label))
    .when(count !== undefined, (el) => el.child(div().min_w(16).text_color(color).text_right().child(String(count))));
  return div().absolute().left(x).top(y).w(156)
    .child(div().absolute().left(4).top(4).w(156).h_full().bg("#8e1a28"))
    .child(div().relative().w(156).p(5).pt(8).bg("#121014").border_2().border_color("#d01e2c").shadow_lg()
      .flex().flex_col().gap(1).text_size(9).font_bold()
      .child(div().flex().items_center().gap(4).pb(2)
        .child(div().size(6).bg("#d01e2c"))
        .child(div().text_size(8).text_color("#d01e2c").child("THE HEIST BOARD"))
        .child(div().flex_1().h(1).bg("#d01e2c66")))
      .children(shown.map(row)))
    .child(div().absolute().left(74).top(-3).size(7).rounded_full().bg("#d4a72c"))
    .child(div().absolute().left(76).top(-1).size(2).rounded_full().bg("#fff3c4"));
}

// The crew's calling card, pinned to the wall over a red card behind it: red
// corners, and the crew's emblem between two lines of ransom-note letters.
// While someone is blocked a CAUGHT! stamp flashes across it, and the card turns, in and out,
// to a big "?" (someone asks you a question: NEED INTEL) or "!" (someone is CORNERED on a
// permission); `signal` from lib/alarm.js's cardSignal, the question first.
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

// The crew's emblem: a red masquerade mask in pixel art, two screen px per sprite px.
function domino() {
  return div().relative().w(68).h(34).flex_none().child(A.still("emblem-mask", 0, 34, 2));
}

// The card's other face: a big "?" in violet or "!" in red, no scrap behind it, over what it
// means, both sized to sit inside the card's inner frame whatever the card's height.
const SIGNALS = { "?": { color: "#b07cff", label: "NEED INTEL" }, "!": { color: "#ff3b4e", label: "CORNERED" } };
function signalFace(signal, W, ch, small) {
  const { color, label } = SIGNALS[signal];
  const labelSize = small ? 8 : 9;
  const big = Math.max(18, Math.min(48, ch - 30)); // the glyph's line, leaving the label and the frame room
  return div().absolute().left(0).top(0).size_full().bg(CARD_INK)
    .children(corner(22, 6, false)).children(corner(22, 6, true))
    .child(div().absolute().left(3).top(3).w(W - 6).h(ch - 6).border_1().border_color("#f4f1ea55"))
    .child(div().absolute().left(0).top(0).size_full().flex().flex_col().items_center().justify_center().gap(1)
      .child(div().h(big).line_height(1).font_family(DISPLAY_FONT).text_size(big).text_color(color).child(signal))
      .child(cutout(CARD_THEME, label, labelSize)))
    .loop("opacity", { from: 0, to: 1, period: 2400 });
}

export function callingCard(x, y, h, caught, signal = null) {
  const ch = Math.min(h, 100);
  const small = ch < 76;
  const W = 124;
  const card = div().absolute().left(0).top(8).w(W).h(ch).bg(CARD_INK).shadow_lg().overflow_hidden()
    .children(corner(22, 6, false)).children(corner(22, 6, true))
    .child(div().absolute().left(3).top(3).w(W - 6).h(ch - 6).border_1().border_color("#f4f1ea55"))
    .child(div().absolute().left(0).top(0).size_full().flex().flex_col().items_center().justify_center().gap(0)
      .child(cutout(CARD_THEME, "YOUR BUGS", small ? 9 : 11))
      .child(domino())
      .child(cutout(CARD_THEME, "ARE OURS", small ? 9 : 11)))
    .when(Boolean(SIGNALS[signal]), (el) => el.child(signalFace(signal, W, ch, small)));
  return div().absolute().left(x).top(y).w(W + 6).h(ch + 14)
    .child(div().absolute().left(5).top(12).w(W).h(ch).bg("#8e1a28"))
    .child(card)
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

// The crew's dartboard, a pixel sprite drawn by tools/dartboard.py: the board, three darts in it.
// Drawn half as big again as the other stills, so it holds its own beside the calendar.
export const DART_SCALE = 1.5;
export const dartboardW = (big = true) => A.w("dartboard", big ? A.S * DART_SCALE : A.S);
export function dartboard(x, y, big = true) {
  const s = big ? A.S * DART_SCALE : A.S;
  return A.still("dartboard", x, y + A.h("dartboard", s), s);
}

// The crew's wall calendar, the day shown big like a game's day screen: a red header with the
// month, hung from two rings; the day in black over a red echo; the weekday on a black tab with a
// red one offset behind it, sticking out of the left edge (red at the weekend); the part of the
// day with a sun or a moon; a torn edge where yesterday was ripped off. `face` from lib/calendar.js.
export function calendar(x, y, face) {
  const w = 58, h = 78, paper = "#efe8d8", ink = "#121014", red = "#d01e2c";
  const weekend = face.weekday === "SAT" || face.weekday === "SUN";
  const torn = Array.from({ length: 10 }, (_, k) => div().absolute().left(k * 6).top(h - 3).w(3).h(3).bg(paper));
  const day = (dx, dy, color) => div().absolute().left(dx).top(dy).w(w).flex().justify_center()
    .child(div().whitespace_nowrap().font_family(DISPLAY_FONT).text_size(32).line_height(1).text_color(color).child(face.day));
  const night = face.part === "NIGHT" || face.part === "EVENING";
  const icon = night
    ? div().relative().size(7).child(div().absolute().size(7).rounded_full().bg("#f0c040"))
        .child(div().absolute().left(2).top(-1).size(6).rounded_full().bg(paper))
    : div().size(7).rounded_full().bg("#f0a020").border_1().border_color("#f6cf5a");
  return div().absolute().left(x).top(y).w(w).h(h + 3)
    .child(div().absolute().left(3).top(3).w(w).h(h).bg("#00000066"))
    .child(div().absolute().left(0).top(0).w(w).h(h - 3).bg(paper))
    // the sheets underneath, a sliver of each at the bottom
    .child(div().absolute().left(1).top(h - 4).w(w - 2).h(1).bg("#c9bfa8"))
    .children(torn)
    .child(div().absolute().left(0).top(0).w(w).h(16).bg(red).flex().items_center().justify_center()
      .font_family(DISPLAY_FONT).text_size(11).text_color("#fff8ec").child(face.month))
    .child(div().absolute().left(0).top(0).w(w).h(1).bg("#ff5a66"))
    .child(div().absolute().left(0).top(16).w(w).h(1).bg("#7a0e18"))
    .children([12, w - 16].map((rx) => div().absolute().left(rx).top(-4).w(4).h(8).rounded(2).bg(ink).border_1().border_color("#3a3438")))
    .child(day(2, 20, red)).child(day(0, 18, ink))
    // the weekday: a red tab offset behind a black one, both out past the left edge
    .child(div().absolute().left(-5).top(49).w(30).h(11).bg(red))
    .child(div().absolute().left(-7).top(47).px(4).h(11).bg(weekend ? red : ink).border_1().border_color(ink)
      .flex().items_center().text_size(8).font_bold().text_color("#fff8ec").child(face.weekday))
    .child(div().absolute().left(w - 46).top(h - 16).w(42).flex().items_center().justify_end().gap(2)
      .child(icon).child(div().text_size(6).font_bold().text_color(red).child(face.part)));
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

export function stringLights(W, y, colors = ["#f07a7a", "#f6cf5a", "#7ad68f", "#6aa9f0"], lit = false) {
  // Lit (at night, drawn over the dark): no wire, just each bulb bright with a soft halo of its own
  // colour, twinkling out of step with its neighbours. By day: the wire and the bulbs, gently blinking.
  const els = lit ? [] : [div().absolute().left(0).top(y).w(W).h(1).bg("#2a1a12")];
  for (let x = 14, k = 0; x < W; x += 28, k++) {
    const c = colors[k % 4], period = 1400 + ((k * 397) % 1300);
    if (lit) {
      const halo = [16, 11, 7].map((r) => div().absolute().left(x + 2.5 - r).top(y + 4 - r).size(2 * r).rounded_full().bg(c).opacity(0.09));
      els.push(div().absolute().left(0).top(0).size_full().children(halo)
        .loop("opacity", { from: 0.55, to: 1, period, easing: "ease-in-out" }));
      els.push(div().absolute().left(x).top(y + 1).w(5).h(7).rounded(3).bg(c)
        .child(div().absolute().left(1).top(1).w(2).h(2).rounded_full().bg("#fff8e6").opacity(0.8))
        .loop("opacity", { from: 0.7, to: 1, period, easing: "ease-in-out" }));
    } else {
      els.push(div().absolute().left(x).top(y + 1).w(5).h(7).rounded(3).bg(c)
        .loop("opacity", { from: k % 2 ? 0.35 : 1, to: k % 2 ? 1 : 0.35, period: 1600 }));
    }
  }
  return els;
}

export function banner(W, y, text, bg) {
  return div().absolute().left(W / 2 - 110).top(y).w(220).h(22).rounded(11).bg(bg).flex().items_center().justify_center()
    .text_size(12).font_bold().text_color("#fffaf0").child(text);
}

// A spinning red light over the desk, and the whole room washed red in time.
export function alarm(W, H, xs) {
  // A rotating beacon hung from the ceiling over each desk that needs you (`xs`): its two beams flash in
  // turn, so the light seems to sweep round, the lamp pulses, and the room takes a faint red wash.
  const S = A.S, bw = A.w("alarm-beacon"), apex = 15 * S;
  const sweep = (from, to) => ({ from, to, period: 900, easing: "ease-in-out" });
  return [
    div().absolute().left(0).top(0).w(W).h(H).bg("#ff2a2a").loop("opacity", sweep(0, 0.07)),
    ...xs.flatMap((x) => beacon(x, S, bw, apex, sweep)),
  ];
}

function beacon(x, S, bw, apex, sweep) {
  return [
    A.still("alarm-beam-l", x - A.w("alarm-beam-l") + 2 * S, apex + A.h("alarm-beam-l")).loop("opacity", sweep(0.95, 0)),
    A.still("alarm-beam-r", x - 2 * S, apex + A.h("alarm-beam-r")).loop("opacity", sweep(0, 0.95)),
    div().absolute().left(x - 16 * S).top(4 * S).w(32 * S).h(24 * S).rounded_full().bg("#ff3a3a").loop("opacity", sweep(0.05, 0.22)),
    A.still("alarm-beacon", x - bw / 2, A.h("alarm-beacon")),
    A.still("alarm-beacon-lit", x - bw / 2, A.h("alarm-beacon")).loop("opacity", { from: 0.35, to: 1, period: 450 }),
  ];
}

// The crew's investigation board: cork in a dark frame, polaroids of the next targets (dusk
// silhouettes, one circled, one crossed out), index cards, a map scrap, red pins and the red
// string that ties it all together.
const CORK = "#b07a48";
export function corkBoard(x, y, h, seed = 0) {
  // a simple board: three suspects' polaroids and a note, pinned and strung together in red
  const W = 104, H = Math.max(56, Math.min(h + 4, 88));
  const rnd = (k) => ((seed * 9301 + k * 49297) % 233280) / 233280;
  const speck = Array.from({ length: 18 }, (_, k) => div().absolute().left(4 + rnd(k) * (W - 12)).top(4 + rnd(k + 40) * (H - 12))
    .size(k % 3 ? 2 : 3).rounded_full().bg(k % 2 ? "#8e5f36" : "#c99462"));
  const ph = Math.min(30, H * 0.42), pw = ph * 0.82;
  const shots = [[8, 7, "circle"], [W - pw - 12, 6, null], [W / 2 - pw / 2 - 6, H - ph - 12, "cross"]];
  const pins = [];
  const photo = ([l, t, mark], k) => {
    pins.push([l + pw / 2, t + 2]);
    return div().absolute().left(l).top(t).w(pw).h(ph).bg("#f4f1ea").shadow_sm().p(2).pb(6)
      .child(div().size_full().bg(k === 1 ? "#3a3550" : "#5a3a48").overflow_hidden()
        .child(div().absolute().left(pw * 0.3).top(ph * 0.18).size(pw * 0.32).rounded_full().bg("#141018"))
        .child(div().absolute().left(pw * 0.12).top(ph * 0.5).w(pw * 0.7).h(ph * 0.5).rounded_t(pw * 0.3).bg("#141018"))
        .when(mark === "cross", (el) => el
          .child(div().absolute().left(0).top(ph * 0.33).w(pw).h(2).bg("#d01e2c"))
          .child(div().absolute().left(pw * 0.33).top(0).w(2).h(ph).bg("#d01e2c"))))
      .when(mark === "circle", (el) => el.child(div().absolute().left(-3).top(-3).w(pw + 2).h(ph - 2).rounded_full().border_2().border_color("#d01e2cdd")));
  };
  const note = (l, t, w, lines) => {
    pins.push([l + w / 2, t + 2]);
    return div().absolute().left(l).top(t).w(w).bg("#f2ead6").shadow_sm().p(3).flex().flex_col().gap(2)
      .child(div().h(2).w(w * 0.6).bg("#d01e2c"))
      .children(Array.from({ length: lines }, (_, k) => div().h(1).w(k === lines - 1 ? w * 0.4 : w - 8).bg("#7a7468")));
  };
  const items = [...shots.map(photo), note(W - 40, H - 32, 30, 3)];
  const order = [0, 1, 3, 2, 0];
  let path = PathBuilder.stroke(1.5).move_to(pins[order[0]][0], pins[order[0]][1]);
  for (const k of order.slice(1)) path = path.line_to(pins[k][0], pins[k][1]);
  const string = div().absolute().left(0).top(0).w(W).h(H)
    .child(globalThis.window.paint_path(path.build(), "#c4142a").absolute().left(0).top(0).size_full());
  const pinDots = pins.map(([px, py]) => div().absolute().left(px - 3).top(py - 3).size(6).rounded_full().bg("#e02a3a").border_1().border_color("#5a0a14"));
  return div().absolute().left(x).top(y).w(W).h(H).bg("#2a170d").p(4).shadow_lg()
    .child(div().relative().size_full().bg(CORK).overflow_hidden()
      .children(speck).children(items).child(string).children(pinDots));
}
