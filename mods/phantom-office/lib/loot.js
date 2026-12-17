// The day's haul: one piece of loot per job done, piled on the heist table, gone at midnight.

export const MAX_PILE = 9;
const KINDS = ["bag", "coins", "gold", "bag", "gem", "coins", "gold", "bag", "coins"];

/** The haul after `n` more jobs on `day` (YYYY-MM-DD). A new day starts from nothing. */
export function addLoot(loot, day, n) {
  const count = (loot && loot.day === day ? loot.count : 0) + n;
  return { day, count };
}

/** How many jobs were done on `day`. */
export function lootToday(loot, day) {
  return loot && loot.day === day ? loot.count : 0;
}

/** The pile to draw: up to MAX_PILE items in a pyramid (row 0 at the bottom), and how many more. */
export function lootPile(count) {
  const items = [];
  const rows = [4, 3, 2];
  for (let k = 0, row = 0, col = 0; k < Math.min(count, MAX_PILE); k++) {
    items.push({ kind: KINDS[k], row, col });
    if (++col >= rows[row]) { row++; col = 0; }
  }
  return { items, extra: Math.max(0, count - MAX_PILE) };
}
