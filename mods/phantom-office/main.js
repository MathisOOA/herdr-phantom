// The office: every agent is a coworker with a desk of their own. Working: typing.
// Idle (laying low): they move between the bar, the water cooler, a nap on the couch and
// playing with the cat, a few minutes at each.
// Blocked or asking: hand up at their desk under a beacon, and a violet spotlight on the one
// you are on. Done: cheering in confetti until you look. New agents come in the door; closed
// ones leave with a box.
// Sub-agents sit by their parent's desk as interns and graduate when they finish.
// Three finishes in five minutes and pizza arrives. A cat lives here. Lights go down after
// dark, the windows show the real weather, and the office decorates for the season.
// Hover anyone to see what they're working on; click them to go to their terminal.
import { View, div, PathBuilder, Background } from "gpui-kit";
import { agents, terminals, spaces, panes, shared, run, setAgentOrder, settings, playSound, focused } from "herdr";
import * as A from "./art.js";
import * as D from "./decor.js";
import { cutout, DISPLAY_FONT } from "./kit/ui.js";
import { fitScale, logicalSize } from "./fit.js";
import * as T from "./table.js";
import { cardLayer } from "./cards.js";
import { allOutLayer } from "./allout.js";
import { boardPlate } from "./board.js";
import { plateRect, gatherPick, BOARD_CHAT, WHITEBOARD_W } from "./lib/board.js";
import { cardsFor, allOut, soundFor, trimCards, CARD_MS, ALLOUT_MS } from "./lib/events.js";
import { alarmedOf, cardSignal, troubleOf } from "./lib/alarm.js";
import { stolen, plateDots } from "./lib/targets.js";
import { withPending, boardKey } from "./pending.js";
import { addLoot, lootToday, lootPile } from "./lib/loot.js";
import { spread } from "./lib/wall.js";
import { idlePlan } from "./lib/idle.js";
import { calendarFace, dartCorner } from "./lib/calendar.js";
import { separate, clearOf } from "./lib/crowd.js";
import { catLegs, treeSpots, kickYarn, throwYarn } from "./lib/cat.js";

// Real weather in the windows. Off by default: it sends your IP address to ipapi.co for a
// rough location, then asks Open-Meteo for the current conditions there.
const WEATHER = false;
const WALK_SPEED = 0.16; // px per ms
const CAT_SPEED = 0.12;
const CAT_HOP = 0.32; // px per ms, up or down the cat tree, on or off a desk
const YARN_SWATS = 4, YARN_ROLL = 900;
const SWEAT_AFTER = 30 * 60 * 1000;
const MUGS_AFTER = 60 * 60 * 1000;
const PARTY_FINISHES = 3, PARTY_WINDOW = 5 * 60 * 1000, PARTY_LENGTH = 8 * 60 * 1000;
const GRAD_BOW = 2500;
const COUCH_SEATS = 2; // the cat, curled up on it, takes one
const SOFA_SEAT = 4; // sprite px: how far up the floor line someone sitting on the couch is
// Spots where people stand on the floor, and how far apart (sprite px) they keep there; the cat
// keeps as far from anyone, so it never sits in front of them.
const STANDING = new Set(["cooler", "pizza", "bar", "board", "cat", "safe", "gear"]);
// A visit to the safe, in ms: work the dial, the door swings open on the haul, a look and a
// reaction, then it shuts; over again while they stay.
const SAFE_CYCLE = 12000, SAFE_OPENS = 3000, SAFE_SHUTS = 9000;
const CROWD_GAP = 28; // a thief is about this wide
const CAT_CLEAR = 30; // half a thief and half the cat
const MIN_DESKS = T.MIN_SEATS;
const DAY = 86400000;
const CHAT = ["…", "☕", "next target?", "🎭", "showtime", "clean job", "brb", "stay low", "🗝️", "curry?", "no trace", "hmm"];
const PIZZA_CHAT = ["🍕", "nom", "pizza!", "🍕", "best day", "nom nom"];
const BAR_CHAT = ["🍸", "cheers", "one more?", "☕", "on the house", "🥃", "to the crew"];
const GEAR_CHAT = ["🔧", "hmm…", "grappling hook…", "we need rope", "🧰", "where's my lockpick?"];
const PHONE_CHAT = ["📱", "lol", "…", "scrolling", "👀", "brb"];
const CAT_CHAT = ["here kitty", "♥", "who's a good cat", "pspsps", "♥"];
const CODE = ["#7fd1b9", "#f2b866", "#9aa8ff", "#e88fb0"];
const CONFETTI = ["#e05252", "#e0b43d", "#58b368", "#3d8be0", "#9b6bdc", "#e05c8c"];
// Pictures on the wall; some have something to say.
const PICTURES = [["pic-boat", "THE GETAWAY"], ["pic-cat"], ["pic-rocket", "NO TRACE"], ["pic-rainbow"], ["pic-heart", "NOBODY GETS\nLEFT BEHIND"], ["pic-sun"], ["pic-duck", "push --force?\nno."], ["pic-pizza"]];
// What fills the wall either side of the room when the strip is wide, in this order.
const WALL_FURNITURE = ["bookshelf", "fishtank", "claw", "vending", "fridge", "arcade", "lemontree", "printer", "snackcart", "coatrack", "armchair", "globe", "bonsai", "teatable", "catbox", "palm"];
const HANGING = ["hang-ivy", "hang-pink"];
// How wide the press round WHO ARE THEY? is: the clipping, the front page and the small one.
const PRESS_W = 156;

// Headlines on the newspaper clippings pinned between things on the wall.
const CLIPPINGS = ["WHO ARE THEY?", "NO TRACE", "WANTED", "CODE STOLEN", "THEY STRIKE AGAIN"];
const COURIER = "courier";
const SAFE_OPEN_MS = 2600;
const GEAR_SCALE = 1.25; // the gear locker, a little larger than the sprites round it
const BAR_SCALE = 1; // the bar's size against the sprites round it: any larger and its top meets the heist board
const CHAT_TURN = 4400; // ms for one back-and-forth at the cooler
const HIGH_FIVE_MS = 3200;

// A soft contact shadow on the floor, centred on x, its middle on the floor line y.
function shade(x, y, w, h, o = 0.3) {
  return div().absolute().left(x - w / 2).top(y - h / 2).w(w).h(h).rounded_full().bg("#000000").opacity(o);
}
// A layer filling (x, y, w, h) with a gradient (angle as in CSS: 180 is top to bottom).
function gradient(x, y, w, h, angle, from, to) {
  const rect = PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();
  return div().absolute().left(x).top(y).w(w).h(h)
    .child(globalThis.window.paint_path(rect, Background.linear_gradient(angle, from, to)).absolute().top(0).left(0).size_full());
}
// A filled shape in a (x, y, w, h) box, from points given as fractions of the box.
function shape(x, y, w, h, points, fill) {
  let b = PathBuilder.fill().move_to(`${points[0][0] * 100}%`, `${points[0][1] * 100}%`);
  for (const [px, py] of points.slice(1)) b = b.line_to(`${px * 100}%`, `${py * 100}%`);
  return div().absolute().left(x).top(y).w(w).h(h)
    .child(globalThis.window.paint_path(b.close().build(), fill).absolute().top(0).left(0).size_full());
}
// Boxes, in sprite px: how far above the floor a desk's box reaches, and an intern's box.
const DESK_TOP = 96;
const INTERN_W = 30, INTERN_H = 44;

// The string lights' colours: the holidays' four, else the hideout's warm ones.
const lightColors = (when) => when === "winter" || when === "newyear" ? undefined : ["#ffcf7a", "#ff8a5c", "#ffcf7a", "#e83a4a"];

// The hideout keeps evening hours: the windows go from dusk to deep night, never noon.
function sky(hour) {
  if (hour < 5 || hour >= 21) return { top: "#0d1128", bottom: "#24204a", stars: true };
  if (hour < 7) return { top: "#3b3466", bottom: "#d98a6a" };
  if (hour < 17) return { top: "#4a3f78", bottom: "#e0866a" };
  if (hour < 19) return { top: "#3a2d62", bottom: "#ef7a52" };
  return { top: "#1c1a44", bottom: "#a8506a", stars: true };
}
const lightsDown = (hour) => hour >= 20 || hour < 6;

// WMO weather codes (Open-Meteo) to what the windows show.
function weatherKind(code) {
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 51) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code >= 2) return "clouds";
  return "clear";
}

function season(d) {
  const m = d.getMonth(), day = d.getDate();
  if ((m === 11 && day === 31) || (m === 0 && day <= 2)) return "newyear";
  if (m === 11) return "winter";
  if (m === 9 || (m === 10 && day <= 7)) return "halloween";
  if (m === 1 && day === 14) return "valentine";
  return null;
}

const rotate = (list, n) => list.map((_, i) => list[(i + n) % list.length]);
const clock = (d) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
const remote = (address) => address.includes("/");
// At a desk you sit and type unless there's news: done and blocked stand up.
const sits = (status) => status !== "done" && status !== "blocked";
const mugOf = (a) => {
  const names = `${a?.program?.key ?? ""} ${a?.app ?? ""}`;
  return Object.entries(A.MUGS).find(([k]) => names.includes(k))?.[1] ?? "t-mug";
};
// Live sub-agents under `addr`, however deep.
const descendants = (all, addr) =>
  all.filter((k) => k.parent === addr && k.state === "live").flatMap((k) => [k, ...descendants(all, k.address)]);

