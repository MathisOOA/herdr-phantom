import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionTree, cleanTitle } from "../mods/phantom-sessions/lib/tree.js";

const space = (id, name, tabs, extra = {}) => ({ id, name, active: false, tabs, ...extra });
const tab = (id, name, named = true) => ({ id, name, named });
const agent = (address, sp, tb, status, extra = {}) => ({ address, pane: `p-${address}`, space: sp, tab: tb, tab_name: "1", status, title: "", focused: false, ...extra });
const term = (address, extra = {}) => ({ address, state: "live", labels: {}, status: "idle", parent: null, ...extra });

test("each space is a folder, with its agents as sessions under it", () => {
  const fixture = {
    spaces: [space("s1", "mindcomb", [tab("a", "P6-08 crisis"), tab("b", "P10-06 pilot")]), space("s2", "cinars-plus", [])],
    agents: [agent("t1", "s1", "a", "working"), agent("t2", "s1", "b", "done")],
    terminals: [term("t1"), term("t2")],
    expected: [
      { id: "s1", name: "mindcomb", sessions: [["t1", "P6-08 crisis", "working", false], ["t2", "P10-06 pilot", "done", true]] },
      { id: "s2", name: "cinars-plus", sessions: [] },
    ],
  };
  const got = sessionTree(fixture);
  assert.deepEqual(got.map((s) => ({ id: s.id, name: s.name, sessions: s.sessions.map((x) => [x.address, x.title, x.status, x.unread]) })), fixture.expected);
});

test("a session asking a question is pending, whatever herdr says", () => {
  const fixture = {
    spaces: [space("s1", "x", [tab("a", "ask")])],
    agents: [agent("t1", "s1", "a", "working")],
    terminals: [term("t1", { labels: { "claude.ask": "1" } })],
    expected: "pending",
  };
  assert.equal(sessionTree(fixture)[0].sessions[0].status, fixture.expected);
});

test("helpers nest under the agent that started them, never twice", () => {
  const fixture = {
    spaces: [space("s1", "x", [tab("a", "lead")])],
    agents: [agent("t1", "s1", "a", "working"), agent("t3", "s1", "a", "blocked")],
    terminals: [term("t1"), term("t2", { parent: "t1", status: "working", name: "explore" }), term("t3", { parent: "t1" }),
      term("t4", { parent: "t2", status: "error", name: "grep" }), term("t5", { parent: "t1", state: "exited" })],
    expected: { top: ["t1"], kids: ["t2", "t3"], grandkids: ["t4"], grandkidStatus: "blocked", keptStatus: "blocked" },
  };
  const [s] = sessionTree(fixture);
  assert.deepEqual(s.sessions.map((x) => x.address), fixture.expected.top);
  const lead = s.sessions[0];
  assert.deepEqual(lead.kids.map((k) => k.address), fixture.expected.kids);
  assert.deepEqual(lead.kids[0].kids.map((k) => k.address), fixture.expected.grandkids);
  assert.equal(lead.kids[0].kids[0].status, fixture.expected.grandkidStatus);
  assert.equal(lead.kids[1].status, fixture.expected.keptStatus);
});

test("a helper without a pane is never done: its parent's done is the news", () => {
  const fixture = {
    spaces: [space("s1", "x", [tab("a", "lead")])],
    agents: [agent("t1", "s1", "a", "working")],
    terminals: [term("t1"), term("t2", { parent: "t1", status: "done" })],
    expected: "idle",
  };
  assert.equal(sessionTree(fixture)[0].sessions[0].kids[0].status, fixture.expected);
});

test("a session's title: the tab's name, else what the agent set", () => {
  const cases = [
    { name: "a named tab", tab: tab("a", "fix login"), title: "✳ Claude Code", expected: "fix login" },
    { name: "an unnamed tab takes the agent's title", tab: tab("a", "2", false), title: "⠋ Refactor auth", expected: "Refactor auth" },
    { name: "nothing telling: the tab's place", tab: tab("a", "2", false), title: "", expected: "2" },
  ];
  for (const c of cases) {
    const got = sessionTree({ spaces: [space("s1", "x", [c.tab])], agents: [agent("t1", "s1", "a", "idle", { title: c.title })], terminals: [term("t1")] });
    assert.equal(got[0].sessions[0].title, c.expected, c.name);
  }
});

test("cleanTitle drops a leading status glyph or spinner", () => {
  const cases = [{ input: "✳ Claude Code", expected: "Claude Code" }, { input: "⠋ - Thinking", expected: "Thinking" }, { input: "[web] login", expected: "[web] login" }];
  for (const c of cases) assert.equal(cleanTitle(c.input), c.expected, c.input);
});
