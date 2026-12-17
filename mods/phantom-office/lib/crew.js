// Pure crew logic for the office strip. The crew is original: Ace, Brute, Wren and Bolt.

export const CREW = ["ace", "brute", "wren", "bolt"];
const STATUSES = ["idle", "working", "blocked", "done"];

/** Keep each live agent's thief; give new agents the least-used thief (ties in CREW order). */
export function assignThieves(addresses, saved) {
  const out = {};
  for (const a of addresses) if (saved[a] && CREW.includes(saved[a])) out[a] = saved[a];
  for (const a of addresses) {
    if (out[a]) continue;
    const used = Object.fromEntries(CREW.map((c) => [c, 0]));
    for (const c of Object.values(out)) used[c] += 1;
    out[a] = CREW.reduce((best, c) => (used[c] < used[best] ? c : best), CREW[0]);
  }
  return out;
}

export function spritePath(thief, status, exists) {
  const s = STATUSES.includes(status) ? status : "idle";
  const base = `mods/phantom-office/sprites/${thief}/${s}`;
  return exists(`${base}.png`) ? `${base}.png` : `${base}.svg`;
}

export function deskSlots(n) {
  return Math.max(4, n);
}

export function tally(agents) {
  const t = { working: 0, blocked: 0, done: 0, idle: 0 };
  for (const a of agents) if (a.status in t) t[a.status] += 1;
  return t;
}