function loadNumber(key) {
  try { return Number(localStorage.getItem(key)) || null; } catch { return null; }
}
function saveNumber(key, n) {
  try { localStorage.setItem(key, String(n)); } catch {}
}
function loadJson(key) {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
function saveJson(key, v) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
}
const dayOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default class Office extends View {
  init(_props, cx) {
    this.size = { width: 1400, height: 250 };
    this.desk = {}; // address -> desk index, kept while the agent lives
    this.who = {}; // address -> which coworker they are, kept while the agent lives
    this.at = {}; // walker -> { spot, x, y, fromX, until, dur, face }
    this.seen = {}; // address -> what we knew last render: { status, who }
    this.idleSince = {};
    this.blockedSince = {};
    this.finishes = []; // when agents finished, for the pizza
    this.party = null; // { start }
    this.leaving = {}; // address -> who: closed agents on their way out
    this.kids = {}; // intern address -> { x, y, name } where it sat last render
    this.grads = {}; // intern address -> { x, y, name, start }
    this.away = [];
    this.hovered = null;
    this.weather = null;
    this.started = false;
    this.cards = []; // calling cards on show: { id, kind, name, title, phase }
    this.cardId = 0;
    this.lastSound = 0;
    this.gather = null; // { addrs, line } while idle agents look at the board
    this.boardInfo = null; // { rect, tones, total, titles } or null
    this.boardHover = false;
    this.idleNow = [];
    this.armed = true; // All-Out Attack fires once per round
    this.allout = null; // { count } while the splash is on
    this.targetsSeen = undefined; // last list of targets seen (the baseline for TASK STOLEN)
    this.targetsJson = "";
    this.targetsLaunch = undefined;
    this.cat = { goal: "sit", desk: null, since: Date.now() };
    this.now = new Date();
    this.incident = loadNumber("office.incident") ?? Date.now();
    this.loot = loadJson("office.loot");
    saveNumber("office.incident", this.incident);
    cx.timer.every(30000, (cx) => { this.now = new Date(); cx.notify(); });
    cx.timer.every(9000, (cx) => { if (this.wanderCat()) cx.notify(); });
    // A question's label (claude.ask) can land after the agent's status changed, and labels
    // don't redraw the strip: look every 2 s and redraw when the heist board would change.
    cx.timer.every(2000, (cx) => {
      const key = boardKey(agents(), terminals());
      if (key !== this.boardKey) { this.boardKey = key; cx.notify(); }
    });
    cx.timer.every(45000, (cx) => {
      const addrs = this.gather || !this.boardInfo ? [] : gatherPick(this.idleNow, Boolean(this.party));
      if (!addrs.length) return;
      this.gather = { addrs, line: BOARD_CHAT[Math.floor(Math.random() * BOARD_CHAT.length)] };
      cx.notify();
      cx.timer.after(6000, (cx) => { this.gather = null; cx.notify(); });
    });
    if (WEATHER) {
      this.refreshWeather(cx);
      cx.timer.every(30 * 60 * 1000, (cx) => this.refreshWeather(cx));
    }
  }

  refreshWeather(cx) {
    cx.spawn(async (cx) => {
      try {
        if (!this.where) {
          const r = await fetch("https://ipapi.co/json/");
          const j = await r.json();
          if (typeof j.latitude === "number") this.where = { lat: j.latitude.toFixed(1), lon: j.longitude.toFixed(1) };
        }
        if (!this.where) return;
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${this.where.lat}&longitude=${this.where.lon}&current=weather_code`);
        const j = await r.json();
        this.weather = weatherKind(j.current?.weather_code ?? 0);
        cx.notify();
      } catch {}
    });
  }

  // Desks are handed out once, lowest free first, so nobody swaps seats. Agents that
  // closed head for the door with a box.
  seat(list, door, cx) {
    const live = new Set(list.map((a) => a.address));
    for (const k of Object.keys(this.desk)) {
      if (live.has(k)) continue;
      const at = this.at[k];
      if (this.started && at && this.seen[k]) {
        this.leaving[k] = this.seen[k].who;
        this.walk(`leave:${k}`, "door", door.x, door.y, WALK_SPEED, cx, at);
      }
      delete this.desk[k]; delete this.at[k]; delete this.idleSince[k]; delete this.blockedSince[k]; delete this.seen[k];
    }
    const taken = new Set(Object.values(this.desk));
    for (const a of list) {
      if (a.address in this.desk) continue;
      let i = 0;
      while (taken.has(i)) i++;
      this.desk[a.address] = i;
      taken.add(i);
    }
  }

  // Who each agent is: picked from the cast by their terminal address, moving on to the
  // next coworker when that one is already in today.
  cast(list) {
    const live = new Set(list.map((a) => a.address));
    for (const k of Object.keys(this.who)) if (!live.has(k)) delete this.who[k];
    const taken = new Set(Object.values(this.who));
    for (const a of list) {
      if (this.who[a.address]) continue;
      let i = A.hashOf(a.address) % A.CAST.length;
      for (let n = 0; n < A.CAST.length && taken.has(A.CAST[i]); n++) i = (i + 1) % A.CAST.length;
      this.who[a.address] = A.CAST[i];
      taken.add(A.CAST[i]);
    }
  }

  // Since-when for idle and blocked, finishes for the pizza, and the incident sign.
  track(list, now, cx) {
    const changed = {};
    const prevSeen = { ...this.seen };
    for (const s of spaces()) for (const t of s.tabs ?? []) changed[t.id] = t.changed_at;
    for (const a of list) {
      const was = this.seen[a.address]?.status;
      if (a.status !== "idle") delete this.idleSince[a.address];
      else this.idleSince[a.address] ??= changed[a.tab] ?? now;
      if (a.status !== "blocked") delete this.blockedSince[a.address];
      else this.blockedSince[a.address] ??= was === "blocked" || !was ? (changed[a.tab] ?? now) : now;
      if (this.started && a.status === "done" && was && was !== "done") {
        this.finishes.push(now);
        this.loot = addLoot(this.loot, dayOf(new Date(now)), 1);
        saveJson("office.loot", this.loot);
        this.safeOpen = now + SAFE_OPEN_MS;
        this.highFive = { address: a.address, until: now + HIGH_FIVE_MS };
        cx.timer.after(HIGH_FIVE_MS + 50, (cx) => cx.notify());
        cx.timer.after(SAFE_OPEN_MS + 50, (cx) => cx.notify());
      }
      this.seen[a.address] = { status: a.status, who: this.who[a.address], name: String(this.who[a.address] ?? a.space_name ?? "").toUpperCase(), title: a.title || a.tab_name || a.space_name || "" };
    }
    const live = new Set(list.map((a) => a.address));
    for (const k of Object.keys(this.seen)) if (!live.has(k)) delete this.seen[k];
    this.react(prevSeen, now, cx);
    this.finishes = this.finishes.filter((t) => now - t < PARTY_WINDOW);
    if (!this.party && this.finishes.length >= PARTY_FINISHES) {
      this.party = { start: now };
      this.finishes = [];
      cx.timer.after(PARTY_LENGTH + 50, (cx) => { this.party = null; cx.notify(); });
    }
    if (list.some((a) => a.status === "blocked") && now - this.incident > 60000) {
      this.incident = now;
      saveNumber("office.incident", now);
    }
  }

  // The small objectives board, or null when there are no targets or no room for it.
  boardOf(g, W) {
    const list = shared("phantom.targets");
    if (!Array.isArray(list) || !list.length) return null;
    const d = this.now;
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const { tones, total } = plateDots(list, today);
    const rect = plateRect({ zoneX: g.zoneX, W, dots: tones.length });
    return rect && { rect, tones, total, titles: list.map((t) => t.title) };
  }

  // What the first of the crowd at the board says.
  gatherBubble() {
    const first = this.gather?.addrs.map((ad) => this.at[ad]).find((at) => at?.spot === "board");
    if (!first) return [];
    return [div().absolute().left(Math.round(first.x - 40)).top(Math.max(2, Math.round(first.y - 104)))
      .px(7).py(3).rounded(8).bg("#ffffff").border(2).border_color("#0b0b0b").text_size(10).text_color("#111111").child(this.gather.line)];
  }

  // Calling cards, and their sound, for agents that just finished or got stuck.
  react(prevSeen, now, cx) {
    const cards = cardsFor(prevSeen, this.seen, this.started);
    for (const c of cards) this.pushCard(c, cx);
    const s = soundFor(cards, this.lastSound, now);
    this.lastSound = s.lastAt;
    if (s.sound && settings()?.phantom?.sounds !== false) playSound(s.sound);
    const r = allOut(prevSeen, this.seen, this.armed, this.started);
    this.armed = r.armed;
    if (r.fire) {
      this.allout = { count: Object.keys(this.seen).length };
      cx.timer.after(ALLOUT_MS, (cx) => { this.allout = null; cx.notify(); });
    }
  }

  // A TASK STOLEN banner for each target that vanished since the last complete list.
  watchTargets(cx) {
    const list = shared("phantom.targets");
    if (!Array.isArray(list)) return;
    const launch = shared("phantom.targets.launch");
    const json = JSON.stringify([launch, list]);
    if (json === this.targetsJson) return;
    this.targetsJson = json;
    // The saved list from the last run is only a baseline: a new launch re-baselines silently.
    if (this.targetsSeen !== undefined && launch === this.targetsLaunch && list.length > 0) {
      for (const t of stolen(this.targetsSeen, list).slice(0, 3)) this.pushCard({ kind: "stolen", name: "", title: t.title }, cx);
    }
    this.targetsLaunch = launch;
    this.targetsSeen = list;
  }

  // Shows a card: waits off-screen, slides in, slides out, goes. Each step is a one-shot timer.
  pushCard(card, cx) {
    const id = ++this.cardId;
    this.cards = trimCards([...this.cards, { ...card, id, phase: 0 }]);
    const phase = (n) => (cx) => { const c = this.cards.find((c) => c.id === id); if (c) { c.phase = n; cx.notify(); } };
    cx.timer.after(60, phase(1));
    cx.timer.after(CARD_MS - 350, phase(2));
    cx.timer.after(CARD_MS + 50, (cx) => { this.cards = this.cards.filter((c) => c.id !== id); cx.notify(); });
  }

  // Starts a walk when a walker's spot changes; returns where it is (or is heading).
  // `start`: where a new walker appears (the door), instead of at its spot.
  walk(key, spot, x, y, speed, cx, start) {
    const now = Date.now();
    const fresh = !this.at[key] && Boolean(start);
    const at = this.at[key] ?? (start ? { ...start, spot: null } : null);
    if (!at) return (this.at[key] = { spot, x, y, fromX: x, until: 0, dur: 1 });
    if (at.spot === spot && at.x === x && at.y === y) return at;
    const dur = Math.max(400, Math.hypot(x - at.x, y - at.y) / speed);
    this.at[key] = { spot, x, y, fromX: at.x, until: now + dur, dur, face: at.face };
    if (spot === "door" || fresh) this.doorUntil = Math.max(this.doorUntil ?? 0, now + dur);
    cx.timer.after(dur + 30, (cx) => cx.notify());
    return this.at[key];
  }

  // Where everything stands. The room is laid out left to right and centered; when the
  // strip is too narrow for all of it, the extras by the door and the couch go first.
  geometry(W, H, deskCount) {
    const P = A.P, S = A.S;
    const floorY = H - 30;
    const wallBottom = floorY - 14 * P;
    const slot = A.SLOT * P;
    const row = [
      ["door", A.w("door"), 6], ["umbrellas", A.w("umbrellas"), 6, 3], ["plantL", A.w("fig"), 4],
      // after the safe, just the room the gear locker needs against the wall before the table
      ["treasure", 30 * S, 14 + A.w("gear-locker") * GEAR_SCALE / S, 2],
      ["desks", T.zoneWidth(deskCount) * S, 14], ["counter", A.w("bar-counter") * BAR_SCALE, 26], ["cooler", A.w("cooler"), 30],
      ["couch", A.w("couch-lavender"), 4], ["lamp", A.w("floorlamp"), 6, 3],
      ["tree", A.w("cattree"), 8, 3],
      // the back-wall monstera's corner, past the lounge
      ["plantR", A.w("monstera") * 0.6, 0],
    ].map(([key, w, gap, drop = 0]) => ({ key, w, gap: gap * S, drop }));
    const total = () => row.reduce((n, p) => n + p.w + p.gap, 0);
    // What the room can't do without: everything but the extras (drop 3). The scale shrinks to fit it.
    const need = row.filter((p) => p.drop < 3).reduce((n, p) => n + p.w + p.gap, 0) + 24;
    for (let d = 3; d > 0; d--)
      while (total() > W - 24 && row.some((p) => p.drop === d)) row.splice(row.findIndex((p) => p.drop === d), 1);
    const at = {};
    let x = Math.max(12, Math.round((W - total()) / 2));
    for (const p of row) { at[p.key] = x; x += p.w + p.gap; }
    // the monstera stands back against the wall at the room's right end, behind the lounge
    at.plantR = x - A.w("monstera");
    const x0 = at.desks;
    // The heist table, and who sits where round it.
    const table = { x: x0 + T.TABLE.reach * S, w: T.tableLength(deskCount) * S, top: floorY - T.TABLE.top * S };
    const seatOf = (i) => {
      const s = T.seatAt(i, deskCount);
      return { ...s, x: x0 + s.x * S, y: floorY - s.rise * S, chairX: s.chairX == null ? null : x0 + s.chairX * S };
    };
    // A spot on the table top in front of seat i (where the cat naps, interns perch, the alarm rings).
    const tableSpot = (i) => {
      const s = seatOf(i);
      return s.kind === "left" ? table.x + 14 * S : s.kind === "right" ? table.x + table.w - 14 * S : s.x;
    };
    const deskPos = (i) => ({ x: tableSpot(i) - (A.DESK.x + 16) * S, y: floorY, back: false });
    const wallBase = wallBottom + 2 * P; // where things against the back wall stand
    return {
      P, S, floorY, wallBottom, wallBase, slot, x0, deskPos, seatOf, tableSpot, table, at,
      zoneX: at.counter, coolerX: at.cooler, couchX: at.couch, doorX: at.door, start: at.door, end: x,
      door: { x: at.door + A.w("door") / 2, y: wallBase + 2 * S }, need,
    };
  }

  // Picks the cat's next stop: a nap on an empty desk, or a sit somewhere on the floor.
  wanderCat(force = false) {
    const g = this.g;
    if (!g) return false;
    const c = this.cat;
    if (c.goal === "play" && !force) return false;
    if (c.goal === "sleep" && this.away.includes(c.desk) && Date.now() - c.since < 60000) return false;
    if (c.goal === "treebed" && Date.now() - c.since < 75000) return false;
    if (["couch", "perch", "groom", "ledge"].includes(c.goal) && Date.now() - c.since < 45000) return false;
    // after the yarn till it's had a few good swats at it
    if (c.goal === "yarn" && !force && (c.bats ?? 0) < YARN_SWATS && Date.now() - c.since < 60000) return false;
    const roll = Math.random();
    const tree = g.at.tree != null;
    if (this.away.length && roll < 0.2) {
      this.cat = { goal: "sleep", desk: this.away[Math.floor(Math.random() * this.away.length)], since: Date.now() };
    } else if (roll < 0.32 && (this.napping ?? 0) < COUCH_SEATS) {
      // curled up on the end of the couch
      this.cat = { goal: "couch", desk: null, since: Date.now() };
    } else if (tree && roll < 0.46 && c.goal !== "treebed") {
      // up the cat tree, asleep in the bed on top
      this.cat = { goal: "treebed", desk: null, since: Date.now() };
    } else if (tree && roll < 0.56 && c.goal !== "ledge") {
      // on the tree's ledge, watching the room
      this.cat = { goal: "ledge", desk: null, since: Date.now() };
    } else if (tree && roll < 0.72 && c.goal !== "yarn") {
      // chasing the yarn round the lounge
      this.cat = { goal: "yarn", desk: null, bats: 0, since: Date.now() };
    } else if (roll < 0.8) {
      // up on the heist table, keeping watch over the plans
      this.cat = { goal: "perch", desk: null, x: Math.round(g.table.x + g.table.w * (0.3 + Math.random() * 0.4)), since: Date.now() };
    } else if (roll < 0.9) {
      // washing, somewhere on the floor
      const span = g.couchX + A.w("couch-lavender") - g.x0;
      this.cat = { goal: "groom", desk: null, x: Math.round(g.x0 + Math.random() * span), since: Date.now() };
    } else {
      const span = g.couchX + A.w("couch-lavender") - g.x0;
      this.cat = { goal: "sit", desk: null, x: Math.round(g.x0 + Math.random() * span), since: Date.now() };
    }
    return true;
  }

  render(cx) {
    const { width: W, height: H } = this.size;
    const all = terminals();
    // An agent asking a question is waiting on you, whatever herdr says it is doing: at its desk,
    // hand up, the alarm ringing (see pending.js), never left at the bar or typing away.
    const list = withPending(agents(), all).map((a) => (a.status === "pending" ? { ...a, status: "blocked" } : a));
    // Agents on other machines are working from home: they're on the video call, not in a chair.
    const here = list.filter((a) => !remote(a.address));
    const now = Date.now();
    setAgentOrder(list.map((a) => a.address));

    // Whole sprite pixels where the strip allows: 2px each by default, 3px when it's tall.
    // Then smaller, if the whole room (desks to couch) would not fit across the strip.
    const deskCount = Math.max(MIN_DESKS, here.length, ...Object.values(this.desk).map((i) => i + 1));
    const p = fitScale(W, H, (p) => { A.setScale(p); return this.geometry(W, H, deskCount).need; });
    A.setScale(p);
    const g = (this.g = this.geometry(W, H, deskCount));
    this.seat(here, g.door, cx);
    this.cast(list);
    this.track(list, now, cx);
    this.watchTargets(cx);
    this.boardInfo = this.boardOf(g, W);
    const S = g.S;
    const byDesk = {};
    for (const a of here) byDesk[this.desk[a.address]] = a;
    const tabs = {};
    for (const s of spaces()) for (const t of s.tabs ?? []) tabs[t.id] = t;
    const branches = {};
    for (const p of panes()) branches[p.pane] = p.branch;

    // The pizza: the courier walks in, leaves it on the coffee table, and walks out.
    const party = this.party;
    const table = this.coffeeSpot(g);
    const counter = { x: table.x - 12 * S, y: g.floorY };
    const courierTrip = party ? Math.max(400, Math.hypot(counter.x - g.door.x, counter.y - g.door.y) / WALK_SPEED) : 0;
    const pizzaHere = party && now >= party.start + courierTrip;

    // Where everyone goes. Laying low, each moves between the bar, the cooler, the couch and
    // the cat, a few minutes at each (lib/idle.js); when the pizza's in, all go to the pizza.
    const idle = here.filter((a) => a.status === "idle").sort((a, b) => this.idleSince[a.address] - this.idleSince[b.address]);
    const plan = pizzaHere ? {} : idlePlan(idle.map((a) => ({ address: a.address, since: this.idleSince[a.address] })), now,
      { couchSeats: this.cat.goal === "couch" ? COUCH_SEATS - 1 : COUCH_SEATS, cat: true }); // the cat takes a seat
    const free = (a) => !this.gather?.addrs.includes(a.address);
    const nappers = idle.filter((a) => plan[a.address] === "couch" || plan[a.address] === "sofa");
    const barflies = idle.filter((a) => plan[a.address] === "bar" && free(a));
    const player = idle.find((a) => plan[a.address] === "cat" && free(a));
    const chatters = idle.filter((a) => (pizzaHere || plan[a.address] === "cooler") && free(a));
    this.turn = {};
    this.idleNow = [...chatters, ...barflies].map((a) => a.address); // the board draws the awake, never the couch sleepers
    const place = {};
    // On the couch, from its left end (the cat curls up at the right end): a nap, or sitting up awake.
    nappers.forEach((a, k) => {
      const nap = plan[a.address] === "couch";
      place[a.address] = { spot: nap ? "couch" : "sofa", x: g.couchX + (17 + k * 26) * S, y: g.floorY - (nap ? 8 : SOFA_SEAT) * S, face: 1 };
    });
    const hub = pizzaHere ? { left: table.x - 12 * S, right: table.x + A.w("coffee-table") + 12 * S }
      : { left: g.coolerX - 13 * S, right: g.coolerX + A.w("cooler") + 13 * S };
    chatters.forEach((a, k) => {
      const left = k % 2 === 0;
      const ring = Math.floor(k / 2) * 20 * S;
      place[a.address] = { spot: pizzaHere ? "pizza" : "cooler", x: left ? hub.left - ring : hub.right + ring, y: g.floorY, face: left ? 1 : -1 };
      this.turn[a.address] = k % 2;
    });
    // At the bar: standing along its front, a drink in hand.
    barflies.forEach((a, k) => {
      place[a.address] = { spot: "bar", x: g.zoneX + (14 + k * CROWD_GAP) * S, y: g.floorY, face: k % 2 ? -1 : 1 };
    });
    // At the safe: beside it, working the dial, then a look at the haul (see SAFE_CYCLE).
    const safeVisitor = idle.find((a) => plan[a.address] === "safe" && free(a));
    const safeX = g.at.treasure ?? g.doorX + A.w("door") + 40 * S;
    if (safeVisitor) {
      place[safeVisitor.address] = { spot: "safe", x: safeX + 38 * S, y: g.floorY, face: -1 };
      const t = Date.now() % SAFE_CYCLE;
      this.safeVisitOpen = t >= SAFE_OPENS && t < SAFE_SHUTS;
      this.safePhase = t < SAFE_OPENS ? "dial" : t < SAFE_SHUTS ? "look" : "shut";
      if (!this.safeTick) {
        this.safeTick = true;
        const next = t < SAFE_OPENS ? SAFE_OPENS - t : t < SAFE_SHUTS ? SAFE_SHUTS - t : SAFE_CYCLE - t;
        cx.timer.after(next + 30, (cx) => { this.safeTick = false; cx.notify(); });
      }
    } else this.safeVisitOpen = false;
    // At the gear locker: in front of it, going through the kit.
    const gearVisitor = idle.find((a) => plan[a.address] === "gear" && free(a));
    if (gearVisitor && g.at.treasure != null) {
      const gearW = A.w("gear-locker") * GEAR_SCALE;
      place[gearVisitor.address] = { spot: "gear", x: g.x0 - gearW / 2 - 2 * S, y: g.floorY, face: 1 };
    }
    // Playing with the cat by the cat tree (past the couch if there's no tree); the cat comes over.
    if (player) {
      const px = g.at.tree != null ? g.at.tree - 6 * S : g.couchX + A.w("couch-lavender") + 12 * S;
      const mid = px + 14 * S;
      place[player.address] = { spot: "cat", x: px, y: g.floorY + 6 * S, face: 1 };
      // (its spot is worked out on every render: the strip's size can change under it)
      // (unless you've just thrown it the yarn: then it's off after that)
      if ((this.lureUntil ?? 0) < Date.now()) {
        if (this.cat.goal !== "play") this.cat = { goal: "play", desk: null, since: Date.now() };
        this.cat.x = mid + 16 * S;
      }
    } else if (this.cat.goal === "play") this.wanderCat(true);
    // Looking at the objectives board, for a few seconds.
    if (this.boardInfo && this.gather) {
      const mid = this.boardInfo.rect.x + this.boardInfo.rect.w / 2;
      this.gather.addrs.filter((ad) => idle.some((a) => a.address === ad)).forEach((ad, k) => {
        place[ad] = { spot: "board", x: mid + (k - 1) * 22 * S, y: g.floorY, face: 1 };
      });
    }
    // At the table: your seat, at an end or behind it.
    for (const a of here) {
      const s = g.seatOf(this.desk[a.address]);
      place[a.address] ??= { spot: "desk", x: s.x, y: s.y, face: s.face };
    }
    // Nobody stands in anybody: whoever's up on the floor steps apart from the others.
    const standing = Object.values(place).filter((p) => STANDING.has(p.spot));
    separate(standing.map((p) => p.x), CROWD_GAP * S).forEach((x, k) => { standing[k].x = Math.round(x); });
    this.peopleX = Object.values(place).map((p) => p.x);
    this.away = here.filter((a) => place[a.address].spot !== "desk").map((a) => this.desk[a.address]);
    this.napping = nappers.length;
    if (this.cat.goal === "couch" && nappers.length >= COUCH_SEATS) this.wanderCat(true);
    if (this.cat.goal === "sleep" && !this.away.includes(this.cat.desk)) this.wanderCat();

    const hour = this.now.getHours();
    const dark = lightsDown(hour);
    const when = season(this.now);
    // Blocked on a question (pending) is told apart from blocked on a permission.
    this.asking = new Set(withPending(here, all).filter((a) => a.status === "pending").map((a) => a.address));
    const alarmed = alarmedOf(here, this.asking, this.blockedSince, now); // a question rings it at once
    const cornered = here.filter((a) => a.status === "blocked" && !this.asking.has(a.address));
    const people = here.map((a) => {
      const p = place[a.address];
      const start = this.started ? g.door : null;
      const at = this.walk(a.address, p.spot, p.x, p.y, WALK_SPEED, cx, start);
      const seated = at.spot === "desk" && now >= at.until;
      const kind = g.seatOf(this.desk[a.address]).kind;
      return {
        y: at.y, kind, seated, desk: this.desk[a.address],
        sitting: seated && sits(a.status),
        el: this.person(a, at, g, p.face, tabs[a.tab], alarmed.includes(a), seated ? kind : null),
      };
    });
    const sitting = new Set(people.filter((p) => p.sitting).map((p) => p.desk));
    // The end seats and their chairs (the row behind has none), keeping each seat's number.
    const ends = Array.from({ length: deskCount }, (_, i) => ({ ...g.seatOf(i), i })).filter((s) => s.chairX != null);
    const chairOf = (i) => `${A.CHAIRS[i % A.CHAIRS.length]}`;
    // The table, back to front: the row behind it, the end chairs and whoever is in them,
    // the table itself (hiding the back row's legs), then what's on it.
    const tableScene = [
      ...Array.from({ length: deskCount }, (_, i) => g.seatOf(i)).filter((s) => s.kind === "behind").map((s, k) => this.chairBack(s, g, k)),
      ...people.filter((p) => p.seated && p.kind === "behind").map((p) => p.el),
      ...ends.map((s) => A.still(`${chairOf(s.i)}${s.face < 0 ? "-l" : ""}`, s.chairX, g.floorY)),
      ...people.filter((p) => p.seated && p.kind !== "behind").map((p) => p.el),
      ...this.heistTable(g, when),
      ...ends.filter((s) => sitting.has(s.i)).map((s) => A.still(`${chairOf(s.i)}-front${s.face < 0 ? "-l" : ""}`, s.chairX, g.floorY)),
      ...Array.from({ length: deskCount }, (_, i) => {
        const a = byDesk[i];
        return this.seatThings(i, g, a, a && tabs[a.tab], a && branches[a.pane]);
      }).flat(),
    ];

    this.feeds = list.slice(0, 4).map((a) => ({ name: (tabs[a.tab]?.name || a.tab_name || a.space_name || "?").toUpperCase(), status: a.status }));
    const hovered = here.find((a) => a.address === this.hovered);
    this.started = true;

    return div().id("office").size_full().relative().overflow_hidden().bg("#2b1d22")
      .on_size_change((size, cx) => { this.size = logicalSize(size, settings()?.zoom); cx.notify(); })
      .on_window_mouse_move((e, cx) => this.dragYarn(e, cx))
      .on_window_mouse_up("left", (e, cx) => this.dropYarn(cx))
      .children([
        ...this.room(W, H, g, sky(hour), list, all, now, when),
        ...this.treasure(g),
        ...tableScene,
        ...this.lounge(g, pizzaHere, when),
        ...here.flatMap((a) => this.interns(a, descendants(all, a.address), g)),
        ...this.graduates(g, now, cx),
        ...people.filter((p) => !p.seated).sort((a, b) => a.y - b.y).map((p) => p.el),
        ...this.leavers(g, now),
        ...(party ? [this.courier(party, counter, courierTrip, g, now, cx)] : []),
        this.kitty(g, cx),
        ...this.yarnBall(g, cx),
        ...this.coffeeTable(g, pizzaHere),
        ...(dark ? this.night(W, H, g, byDesk, deskCount, when) : this.screenGlow(g, byDesk, deskCount, 0.07)),
        ...this.vignette(W, H),
        ...this.spotlights(H, g, here, alarmed, cornered),
        ...this.highFives(g, here, place, now),
        ...this.alarmLight(W, H, g, here, alarmed, cornered),
        ...this.gatherBubble(),
        ...(hovered && this.at[hovered.address] ? [this.thought(hovered, this.at[hovered.address], g)] : []),
        ...(list.length ? [] : [this.sign(W, g)]),
        ...(this.allout ? allOutLayer(W, H, this.allout.count) : []),
        ...this.haul(g),
        ...this.nowPlaying(),
        ...cardLayer(this.cards, W),
      ]);
  }

  room(W, H, g, s, list, all, now, when) {
    const { P, S, wallBottom } = g;
    const zoneX = g.zoneX;
    const rail = wallBottom - 9 * P;
    // The hideout: an attic over a back-alley café, done up in the crew's colours to match
    // the calling card: near-black striped wallpaper, newspaper clippings about the crew pinned
    // up between the windows and boards, a black wainscot with a red moulding.
    const els = [
      div().absolute().left(0).top(rail).w(W).h(9 * P).bg("#120e11"),
      div().absolute().left(0).top(rail - 4).w(W).h(4).bg("#8e1a28"),
      div().absolute().left(0).top(rail - 4).w(W).h(1).bg("#d01e2c"),
      div().absolute().left(0).top(wallBottom - 4).w(W).h(4).bg("#0a0709"),
      div().absolute().left(0).top(wallBottom).w(W).h(H - wallBottom).bg("#4a2f22"),
    ];
    for (let x = 0; x < W; x += 26) els.push(div().absolute().left(x).top(0).w(11).h(rail - 4).bg("#211a1f"));
    els.push(div().absolute().left(0).top(0).w(W).h(9).bg("#241611"), div().absolute().left(0).top(9).w(W).h(2).bg("#0a0709"));
    for (let x = 140; x < W; x += 420) els.push(div().absolute().left(x).top(0).w(10).h(rail - 4).bg("#241611"), div().absolute().left(x + 10).top(0).w(2).h(rail - 4).bg("#0a0709"));
    for (let x = 14; x < W; x += 28) els.push(div().absolute().left(x).top(rail + 4).w(1).h(9 * P - 10).bg("#231a1f"));
    for (let y = wallBottom + 12; y < H; y += 14) els.push(div().absolute().left(0).top(y).w(W).h(1).bg("#3a2419"));
    for (let i = 0, y = wallBottom; y < H; i++, y += 14)
      for (let x = (i % 2) * 60 + 20; x < W; x += 120) els.push(div().absolute().left(x).top(y).w(1).h(13).bg("#3a2419"));
    // The floor darkens towards the back wall, with a shadow line under the skirting.
    els.push(gradient(0, wallBottom, W, Math.min(40, H - wallBottom), 180, "#0a0709cc", "#0a070900"));

    // Along the wall. Over the room: windows and pictures, with the incident sign,
    // Employee of the Month and the remote call in the first odd spots, and plants hanging
    // between. Either side of the room, where the strip is wide: furniture and more windows.
    const winH = Math.max(36, Math.min(96, rail - 44));
    const weather = this.weather ?? (when === "winter" ? "snow" : null);
    const turns = new Map(all.map((t) => [t.address, t.turn ?? 0]));
    const star = [...list].sort((a, b) => (turns.get(b.address) ?? 0) - (turns.get(a.address) ?? 0))[0];
    const remotes = list.filter((a) => remote(a.address)).map((a) => ({
      address: a.address, pane: a.pane, who: this.who[a.address], machine: a.address.split("/")[0],
      name: a.space_name, status: a.status, title: a.title || a.tab_name || a.space_name,
    }));
    const blockedNow = list.some((a) => a.status === "blocked");
    const specials = [
      (x) => D.portrait(x + 18, 10, winH + 6, star && (turns.get(star.address) ?? 0) > 0
        ? { who: this.who[star.address], name: star.space_name } : null),
      ...(remotes.length ? [(x) => D.videoWall(x + 4, 12, winH + 4, remotes)] : []),
    ];
    const plate = this.boardInfo;
    // The calling card hangs in the middle, right over the heist table.
    const cardX = Math.round(g.table.x + g.table.w / 2 - 62);
    // The cat clock hangs over the door, above the EXIT sign; where it was, midway between the
    // calling card and the heist board, the crew's dartboard.
    const clockX = Math.round(g.doorX + A.w("door") / 2 - A.w("clock-cat-red") / 2);
    const clockY = Math.max(6, g.wallBase - A.h("door") - 30 - A.h("clock-cat-red"));
    // The dartboard and the calendar, between the calling card's right edge and the heist board,
    // as much of them as fits (a smaller board, or the calendar alone, when the room is narrow).
    const boardLeft = plate ? plate.rect.x : zoneX;
    const corner = dartCorner(cardX + 132, boardLeft,
      { big: D.dartboardW(true), small: D.dartboardW(false), cal: 58, gap: 16, margin: 12 });
    const dartX = corner.dart?.x ?? corner.cal ?? boardLeft;
    els.push(D.callingCard(cardX, 12, winH, blockedNow, cardSignal(withPending(list, all)))); // "?" a question, "!" cornered
    const busy = [[cardX - 16, cardX + 146], [g.doorX - 14, g.doorX + A.w("door") + (g.at.umbrellas == null ? 14 : A.w("umbrellas") + 6 * S + 14)], [dartX - 14, plate ? plate.rect.x + plate.rect.w + 8 : zoneX + WHITEBOARD_W + 8]];
    const furniture = [...WALL_FURNITURE];
    const base = g.wallBase + 2 * S;
    let pictures = 0, windows = 0, cork = false;
    // remember the last window left of the calling card: the gear locker stands midway between
    this.leftPaneEnd = null;
    const pane = (x) => {
      if (x + 120 <= cardX) this.leftPaneEnd = x + 120;
      return D.windowPane(x, 18, 120, winH, s, weather, windows++);
    };
    this.cardX = cardX;
    this.clipsAt = [];
    // Either side of the calling card the wall is laid out by hand, pieces evenly spaced.
    // Left, from the door to the card: a window, the WHO ARE THEY? clipping, then a picture (or
    // the star's portrait / the video wall when there is one).
    const doorEnd = busy[1][1], boardEnd = busy[2][1];
    const gearW = A.w("gear-locker") * GEAR_SCALE;
    const gearX = g.at.treasure == null ? null : g.x0 - gearW - 2 * S;
    if (gearX != null && gearX - doorEnd > 124 && cardX - doorEnd > 140) {
      // the window between the door and the gear locker, the clipping right over the locker
      els.push(pane(spread(doorEnd, gearX, [120]).xs[0]));
      const clipX = Math.round(gearX + gearW / 2 - 38);
      this.clipsAt.push(clipX + 36);
      // the press about the crew, if it fits before the card; else the clipping alone
      // centred between the gear locker and the calling card (its left part over the locker's
      // top stays high; only what hangs right of the locker goes lower)
      let after = clipX + 76;
      const pressX = Math.round(Math.max(clipX, Math.min(cardX - 16 - PRESS_W, (gearX + gearW + cardX - 16) / 2 - PRESS_W / 2)));
      if (pressX + PRESS_W <= cardX - 16) {
        els.push(...this.press(pressX, { x0: gearX, x1: gearX + gearW, top: base - A.h("gear-locker") * GEAR_SCALE, right: cardX - 16 }));
        after = pressX + PRESS_W;
      } else els.push(this.clipping(clipX, 30, CLIPPINGS[0]));
      // and in what's left before the card, the star's portrait, the video wall or a picture
      const third = specials.length ? { w: 120, draw: (x) => specials.shift()(x) }
        : { w: A.w(PICTURES[0][0]), draw: (x) => D.picture(x, 22, PICTURES[pictures++]) };
      const rest = spread(after, cardX - 16, [third.w], 14);
      if (rest.kept) els.push(third.draw(rest.xs[0]));
      busy.push([doorEnd, cardX - 16]);
    }
    // Right of the heist board: the investigation board, centred over the couch and its neon
    // mask (never onto the heist board), then a window in what's left, if it fits.
    if (W - 8 - boardEnd > 120) {
      const couchMid = g.couchX + A.w("couch-lavender") / 2;
      const corkX = Math.round(Math.min(W - 8 - 104, Math.max(boardEnd + 6, couchMid - 52)));
      els.push(D.corkBoard(corkX, 12, winH, 7));
      const rest = spread(corkX + 104, W - 8, [120], 6);
      if (rest.kept) els.push(pane(rest.xs[0]));
      busy.push([boardEnd, W]);
      cork = true;
    }
    for (let x = 16, k = 0, side = 0; x < W - 40;) {
      const hit = busy.find(([a, b]) => x + 120 > a && x < b);
      if (hit) { x = hit[1]; continue; }
      const outside = x + 120 < g.start - 8 || x > g.end + 8;
      if (outside) {
        // furniture, window, furniture, window…
        const name = side++ % 2 === 0 ? furniture[0] : null;
        if (name && (x + A.w(name) < g.start - 8 || x > g.end + 8) && x + A.w(name) < W - 8) {
          els.push(D.against(furniture.shift(), x, base));
          x += A.w(name) + 16;
        } else if (x + 120 < W - 8) {
          els.push(pane(x));
          x += 136;
        } else break;
        continue;
      }
      if (x + 120 > W - 8) break;
      // The investigation board takes the first spot past the heist board.
      let corkHere = false;
      if (!cork && x > zoneX) { cork = corkHere = true; els.push(D.corkBoard(x - 2, 12, winH, 7)); }
      else if (k % 2 === 1 && specials.length) els.push(specials.shift()(x));
      else if (k % 5 === 4) {
        const pic = PICTURES[pictures++ % PICTURES.length];
        els.push(D.picture(x + 60 - A.w(pic[0]) / 2, 22, pic));
      } else els.push(pane(x));
      const gap = x + 170;
      // Next to the investigation board, the surveillance wall.
      // the first one is the whole press about the crew, when nothing on the wall is in its way
      const pressHere = k === 0 && !busy.some(([a, b]) => gap - 36 + PRESS_W > a && gap + 30 < b) && gap - 36 + PRESS_W < W - 8;
      if (pressHere) {
        // centred between the gear locker and the calling card when there is a locker
        const px = gearX == null ? gap - 36
          : Math.round(Math.max(gap - 36, Math.min(cardX - 8 - PRESS_W, (gearX + gearW + cardX) / 2 - PRESS_W / 2)));
        this.clipsAt.push(gap);
        els.push(...this.press(px, gearX == null ? null : { x0: gearX, x1: gearX + gearW, top: base - A.h("gear-locker") * GEAR_SCALE, right: cardX - 8 }));
        busy.push([gap + 30, px + PRESS_W]);
      }
      else {
        if (k % 2 === 0 && !busy.some(([a, b]) => gap + 30 > a && gap - 30 < b) && gap + 30 < g.end) this.clipsAt.push(gap);
        els.push(k % 2 === 0 ? this.clipping(gap - 36, 30, CLIPPINGS[(k / 2) % CLIPPINGS.length])
          : D.hanging(HANGING[k % HANGING.length], gap - A.w(HANGING[k % HANGING.length]) / 2));
      }
      k++;
      // Past the room's right edge the wall packs tight again.
      x = x + 220 > g.end - 60 ? Math.max(x + 136, g.end + 12) : x + 220;
    }
    els.push(D.door(g.doorX, g.wallBase, now < (this.doorUntil ?? 0)));
    if (g.at.umbrellas != null) els.push(D.against("umbrellas", g.at.umbrellas, base));
    els.push(D.clock(clockX, clockY, clock(this.now)));
    if (corner.dart) els.push(D.dartboard(corner.dart.x, corner.dart.big ? 14 : 26, corner.dart.big));
    if (corner.cal != null) els.push(D.calendar(corner.cal, 26, calendarFace(this.now)));
    const board = withPending(list, all);
    const count = (st) => board.filter((a) => a.status === st).length;
    const interns = list.reduce((n, a) => n + descendants(all, a.address).length, 0);
    els.push(D.whiteboard(zoneX, 14, [
      ["#f0b43c", "ON THE JOB", count("working")],
      ["#7fc28a", "STOLEN", count("done")],
      ["#ff3b4e", "CORNERED", count("blocked")],
      ["#c79bff", "NEED INTEL", count("pending")],
      ["#9a8e96", "LAYING LOW", count("idle")],
      ["#ff9a5c", "ROOKIES", interns, interns > 0],
      ["#ff3b4e", "PIZZA!!", undefined, Boolean(this.party)],
    ]));
    if (plate) els.push(boardPlate(plate.rect, plate.tones, plate.total, plate.titles, this.boardHover, (h, cx) => { this.boardHover = h; cx.notify(); }));
    // A robot vacuum doing laps along the baseboard.
    const lapA = g.x0, lapB = Math.max(g.x0 + 60, g.zoneX - A.w("t-roomba") - 8);
    els.push(A.still("t-roomba", lapA, wallBottom + 8 * S).loop("left", { from: lapA, to: lapB, period: Math.max(20000, (lapB - lapA) * 90), easing: "linear" }));
    els.push(...D.stringLights(W, 12, lightColors(when)));
    els.push(...this.neon(g, winH));
    if (when === "newyear") els.push(D.banner(W, rail - 30, "HAPPY NEW YEAR", "#a98be8"));
    if (when === "valentine") els.push(D.banner(W, rail - 30, "♥  HAPPY VALENTINE'S  ♥", "#f08fa8"));
    return els;
  }

  // The kitchen and the couch corner, the plants, and whatever the season brought.
  // The coffee table, on the rug in front of the couch: where the pizza goes, and the crew
  // gathers round it. Drawn in front of whoever's on the couch.
  coffeeSpot(g) {
    const S = g.S;
    return { x: Math.round(g.couchX + A.w("couch-lavender") / 2 - A.w("coffee-table") / 2), y: g.floorY + 12 * S };
  }

  coffeeTable(g, pizzaHere) {
    const S = g.S, { x, y } = this.coffeeSpot(g), w = A.w("coffee-table");
    return [
      shade(x + w / 2, y - S, w + 4 * S, 6 * S, 0.35),
      A.still(pizzaHere ? "coffee-table" : "coffee-table-set", x, y),
      ...(pizzaHere ? [A.still("pizza-open", x + w / 2 - A.w("pizza-open") * 0.8 / 2, y - 11 * S, S * 0.8)] : []),
    ];
  }

  lounge(g, pizzaHere, when) {
    const { S, at } = g;
    const f = g.floorY;
    const under = (name, x) => shade(x + A.w(name) / 2, f - S, A.w(name) + 6 * S, 7 * S, 0.3);
    const els = [
      shade(at.counter + A.w("bar-counter") * BAR_SCALE / 2, f - S, A.w("bar-counter") * BAR_SCALE + 6 * S, 7 * S, 0.3), under("cooler", at.cooler), under("couch-lavender", at.couch),
      ...(at.armchair == null ? [] : [under("armchair", at.armchair)]),
      ...(at.lamp == null ? [] : [shade(at.lamp + A.w("floorlamp") / 2, f - S, 18 * S, 5 * S)]),
      ...(at.tree == null ? [] : [under("cattree", at.tree)]),
      shade(at.plantL + A.w("fig") / 2, f - S, A.w("fig"), 6 * S),
      A.still("rug", g.coolerX + A.w("cooler") / 2 - A.w("rug") / 2, f + 10 * S),
      A.still("bar-counter", at.counter, f, S * BAR_SCALE),
      ...this.steam(at.counter + 9 * S * BAR_SCALE, f - 36 * S * BAR_SCALE, S, 7),
      ...this.bar(g),
      A.still("cooler", at.cooler, f),
      A.still("couch-lavender", at.couch, f),
      ...(at.armchair == null ? [] : [A.still("armchair", at.armchair, f)]),
      ...(at.lamp == null ? [] : [A.still("floorlamp", at.lamp, f)]),
      ...(at.tree == null ? [] : [A.still("cattree", at.tree, f), A.still("t-catbowl", at.tree - 6 * S, f + 5 * S)]),
      when === "winter" ? A.still("xmastree", at.plantL - 5 * S, f) : A.still("fig", at.plantL, f),
    ];
    if (when === "halloween") els.push(
      A.still("pumpkin", at.plantL + 14 * S, f + 4 * S), A.still("pumpkin", at.plantR - 16 * S, g.wallBase + 6 * S),
      A.still("pumpkin", at.couch - 22 * S, f + 4 * S));
    return els;
  }

  // The crew's mask in red neon over the couch, humming: it pulses, and lights the wall round it.
  neon(g, winH) {
    const S = g.S, couch = g.at.couch;
    const top = 18 + winH + 6, bottom = g.floorY - A.h("couch-lavender") - 4;
    const k = Math.min(3, Math.floor((bottom - top) / 17));
    if (k < 2) return [];
    const w = 34 * k, h = 17 * k;
    const x = couch + A.w("couch-lavender") / 2 - w / 2, y = top + (bottom - top - h) / 2;
    const pulse = { from: 0.7, to: 1, period: 2600, easing: "ease-in-out" };
    return [
      div().absolute().left(x - w * 0.35).top(y - h * 0.6).w(w * 1.7).h(h * 2.2).rounded_full().bg("#ff2a3a").opacity(0.06).loop("opacity", { from: 0.04, to: 0.08, period: 2600, easing: "ease-in-out" }),
      div().absolute().left(x - w * 0.1).top(y - h * 0.2).w(w * 1.2).h(h * 1.4).rounded_full().bg("#ff2a3a").opacity(0.1).loop("opacity", { from: 0.06, to: 0.13, period: 2600, easing: "ease-in-out" }),
      div().absolute().left(x).top(y).w(w).h(h).child(A.still("emblem-mask", 0, h, k)).loop("opacity", pulse),
      div().absolute().left(x + w / 2 - S).top(y - 10).w(1).h(10).bg("#1a1216"),
    ];
  }

  // Light from the screens on the faces of whoever is working at the table.
  screenGlow(g, byDesk, deskCount, o) {
    const S = g.S, els = [];
    for (let i = 0; i < deskCount; i++) {
      const a = byDesk[i];
      if (!a || a.status !== "working" || this.at[a.address]?.spot !== "desk") continue;
      const seat = g.seatOf(i);
      const faceY = seat.kind === "behind" ? g.table.top - 24 * S : g.floorY - 50 * S;
      els.push(div().absolute().left(seat.x - 12 * S + (seat.kind === "behind" ? 0 : seat.face * 6 * S)).top(faceY - 10 * S).w(24 * S).h(20 * S).rounded_full().bg("#8fc0ff").opacity(o)
        .loop("opacity", { from: o * 0.7, to: o, period: 1400 + (A.hashOf(a.address) % 600) }));
    }
    return els;
  }

  // Darker edges round the scene.
  vignette(W, H) {
    return [
      gradient(0, 0, 70, H, 90, "#0a0709aa", "#0a070900"),
      gradient(W - 70, 0, 70, H, 270, "#0a0709aa", "#0a070900"),
      gradient(0, H - 24, W, 24, 0, "#0a070988", "#0a070900"),
    ];
  }

  sign(W, g) {
    return div().absolute().left(W / 2 - 140).top(g.wallBottom - 34).w(280).py(4).rounded(8).bg("#5b4a5e99")
      .text_size(11).text_color("#fffaf0").flex().justify_center().child("Nobody's in yet. Start an agent and they'll show up.");
  }

  // The chair at a desk.
  // Newspaper clippings about the crew, pinned to the wall: a cut-out headline over a column
  // of print, a smaller scrap tucked behind, a red pin.
  clipping(x, y, headline) {
    const lines = (n, w) => Array.from({ length: n }, (_, k) => div().h(2).w(k === n - 1 ? w * 0.6 : w).bg("#8a8378"));
    return div().absolute().left(x).top(y).w(76).h(54)
      .child(div().absolute().left(34).top(9).w(40).h(38).bg("#d9d1bf").p(4).flex().flex_col().gap(3).children(lines(6, 32)))
      .child(div().absolute().left(0).top(0).w(62).h(46).bg("#efe8d8").shadow_sm().p(4).flex().flex_col().gap(2).overflow_hidden()
        .child(div().text_size(7).font_bold().text_color("#121014").whitespace_nowrap().child(headline))
        .child(div().h(1).w(54).bg("#121014"))
        .children(lines(5, 54)))
      .child(div().absolute().left(28).top(-3).size(6).rounded_full().bg("#d01e2c"));
  }

  // The press about the crew, from x, pinned up like a collage: the front page high on the left,
  // WHO ARE THEY? lower on its right (over its edge, under its headline), the small NO TRACE
  // across both under the photo, and JAPAN SAVIORS pinned lowest, over NO TRACE's foot.
  // Only the front page may sit over the gear locker, and it stays high.
  // `locker` ({ x0, x1, top, right }), when the gear locker stands under the press: JAPAN SAVIORS,
  // the lowest clipping, must not hang behind it, so it moves right of the locker (up to `right`),
  // or else up above its top.
  press(x, locker = null) {
    let jx = x + 22, jy = 86;
    const jw = 72, jh = 28;
    if (locker && jx < locker.x1 && jx + jw > locker.x0 && jy + jh > locker.top) {
      if (locker.x1 + 6 + jw <= locker.right) jx = Math.max(jx, locker.x1 + 6);
      else jy = Math.max(52, locker.top - jh - 4);
    }
    return [
      this.frontPage(x, 16),
      this.clipping(x + 80, 42, CLIPPINGS[0]),
      this.smallClip(x + 44, 66, "NO TRACE", 50, 2),
      this.smallClip(jx, jy, "JAPAN SAVIORS", 70, 3),
    ];
  }

  // A small clipping: a short headline over three lines of print, a red pin.
  smallClip(x, y, headline, w = 50, rows = 2) {
    const lines = (n, w) => Array.from({ length: n }, (_, k) => div().h(2).w(k === n - 1 ? w * 0.55 : w).bg("#8a8378"));
    const h = 14 + rows * 4;
    return div().absolute().left(x).top(y).w(w + 2).h(h + 2)
      .child(div().absolute().left(2).top(2).w(w).h(h).bg("#00000055"))
      .child(div().absolute().left(0).top(0).w(w).h(h).bg("#e9e1cd").p(3).flex().flex_col().gap(2).overflow_hidden()
        .child(div().text_size(6).font_bold().text_color("#121014").whitespace_nowrap().child(headline))
        .child(div().h(1).w(w - 6).bg("#121014"))
        .children(lines(rows, w - 6)))
      .child(div().absolute().left(Math.round(w / 2) - 3).top(-3).size(5).rounded_full().bg("#d01e2c"));
  }

  // A front page about the crew, pinned at a slight angle: PHANTOM THIEVES over a photo of the
  // calling card's mask, a column of print beside it.
  frontPage(x, y) {
    const lines = (n, w) => Array.from({ length: n }, (_, k) => div().h(2).w(k === n - 1 ? w * 0.6 : w).bg("#8a8378"));
    return div().absolute().left(x).top(y).w(92).h(66)
      .child(div().absolute().left(2).top(3).w(88).h(62).bg("#00000055"))
      .child(div().absolute().left(0).top(0).w(88).h(62).bg("#f1ead9").p(4).flex().flex_col().gap(2).overflow_hidden()
        .child(div().text_size(5).text_color("#5a5246").whitespace_nowrap().child("THE DAILY LEDGER · LATE EDITION"))
        .child(div().h(1).w(80).bg("#121014"))
        .child(div().text_size(9).font_bold().text_color("#121014").whitespace_nowrap().child("PHANTOM THIEVES"))
        .child(div().flex().gap(4)
          .child(div().w(34).h(26).bg("#121014").flex().items_center().justify_center()
            .child(div().relative().w(30).h(15).child(A.still("emblem-mask", 0, 15, 15 / 17))))
          .child(div().flex().flex_col().gap(3).pt(1).children(lines(5, 42)))))
      .child(div().absolute().left(40).top(-3).size(6).rounded_full().bg("#d01e2c"));
  }

  // A chair behind the table, facing the room: the crew's cat-eared office chair seen from the
  // front, set back so the table hides its seat and base; the back and ears show over the table.
  chairBack(s, g, k) {
    const S = g.S;
    return A.still(k % 2 ? "chair-front-black" : "chair-front-crimson", s.x - 14 * S, g.floorY - 15 * S);
  }

  // The heist table: a heavy dark-wood table. A thick bevelled top with grain, an apron of
  // raised panels under a brass strip, turned legs, and a red velvet runner hanging over the
  // front with a gold fringe and the crew's mask stitched on it. The plans and a candle on top.
  heistTable(g, when) {
    const S = g.S, f = g.floorY;
    const { x, w, top } = g.table;
    const mid = x + w / 2;
    const WOOD = { dark: "#1e110a", deep: "#2a170d", base: "#3e2416", mid: "#53311d", light: "#6b4128", edge: "#8a5636", shine: "#a8703f" };
    const box = (l, t, bw, bh, c) => div().absolute().left(l).top(t).w(bw).h(bh).bg(c);
    const els = [];
    // turned legs, set in from the ends
    for (const lx of [x + 3 * S, x + w - 10 * S]) {
      els.push(
        box(lx + S, top + 4 * S, 5 * S, f - top - 4 * S, WOOD.deep),
        box(lx + S, top + 4 * S, S, f - top - 4 * S, WOOD.mid),
        div().absolute().left(lx).top(f - 12 * S).w(7 * S).h(5 * S).rounded(2 * S).bg(WOOD.base).border_1().border_color(WOOD.dark),
        div().absolute().left(lx).top(f - 3 * S).w(7 * S).h(3 * S).rounded_t(S).bg(WOOD.deep).border_1().border_color(WOOD.dark),
      );
    }
    // the apron: a run of raised panels
    const ax = x + S, aw = w - 2 * S, at = top + 5 * S, ah = Math.max(10 * S, f - top - 17 * S);
    els.push(box(ax, at, aw, ah, WOOD.base), box(ax, at + ah, aw, S, WOOD.dark));
    const n = Math.max(3, Math.round(aw / (26 * S)));
    const pw = (aw - (n + 1) * 2 * S) / n;
    for (let k = 0; k < n; k++) {
      const px = ax + 2 * S + k * (pw + 2 * S), py = at + 2 * S, ph = ah - 4 * S;
      els.push(
        box(px, py, pw, ph, WOOD.deep),
        box(px + S, py + S, pw - 2 * S, ph - 2 * S, WOOD.mid),
        box(px + S, py + S, pw - 2 * S, S, WOOD.light),
        box(px + S, py + ph - 2 * S, pw - 2 * S, S, WOOD.base),
        box(px + 2 * S, py + 3 * S, pw - 4 * S, ph - 6 * S, WOOD.base),
        box(px + 2 * S + (k % 2 ? pw * 0.3 : pw * 0.55), py + 4 * S, S, ph - 8 * S, WOOD.deep).opacity(0.6),
      );
    }
    // the brass strip under the top, with a stud at each end
    els.push(box(ax, at, aw, S, "#c9a24a"), box(ax, at + S, aw, S / 2, "#6a4a1c"),
      div().absolute().left(ax + S).top(at - S / 2).size(2 * S).rounded_full().bg("#e8c868"),
      div().absolute().left(ax + aw - 3 * S).top(at - S / 2).size(2 * S).rounded_full().bg("#e8c868"));
    // the top: thick, bevelled, with grain
    const tx = x - 4 * S, tw = w + 8 * S;
    els.push(
      box(tx, top, tw, 5 * S, WOOD.light),
      box(tx, top, tw, S, WOOD.shine),
      box(tx + S, top + S, tw - 2 * S, S, WOOD.edge),
      box(tx, top + 4 * S, tw, S, WOOD.base),
      box(tx + 2 * S, top + 5 * S, tw - 4 * S, S, WOOD.dark),
    );
    for (let gx = tx + 9 * S, k = 0; gx < tx + tw - 14 * S; gx += 19 * S, k++)
      els.push(box(gx, top + 2 * S + (k % 2) * S, (k % 3 ? 8 : 12) * S, S / 2, WOOD.base).opacity(0.7));
    // the velvet runner over the front, the fringe, the mask stitched on it
    const rw = Math.min(w * 0.36, 70 * S), rx = mid - rw / 2, rh = Math.min(ah, 18 * S);
    els.push(
      box(rx, top - S, rw, S, "#b02434"),
      box(rx, top, rw, 5 * S, "#8e1a28"),
      box(rx, at - S, rw, rh, "#7d1724"),
      box(rx, at - S, S, rh, "#a8222f"),
      box(rx + rw - S, at - S, S, rh, "#4e0f19"),
      box(rx + rw * 0.33, at, S / 2, rh - 2 * S, "#5e121c"),
      box(rx + rw * 0.66, at, S / 2, rh - 2 * S, "#5e121c"),
      box(rx, at + rh - 2 * S, rw, S, "#c9a24a"),
    );
    for (let fx = rx + S; fx < rx + rw - S; fx += 2 * S) els.push(box(fx, at + rh - S, S, 2 * S, "#e0b84a"));
    const k = S * 0.5;
    els.push(div().absolute().left(mid - 17 * k).top(at + rh / 2 - 9 * k - S).w(34 * k).h(17 * k).opacity(0.9).child(A.still("emblem-mask", 0, 17 * k, k)));
    // on top: the plans, unrolled, a rolled-up spare, and a candle
    els.push(
      box(mid - 18 * S, top - S, 34 * S, S, "#d8e6f5"),
      box(mid - 17 * S, top - 2 * S, 32 * S, S, "#2f5d9a"),
      box(mid - 6 * S, top - 2 * S, 3 * S, S, "#d01e2c"),
      div().absolute().left(mid + 18 * S).top(top - 3 * S).w(12 * S).h(3 * S).rounded(S).bg("#3d6fb0").border_1().border_color("#1d3a60"),
      A.still(when === "winter" ? "t-snowglobe" : "t-candle", mid - 26 * S, top + S),
    );
    return els;
  }

  // When someone finishes with a teammate working beside them at the table: a high five.
  highFives(g, here, place, now) {
    const hf = this.highFive;
    if (!hf || now > hf.until || place[hf.address]?.spot !== "desk") return [];
    const S = g.S;
    const mine = g.seatOf(this.desk[hf.address]);
    const mate = here.filter((a) => a.address !== hf.address && place[a.address]?.spot === "desk")
      .map((a) => g.seatOf(this.desk[a.address])).sort((p, q) => Math.abs(p.x - mine.x) - Math.abs(q.x - mine.x))[0];
    if (!mate || Math.abs(mate.x - mine.x) > 70 * S) return [];
    const mid = (mine.x + mate.x) / 2, y = Math.min(mine.y, mate.y) - 58 * S;
    return [
      div().absolute().top(y).text_size(14).child("✋").loop("left", { from: mid - 22, to: mid - 12, period: 500 }),
      div().absolute().top(y).text_size(14).child("✋").loop("left", { from: mid + 8, to: mid - 2, period: 500 }),
      div().absolute().left(mid - 10).top(y - 14).text_size(11).font_bold().text_color("#f0c040").child("✦ ✦")
        .loop("opacity", { from: 0, to: 1, period: 500 }),
    ];
  }

  // While anyone is in trouble (a question, or blocked): one violet spotlight from the ceiling,
  // only on the agent you are on (click another on the left and it moves); none when you are
  // on none of the office's agents.
  spotlights(H, g, here, alarmed, cornered) {
    const S = g.S;
    if (!troubleOf(cornered, alarmed).length) return [];
    const on = this.onAgentNow(here);
    const at = on && this.at[on];
    if (!at) return [];
    const top = 0, foot = at.y, wTop = 10 * S, wBot = 44 * S;
    return [
      shape(at.x - wBot / 2, top, wBot, foot - top, [[0.5 - wTop / wBot / 2, 0], [0.5 + wTop / wBot / 2, 0], [1, 1], [0, 1]],
        Background.linear_gradient(180, "#b07cff10", "#b07cff55")).loop("opacity", { from: 0.75, to: 1, period: 1800, easing: "ease-in-out" }),
      div().absolute().left(at.x - wBot / 2).top(foot - 4 * S).w(wBot).h(8 * S).rounded_full().bg("#b07cff").opacity(0.3),
    ];
  }

  // The agent you are on: herdr's focused terminal (as phantom-status reads it); click into the
  // office itself and the last one you were on keeps it. null: none of the office's agents.
  onAgentNow(here) {
    const f = focused();
    const on = f?.agent ?? f?.terminal ?? null;
    if (on && here.some((a) => a.address === on)) this.onAgent = on;
    return here.some((a) => a.address === this.onAgent) ? this.onAgent : null;
  }

  // The alarm: a beacon over every agent asking a question or blocked, and the room washed red.
  alarmLight(W, H, g, here, alarmed, cornered) {
    const trouble = troubleOf(cornered, alarmed);
    return trouble.length ? D.alarm(W, H, [...new Set(trouble.map((a) => this.overHead(a, g)))]) : [];
  }

  // Where a beacon hangs for agent `a`: right over them (an end seat sits outside the table,
  // so not over the table spot), or over their seat while they are still on their way.
  overHead(a, g) {
    return Math.round(this.at[a.address]?.x ?? g.seatOf(this.desk[a.address] ?? 0).x);
  }

  // The back wall by the door: the gear locker and the safe, where the day's loot is kept:
  // hover the safe and it swings open, the haul on a card over it.
  // Behind the table and whoever walks past.
  treasure(g) {
    const S = g.S, base = g.wallBase + 2 * S;
    const safeX = g.at.treasure ?? g.doorX + A.w("door") + 40 * S;
    const w = A.w("gear-locker") * GEAR_SCALE;
    // the gear locker: in the room left before the heist table, clear of the end chair
    const gearX = g.at.treasure == null ? null : g.x0 - w - 2 * S;
    // and over it, on the wall, the WHO ARE THEY? clipping (unless the wall already hung one there)
    const mid = gearX == null ? null : gearX + w / 2;
    const clip = mid != null && !(this.clipsAt ?? []).some((c) => Math.abs(c - mid) < 90);
    const plant = A.w("monstera");
    return [
      shade(g.at.plantR + plant / 2, base - S, plant + 4 * S, 6 * S),
      A.still("monstera", g.at.plantR, base),
      ...(gearX == null ? [] : this.gear(g, base, gearX)),
      ...this.safe(g, this.safeHover || this.safeVisitOpen || Date.now() < (this.safeOpen ?? 0), safeX, base),
    ];
  }

  // The crew's safe, against the wall: heavy steel, a dial and a handle. Each job done, its
  // door swings open for a moment on the gold inside.
  safe(g, open, x, f) {
    const S = g.S;
    const w = 26 * S, h = 30 * S, top = f - h;
    this.safeBox = { x, y: top, w, h };
    const els = [
      shade(x + w / 2, f - S, w + 6 * S, 6 * S),
      div().absolute().left(x + 2 * S).top(f - 2 * S).w(4 * S).h(2 * S).bg("#15161c"),
      div().absolute().left(x + w - 6 * S).top(f - 2 * S).w(4 * S).h(2 * S).bg("#15161c"),
      div().absolute().left(x).top(top).w(w).h(h - 2 * S).rounded(2 * S).bg("#3a3d48").border_2().border_color("#15161c"),
      div().absolute().left(x + S).top(top + S).w(w - 2 * S).h(S).bg("#5a5f70"),
    ];
    const dx = x + 3 * S, dy = top + 3 * S, dw = w - 6 * S, dh = h - 8 * S;
    if (open) {
      els.push(
        div().absolute().left(dx).top(dy).w(dw).h(dh).bg("#120e0c").border_1().border_color("#0a0709"),
        A.still("safe-inside", dx, dy + dh, S), // 20x22 sprite px: the door opening, exactly
        div().absolute().left(dx).top(dy).w(dw).h(dh).bg("#ffd060").opacity(0.12).loop("opacity", { from: 0.05, to: 0.22, period: 600 }),
        // the door, swung out towards the room
        div().absolute().left(dx - 5 * S).top(dy - S).w(5 * S).h(dh + 2 * S).bg("#4a4e5c").border_1().border_color("#15161c"),
        div().absolute().left(dx - 4 * S).top(dy + dh / 2 - 2 * S).w(2 * S).h(4 * S).rounded(S).bg("#c9ccd4"),
      );
    } else {
      const cx0 = dx + dw / 2, cy0 = dy + dh / 2;
      els.push(
        div().absolute().left(dx).top(dy).w(dw).h(dh).rounded(S).bg("#4a4e5c").border_1().border_color("#15161c"),
        div().absolute().left(dx - S).top(dy + 3 * S).w(2 * S).h(3 * S).bg("#22242c"),
        div().absolute().left(dx - S).top(dy + dh - 6 * S).w(2 * S).h(3 * S).bg("#22242c"),
        div().absolute().left(cx0 - 5 * S).top(cy0 - 5 * S).size(10 * S).rounded_full().bg("#c9ccd4").border_1().border_color("#15161c"),
        div().absolute().left(cx0 - 3 * S).top(cy0 - 3 * S).size(6 * S).rounded_full().bg("#8a8f9c"),
        div().absolute().left(cx0 - S / 2).top(cy0 - 5 * S).w(S).h(3 * S).bg("#d01e2c"),
        div().absolute().left(dx + dw - 4 * S).top(cy0 - 4 * S).w(2 * S).h(8 * S).rounded(S).bg("#c9ccd4").border_1().border_color("#15161c"),
      );
    }
    // the hover zone: the safe opens on the day's haul
    els.push(div().id("safe").absolute().left(x - 5 * S).top(top).w(w + 5 * S).h(h).cursor_pointer()
      .on_hover((hov, cx) => { this.safeHover = hov; cx.notify(); }));
    return els;
  }

  // The bar over the kitchen counter: a dark shelf of bottles catching the light, and a record
  // player at its end. Notes drift up off it while Spotify plays (the status bar shares what);
  // hovering it shows the song.
  bar(g) {
    // the record player on the back-bar (tools/hideout-bar.py draws it)
    const S = g.S * BAR_SCALE, f = g.floorY;
    const rx = g.at.counter + 37 * S, ry = f - 62 * S;
    this.recordBox = { x: rx - 4 * S, y: ry - 2 * S, w: 18 * S };
    const music = shared("phantom.music");
    const hover = div().id("record-player").absolute().left(rx - 4 * S).top(ry - 2 * S).w(18 * S).h(12 * S).cursor_pointer()
      .on_hover((hov, cx) => { this.recordHover = hov; cx.notify(); });
    if (music?.state !== "playing") return [hover];
    return [hover, ...["♪", "♫", "♪"].map((note, k) => div().absolute().left(rx + (2 + k * 4) * S).text_size(9).font_bold()
      .text_color(k === 1 ? "#ff8a9a" : "#f4f1ea").child(note)
      .loop("top", { from: ry - 4 * S, to: ry - 16 * S, period: 2600 + k * 700, easing: "ease-out" })
      .loop("opacity", { from: 0.9, to: 0, period: 2600 + k * 700, easing: "ease-out" }))];
  }

  // Hovering the record player: what's on, on a small card over it.
  nowPlaying() {
    const b = this.recordBox, m = shared("phantom.music");
    if (!this.recordHover || !b) return [];
    const w = 200, x = Math.max(6, b.x + b.w / 2 - w / 2), y = Math.max(4, b.y - 58);
    return [div().absolute().left(x).top(y).w(w).rounded(4).bg("#121014").border_2().border_color("#d01e2c").shadow_lg().p(7)
      .flex().flex_col().gap(1)
      .child(div().text_size(8).font_bold().text_color("#d01e2c").child(!m ? "NO MUSIC" : m.state === "playing" ? "NOW PLAYING ♪" : "PAUSED"))
      .child(div().text_size(10).font_bold().text_color("#f4f1ea").truncate().child(m?.title || "Spotify is off"))
      .child(div().text_size(9).text_color("#b8ae9c").truncate().child(m ? [m.artist, m.album].filter(Boolean).join(" · ") : "play something in Spotify"))];
  }

  // Steam curling up from something hot: a few soft puffs rising and fading, out of step.
  steam(x, y, S, seed = 0) {
    return [0, 1, 2].map((k) => div().absolute().left(x + ((k + seed) % 3 - 1) * S).w(3 * S).h(3 * S).rounded_full().bg("#f4f1ea")
      .loop("top", { from: y, to: y - 12 * S, period: 2200 + k * 500 + (seed % 400), easing: "ease-out" })
      .loop("opacity", { from: 0.75, to: 0, period: 2200 + k * 500 + (seed % 400), easing: "ease-out" }));
  }

  // A piece of loot, standing on `y` (its bottom), its left at `x`, drawn at scale `S`.
  lootItem(kind, x, y, S) {
    return A.still(`loot-${kind}`, x, y, S);
  }

  // What's at seat i: a laptop (seen from behind for the back row, side-on at the ends), a mug,
  // the branch on a sticky note, a bell and confetti when done.
  seatThings(i, g, a, tab, branch) {
    const S = g.S;
    const s = g.seatOf(i);
    const st = a?.status;
    const away = Boolean(a) && this.at[a.address]?.spot !== "desk";
    const live = a && !away ? st : "idle";
    const glow = { working: "#7fd1ff", blocked: "#ff5a6a", done: "#7af09a" }[live];
    const top = g.table.top;
    const els = [];
    if (s.kind === "behind") {
      // seen from behind, off to one side so the face shows over it; each agent keeps its lid
      const lx = s.x - 5 * S;
      const lid = `laptop-back-${a ? A.hashOf(a.address) % 3 : i % 3}`;
      if (glow) els.push(div().absolute().left(lx + 2 * S).top(top - 18 * S).w(18 * S).h(8 * S).rounded(4 * S).bg(glow).opacity(0.3));
      els.push(A.still(lid, lx, top + S));
      if (glow) els.push(div().absolute().left(lx + 3 * S).top(top - 14 * S).w(16 * S).h(S).bg(glow).opacity(0.9));
    } else {
      // side-on at the ends: the screen faces whoever sits there, its light spilling their way
      const dir = s.face;
      const base = s.kind === "left" ? g.table.x + 2 * S : g.table.x + g.table.w - 20 * S;
      const lid = s.kind === "left" ? base + 16 * S : base + 3 * S;
      if (glow) els.push(div().absolute().left(lid - (dir > 0 ? 0 : 7 * S)).top(top - 14 * S).w(7 * S).h(12 * S).rounded(3 * S).bg(glow).opacity(0.35));
      els.push(A.still(s.kind === "left" ? "laptop-side-l" : "laptop-side", base, top + S));
      if (branch) els.push(this.sticky(branch, base, top + 6 * S));
    }
    if (a) {
      const mugX = s.kind === "behind" ? s.x + 12 * S : s.kind === "left" ? g.table.x + 20 * S : g.table.x + g.table.w - 30 * S;
      els.push(A.still(mugOf(a), mugX, top + S));
      if (!away && st !== "idle") els.push(...this.steam(mugX + 3 * S, top - 8 * S, S, A.hashOf(a.address)));
      if (branch && s.kind === "behind") els.push(this.sticky(branch, s.x - 12 * S, top + 18 * S));
      if (st === "done" && !away) {
        const box = div().absolute().left(s.x - 24 * S).top(g.floorY - DESK_TOP * S).w(48 * S).h(DESK_TOP * S + 28);
        els.push(box.children([this.ding(18 * S, (DESK_TOP - 70) * S), ...this.confetti(a.address, DESK_TOP * S)]));
      }
    }
    return els;
  }

  // The gear corner: the crew's open locker (spare masks, rope, a grappling hook, a crowbar, a
  // flashlight, a lockpick roll) with a duffel bag at its foot.
  gear(g, base, x) {
    const S = g.S;
    const w = A.w("gear-locker") * GEAR_SCALE;
    return [shade(x + w / 2, base - S, w + 4 * S, 6 * S), A.still("gear-locker", x, base, S * GEAR_SCALE)];
  }

  // Hovering the safe: the day's haul, shown on a card over it.
  haul(g) {
    // Hovering the safe: the day's haul on a card in the crew's style: HAUL in ransom-note
    // letters under TODAY'S, the count in gold, and the loot piled on a red velvet tray lit from behind.
    const b = this.safeBox;
    if (!this.safeHover || !b) return [];
    const S = g.S;
    const count = lootToday(this.loot, dayOf(this.now));
    const s = S * 1.2, cell = 15 * s, rise = 11 * s;
    const pile = count ? lootPile(count) : null;
    const rows = pile ? Math.max(...pile.items.map((p) => p.row)) + 1 : 0;
    const cw = Math.max(190, Math.round(4 * cell + 46));
    const trayH = pile ? Math.round((rows - 1) * rise + cell + 12) : 28;
    const ch = 44 + trayH + 10;
    const x = Math.max(6, b.x + b.w / 2 - cw / 2), y = Math.max(4, b.y - ch - 10);
    const tx = x + 8, ty = y + 44, tw = cw - 16;
    const glow = (cx, cy, rx, ry, color, peak, n = 6) => Array.from({ length: n }, (_, k) => {
      const f = 1 - k / n;
      return div().absolute().left(cx - rx * f).top(cy - ry * f).w(2 * rx * f).h(2 * ry * f).rounded_full().bg(color).opacity(peak / n);
    });
    const els = [
      // the card, and its red corner notch
      div().absolute().left(x).top(y).w(cw).h(ch).bg("#121014").border_2().border_color("#d01e2c").shadow_lg(),
      div().absolute().left(x + cw - 12).top(y).size(12).bg("#d01e2c"),
      div().absolute().left(x + 10).top(y + 5).text_size(8).font_bold().text_color("#b8ae9c").child("TODAY'S"),
      div().absolute().left(x + 10).top(y + 16).child(cutout({ accent: "#d01e2c" }, "HAUL", 12)),
      // the count, in gold, on the right
      div().absolute().left(x + cw - 92).top(y + 4).w(74).flex().items_end().justify_end().gap(4)
        .child(div().font_family(DISPLAY_FONT).text_size(24).line_height(1).text_color(count ? "#f0c040" : "#6a6070").child(String(count)))
        .child(div().pb(2).text_size(9).font_bold().text_color("#b8ae9c").child(count === 1 ? "JOB" : "JOBS")),
      // the velvet tray: dark red, a shadow along its back edge
      div().absolute().left(tx).top(ty).w(tw).h(trayH).rounded(3).bg("#3a0c14").border_1().border_color("#5e1622"),
      div().absolute().left(tx + 1).top(ty + 1).w(tw - 2).h(4).bg("#2a070d"),
      // the pointer down to the safe, a stepped triangle
      div().absolute().left(b.x + b.w / 2 - 6).top(y + ch).w(12).h(4).bg("#d01e2c"),
      div().absolute().left(b.x + b.w / 2 - 3).top(y + ch + 4).w(6).h(3).bg("#d01e2c"),
    ];
    if (!pile) {
      els.push(div().absolute().left(tx).top(ty).w(tw).h(trayH).flex().items_center().justify_center()
        .text_size(10).text_color("#8a7a80").child("Empty… for now"));
      return els;
    }
    // gold light off the pile
    const x0 = tx + (tw - 4 * cell) / 2, base = ty + trayH - 6;
    els.push(...glow(x0 + 2 * cell, base - (rows * rise) / 2, 2.4 * cell, rows * rise / 2 + 10, "#f0c040", 0.28));
    // the pile, a pyramid: rows of 4, 3 and 2, each half a piece in from the one below; each piece
    // centred in its cell, so the rows line up whatever its size
    els.push(...pile.items.map(({ kind, row, col }) => this.lootItem(kind,
      x0 + col * cell + row * cell / 2 + (cell - A.w(`loot-${kind}`) / A.S * s) / 2, base - row * rise, s)));
    if (pile.extra) els.push(div().absolute().left(tx + tw - 34).top(ty + 4).px(4).rounded(3).bg("#121014").border_1().border_color("#d4a72c")
      .text_size(11).font_bold().text_color("#f0c040").child(`+${pile.extra}`));
    return els;
  }
  screen(st, screensaver, mx, surf) {
    const S = A.S;
    const [sx, sy, sw, sh] = A.DESK.screen;
    const el = div().absolute().left(mx + sx * S).top(surf - sy * S).w(sw * S).h(sh * S).overflow_hidden();
    if (st === "working") return el.children(CODE.map((c, k) =>
      div().absolute().left(S * (k % 2 === 0 ? 2 : 4)).top(S * (1.5 + 3 * k)).h(S * 1.5).rounded(S).bg(c)
        .loop("width", { from: 2 * S, to: S * (17 - (k % 2) * 4), period: 700 + k * 260, easing: "linear" })));
    if (st === "blocked") return el.bg("#5a2233").flex().items_center().justify_center().text_size(7 * S).font_bold().text_color("#ff8a8a")
      .child("!").loop("opacity", { from: 0.4, to: 1, period: 700 });
    if (st === "done") return el.bg("#1f4a36").flex().items_center().justify_center().text_size(6.5 * S).font_bold().text_color("#8af0a8").child("✓");
    return el.when(screensaver, (e) => e.child(div().absolute().top(S * 6).size(S * 2).rounded_full().bg("#7fb8f0")
      .loop("left", { from: S * 2, to: S * 19, period: 5000 })));
  }

  sticky(branch, left, top) {
    const S = A.S;
    return div().absolute().left(left).top(top).w(24 * S).h(8 * S).px(2).bg("#fff3a8").rounded(2)
      .border_1().border_color("#ecd36a").flex().items_center().overflow_hidden()
      .text_size(7).text_color("#6b5a1e").child(div().truncate().child(branch));
  }

  ding(left, top) {
    return div().absolute().left(left).top(top).text_size(10).font_bold().text_color("#d99a1e")
      .child("ding!").loop("opacity", { from: 0, to: 1, period: 640 });
  }

  // Paper falling over the desk, for as long as the news is unread.
  confetti(seed, floor) {
    const S = A.S;
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return Array.from({ length: 16 }, (_, k) => {
      const r = ((h >>> (k % 24)) ^ Math.imul(k + 1, 2654435761)) >>> 0;
      const x = (10 + (r % 70)) * S;
      return div().absolute().left(x).w(2 * S).h(k % 3 === 0 ? 4 * S : 2 * S).rounded(S / 2).bg(CONFETTI[k % CONFETTI.length])
        .loop("top", { from: floor - 76 * S - (k % 5) * 8, to: floor - 2 * S, period: 1100 + ((r >>> 3) % 900), easing: "linear" })
        .loop("left", { from: x - 4, to: x + 4, period: 500 + ((r >>> 5) % 400) });
    });
  }

  // One intern in its box: an animal in a necktie, with whatever it's wearing or holding.
  intern(name, face, extra = []) {
    const S = A.S;
    const key = face < 0 ? `${name}-l` : name;
    return [A.still(key, (INTERN_W * S - A.w(name)) / 2, INTERN_H * S), ...extra];
  }

  // Sub-agents: small animals on stools in front of their parent's desk, laptops out.
  interns(a, kids, g) {
    if (!kids.length) return [];
    const S = g.S;
    const pos = g.deskPos(this.desk[a.address]);
    const x0 = pos.x + (A.DESK.x + 8) * S;
    const seat = (INTERN_H - 9) * S; // sitting on the stool
    const shown = kids.slice(0, 3);
    const els = shown.map((k, i) => {
      const name = A.internOf(k.address);
      const x = x0 + i * 13 * S;
      this.kids[k.address] = { x, y: pos.y, name };
      const busy = k.status === "working";
      const stuck = k.status === "blocked" || k.status === "error";
      const top = seat - A.h(name);
      return div().id(`intern-${k.address}`).absolute().left(x).top(pos.y + 3 * S - INTERN_H * S).w(INTERN_W * S).h(INTERN_H * S)
        .cursor_pointer().on_click(() => run("terminal.peek", { terminal: k.address }))
        .children([
          A.still("t-stool", (INTERN_W * S - A.w("t-stool")) / 2, INTERN_H * S),
          A.still(`${name}-l`, (INTERN_W * S - A.w(name)) / 2, seat)
            .when(busy, (el) => el.loop("top", { from: top, to: top - 1.5, period: 260 + i * 40 })),
          ...(busy ? [A.still("t-laptop", -2 * S, seat + S)] : []),
          ...(stuck ? [this.bubble(top - 18, "#e05252", INTERN_W).child("!").loop("opacity", { from: 0.5, to: 1, period: 700 })] : []),
        ]);
    });
    if (kids.length > shown.length)
      els.push(div().absolute().left(x0 + 3 * 13 * S + 6 * S).top(pos.y - 14 * g.P).px(4).rounded(6).bg("#5b4a5e99")
        .text_size(10).text_color("#fffaf0").child(`+${kids.length - shown.length}`));
    return els;
  }

  // Interns that finished: a bow in a graduation cap where they sat, then a hop out the door.
  graduates(g, now, cx) {
    const S = g.S;
    const live = new Set(terminals().filter((t) => t.state === "live").map((t) => t.address));
    for (const [k, info] of Object.entries(this.kids)) {
      if (live.has(k)) continue;
      delete this.kids[k];
      if (!this.started) continue;
      this.grads[k] = { ...info, start: now };
      cx.timer.after(GRAD_BOW + 20, (cx) => cx.notify());
    }
    return Object.entries(this.grads).flatMap(([k, gr]) => {
      const box = (x, y) => div().id(`grad-${k}`).absolute().left(x).top(y - INTERN_H * S).w(INTERN_W * S).h(INTERN_H * S);
      const cap = A.still("t-gradcap", (INTERN_W * S - A.w("t-gradcap")) / 2, INTERN_H * S - A.h(gr.name) + 5 * S);
      if (now < gr.start + GRAD_BOW) {
        return [box(gr.x, gr.y + 3 * S)
          .child(div().absolute().size_full().children(this.intern(gr.name, -1, [cap])).loop("top", { from: 0, to: 2 * S, period: 900 }))
          .child(this.bubble(INTERN_H * S - A.h(gr.name) - 26, "#5b4a5e", INTERN_W).child("🎓 thx!"))];
      }
      const at = this.walk(`grad:${k}`, "door", g.door.x - (INTERN_W / 2) * S, g.door.y, WALK_SPEED, cx, { x: gr.x, y: gr.y });
      if (now >= at.until && at.until > 0) { delete this.grads[k]; delete this.at[`grad:${k}`]; return []; }
      return [box(at.x, at.y)
        .transition("left", { duration: at.dur, easing: "ease-in-out" }).transition("top", { duration: at.dur, easing: "ease-in-out" })
        .child(div().absolute().size_full().children(this.intern(gr.name, Math.sign(at.x - at.fromX) || -1, [cap]))
          .loop("top", { from: 0, to: -3 * S, period: 240 }))];
    });
  }

  // A person-sized box with its feet at (x, y), for anyone who walks.
  walkerBox(id, at) {
    const S = A.S;
    return div().id(id).absolute().left(at.x - (A.BOX_W / 2) * S).top(at.y - A.BOX_H * S).w(A.BOX_W * S).h(A.BOX_H * S)
      .transition("left", { duration: at.dur, easing: "ease-in-out" })
      .transition("top", { duration: at.dur, easing: "ease-in-out" });
  }

  // Something carried in front of the chest, on the side they're facing.
  carried(name, face) {
    const S = A.S;
    const mid = (A.BOX_W / 2) * S;
    return A.still(name, face > 0 ? mid + 3 * S : mid - 3 * S - A.w(name), (A.BOX_H - 10) * S);
  }

  // Closed agents carrying their box out.
  leavers(g, now) {
    return Object.entries(this.leaving).flatMap(([k, who]) => {
      const at = this.at[`leave:${k}`];
      if (!at || now >= at.until) { delete this.leaving[k]; delete this.at[`leave:${k}`]; return []; }
      const face = Math.sign(at.x - at.fromX) || -1;
      return [this.walkerBox(`leave-${k}`, at).children([A.actor(who, face < 0 ? "walk-l" : "walk"), this.carried("t-plantbox", face)])];
    });
  }

  courier(party, counter, trip, g, now, cx) {
    const stay = 2500;
    const leaving = now >= party.start + trip + stay;
    if (now >= party.start + 2 * trip + stay + 100) return div();
    if (!leaving) cx.timer.after(party.start + trip + stay - now + 20, (cx) => cx.notify());
    const goal = leaving ? g.door : counter;
    const at = this.walk("courier", leaving ? "door" : "counter", goal.x, goal.y, WALK_SPEED, cx, g.door);
    const walking = now < at.until;
    const face = walking ? Math.sign(at.x - at.fromX) || 1 : 1;
    return this.walkerBox("courier", at)
      .child(A.actor(A.SIZE[`p-${COURIER}`] ? COURIER : A.CAST[0], walking ? (face < 0 ? "walk-l" : "walk") : "stand"))
      .when(!leaving, (el) => el.child(this.carried("t-pizzabox", face)))
      .when(!walking, (el) => el.child(this.bubble((A.BOX_H - A.HEAD) * A.S - 20, "#e8604f").child("pizza! 🍕")));
  }

  person(a, at, g, placeFace, tab, alarmed, kind = null) {
    const S = g.S;
    const who = this.who[a.address];
    const napping = at.spot === "couch";
    const walking = Date.now() < at.until;
    const face = walking ? Math.sign(at.x - at.fromX) || 1 : placeFace;
    at.face = face;
    const st = a.status;
    const side = face < 0 ? "-l" : "";
    const chatting = at.spot === "cooler" || at.spot === "pizza" || at.spot === "board" || at.spot === "bar";
    const playing = at.spot === "cat";
    const atSafe = at.spot === "safe", atGear = at.spot === "gear", onSofa = at.spot === "sofa";
    // Behind the table there's no chair to type in: they lean over their laptop, bobbing.
    const behind = kind === "behind" && !walking;
    const doing = walking ? `walk${side}` : chatting ? `drink${side}` : napping ? "nap" : onSofa ? `type${side}` : playing ? "cheer"
      : atSafe ? (this.safePhase === "look" ? "cheer" : "help") : atGear ? "help"
      : st === "done" ? "cheer" : st === "blocked" ? "help" : sits(st) ? (behind ? "lean" : `type${side}`) : "help";
    // Typing is a seated pose: up on the chair's seat, feet dangling.
    const lift = (doing.startsWith("type") ? A.CHAIR.rise * S : 0)
      + (doing.startsWith("type") || doing === "lean" ? (A.HEADROOM[who] ?? 0) * S : 0);
    let body = A.actor(who, doing);
    if (doing === "lean" && st === "working") body = div().absolute().size_full().child(body).loop("top", { from: 0, to: S, period: 260 + (A.hashOf(a.address) % 120) });
    if (lift) body = div().absolute().left(0).top(-lift).size_full().child(body);
    if (alarmed && !walking) body = div().absolute().size_full().child(body).loop("top", { from: 0, to: -2 * S, period: 300 });
    // Breathing: a slow one-pixel rise, each at their own pace so they don't move together.
    else if (!walking && doing !== "lean") body = div().absolute().size_full().child(body)
      .loop("top", { from: 0, to: -S, period: 2400 + (A.hashOf(a.address) % 1100), easing: "ease-in-out" });
    const sweaty = doing.startsWith("type") && tab?.working_since && Date.now() - tab.working_since > SWEAT_AFTER;
    const sweat = sweaty ? [0, 1].map((k) => div().absolute().left((A.BOX_W / 2 + (k ? 9 : -12)) * S).w(2 * S).h(3 * S).rounded(2 * S).bg("#8fd0f5")
      .loop("top", { from: (A.BOX_H - 46 + k * 2) * S - lift, to: (A.BOX_H - 36 + k * 2) * S - lift, period: 900 + k * 300, easing: "ease-in" })) : [];

    const pal = A.hashOf(a.address);
    const top = (A.BOX_H - A.HEAD) * S - 20 - lift;
    at.lift = lift;
    let bubble = null;
    if (walking) bubble = null;
    else if (at.spot === "pizza") bubble = this.bubble(top, "#e8604f").frames(rotate(PIZZA_CHAT, pal % PIZZA_CHAT.length), 1800 + (pal % 900));
    // At the cooler they take turns: one speaks while the other listens.
    else if (at.spot === "cooler") bubble = this.bubble(top, "#5b4a5e").frames(rotate(CHAT, pal % CHAT.length), CHAT_TURN)
      .loop("opacity", this.turn?.[a.address] ? { from: 1, to: 0, period: CHAT_TURN } : { from: 0, to: 1, period: CHAT_TURN });
    else if (napping) bubble = this.bubble(top, "#8b78d6").frames(["z", "zZ", "zZz", "zZ"], 900);
    else if (onSofa) bubble = this.bubble(top, "#5b4a5e").frames(rotate(PHONE_CHAT, pal % PHONE_CHAT.length), 2600);
    else if (at.spot === "bar") bubble = this.bubble(top, "#7a2a36").frames(rotate(BAR_CHAT, pal % BAR_CHAT.length), 2600 + (pal % 900));
    else if (playing) bubble = this.bubble(top, "#c0507a").frames(rotate(CAT_CHAT, pal % CAT_CHAT.length), 2200);
    else if (atSafe) bubble = this.safePhase === "look" ? this.bubble(top, "#b8860b").frames(["✨", "nice haul!", "💰"], 2000)
      : this.bubble(top, "#5b4a5e").child(this.safePhase === "dial" ? "click… click…" : "🔒");
    else if (atGear) bubble = this.bubble(top, "#5b4a5e").frames(rotate(GEAR_CHAT, pal % GEAR_CHAT.length), 2400);
    else if (this.asking?.has(a.address)) bubble = this.bubble(top, "#7c4ddb").child("?").loop("opacity", { from: 0.6, to: 1, period: 900 });
    else if (alarmed) bubble = this.bubble(top, "#e05252").child("HELP!!").loop("opacity", { from: 0.5, to: 1, period: 400 });
    else if (st === "blocked") bubble = this.bubble(top, "#e05252").child("!").loop("opacity", { from: 0.5, to: 1, period: 700 });
    else if (st === "done") bubble = this.bubble(top - 4 * S, "#2f9a50").child("✓");

    return this.walkerBox(`person-${a.address}`, at)
      .cursor_pointer().on_click(() => run("pane.focus", { pane: a.pane }))
      .on_hover((h, cx) => {
        if (h) this.hovered = a.address;
        else if (this.hovered === a.address) this.hovered = null;
        cx.notify();
      })
      .children([
        ...(napping || onSofa ? [] : [shade((A.BOX_W / 2) * S, A.BOX_H * S - S, 22 * S, 5 * S, 0.32)]),
        body, ...sweat, ...(bubble ? [bubble] : [])]);
  }

  // What they're working on, in a thought cloud over their head.
  thought(a, at, g) {
    const text = (a.title || a.tab_name || a.program?.name || "thinking…").replace(/\s+/g, " ").trim();
    const x = at.x;
    const y = at.y - A.HEAD * g.S - (at.lift ?? 0);
    return div().absolute().left(Math.max(4, x - 20)).top(Math.max(2, y - 46))
      .child(div().max_w(260).px(8).py(4).rounded(10).bg("#ffffff").border_1().border_color("#5b4a5e")
        .text_size(10).text_color("#5b4a5e").child(div().truncate().child(`💭 ${text}`)))
      .child(div().absolute().left(16).top(26).size(7).rounded_full().bg("#ffffff").border_1().border_color("#5b4a5e"))
      .child(div().absolute().left(22).top(35).size(4).rounded_full().bg("#ffffff").border_1().border_color("#5b4a5e"));
  }

  // The yarn, wherever it last stopped on the floor: between the door and the room's far end.
  yarnSpan(g) {
    const S = g.S;
    return [g.at.door + A.w("door") + 4 * S, Math.min(g.end, this.size.width) - A.w("t-yarn") - 4 * S];
  }

  // The yarn on the floor; grab it with the mouse and the cat follows it about under it; let go
  // and it flies on, drops and rolls, and the cat runs after it.
  yarnBall(g, cx) {
    if (g.at.tree == null) return [];
    const S = g.S, [lo, hi] = this.yarnSpan(g);
    this.yarn ??= { x: g.at.tree + 30 * S, until: 0 };
    const held = Boolean(this.drag);
    const x = held ? this.yarn.x : Math.min(hi, Math.max(lo, this.yarn.x));
    const floorTop = g.floorY + 6 * S - A.h("t-yarn");
    const y = held ? this.yarn.y : floorTop;
    const flying = !held && this.yarn.dur && Date.now() < this.yarn.landed;
    const rolling = !held && Date.now() < this.yarn.until;
    const ball = A.still("t-yarn", 0, A.h("t-yarn"));
    const dur = held ? 16 : this.yarn.dur ?? YARN_ROLL;
    return [div().id("yarn").absolute().left(x).top(y).w(A.w("t-yarn")).h(A.h("t-yarn"))
      .transition("left", { duration: dur, easing: held ? "linear" : "ease-out" })
      .transition("top", { duration: held ? 16 : Math.round(dur * 0.7), easing: held ? "linear" : "ease-in" })
      .when(held, (el) => el.cursor_grabbing()).when(!held, (el) => el.cursor_grab())
      .on_mouse_down("left", (e, cx) => {
        this.drag = { samples: [{ x: this.yarn.x, t: Date.now() }] };
        this.yarn = { ...this.yarn, y: floorTop, until: 0, dur: 0 };
        this.lure();
        cx.notify();
      })
      .child(rolling && !flying ? div().absolute().size_full().child(ball).loop("top", { from: 0, to: -2 * S, period: 220, easing: "ease-out" }) : ball)];
  }

  // The cat drops whatever it's doing for the yarn when you pick it up or throw it.
  lure() {
    this.lureUntil = Date.now() + 30000;
    if (this.cat.goal !== "yarn") this.cat = { goal: "yarn", desk: null, bats: 0, since: Date.now() };
    else this.cat.bats = 0;
  }

  // The pointer moves while the yarn is held: it follows, inside the room.
  dragYarn(e, cx) {
    const g = this.g;
    if (!this.drag || !g) return;
    if (!e.pressed_button) return this.dropYarn(cx);
    const k = e.bounds?.width ? this.size.width / e.bounds.width : 1;
    const [lo, hi] = this.yarnSpan(g);
    const w = A.w("t-yarn"), h = A.h("t-yarn");
    const x = Math.min(hi, Math.max(lo, e.local_position.x * k - w / 2));
    const y = Math.min(g.floorY + 6 * g.S - h, Math.max(0, e.local_position.y * k - h / 2));
    this.yarn = { ...this.yarn, x, y };
    this.drag.samples = [...this.drag.samples.filter((p) => Date.now() - p.t < 200), { x, t: Date.now() }];
    cx.notify();
  }

  // Let go: the yarn flies on with the pointer's speed, lands and rolls a little.
  dropYarn(cx) {
    const g = this.g;
    if (!this.drag || !g) return;
    const [lo, hi] = this.yarnSpan(g);
    const { x, dur } = throwYarn(this.drag.samples, lo, hi, g.S);
    const now = Date.now();
    this.drag = null;
    this.yarn = { x, until: now + dur + 500, landed: now + Math.round(dur * 0.7), dur };
    this.lure();
    cx.timer.after(dur + 530, (cx) => cx.notify());
    cx.notify();
  }

  // A swat at the yarn: it rolls off, and the cat goes after it.
  swat(g, c) {
    const [lo, hi] = this.yarnSpan(g);
    const now = Date.now();
    this.yarn = { x: kickYarn(this.yarn.x, lo, hi, Math.random(), g.S), until: now + YARN_ROLL, dur: YARN_ROLL };
    c.bats = (c.bats ?? 0) + 1;
    c.swatAt = now;
  }

  kitty(g, cx) {
    const S = g.S;
    const c = this.cat;
    const spots = g.at.tree != null ? treeSpots(g.at.tree, g.floorY, S) : null;
    // up the tree or after the yarn need the tree (a narrow room has none): sit instead
    if (!spots && ["treebed", "ledge", "yarn"].includes(c.goal)) this.cat = { goal: "sit", desk: null, since: c.since };
    const bed = this.cat.goal === "treebed", ledge = this.cat.goal === "ledge", yarn = this.cat.goal === "yarn";
    if (this.cat !== c) return this.kitty(g, cx);
    const onDesk = c.goal === "sleep";
    const pos = onDesk ? g.deskPos(c.desk) : null;
    const couch = c.goal === "couch", perch = c.goal === "perch", play = c.goal === "play", groom = c.goal === "groom" || play;
    let x = onDesk ? pos.x + (A.DESK.x + 16) * S : couch ? g.couchX + A.w("couch-lavender") - 16 * S
      : perch ? (c.x ?? g.table.x + g.table.w * 0.4) : (c.x ?? g.couchX - 20 * S);
    // never in front of anyone: on the table or on the floor, it settles where nobody is
    if (perch) x = clearOf(x, this.peopleX ?? [], CAT_CLEAR * S, g.table.x + 10 * S, g.table.x + g.table.w - 10 * S);
    else if (!onDesk && !couch && !play) x = clearOf(x, this.peopleX ?? [], CAT_CLEAR * S, g.x0, g.couchX + A.w("couch-lavender"));
    let y = onDesk ? pos.y - A.surface(c.desk) + 4 * S : couch ? g.floorY - 13 * S : perch ? g.table.top + 2 * S
      : play ? g.floorY + 8 * S : g.floorY + 2 * S;
    if (bed) ({ x, y } = spots.bed);
    if (ledge) ({ x, y } = spots.ledge);
    // after the yarn: sit just beside it, on the side it comes from
    const was = this.at.cat;
    let yside = 1;
    if (yarn) {
      this.yarn ??= { x: g.at.tree + 30 * S, until: 0 };
      const mid = this.yarn.x + A.w("t-yarn") / 2;
      yside = (was?.x ?? 0) <= mid ? -1 : 1;
      x = mid + yside * 13 * S;
      y = g.floorY + 2 * S;
    }
    // It walks the floor and hops up or down; never glides through the air. Mid-walk, it finishes
    // the leg it's on first.
    const spot = `${c.goal}-${c.desk}-${c.since}`;
    const legs = was ? catLegs({ x: was.x, y: was.y }, { x, y }, 8 * S) : [];
    const busy = was && Date.now() < was.until;
    let at;
    if (legs.length === 2 && busy) at = was;
    else {
      const [to] = legs.length === 2 ? legs : [{ x, y }];
      const hop = was && Math.abs(to.x - was.x) <= 2 && Math.abs(to.y - was.y) > 2;
      at = this.walk("cat", legs.length === 2 ? `${spot}#1` : spot, to.x, to.y, hop ? CAT_HOP : CAT_SPEED, cx);
    }
    const walking = Date.now() < at.until;
    if (walking && at.x !== at.fromX) at.face = Math.sign(at.x - at.fromX) || 1;
    else if (play || ledge) at.face = -1;
    else if (yarn && !walking) at.face = -yside;
    // Sitting by the yarn, it swats it every couple of seconds, and the chase is on again.
    const there = yarn && !walking && at.spot === spot;
    if (there && !c.swatting) {
      c.swatting = true;
      cx.timer.after(1200 + Math.random() * 1600, (cx) => {
        c.swatting = false;
        if (this.cat !== c || c.goal !== "yarn") return;
        if (this.drag || Date.now() < (this.yarn.until ?? 0)) return cx.notify(); // in your hand, or still rolling
        this.swat(g, c);
        if (c.bats >= YARN_SWATS) cx.timer.after(YARN_ROLL + 2500, (cx) => { if (this.cat === c && this.wanderCat(true)) cx.notify(); });
        cx.timer.after(YARN_ROLL + 30, (cx) => cx.notify());
        cx.notify();
      });
    }
    const pounce = there && Date.now() - (c.swatAt ?? 0) < 500;
    const side = (at.face ?? 1) < 0 ? "-l" : "";
    return div().id("cat").absolute().left(at.x - (A.CAT_W / 2) * S).top(at.y - A.CAT_H * S).w(A.CAT_W * S).h(A.CAT_H * S)
      .transition("left", { duration: at.dur, easing: "ease-in-out" })
      .transition("top", { duration: at.dur, easing: "ease-in-out" })
      .child((groom || there) && !walking
        ? div().absolute().size_full().child(A.kitty("sit" + side)).loop("top", { from: 0, to: there ? 2 * S : S, period: there ? 300 : 420, easing: "ease-in-out" })
        : A.kitty((walking ? "walk" : onDesk || couch || bed ? "sleep" : "sit") + side))
      .when(pounce, (el) => el.child(div().absolute().left((A.CAT_W / 2 + (side ? -16 : 12)) * S).top(16 * S).text_size(9).font_bold()
        .text_color("#ffd36a").child("!")))
      .when(groom && !play && !walking, (el) => el.child(div().absolute().left((A.CAT_W / 2 + (side ? -9 : 7)) * S).top(6 * S).size(2 * S).rounded_full().bg("#ff9ab0")
        .loop("opacity", { from: 0, to: 1, period: 420 })))
      .when(play && !walking, (el) => el.child(div().absolute().left((A.CAT_W / 2 - 4) * S).text_size(10).text_color("#ff6b8a").child("♥")
        .loop("top", { from: 0, to: -10 * S, period: 1400, easing: "ease-out" }).loop("opacity", { from: 1, to: 0, period: 1400, easing: "ease-out" })))
      .when((onDesk || couch || bed) && !walking, (el) => el.child(div().absolute().left((A.CAT_W / 2 + 12) * S).top(0).text_size(9).font_bold()
        .text_color("#8b78d6").frames(["z", "zz", "zzz", ""], 800)));
  }

  // After dark: the room dims, the floor lamp is on, and busy screens glow.
  night(W, H, g, byDesk, deskCount, when) {
    const S = g.S;
    const [sx, sy, sw, sh] = A.DESK.screen;
    const els = [div().absolute().left(0).top(0).w(W).h(H).bg("#1c1440").opacity(0.42)];
    // the string lights, lit over the dark (the day row, under the tint, would look dim)
    els.push(...D.stringLights(W, 12, lightColors(when), true));
    // Every light is a soft glow, many faint ellipses stacked so it fades out to its edge (the
    // kit has no radial gradient): never a hard-edged disc. Only light, nothing solid, since it
    // sits on top of whoever walks past.
    const glow = (cx, cy, rx, ry, color, peak, n = 8) => Array.from({ length: n }, (_, k) => {
      const f = 1 - k / n;
      return div().absolute().left(cx - rx * f).top(cy - ry * f).w(2 * rx * f).h(2 * ry * f).rounded_full().bg(color).opacity(peak / n);
    });
    if (g.at.lamp != null) {
      // the floor lamp: a warm pool round its shade and down onto the floor
      const lx = g.at.lamp + A.w("floorlamp") / 2, ly = g.floorY - A.h("floorlamp") + 8 * S;
      els.push(...glow(lx, ly, 38 * S, 30 * S, "#ffc46a", 0.42));
      els.push(...glow(lx, g.floorY - 2 * S, 30 * S, 6 * S, "#ffc46a", 0.3, 5));
    }
    for (let i = 0; i < deskCount; i++) {
      const a = byDesk[i];
      if (!a || this.at[a.address]?.spot !== "desk" || a.status === "idle") continue;
      // each laptop lights its thief's face and a patch of the table in its status colour
      const x = g.tableSpot(i), top = g.table.top;
      const c = { working: "#7fb4ff", blocked: "#ff6a6a", done: "#7ff0a0" }[a.status] ?? "#7fb4ff";
      els.push(...glow(x, top - 12 * S, 17 * S, 15 * S, c, 0.38));
      els.push(...glow(x, top + S, 15 * S, 3 * S, c, 0.35, 4));
    }
    // the candle on the plans: a small warm halo, flickering
    const cx = g.table.x + g.table.w / 2;
    els.push(div().absolute().left(0).top(0).size_full()
      .children(glow(cx, g.table.top - 10 * S, 26 * S, 20 * S, "#ffb24a", 0.4))
      .loop("opacity", { from: 0.8, to: 1, period: 1300, easing: "ease-in-out" }));
    return els;
  }

  // A speech bubble over the middle of a box `boxW` sprite px wide.
  bubble(top, color, boxW = A.BOX_W) {
    return div().absolute().left((boxW * A.S) / 2 - 4).top(top).px(5).h(16).flex().items_center().rounded(8)
      .bg("#fffdf7").border_1().border_color("#1a1216").text_size(10).font_bold().text_color(color).whitespace_nowrap();
  }
}
