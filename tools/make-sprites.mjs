#!/usr/bin/env node
// Draws the Phantom Heist crew as 64x64 pixel-art SVGs (32x32 grid, 2px cells, black outline).
// The crew is original, in a stylish "masked student by day, thief by night" spirit:
//   Ace   – the ringleader: spiky black hair, angular red mask with gold horns, long flaring coat
//           lined in red, double-breasted red vest, black gloves with gold cuffs; leaps when done.
//   Brute – the bruiser: spiky silver hair, iron jaw-guard, brown leather jacket, gold chain.
//   Wren  – the phantom lady: long violet hair, white feathered mask, navy uniform, short red cape.
//   Bolt  – the hacker: teal hood with gold headphones, glowing green visor, black face scarf.
// Poses: idle (arms down), working (typing), blocked (hand on the mask), done (fist up, flame aura).
// Run: node tools/make-sprites.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "mods", "phantom-office", "sprites");
const N = 32;
const CELL = 2;
const OUTLINE = "#000000";

const RED = "#e5161d", DARK_RED = "#8a0d12", GOLD = "#ffd21f", PAPER = "#f4f1ea", INK = "#141414";

function canvas() {
  const g = Array.from({ length: N }, () => Array(N).fill(null));
  const R = (x, y, w, h, c) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < N && j < N) g[j][i] = c;
  };
  const P = (x, y, c) => R(x, y, 1, 1, c);
  return { g, R, P };
}

// ---- shared body -------------------------------------------------------------------------
function head(R, P, c) {
  R(11, 4, 10, 10, c.skin);
  for (const [x, y] of [[11, 4], [20, 4], [11, 13], [20, 13]]) P(x, y, null); // round the corners
  R(20, 5, 1, 8, c.skinShade);
  R(14, 14, 4, 1, c.skinShade); // neck
}

function torso(R, P, c) {
  R(9, 15, 14, 10, c.coat);
  R(20, 15, 3, 10, c.coatShade);
  R(14, 15, 4, 5, c.shirt);
  if (c.tie) R(15, 15, 2, 6, c.tie);
  R(9, 24, 14, 1, c.belt ?? INK);
  if (c.tails) { R(9, 25, 3, 4, c.coat); R(20, 25, 3, 4, c.coatShade); }
  if (c.skirt) { R(10, 25, 12, 3, c.skirt); R(12, 25, 1, 3, c.coatShade); R(16, 25, 1, 3, c.coatShade); R(19, 25, 1, 3, c.coatShade); }
  R(11, c.skirt ? 28 : 25, 4, c.skirt ? 2 : 5, c.pants);
  R(17, c.skirt ? 28 : 25, 4, c.skirt ? 2 : 5, c.pants);
  R(10, 30, 5, 2, c.shoes);
  R(17, 30, 5, 2, c.shoes);
}

function arms(R, P, c, pose) {
  const leftDown = () => { R(7, 15, 2, 8, c.coat); R(7, 23, 2, 2, c.glove); };
  const rightDown = () => { R(23, 15, 2, 8, c.coatShade); R(23, 23, 2, 2, c.glove); };
  if (pose === "idle") { leftDown(); rightDown(); }
  if (pose === "working") {
    R(7, 15, 2, 5, c.coat); R(5, 19, 4, 2, c.coat); R(3, 19, 2, 2, c.glove);
    R(23, 15, 2, 5, c.coatShade); R(23, 19, 4, 2, c.coatShade); R(27, 19, 2, 2, c.glove);
  }
  if (pose === "blocked") { // adjusting the mask, thinking
    leftDown();
    R(23, 10, 2, 9, c.coatShade); R(22, 7, 2, 3, c.glove);
  }
  if (pose === "done") { // fist in the air
    leftDown();
    R(23, 4, 2, 12, c.coatShade); R(22, 1, 4, 3, c.glove);
  }
}

