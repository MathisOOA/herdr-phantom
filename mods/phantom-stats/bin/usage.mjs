#!/usr/bin/env node
// Aggregates Claude Code usage from ~/.claude/projects/*/*.jsonl, incrementally.
// Usage: node usage.mjs [--cwd <dir>]   → prints JSON {summary, current}
import { readdir, stat, open, readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseLine, readIncrement, planRead, encodeProjectDir, aggregate, acceptCache, lastContext } from "../lib/usage.js";

const here = dirname(fileURLToPath(import.meta.url));
const PROJECTS = join(homedir(), ".claude", "projects");
const CACHE_DIR = join(homedir(), ".config", "herdr-app", "data", "phantom-stats");
const CACHE = join(CACHE_DIR, "cache.json");
const KEEP_MS = 35 * 24 * 3600e3;
const TAIL_BYTES = 512 * 1024;

const prices = JSON.parse(await readFile(join(here, "prices.json"), "utf8"));
delete prices._note;

async function loadCache() {
  try { return acceptCache(JSON.parse(await readFile(CACHE, "utf8"))); } catch { return acceptCache(null); }
}

async function readFrom(path, from) {
  const fh = await open(path, "r");
  try {
    const { size } = await fh.stat();
    const buf = Buffer.alloc(size - from);
    await fh.read(buf, 0, buf.length, from);
    return buf.toString("utf8");
  } finally { await fh.close(); }
}

async function listLogs() {
  const out = [];
  let dirs = [];
  try { dirs = await readdir(PROJECTS); } catch { return out; }
  for (const d of dirs) {
    let files = [];
    try { files = await readdir(join(PROJECTS, d)); } catch { continue; }
    for (const f of files) if (f.endsWith(".jsonl")) out.push(join(PROJECTS, d, f));
  }
  return out;
}

async function update(cache, now) {
  const seen = new Set();
  for (const path of await listLogs()) {
    seen.add(path);
    const { size } = await stat(path);
    const prev = cache.files[path] ?? { offset: 0, size: 0 };
    const plan = planRead({ offset: prev.offset, size });
    if (plan.reset) cache.records = cache.records.filter((r) => r.file !== path);
    if (plan.from === size) { cache.files[path] = { offset: plan.from, size }; continue; }
    // Offsets are byte offsets; decode the tail as UTF-8 and only keep complete lines.
    const text = await readFrom(path, plan.from);
    const { lines, nextOffset } = readIncrement(text, 0);
    const consumedBytes = Buffer.byteLength(text.slice(0, nextOffset), "utf8");
    for (const line of lines) {
      const r = parseLine(line);
      if (r && now - r.ts <= KEEP_MS) cache.records.push({ ...r, file: path });
    }
    cache.files[path] = { offset: plan.from + consumedBytes, size };
  }
  for (const path of Object.keys(cache.files)) if (!seen.has(path)) delete cache.files[path];
  cache.records = cache.records.filter((r) => now - r.ts <= KEEP_MS);
}

async function currentSession(cwd) {
  if (!cwd) return null;
  const dir = join(PROJECTS, encodeProjectDir(cwd));
  let files;
  try { files = (await readdir(dir)).filter((f) => f.endsWith(".jsonl")); } catch { return null; }
  let newest = null;
  for (const f of files) {
    const { mtimeMs } = await stat(join(dir, f));
    if (!newest || mtimeMs > newest.mtimeMs) newest = { file: join(dir, f), mtimeMs };
  }
  if (!newest) return null;
  const { size } = await stat(newest.file);
  const from = Math.max(0, size - TAIL_BYTES); // logs can reach hundreds of MB
  const last = lastContext(await readFrom(newest.file, from), from > 0);
  if (!last) return null;
  return { ...last, contextWindow: prices[last.model]?.context ?? 200000, file: newest.file };
}

const args = process.argv.slice(2);
const cwdIdx = args.indexOf("--cwd");
const cwd = cwdIdx >= 0 ? args[cwdIdx + 1] : null;
const now = Date.now();
const cache = await loadCache();
await update(cache, now);
await mkdir(CACHE_DIR, { recursive: true });
const tmp = `${CACHE}.${process.pid}.tmp`;
await writeFile(tmp, JSON.stringify(cache));
await rename(tmp, CACHE); // atomic: a concurrent run never reads a half-written cache
const summary = aggregate(cache.records, now, prices);
process.stdout.write(JSON.stringify({ summary, current: await currentSession(cwd) }));
