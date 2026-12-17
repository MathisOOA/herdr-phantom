process.env.TZ = "America/Toronto";
import { test } from "node:test";
import assert from "node:assert/strict";
const { parseLine, costOf, readIncrement, planRead, encodeProjectDir, aggregate } = await import("../mods/phantom-stats/lib/usage.js");

const ASSISTANT = JSON.stringify({
  type: "assistant", timestamp: "2026-12-17T14:36:45.739Z", sessionId: "s1", cwd: "/Users/a",
  message: { model: "claude-opus-5-5", content: [{ type: "tool_use" }, { type: "text" }, { type: "tool_use" }],
    usage: { input_tokens: 2, cache_creation_input_tokens: 18650, cache_read_input_tokens: 18840, output_tokens: 515 } },
});
const USER_PROMPT = JSON.stringify({ type: "user", timestamp: "2026-12-17T14:30:00Z", sessionId: "s1", cwd: "/Users/a", message: { role: "user", content: "hello" } });
const USER_TOOL_RESULT = JSON.stringify({ type: "user", timestamp: "2026-12-17T14:31:00Z", sessionId: "s1", cwd: "/Users/a", message: { role: "user", content: [{ type: "tool_result" }] } });

test("parseLine reads usage from an assistant line", () => {
  const r = parseLine(ASSISTANT);
  assert.equal(r.model, "claude-opus-5-5");
  assert.equal(r.input, 2);
  assert.equal(r.cacheWrite, 18650);
  assert.equal(r.cacheRead, 18840);
  assert.equal(r.output, 515);
  assert.equal(r.toolUses, 2);
  assert.equal(r.sessionId, "s1");
  assert.equal(r.isUserPrompt, false);
});

test("parseLine marks real user prompts, not tool results", () => {
  assert.equal(parseLine(USER_PROMPT).isUserPrompt, true);
  assert.equal(parseLine(USER_TOOL_RESULT), null);
});

test("parseLine ignores junk", () => {
  assert.equal(parseLine("not json"), null);
  assert.equal(parseLine(JSON.stringify({ type: "summary" })), null);
});

test("day is the local date, not UTC", () => {
  const late = JSON.stringify({ ...JSON.parse(ASSISTANT), timestamp: "2026-12-17T04:30:00Z" });
  assert.equal(parseLine(late).day, "2026-12-16");
});

test("readIncrement returns only complete lines", () => {
  assert.deepEqual(readIncrement("a\nb\nc", 0), { lines: ["a", "b"], nextOffset: 4 });
  assert.deepEqual(readIncrement("a\nb\nc\n", 2), { lines: ["b", "c"], nextOffset: 6 });
});

test("planRead restarts a file that shrank", () => {
  assert.deepEqual(planRead({ offset: 500, size: 100 }), { from: 0, reset: true });
  assert.deepEqual(planRead({ offset: 50, size: 100 }), { from: 50, reset: false });
});

test("encodeProjectDir matches Claude Code folder names", () => {
  assert.equal(encodeProjectDir("/Users/mathisada/.config/herdr-app"), "-Users-mathisada--config-herdr-app");
  assert.equal(encodeProjectDir("/Users/mathisada"), "-Users-mathisada");
});

const PRICES = { m: { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 } };
const rec = (ts, extra = {}) => ({ ts, day: "2026-12-17", model: "m", sessionId: "s1", cwd: "/p", input: 0, output: 0, cacheRead: 0, cacheWrite: 0, toolUses: 0, isUserPrompt: false, ...extra });

test("costOf uses per-million prices", () => {
  const unknown = new Set();
  assert.equal(costOf(rec(0, { input: 1e6, output: 1e6 }), PRICES, unknown), 18);
  assert.equal(costOf(rec(0, { model: "mystery", input: 1e6 }), PRICES, unknown), 0);
  assert.deepEqual([...unknown], ["mystery"]);
});

test("rolling 5h and 7d windows", () => {
  const now = Date.parse("2026-12-17T20:00:00Z");
  const H = 3600e3;
  const recs = [rec(now - 1 * H, { input: 1e6 }), rec(now - 6 * H, { input: 1e6 }), rec(now - 72 * H, { input: 1e6 })];
  const s = aggregate(recs, now, PRICES);
  assert.equal(s.last5h.cost, 3);
  assert.equal(s.last7d.cost, 9);
});

