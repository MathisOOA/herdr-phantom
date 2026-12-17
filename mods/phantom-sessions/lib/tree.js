// The sessions panel's tree, like Claude Desktop's sidebar: each space is a folder, its agents
// are the sessions in it, and the helpers an agent started (hc run) nest under it.

// Drops what an agent puts before its title: a status glyph or spinner and the separator after
// it ("✳ Claude Code", "⠋ - Thinking"). Stops at a letter, a digit or an opening bracket.
export function cleanTitle(s) {
  return (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").trim();
}

// A helper without a pane isn't in agents(): its raw word, an error counting as blocked. It is
// never done: it reports to its parent, and the parent's done is the news.
function rawStatus(word) {
  if (word === "error") return "blocked";
  if (word === "done") return "idle";
  return word ?? "idle";
}

// `spaces`, `agents`, `terminals`: herdr's live data. Returns
// [{ id, name, active, sessions: [{ address, pane, title, status, unread, focused, kids }] }],
// where a status is "working" | "blocked" | "pending" (asking you a question) | "done" | "idle",
// `unread` says it finished while you weren't looking, and kids are
// [{ address, pane, title, status, kids }] (pane: null when it has none).
export function sessionTree({ spaces, agents, terminals }) {
  const live = terminals.filter((t) => t.state === "live" || t.state == null);
  const byAddress = new Map(live.map((t) => [t.address, t]));
  const listed = new Map(agents.map((a) => [a.address, a]));
  const asking = (address) => Boolean(byAddress.get(address)?.labels?.["claude.ask"]);
  const statusOf = (address) => {
    if (asking(address)) return "pending";
    const a = listed.get(address);
    return a ? a.status : rawStatus(byAddress.get(address)?.status);
  };

  const kidsOf = (address, seen) => live
    .filter((t) => t.parent === address && !seen.has(t.address))
    .map((t) => {
      seen.add(t.address);
      const a = listed.get(t.address);
      return { address: t.address, pane: a?.pane ?? null, title: cleanTitle(a?.title) || t.name || t.address, status: statusOf(t.address), kids: kidsOf(t.address, seen) };
    });

  // An agent started by another live terminal shows under it, not as a session of its own.
  const isHelper = (a) => {
    const parent = byAddress.get(a.address)?.parent;
    return parent != null && byAddress.has(parent);
  };

  return spaces.map((sp) => {
    const tabs = new Map((sp.tabs ?? []).map((t) => [t.id, t]));
    const sessions = agents.filter((a) => a.space === sp.id && !isHelper(a)).map((a) => {
      const t = tabs.get(a.tab);
      const own = cleanTitle(a.title);
      const telling = own && own !== a.program?.name && own !== "Claude Code";
      const title = t?.named || !telling ? (t?.name ?? a.tab_name) : own;
      const status = statusOf(a.address);
      return { address: a.address, pane: a.pane, title, status, unread: status === "done", focused: Boolean(a.focused), kids: kidsOf(a.address, new Set([a.address])) };
    });
    return { id: sp.id, name: sp.name, active: Boolean(sp.active), sessions };
  });
}
