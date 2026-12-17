// Pure logic for the objectives board: dot colours and "task stolen" detection.

const DAY = 86400000;
const HIGH = new Set(["high", "haute", "urgent"]);
const day = (s) => Date.parse(`${s}T00:00:00Z`);

/** "red" overdue or high priority; "grey" no date, far away or "other"; else "white". */
export function dotTone(target, today) {
  if ((target.due && target.due < today) || HIGH.has(String(target.priority ?? "").toLowerCase())) return "red";
  if (target.bucket === "other" || !target.due) return "grey";
  if (day(target.due) - day(today) > 7 * DAY && target.bucket !== "in_progress") return "grey";
  return "white";
}

const ORDER = { red: 0, white: 1, grey: 2 };

export function plateDots(targets, today, max = 8) {
  const tones = targets.map((t) => dotTone(t, today)).sort((a, b) => ORDER[a] - ORDER[b]);
  return { tones: tones.slice(0, max), total: targets.length };
}

/** Targets that were in the previous successful list and are gone from the new one. */
export function stolen(prev, next) {
  if (!prev) return [];
  const ids = new Set(next.map((t) => t.id));
  return prev.filter((t) => !ids.has(t.id)).map((t) => ({ id: t.id, title: t.title }));
}

/** A list is trustworthy only if non-empty and under the fetch cap. */
export function complete(list, cap = 50) {
  return Array.isArray(list) && list.length > 0 && list.length < cap;
}
