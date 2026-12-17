// Pure task logic, shared by every source (Asana now, Jira later).

/** Section/status name fragment → bucket, matched case-insensitively, first match in key order. */
export const DEFAULT_BUCKET_MAP = {
  progress: "in_progress",
  start: "to_start",
  "to do": "to_start",
  todo: "to_start",
  block: "blocked",
  review: "review",
};

export function bucketFor(sectionName, bucketMap = DEFAULT_BUCKET_MAP) {
  if (!sectionName) return "other";
  const name = sectionName.toLowerCase();
  for (const [fragment, bucket] of Object.entries(bucketMap)) {
    if (name.includes(fragment.toLowerCase())) return bucket;
  }
  return "other";
}

const FILTERS = {
  active: (t) => t.bucket === "in_progress" || t.bucket === "to_start",
  blocked: (t) => t.bucket === "blocked",
  review: (t) => t.bucket === "review",
  all: () => true,
};

export function filterTasks(tasks, filter) {
  return tasks.filter(FILTERS[filter] ?? FILTERS.all);
}

export function counts(tasks) {
  return Object.fromEntries(Object.keys(FILTERS).map((f) => [f, filterTasks(tasks, f).length]));
}

const GROUPS = [
  ["in_progress", "IN PROGRESS"],
  ["to_start", "TO START"],
  ["blocked", "BLOCKED"],
  ["review", "REVIEW"],
  ["other", "OTHER"],
];

const byDue = (a, b) => (a.due === b.due ? 0 : a.due === null ? 1 : b.due === null ? -1 : a.due < b.due ? -1 : 1);

export function groupForDisplay(tasks) {
  return GROUPS
    .map(([bucket, label]) => ({ bucket, label, tasks: tasks.filter((t) => t.bucket === bucket).sort(byDue) }))
    .filter((g) => g.tasks.length > 0);
}

export function isOverdue(task, today) {
  return task.due !== null && task.due < today;
}

/** Which body the panel shows: "setup" | "loading" | "error" (failed with nothing cached) | "list". */
export function panelView({ state, error, hasCache }) {
  if (state === "setup") return "setup";
  if (hasCache) return "list";
  if (state === "loading") return "loading";
  return error ? "error" : "list";
}

/** A task list is trustworthy only if under the fetch cap (a capped list may be partial). Empty is fine: nothing left to do. */
export function isComplete(list, cap = 50) {
  return Array.isArray(list) && list.length < cap;
}
