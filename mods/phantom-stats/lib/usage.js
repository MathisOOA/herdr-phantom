// Pure Claude Code log aggregation. No herdr imports: runs under plain Node.

const pad = (n) => String(n).padStart(2, "0");
const localDay = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** One JSONL line → a usage record, or null when it carries nothing we count. */
export function parseLine(line) {
  let d;
  try { d = JSON.parse(line); } catch { return null; }
  if (!d || typeof d !== "object" || !d.timestamp) return null;
  const ts = Date.parse(d.timestamp);
  if (Number.isNaN(ts)) return null;
  const m = d.message;
  // Claude Code writes one line per content block, each repeating the message's usage.
  const msgKey = m?.id ? `${m.id}|${d.requestId ?? ""}` : null;
  const base = { ts, day: localDay(ts), sessionId: d.sessionId ?? null, cwd: d.cwd ?? null, msgKey };
  if (d.type === "assistant" && m?.usage) {
    const u = m.usage;
    const content = Array.isArray(m.content) ? m.content : [];
    return {
      ...base,
      model: m.model ?? null,
      input: u.input_tokens ?? 0,
      output: u.output_tokens ?? 0,
      cacheRead: u.cache_read_input_tokens ?? 0,
      cacheWrite: u.cache_creation_input_tokens ?? 0,
      toolUses: content.filter((c) => c?.type === "tool_use").length,
      isUserPrompt: false,
    };
  }
  if (d.type === "user" && m) {
    const c = m.content;
    const isToolResult = Array.isArray(c) && c.some((x) => x?.type === "tool_result");
    if (isToolResult) return null;
    return { ...base, model: null, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, toolUses: 0, isUserPrompt: true };
  }
  return null;
}

/** USD for one record. Unknown models cost 0 and are noted in `unknown` (a Set). */
export function costOf(rec, prices, unknown = new Set()) {
  if (!rec.model || rec.model.startsWith("<")) return 0; // "<synthetic>" = Claude Code internal
  const p = prices[rec.model];
  if (!p) { unknown.add(rec.model); return 0; }
  return (rec.input * p.input + rec.output * p.output + rec.cacheRead * p.cacheRead + rec.cacheWrite * p.cacheWrite) / 1e6;
}

/** Complete, newline-terminated lines of `text` starting at `fromOffset` (character offsets). */
export function readIncrement(text, fromOffset) {
  const last = text.lastIndexOf("\n");
  if (last < fromOffset) return { lines: [], nextOffset: fromOffset };
  const lines = text.slice(fromOffset, last).split("\n").filter((l) => l.length > 0);
  return { lines, nextOffset: last + 1 };
}

/** Where to resume a file: from its stored offset, or from 0 when it shrank (rewritten). */
export function planRead({ offset, size }) {
  return offset > size ? { from: 0, reset: true } : { from: offset, reset: false };
}

/** Claude Code's project folder name for a working directory. */
export function encodeProjectDir(cwd) {
  return cwd.replace(/[^A-Za-z0-9-]/g, "-");
}

const H = 3600e3;
const round2 = (n) => Math.round(n * 100) / 100;

export function aggregate(records, now, prices) {
  const unknown = new Set();
  const days = {};
  const byModel = {};
  const byProject = {};
  const w5 = { cost: 0 };
  const w7 = { cost: 0 };
  const sessions30 = new Set();
  const days30 = new Set();
  let cost30 = 0, input = 0, cacheRead = 0, cacheWrite = 0, tools = 0, prompts = 0;

  const counted = new Set();
  for (const r of records) {
    const age = now - r.ts;
    if (age < 0 || age > 30 * 24 * H) continue;
    if (r.msgKey) {
      if (counted.has(r.msgKey)) { tools += r.toolUses; continue; } // same message, another block
      counted.add(r.msgKey);
    }
    const cost = costOf(r, prices, unknown);
    const day = (days[r.day] ??= { cost: 0, sessions: new Set(), messages: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
    day.cost += cost;
    if (r.sessionId) day.sessions.add(r.sessionId);
    day.messages += 1;
    day.input += r.input; day.output += r.output; day.cacheRead += r.cacheRead; day.cacheWrite += r.cacheWrite;
    if (r.model) {
      const m = (byModel[r.model] ??= { cost: 0, messages: 0 });
      m.cost += cost; m.messages += 1;
    }
    if (r.cwd) {
      const p = (byProject[r.cwd] ??= { cost: 0, sessions: new Set() });
      p.cost += cost;
      if (r.sessionId) p.sessions.add(r.sessionId);
    }
    if (age <= 5 * H) w5.cost += cost;
    if (age <= 7 * 24 * H) w7.cost += cost;
    cost30 += cost;
    if (r.sessionId) sessions30.add(r.sessionId);
    days30.add(r.day);
    input += r.input; cacheRead += r.cacheRead; cacheWrite += r.cacheWrite;
    tools += r.toolUses;
    if (r.isUserPrompt) prompts += 1;
  }

  const denom = cacheRead + input + cacheWrite;
  const topDays = Object.entries(days)
    .map(([day, d]) => ({ day, cost: round2(d.cost) }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 6);

  return {
    days: Object.fromEntries(Object.entries(days).map(([k, d]) => [k, { ...d, cost: round2(d.cost), sessions: d.sessions.size }])),
    byModel: Object.fromEntries(Object.entries(byModel).map(([k, m]) => [k, { ...m, cost: round2(m.cost) }])),
    byProject: Object.fromEntries(Object.entries(byProject).map(([k, p]) => [k, { cost: round2(p.cost), sessions: p.sessions.size }])),
    last5h: { cost: round2(w5.cost) },
    last7d: { cost: round2(w7.cost) },
    last30d: {
      cost: round2(cost30),
      sessions: sessions30.size,
      activeDays: days30.size,
      cacheHitRate: denom ? Math.round((cacheRead / denom) * 1000) / 1000 : 0,
      toolCallsPerPrompt: prompts ? Math.round((tools / prompts) * 10) / 10 : 0,
    },
    topDays,
    unknownModels: [...unknown],
  };
}

/** Bump when the record shape changes, so old caches are rebuilt. */
export const CACHE_VERSION = 2;

/** A parsed cache.json, or a fresh one when it is missing or from an older version. */
export function acceptCache(raw) {
  if (raw && raw.v === CACHE_VERSION && raw.files && Array.isArray(raw.records)) return raw;
  return { v: CACHE_VERSION, files: {}, records: [] };
}

/** The newest model reply in a log tail → {model, contextTokens}. A tail read from mid-file drops its cut first line. */
export function lastContext(text, startedMidFile) {
  const lines = text.split("\n");
  const first = startedMidFile ? 1 : 0;
  for (let i = lines.length - 1; i >= first; i--) {
    const r = parseLine(lines[i]);
    if (r && r.model) return { model: r.model, contextTokens: r.input + r.cacheRead + r.cacheWrite };
  }
  return null;
}
