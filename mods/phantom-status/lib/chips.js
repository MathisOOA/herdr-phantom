// Pure label logic for the status bar chips.

const ORDER = ["blocked", "pending", "done", "working", "idle"];

/**
 * An agent asking a question becomes "pending", whatever herdr says it is doing: Claude Code's hooks
 * (~/.claude/hooks/herdr-ask.sh) label the terminal claude.ask=1 while AskUserQuestion is up. The
 * label alone decides: herdr may still show it working, or idle, when the question comes up;
 * the hooks clear it on the answer, the next prompt and a turn's end that asks nothing.
 */
export function withPending(agents, terminals) {
  const asking = new Set(terminals.filter((k) => k.labels?.["claude.ask"]).map((k) => k.address));
  return agents.map((a) => (asking.has(a.address) ? { ...a, status: "pending" } : a));
}

export function agentCountLabel(agents) {
  if (agents.length === 0) return "no agents";
  const n = {};
  for (const a of agents) n[a.status] = (n[a.status] ?? 0) + 1;
  return ORDER.filter((s) => n[s]).map((s) => `${n[s]} ${s}`).join(" · ");
}

export function ctxLabel(current) {
  if (!current || !current.contextWindow) return { text: "—", ratio: null };
  const ratio = Math.round((current.contextTokens / current.contextWindow) * 100) / 100;
  return { text: `${Math.round(ratio * 100)}%`, ratio };
}

/** Spend against an optional budget, 0..1; null when no budget is set. */
export function budgetMeter(spent, budget) {
  if (!budget) return null;
  return Math.min(1, spent / budget);
}

export function elapsed(startedAt, now) {
  const minutes = Math.floor((now - startedAt) / 60e3);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function money(n) {
  if (n < 10) return `$${n.toFixed(2)}`;
  return `$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/**
 * Wraps an async task so only one run is in flight. Calls that arrive meanwhile collapse
 * into a single rerun with the latest argument once the current run ends.
 */
export function singleFlight(task) {
  let running = null;
  let pending = null;
  const run = async (arg) => {
    if (running) { pending = { arg }; return running; }
    running = (async () => {
      try { await task(arg); } finally { running = null; }
      if (pending) { const next = pending.arg; pending = null; await run(next); }
    })();
    return running;
  };
  return run;
}

/**
 * The plan's usage from the file Claude Code's status line writes
 * ({ rate_limits: { five_hour|seven_day: { used_percentage, resets_at } } }), at `nowSec` (Unix seconds):
 * the fuller of the two windows, named "5H" or "7D". A window past its reset counts as empty;
 * no file or no window reads as "—".
 */
export function planUsage(json, nowSec) {
  let limits;
  try { limits = JSON.parse(json ?? "null")?.rate_limits; } catch { limits = null; }
  let best = { text: "—", ratio: null, window: null };
  for (const [key, window] of [["five_hour", "5H"], ["seven_day", "7D"]]) {
    const w = limits?.[key];
    if (!w || typeof w.used_percentage !== "number") continue;
    const pct = w.resets_at && w.resets_at <= nowSec ? 0 : Math.max(0, Math.min(100, w.used_percentage));
    if (best.ratio === null || pct / 100 > best.ratio) best = { text: `${Math.round(pct)}%`, ratio: pct / 100, window };
  }
  return best;
}

const SOUND = { blocked: "permission", pending: "question" };

/**
 * The attention sounds to play: agents that just started needing the person, by why. `prev`
 * maps address -> status as last seen (null on the first look, which plays nothing).
 */
export function alertsFor(prev, next) {
  if (!prev) return [];
  return next.filter((a) => SOUND[a.status] && prev[a.address] !== a.status).map((a) => ({ address: a.address, sound: SOUND[a.status] }));
}
