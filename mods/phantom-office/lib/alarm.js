// Who sets the fire alarm off: an agent asking you a question, straight away; one stuck on a
// permission prompt, once it has waited ALARM_AFTER (until then it only gets the beacon).

export const ALARM_AFTER = 5 * 60 * 1000;

// `agents`: [{ address, status }]; `asking`: the addresses waiting on an answer;
// `blockedSince`: { address: ms }. Askers first, then the longest-stuck prompts.
export function alarmedOf(agents, asking, blockedSince, now) {
  const askers = agents.filter((a) => asking.has(a.address));
  const stuck = agents
    .filter((a) => a.status === "blocked" && !asking.has(a.address) && now - (blockedSince[a.address] ?? now) > ALARM_AFTER)
    .sort((a, b) => blockedSince[a.address] - blockedSince[b.address]);
  return [...askers, ...stuck];
}
