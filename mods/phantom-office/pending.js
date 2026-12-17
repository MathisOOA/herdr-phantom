// Agents blocked on a question rather than a permission count as "pending" on the heist board:
// Claude Code's hooks (~/.claude/hooks/herdr-ask.sh) label the terminal claude.ask=1 while
// AskUserQuestion is up. The same rule as phantom-status's lib/chips.js (mods can't share files).

export function withPending(agents, terminals) {
  const asking = new Set(terminals.filter((k) => k.labels?.["claude.ask"]).map((k) => k.address));
  return agents.map((a) => (a.status === "blocked" && asking.has(a.address) ? { ...a, status: "pending" } : a));
}

// What the heist board shows, as a string: it changes when any agent's board status does.
export function boardKey(agents, terminals) {
  return withPending(agents, terminals).map((a) => `${a.address}=${a.status}`).sort().join(",");
}
