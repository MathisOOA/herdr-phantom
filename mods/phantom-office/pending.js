// An agent asking a question counts as "pending" (NEED INTEL) on the heist board, whatever
// herdr says it is doing: Claude Code's hooks (~/.claude/hooks/herdr-ask.sh) label the terminal
// claude.ask=1 while AskUserQuestion is up, and the label alone decides (herdr may still show
// it working, or idle, when the question comes up). The hooks clear it on the answer, the next
// prompt and a turn's end that asks nothing; a turn ending on a question keeps it. The same rule as phantom-status's lib/chips.js (mods can't share files).

export function withPending(agents, terminals) {
  const asking = new Set(terminals.filter((k) => k.labels?.["claude.ask"]).map((k) => k.address));
  return agents.map((a) => (asking.has(a.address) ? { ...a, status: "pending" } : a));
}

// What the heist board shows, as a string: it changes when any agent's board status does.
export function boardKey(agents, terminals) {
  return withPending(agents, terminals).map((a) => `${a.address}=${a.status}`).sort().join(",");
}
