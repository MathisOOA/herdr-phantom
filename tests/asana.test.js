import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeAsana, fetchAsana } from "../mods/phantom-tasks/sources/asana.js";
import { DEFAULT_BUCKET_MAP } from "../mods/phantom-tasks/lib/tasks.js";

const OPTS = { projectGid: "P3", bucketMap: DEFAULT_BUCKET_MAP, estimateField: "Estimate", priorityField: "Priority" };
const RAW_TWO_PROJECTS = {
  gid: "1", name: "ADP - Estimate", due_on: "2026-12-15", permalink_url: "https://app.asana.com/0/1/1",
  memberships: [
    { project: { gid: "X", name: "Other" }, section: { name: "Review" } },
    { project: { gid: "P3", name: "P3 - Le Lab" }, section: { name: "In progress" } },
  ],
  custom_fields: [
    { name: "Priority", type: "enum", enum_value: { name: "High" } },
    { name: "Estimate", type: "number", number_value: 8 },
  ],
};
const RAW_NO_P3 = { gid: "2", name: "Elsewhere", due_on: null, permalink_url: "u2", memberships: [{ project: { gid: "X" }, section: { name: "In progress" } }], custom_fields: [] };

test("normalizeAsana takes the bucket from the configured project's membership", () => {
  const t = normalizeAsana(RAW_TWO_PROJECTS, OPTS);
  assert.deepEqual(t, {
    id: "1", title: "ADP - Estimate", url: "https://app.asana.com/0/1/1", due: "2026-12-15",
    estimateMinutes: 480, priority: "high", bucket: "in_progress", source: "asana",
  });
});

test("normalizeAsana: no P3 membership → other, missing fields → null", () => {
  const t = normalizeAsana(RAW_NO_P3, OPTS);
  assert.equal(t.bucket, "other");
  assert.equal(t.priority, null);
  assert.equal(t.estimateMinutes, null);
});

test("normalizeAsana maps French priority names", () => {
  const raw = { ...RAW_NO_P3, custom_fields: [{ name: "Priority", type: "enum", enum_value: { name: "Haute" } }] };
  assert.equal(normalizeAsana(raw, OPTS).priority, "high");
  const low = { ...RAW_NO_P3, custom_fields: [{ name: "Priority", type: "enum", enum_value: { name: "Basse" } }] };
  assert.equal(normalizeAsana(low, OPTS).priority, "low");
});

const CONFIG = { source: "asana", token: "tok", workspace: "W1", project: "P3 - Le Lab" };
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

function fakeFetch(routes, calls = []) {
  return async (url, init) => {
    calls.push({ url, init });
    for (const [needle, res] of routes) if (url.includes(needle)) return typeof res === "function" ? res(url) : res;
    throw new Error("unexpected " + url);
  };
}

test("fetchAsana concatenates pages and lists sections", async () => {
  const calls = [];
  const f = fakeFetch([
    ["/workspaces/W1/projects", json(200, { data: [{ gid: "P3", name: "P3 - Le Lab" }], next_page: null })],
    ["/projects/P3/sections", json(200, { data: [{ name: "To do" }, { name: "In progress" }] })],
    ["/tasks?", (url) => url.includes("offset=pg2")
      ? json(200, { data: [RAW_NO_P3], next_page: null })
      : json(200, { data: [RAW_TWO_PROJECTS], next_page: { offset: "pg2" } })],
  ], calls);
  const r = await fetchAsana(CONFIG, f);
  assert.deepEqual(r.tasks.map((t) => t.id), ["1", "2"]);
  assert.deepEqual(r.sections, ["To do", "In progress"]);
  assert.equal(calls[0].init.headers.Authorization, "Bearer tok");
});

test("fetchAsana 401 → auth error", async () => {
  const r = await fetchAsana(CONFIG, fakeFetch([["/", json(401, {})]]));
  assert.equal(r.error, "auth");
});

test("fetchAsana 429 → offline", async () => {
  const r = await fetchAsana(CONFIG, fakeFetch([["/", json(429, {})]]));
  assert.equal(r.error, "offline");
});

test("fetchAsana network rejection → offline", async () => {
  const r = await fetchAsana(CONFIG, async () => { throw new TypeError("network down"); });
  assert.equal(r.error, "offline");
});

test("fetchAsana unknown project → config error listing names", async () => {
  const f = fakeFetch([["/workspaces/W1/projects", json(200, { data: [{ gid: "Z", name: "Zeta" }], next_page: null })]]);
  const r = await fetchAsana(CONFIG, f);
  assert.equal(r.error, "config");
  assert.match(r.detail, /Zeta/);
});

test("fetchAsana without token → config error, no fetch", async () => {
  let called = false;
  const r = await fetchAsana({ ...CONFIG, token: "" }, async () => { called = true; });
  assert.equal(r.error, "config");
  assert.equal(called, false);
});
