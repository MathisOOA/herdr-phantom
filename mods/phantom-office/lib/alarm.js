// Who cries HELP!!: an agent asking you a question, straight away; one stuck on a permission
// prompt, once it has waited ALARM_AFTER. (Every agent in trouble gets a beacon at once: troubleOf.)

export const ALARM_AFTER = 5 * 60 * 1000;

// `agents`: [{ address, status }]; `asking`: the addresses waiting on an answer;
// `blockedSince`: { address: ms }. The longest-stuck prompts first (cornered comes before a
// question), then the askers.
export function alarmedOf(agents, asking, blockedSince, now) {
  const askers = agents.filter((a) => asking.has(a.address));
  const stuck = agents
    .filter((a) => a.status === "blocked" && !asking.has(a.address) && now - (blockedSince[a.address] ?? now) > ALARM_AFTER)
    .sort((a, b) => blockedSince[a.address] - blockedSince[b.address]);
  return [...stuck, ...askers];
}

// What the calling card on the wall flashes, in turn with YOUR BUGS ARE OURS: "?" while
// someone is cornered on a permission (blocked), else "?" while someone asks you a question
// (pending, NEED INTEL), else nothing. Cornered comes first.
export function cardSignal(agents) {
  if (agents.some((a) => a.status === "blocked")) return "!";
  if (agents.some((a) => a.status === "pending")) return "?";
  return null;
}

// Everyone in trouble, each with a beacon over them: the cornered (blocked on a permission)
// before the askers, each once.
export function troubleOf(cornered, asking) {
  const seen = new Set(cornered.map((a) => a.address));
  return [...cornered, ...asking.filter((a) => !seen.has(a.address))];
}