// ---- the crew ----------------------------------------------------------------------------
const CREW = {
  ace: {
    outline: "#7a0f15", // a dark-red glow so the black coat reads on a black desk
    // Fully custom: long flaring coat, spiky hair, angular mask, a leaping "done" pose.
    draw(R, P, pose) {
      const COAT = "#33334a", COAT_S = "#222234", COAT_HI = "#52527a", VEST = "#5a0d12", BOOT = "#3a0a0e", PANTS = "#1b1b22";
      const SKIN = "#ecc9a3", SKIN_S = "#c99a74", HAIR_HI = "#3c3c5c";
      const leap = pose === "done";

      // coat tails, behind everything
      if (leap) { // flying out wide
        for (let y = 15; y <= 28; y++) {
          const l = Math.max(0, 9 - Math.floor((y - 15) * 0.75)), r = Math.min(31, 22 + Math.floor((y - 15) * 0.75));
          R(l, y, 10 - l, 1, COAT); P(l, y, RED);
          R(22, y, r - 21, 1, COAT_S); P(r, y, RED);
        }
      } else { // hanging long, red lining showing inside
        for (let y = 20; y <= 30; y++) {
          const k = y - 20, l = 9 - Math.floor(k * 0.4), r = 22 + Math.floor(k * 0.3);
          R(l, y, 11 - l, 1, COAT); P(10, y, RED);
          R(21, y, r - 20, 1, COAT_S); P(21, y, RED);
        }
        P(5, 30, null); P(25, 30, null);
      }

      // head
      R(11, 4, 10, 10, SKIN);
      for (const [x, y] of [[11, 4], [20, 4], [11, 13], [20, 13]]) P(x, y, null);
      R(20, 5, 1, 8, SKIN_S);
      R(14, 14, 4, 1, SKIN_S);
      // spiky swept hair
      // column tops of a jagged, right-swept crown (x = 8..25)
      const tops = [5, 3, 1, 2, 0, 1, 3, 0, 2, 1, 0, 2, 1, 0, 2, 1, 3, 4];
      tops.forEach((top, k) => R(8 + k, top, 1, 5 - top, INK));
      R(23, 4, 3, 2, INK); P(25, 6, INK); P(24, 6, INK); // swept tips
      R(9, 5, 2, 5, INK); R(21, 5, 2, 3, INK); // sides
      R(11, 5, 3, 2, INK); P(14, 5, INK); R(17, 5, 2, 1, INK); R(19, 5, 2, 2, INK); // bangs
      for (const [x, y] of [[12, 2], [13, 2], [14, 3], [17, 2], [18, 3], [21, 3], [22, 4]]) P(x, y, HAIR_HI); // shine
      // angular red mask with gold horns and slit eyes
      R(10, 7, 12, 3, RED); R(11, 7, 4, 1, GOLD); R(17, 7, 4, 1, GOLD);
      P(9, 6, RED); P(8, 5, GOLD); P(22, 6, RED); P(23, 5, GOLD); P(10, 10, DARK_RED); P(21, 10, DARK_RED);
      R(12, 8, 3, 1, GOLD); R(17, 8, 3, 1, GOLD); P(12, 8, INK); P(19, 8, INK);
      P(15, 12, "#a86f58"); P(16, 12, "#a86f58"); P(17, 11, "#a86f58"); // smirk

      // tall collar, red inside
      R(8, 11, 3, 6, COAT); R(10, 12, 1, 4, RED);
      R(21, 11, 3, 6, COAT_S); R(21, 12, 1, 4, RED);
      // coat over a double-breasted red vest
      R(9, 15, 14, 10, COAT); R(20, 15, 3, 10, COAT_S); R(9, 15, 1, 9, COAT_HI);
      R(13, 15, 6, 9, VEST); R(12, 15, 1, 9, COAT_HI); R(19, 15, 1, 9, COAT_S);
      R(14, 15, 4, 1, PAPER); R(15, 16, 2, 2, INK);
      for (const [x, y] of [[14, 19], [17, 19], [14, 22], [17, 22]]) P(x, y, GOLD);
      R(9, 24, 14, 1, INK); R(15, 24, 2, 1, GOLD);

      // legs
      if (leap) {
        R(11, 25, 4, 2, PANTS); R(7, 24, 6, 3, PANTS); R(7, 27, 3, 2, PANTS); R(5, 29, 5, 2, BOOT); P(6, 29, GOLD);
        R(17, 25, 4, 2, PANTS); R(18, 27, 4, 2, PANTS); R(21, 29, 2, 1, PANTS); R(21, 29, 6, 2, BOOT); P(22, 29, GOLD);
      } else {
        R(11, 25, 4, 4, PANTS); R(17, 25, 4, 4, PANTS);
        R(11, 29, 4, 1, BOOT); R(10, 30, 6, 2, BOOT); P(12, 29, GOLD);
        R(17, 29, 4, 1, BOOT); R(17, 30, 6, 2, BOOT); P(19, 29, GOLD);
      }

      // arms: black gloves with gold cuffs
      const leftDown = () => { R(7, 15, 2, 7, COAT); R(7, 22, 2, 1, GOLD); R(7, 23, 2, 2, INK); };
      if (pose === "idle") { // left arm down, right hand on hip
        leftDown();
        R(23, 15, 2, 2, COAT_S); R(24, 16, 2, 4, COAT_S); R(22, 20, 3, 2, COAT_S); P(22, 20, GOLD); P(22, 21, GOLD); R(20, 20, 2, 2, INK);
      }
      if (pose === "working") {
        R(7, 15, 2, 4, COAT); R(5, 19, 4, 2, COAT); P(5, 19, GOLD); P(5, 20, GOLD); R(3, 19, 2, 2, INK);
        R(23, 15, 2, 4, COAT_S); R(23, 19, 4, 2, COAT_S); P(26, 19, GOLD); P(26, 20, GOLD); R(27, 19, 2, 2, INK);
      }
      if (pose === "blocked") { // fixing the mask
        leftDown();
        R(23, 11, 2, 8, COAT_S); R(22, 10, 3, 1, GOLD); R(22, 7, 2, 3, INK);
      }
      if (pose === "done") { // fist up, other arm flung out
        R(5, 16, 4, 2, COAT); R(4, 16, 1, 2, GOLD); R(2, 16, 2, 2, INK);
        R(23, 5, 2, 11, COAT_S); R(22, 4, 4, 1, GOLD); R(22, 1, 4, 3, INK);
      }
    },
  },
  brute: {
    colors: { skin: "#d39a6a", skinShade: "#a8714a", coat: "#5a3a22", coatShade: "#3e2716", shirt: INK, tie: null,
      pants: "#1b1b1f", shoes: INK, glove: "#d39a6a", belt: "#8d929c" },
    under() {},
    over(R, P) {
      const H = "#c9ccd3", HS = "#8d929c";
      R(10, 2, 12, 3, H); R(10, 5, 2, 2, H); R(20, 5, 2, 2, HS); // spiky silver hair
      P(10, 1, H); P(12, 0, H); P(13, 1, H); P(15, 0, H); P(17, 1, H); P(19, 0, HS); P(21, 1, HS); P(22, 2, HS); P(9, 2, H);
      R(12, 7, 3, 1, HS); R(17, 7, 3, 1, HS); P(13, 8, INK); P(18, 8, INK); // brows + eyes
      R(10, 10, 12, 4, "#4a4d55"); R(10, 10, 12, 1, "#6b6f78"); R(12, 11, 1, 2, RED); R(15, 11, 2, 2, INK); R(19, 11, 1, 2, RED); // jaw guard
      R(8, 14, 3, 3, "#3e2716"); R(21, 14, 3, 3, "#2a1a0e"); // jacket collar
      P(14, 17, GOLD); P(15, 18, GOLD); P(16, 18, GOLD); P(17, 17, GOLD); P(15, 19, GOLD); // chain
      R(7, 21, 2, 1, INK); R(23, 21, 2, 1, INK); // rolled cuffs
    },
  },
  wren: {
    colors: { skin: "#f3d6b9", skinShade: "#d4ae8c", coat: "#1f2a4a", coatShade: "#151d35", shirt: PAPER, tie: RED,
      pants: INK, shoes: DARK_RED, glove: PAPER, skirt: "#1f2a4a" },
    under(R) { const H = "#6b3fa0"; R(8, 5, 3, 16, H); R(21, 5, 3, 16, "#4a2a72"); R(8, 21, 2, 2, H); R(22, 21, 2, 2, "#4a2a72"); },
    over(R, P) {
      const H = "#6b3fa0", HS = "#4a2a72";
      R(10, 2, 12, 3, H); R(10, 5, 3, 2, H); R(19, 5, 3, 1, HS); P(21, 6, HS); P(11, 1, H); P(20, 1, HS); // bangs
      R(10, 7, 12, 3, PAPER); R(10, 9, 12, 1, "#cfc9bb"); P(9, 6, GOLD); P(22, 6, GOLD); // feathered mask
      P(23, 4, RED); P(23, 5, RED); P(24, 3, RED); P(22, 5, GOLD); P(8, 5, GOLD); P(9, 5, PAPER);
      P(13, 8, H); P(18, 8, H); P(15, 12, "#c27a7a"); P(16, 12, "#c27a7a");
      R(8, 15, 16, 3, RED); R(8, 17, 16, 1, DARK_RED); P(15, 15, GOLD); P(16, 15, GOLD); // short cape + clasp
    },
  },
  bolt: {
    colors: { skin: "#c58f63", skinShade: "#9c6b45", coat: "#1f5e5b", coatShade: "#143f3d", shirt: "#1f5e5b", tie: null,
      pants: "#4a4d55", shoes: PAPER, glove: INK },
    under() {},
    over(R, P) {
      const HD = "#1f5e5b", HDS = "#143f3d";
      R(10, 2, 12, 4, HD); R(9, 5, 2, 10, HD); R(21, 5, 2, 10, HDS); R(11, 5, 10, 1, HDS); // hood
      R(8, 7, 2, 4, GOLD); R(22, 7, 2, 4, GOLD); R(9, 3, 1, 4, "#8d929c"); // headphones
      R(11, 7, 10, 3, "#0f2b22"); R(12, 8, 8, 1, "#2de0a0"); P(13, 7, "#2de0a0"); P(18, 7, "#2de0a0"); // glowing visor
      R(11, 10, 10, 4, INK); P(11, 13, null); P(20, 13, null); // face scarf
      P(14, 15, PAPER); P(14, 16, PAPER); P(17, 15, PAPER); P(17, 16, PAPER); // drawstrings
      R(12, 20, 8, 3, HDS); // hoodie pocket
      R(10, 31, 5, 1, RED); R(17, 31, 5, 1, RED); // sneaker soles
    },
  },
};

