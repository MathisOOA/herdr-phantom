// An agent waiting on your answer is Pending in the Agents list, whatever herdr says it is doing.
// Claude Code's hooks (hooks/herdr-ask.sh) label its terminal claude.ask=1 while AskUserQuestion
// is up (herdr: blocked) and after a turn that ends on a question (herdr: done, then idle).
// The same rule as phantom-office's pending.js (mods can't share files).
export function withAsking(agents, terminals) {
  const asking = new Set(terminals.filter((k) => k.labels?.["claude.ask"]).map((k) => k.address));
  return agents.map((a) => (asking.has(a.address) ? { ...a, status: "pending" } : a));
}
