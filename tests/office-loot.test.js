import { test } from "node:test";
import assert from "node:assert/strict";
import { addLoot, lootToday, lootPile, MAX_PILE } from "../mods/phantom-office/lib/loot.js";

test("addLoot", () => {
  const cases = [
    { name: "first job of the day", loot: null, day: "2026-12-17", n: 1, expected: { day: "2026-12-17", count: 1 } },
    { name: "another job the same day", loot: { day: "2026-12-17", count: 4 }, day: "2026-12-17", n: 2, expected: { day: "2026-12-17", count: 6 } },
    { name: "a new day starts again", loot: { day: "2026-12-16", count: 9 }, day: "2026-12-17", n: 1, expected: { day: "2026-12-17", count: 1 } },
  ];
  for (const c of cases) assert.deepEqual(addLoot(c.loot, c.day, c.n), c.expected, c.name);
});

test("lootToday", () => {
  const cases = [
    { name: "nothing saved", loot: null, day: "2026-12-17", expected: 0 },
    { name: "today's haul", loot: { day: "2026-12-17", count: 3 }, day: "2026-12-17", expected: 3 },
    { name: "yesterday's haul is gone", loot: { day: "2026-12-16", count: 3 }, day: "2026-12-17", expected: 0 },
  ];
  for (const c of cases) assert.equal(lootToday(c.loot, c.day), c.expected, c.name);
});

test("lootPile", () => {
  const cases = [
    { name: "nothing", count: 0, expected: { items: 0, extra: 0 } },
    { name: "a few", count: 3, expected: { items: 3, extra: 0 } },
    { name: "a full pile", count: MAX_PILE, expected: { items: MAX_PILE, extra: 0 } },
    { name: "more than fits", count: MAX_PILE + 5, expected: { items: MAX_PILE, extra: 5 } },
  ];
  for (const c of cases) {
    const pile = lootPile(c.count);
    assert.deepEqual({ items: pile.items.length, extra: pile.extra }, c.expected, c.name);
  }
  const kinds = new Set(lootPile(MAX_PILE).items.map((it) => it.kind));
  assert.ok(kinds.size > 1, "the pile mixes bags, coins, gold and gems");
  const pile = lootPile(MAX_PILE).items;
  for (const it of pile.slice(1)) assert.ok(it.row >= 0 && it.col >= 0, "every item has a place");
});
