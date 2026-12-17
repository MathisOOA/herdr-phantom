// Pure layout of "cut-out letter" titles: each letter gets its own paper scrap.
// Deterministic per string so titles never flicker between renders.

const BGS = ["ink", "paper", "red"];

function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {string} text
 * @returns {Array<{ch: string, bg: "ink"|"paper"|"red"|null, size: number, dy: number}>}
 */
export function cutoutStyle(text) {
  const rand = mulberry32(fnv1a(text));
  let prev = null;
  return [...text].map((ch) => {
    if (ch.trim() === "") return { ch, bg: null, size: 1, dy: 0 };
    const choices = BGS.filter((b) => b !== prev);
    const bg = choices[Math.floor(rand() * choices.length)];
    prev = bg;
    const size = Math.round((0.85 + rand() * 0.3) * 100) / 100;
    const dy = Math.round(rand() * 6 - 3);
    return { ch, bg, size, dy };
  });
}
