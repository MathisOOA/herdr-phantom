// Asana source: the person's open tasks, bucketed by their column in one project board.
import { bucketFor, DEFAULT_BUCKET_MAP } from "../lib/tasks.js";

const API = "https://app.asana.com/api/1.0";
const TASK_FIELDS = "name,due_on,permalink_url,memberships.project.name,memberships.section.name,custom_fields.name,custom_fields.type,custom_fields.enum_value.name,custom_fields.number_value,custom_fields.display_value";

const HIGH = ["high", "haute", "élevée", "elevee", "urgent", "p1"];
const LOW = ["low", "basse", "faible", "p3"];

function priorityOf(field) {
  const v = (field?.enum_value?.name ?? field?.display_value ?? "").toLowerCase();
  if (!v) return null;
  if (HIGH.some((w) => v.includes(w))) return "high";
  if (LOW.some((w) => v.includes(w))) return "low";
  return "normal";
}

function estimateOf(field) {
  if (!field || typeof field.number_value !== "number") return null;
  return Math.round(field.number_value * 60); // number fields are read as hours
}

export function normalizeAsana(raw, { projectGid, bucketMap = DEFAULT_BUCKET_MAP, estimateField = "Estimate", priorityField = "Priority" }) {
  const membership = (raw.memberships ?? []).find((m) => m.project?.gid === projectGid);
  const field = (name) => (raw.custom_fields ?? []).find((f) => f.name === name);
  return {
    id: raw.gid,
    title: raw.name,
    url: raw.permalink_url,
    due: raw.due_on ?? null,
    estimateMinutes: estimateOf(field(estimateField)),
    priority: priorityOf(field(priorityField)),
    bucket: membership ? bucketFor(membership.section?.name ?? null, bucketMap) : "other",
    source: "asana",
  };
}

class HttpError extends Error {
  constructor(status) { super(`HTTP ${status}`); this.status = status; }
}

async function get(fetchFn, token, path) {
  const res = await fetchFn(API + path, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
  if (!res.ok) throw new HttpError(res.status);
  return res.json();
}

async function getAll(fetchFn, token, path) {
  const out = [];
  let offset = null;
  do {
    const sep = path.includes("?") ? "&" : "?";
    const body = await get(fetchFn, token, path + (offset ? `${sep}offset=${encodeURIComponent(offset)}` : ""));
    out.push(...(body.data ?? []));
    offset = body.next_page?.offset ?? null;
  } while (offset);
  return out;
}

/**
 * @returns {Promise<{tasks: object[], sections: string[]} | {error: "auth"|"offline"|"config", detail?: string}>}
 */
export async function fetchAsana(config, fetchFn) {
  if (!config?.token || !config?.workspace || !config?.project) {
    return { error: "config", detail: "config.local.json needs token, workspace and project" };
  }
  const { token, workspace } = config;
  try {
    const projects = await getAll(fetchFn, token, `/workspaces/${workspace}/projects?limit=100&opt_fields=name`);
    const project = projects.find((p) => p.name === config.project);
    if (!project) {
      return { error: "config", detail: `Project "${config.project}" not found. Available: ${projects.map((p) => p.name).join(", ")}` };
    }
    const sections = (await get(fetchFn, token, `/projects/${project.gid}/sections?opt_fields=name`)).data.map((s) => s.name);
    const raw = await getAll(fetchFn, token, `/tasks?assignee=me&workspace=${workspace}&completed_since=now&limit=100&opt_fields=${TASK_FIELDS}`);
    const opts = { projectGid: project.gid, bucketMap: config.bucketMap ?? DEFAULT_BUCKET_MAP, estimateField: config.estimateField, priorityField: config.priorityField };
    return { tasks: raw.map((r) => normalizeAsana(r, opts)), sections };
  } catch (e) {
    if (e instanceof HttpError && (e.status === 401 || e.status === 403)) return { error: "auth", detail: e.message };
    return { error: "offline", detail: String(e?.message ?? e) };
  }
}