test("cache hit rate", () => {
  const now = Date.parse("2026-12-17T20:00:00Z");
  const s = aggregate([rec(now - 1000, { cacheRead: 98, input: 1, cacheWrite: 1 })], now, PRICES);
  assert.equal(s.last30d.cacheHitRate, 0.98);
});

test("last30d counts sessions, active days, tool calls per prompt and top days", () => {
  const now = Date.parse("2026-12-17T20:00:00Z");
  const recs = [
    rec(now - 1000, { sessionId: "a", day: "2026-12-17", isUserPrompt: true }),
    rec(now - 900, { sessionId: "a", day: "2026-12-17", toolUses: 3, output: 1e6 }),
    rec(now - 86400e3, { sessionId: "b", day: "2026-12-16", isUserPrompt: true }),
    rec(now - 86300e3, { sessionId: "b", day: "2026-12-16", toolUses: 1 }),
  ];
  const s = aggregate(recs, now, PRICES);
  assert.equal(s.last30d.sessions, 2);
  assert.equal(s.last30d.activeDays, 2);
  assert.equal(s.last30d.toolCallsPerPrompt, 2);
  assert.deepEqual(s.topDays[0], { day: "2026-12-17", cost: 15 });
});

test("Claude Code's <synthetic> messages cost nothing and are not flagged", () => {
  const unknown = new Set();
  assert.equal(costOf(rec(0, { model: "<synthetic>", input: 1e6 }), PRICES, unknown), 0);
  assert.deepEqual([...unknown], []);
});

// ---- final-review fixes ----
const { acceptCache, CACHE_VERSION, lastContext } = await import("../mods/phantom-stats/lib/usage.js");

const SPLIT_A = JSON.stringify({
  type: "assistant", timestamp: "2026-12-17T14:36:45.739Z", sessionId: "s1", cwd: "/Users/a", requestId: "req_1",
  message: { id: "msg_1", model: "claude-opus-5-5", content: [{ type: "tool_use" }],
    usage: { input_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 5 } },
});
const SPLIT_B = SPLIT_A.replace('[{"type":"tool_use"}]', '[{"type":"text"}]');

test("parseLine keys a record by message id and request id", () => {
  assert.equal(parseLine(SPLIT_A).msgKey, "msg_1|req_1");
  assert.equal(parseLine(USER_PROMPT).msgKey, null);
});

test("aggregate counts one message's usage once across its split lines", () => {
  const now = Date.parse("2026-12-17T20:00:00Z");
  const H = 3600e3;
  const a = rec(now - H, { input: 1e6, msgKey: "msg_1|req_1", toolUses: 1 });
  const b = rec(now - H, { input: 1e6, msgKey: "msg_1|req_1", toolUses: 0 });
  const c = rec(now - H, { input: 1e6, msgKey: "msg_2|req_2", toolUses: 1 });
  const s = aggregate([a, b, c], now, PRICES);
  assert.equal(s.last5h.cost, 2 * aggregate([a], now, PRICES).last5h.cost);
  assert.equal(s.days["2026-12-17"].messages, 2);
});

test("acceptCache drops a cache from an older version", () => {
  assert.deepEqual(acceptCache({ files: { a: {} }, records: [{}] }), { v: CACHE_VERSION, files: {}, records: [] });
  const ok = { v: CACHE_VERSION, files: { a: {} }, records: [] };
  assert.equal(acceptCache(ok), ok);
  assert.deepEqual(acceptCache(null), { v: CACHE_VERSION, files: {}, records: [] });
});

test("lastContext reads the newest model line from a log tail, skipping a cut first line", () => {
  const tail = SPLIT_A.slice(40) + "\n" + ASSISTANT + "\n" + USER_PROMPT + "\n";
  const r = lastContext(tail, true);
  assert.equal(r.model, "claude-opus-5-5");
  assert.equal(r.contextTokens, 2 + 18840 + 18650);
  assert.equal(lastContext(SPLIT_A.slice(40) + "\n", true), null);
});
