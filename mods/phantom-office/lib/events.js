// Pure logic for the calling cards, All-Out Attack and sound throttling.

export const CARD_MS = 2200;
export const ALLOUT_MS = 3000;
export const SOUND_GAP_MS = 2000;
export const MAX_CARDS = 3;

/** Cards for agents that just turned done or blocked. `prev`/`next`: { [address]: { status, name, title } }. */
export function cardsFor(prev, next, started) {
  if (!started) return [];
  const cards = [];
  for (const [address, now] of Object.entries(next)) {
    const was = prev[address];
    if (!was || was.status === now.status) continue;
    if (now.status === "done" || now.status === "blocked") {
      cards.push({ kind: now.status, address, name: now.name, title: now.title });
    }
  }
  return cards;
}

/** Fires once per round, when the last agent finishes (two or more agents). */
export function allOut(prev, next, armed, started) {
  const list = Object.values(next);
  const notDone = list.some((s) => s.status !== "done");
  if (notDone) return { fire: false, armed: true };
  const newlyDone = Object.keys(next).some((k) => prev[k] && prev[k].status !== "done");
  const fire = Boolean(started && armed && list.length >= 2 && newlyDone);
  return { fire, armed: fire ? false : armed };
}

/** One sound at most per SOUND_GAP_MS; "blocked" wins over "done". */
export function soundFor(cards, lastAt, now) {
  if (!cards.length || now - lastAt < SOUND_GAP_MS) return { sound: null, lastAt };
  const sound = cards.some((c) => c.kind === "blocked") ? "blocked" : "done";
  return { sound, lastAt: now };
}

export function trimCards(cards) {
  return cards.slice(-MAX_CARDS);
}