// Flame aura for "done": jagged red tongues behind the thief.
function aura() {
  const { g, R } = canvas();
  const tops = [20, 14, 17, 9, 12, 5, 10, 2, 6, 3, 1, 4, 0, 3, 1, 5, 2, 7, 3, 8, 11, 6, 12, 9, 15, 11, 18, 22];
  tops.forEach((top, k) => {
    const x = 2 + k;
    R(x, top, 1, N - top, DARK_RED);
    R(x, top + 3, 1, N - top - 3, RED);
  });
  return g;
}

function render(thief, pose) {
  const c = CREW[thief];
  const { g, R, P } = canvas();
  if (c.draw) c.draw(R, P, pose);
  else {
    c.under(R, P);
    head(R, P, c.colors);
    torso(R, P, c.colors);
    c.over(R, P);
    arms(R, P, c.colors, pose);
  }
  const rects = [];
  const rect = (x, y, fill, op = "") => rects.push(`<rect x="${x * CELL}" y="${y * CELL}" width="${CELL}" height="${CELL}" fill="${fill}"${op}/>`);
  if (pose === "done") {
    const a = aura();
    a.forEach((row, y) => row.forEach((fill, x) => { if (fill && !g[y][x]) rect(x, y, fill, ' opacity="0.85"'); }));
  }
  // 1-cell black outline around the figure
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (g[y][x]) continue;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx]);
    if (near) rect(x, y, c.outline ?? OUTLINE);
  }
  g.forEach((row, y) => row.forEach((fill, x) => { if (fill) rect(x, y, fill); }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${rects.join("")}</svg>\n`;
}

const DESK = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="48" viewBox="0 0 128 48">
<rect x="70" y="0" width="44" height="28" fill="#1c1c1c"/><rect x="74" y="4" width="36" height="20" fill="#2b0709"/>
<rect x="78" y="8" width="20" height="2" fill="#e5161d"/><rect x="78" y="13" width="26" height="2" fill="#7a7a7a"/><rect x="78" y="18" width="14" height="2" fill="#7a7a7a"/>
<rect x="88" y="28" width="8" height="6" fill="#1c1c1c"/>
<rect x="0" y="34" width="128" height="6" fill="#e5161d"/><rect x="0" y="40" width="128" height="2" fill="#000000"/>
<rect x="6" y="42" width="6" height="6" fill="#1c1c1c"/><rect x="116" y="42" width="6" height="6" fill="#1c1c1c"/>
</svg>
`;
const FREE_DESK = DESK.replace(/#e5161d/g, "#3a3a3a").replace(/#2b0709/g, "#151515").replace(/#7a7a7a/g, "#2b2b2b");

// Calling card: a red card with a black star burst and the crew's own top-hat mark.
const CARD = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="52" viewBox="0 0 40 52">
<rect x="0" y="0" width="40" height="52" fill="#e5161d"/><rect x="2" y="2" width="36" height="48" fill="none" stroke="#000" stroke-width="2"/>
<polygon points="20,8 24,18 34,18 26,25 29,35 20,29 11,35 14,25 6,18 16,18" fill="#000"/>
<rect x="14" y="38" width="12" height="2" fill="#f4f1ea"/><rect x="16" y="32" width="8" height="6" fill="#f4f1ea"/>
</svg>
`;

for (const thief of Object.keys(CREW)) {
  await mkdir(join(OUT, thief), { recursive: true });
  for (const pose of ["idle", "working", "blocked", "done"]) {
    await writeFile(join(OUT, thief, `${pose}.svg`), render(thief, pose));
  }
}
await writeFile(join(OUT, "desk.svg"), DESK);
await writeFile(join(OUT, "free-desk.svg"), FREE_DESK);
await writeFile(join(OUT, "calling-card.svg"), CARD);
console.log(`sprites written to ${OUT}`);
