// Pure label logic for the status bar chips.

const ORDER = ["blocked", "pending", "done", "working", "idle"];

/**
 * Agents blocked on a question rather than a permission become "pending": Claude Code's hooks
 * (~/.claude/hooks/herdr-ask.sh) label the terminal claude.ask=1 while AskUserQuestion is up.
 */
export function withPending(agents, terminals) {
  const asking = new Set(terminals.filter((k) => k.labels?.["claude.ask"]).map((k) => k.address));
  return agents.map((a) => (a.status === "blocked" && asking.has(a.address) ? { ...a, status: "pending" } : a));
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
