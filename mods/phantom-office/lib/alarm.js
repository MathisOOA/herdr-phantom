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

// What the calling card on the wall flashes, in turn with YOUR BUGS ARE OURS: "?" while
// someone asks you a question (pending, NEED INTEL), else "!" while someone is cornered on a
// permission (blocked), else nothing. A question comes first.
export function cardSignal(agents) {
  if (agents.some((a) => a.status === "pending")) return "?";
  if (agents.some((a) => a.status === "blocked")) return "!";
  return null;
}

// Where the one beacon hangs while anyone is in trouble: over the agent selected on the left
// (herdr's focused terminal), whoever it is, so clicking another agent moves it; when none of
// the office's agents is selected, over the first in trouble. null: nobody in trouble.
export function beaconFor(here, trouble, focused) {
  if (!trouble.length) return null;
  return here.some((a) => a.address === focused) ? focused : trouble[0].address;
}
