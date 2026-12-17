#!/usr/bin/env node
// Draws the Phantom Heist crew as 64x64 pixel-art SVGs (16x16 grid, 4px cells).
// The crew is original: Ace (fedora + red bandana), Brute (hood + welding visor),
// Wren (white bob + round gold glasses), Bolt (small gold robot with one red lens).
// Run: node tools/make-sprites.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "mods", "phantom-office", "sprites");
const CELL = 4;

// Heads: rows 0-6. Letters map to each thief's palette; "." is transparent.
const HEADS = {
  ace: [
    "....KKKKKKKK....",
    "....KKKKKKKK....",
    "..KKKKKKKKKKKK..",
    ".....SSSSSS.....",
    ".....SKSSKS.....",
    ".....AAAAAA.....",
    "......AAAA......",
  ],
  brute: [
    ".....JJJJJJ.....",
    "....JJJJJJJJ....",
    "...JJSSSSSSJJ...",
    "...JMMMMMMMMJ...",
    "...JMKMMMMKMJ...",
    "...JJSSSSSSJJ...",
    "....JJSSSSJJ....",
  ],
  wren: [
    ".....HHHHHH.....",
    "....HHHHHHHH....",
    "...HHSSSSSSHH...",
    "...HMMSSSSMMH...",
    "...HMMSSSSMMH...",
    "...HHSSSSSSHH...",
    "....H.SSSS.H....",
  ],
  bolt: [
    ".......A........",
    ".......K........",
    ".....JJJJJJ.....",
    "....JJMMMMJJ....",
    "....JJMAAMJJ....",
    "....JJMMMMJJ....",
    ".....JJJJJJ.....",
  ],
};

// Bodies: rows 7-15, shared by the crew. J jacket, A accent, S hands, L legs.
const LEGS = ["....LLLLLLLL....", "....LL....LL....", "....LL....LL....", "...LLL....LLL..."];
const BODIES = {
  idle: ["....JJJAAJJJ....", "...JJJJAAJJJJ...", "...JJJJJJJJJJ...", "...SJJJJJJJJS...", "....JJJJJJJJ....", ...LEGS],
  working: ["....JJJAAJJJ....", "...JJJJAAJJJJ...", "..JJJJJJJJJJJJ..", ".SSJJJJJJJJJJSS.", "....JJJJJJJJ....", ...LEGS],
  blocked: [".SJ.JJJAAJJJ.JS.", "..JJJJJAAJJJJJ..", "....JJJJJJJJ....", "....JJJJJJJJ....", "....JJJJJJJJ....", ...LEGS],
  done: ["....JJJAAJJJ.JS.", "...JJJJAAJJJJJ..", "...JJJJJJJJJ....", "...SJJJJJJJJ....", "....JJJJJJJJ....", ...LEGS],
};

const PALETTES = {
  ace: { K: "#141414", S: "#e9c39b", A: "#e5161d", J: "#2c2c31", L: "#111111" },
  brute: { J: "#6b6f78", M: "#ffd21f", K: "#141414", S: "#c68c5a", A: "#e5161d", L: "#1b1b1f" },
  wren: { H: "#f4f1ea", M: "#ffd21f", S: "#f1d0b0", J: "#e8e4da", A: "#e5161d", L: "#141414" },
  bolt: { J: "#ffd21f", M: "#1c1c1c", A: "#e5161d", K: "#6b6f78", S: "#ffd21f", L: "#6b6f78" },
};

function svg(rows, palette, extra = "") {
  const rects = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const fill = palette[ch];
    if (fill) rects.push(`<rect x="${x * CELL}" y="${y * CELL}" width="${CELL}" height="${CELL}" fill="${fill}"/>`);
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${rects.join("")}${extra}</svg>\n`;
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

for (const [thief, head] of Object.entries(HEADS)) {
  await mkdir(join(OUT, thief), { recursive: true });
  for (const [status, body] of Object.entries(BODIES)) {
    await writeFile(join(OUT, thief, `${status}.svg`), svg([...head, ...body], PALETTES[thief]));
  }
}
await writeFile(join(OUT, "desk.svg"), DESK);
await writeFile(join(OUT, "free-desk.svg"), FREE_DESK);
await writeFile(join(OUT, "calling-card.svg"), CARD);
console.log(`sprites written to ${OUT}`);
