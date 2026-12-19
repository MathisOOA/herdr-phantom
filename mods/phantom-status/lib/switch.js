// The MODEL chip's menu: switch the focused Claude Code agent's model and effort by typing
// /model or /effort into its terminal.

export const MODELS = [
  { id: "fable", label: "Fable" },
  { id: "opus", label: "Opus" },
  { id: "sonnet", label: "Sonnet" },
  { id: "haiku", label: "Haiku" },
];
export const EFFORTS = ["low", "medium", "high", "xhigh", "max"];

// The settings Claude Code rewrites when /model or /effort runs.
const DEFAULT_KEYS = ["model", "effortLevel", "modelSettings"];

/** "claude-opus-5-5" -> "opus"; null for a model the menu doesn't list. */
export function modelAlias(model) {
  return MODELS.find((m) => (model ?? "").includes(`-${m.id}-`))?.id ?? null;
}

/** The slash command to type, or null for a choice the menu doesn't offer. */
export function slashCommand(kind, value) {
  if (kind === "model" && MODELS.some((m) => m.id === value)) return `/model ${value}`;
  if (kind === "effort" && EFFORTS.includes(value)) return `/effort ${value}`;
  return null;
}

/** `after` with the default model and effort keys as they were in `before`. */
export function keepDefaults(before, after) {
  const out = { ...after };
  for (const k of DEFAULT_KEYS) {
    if (k in before) out[k] = before[k];
    else delete out[k];
  }
  return out;
}

/** The chip's text: the transcript's model, or the one just picked until the transcript shows it, and the picked effort. */
export function switchLabel(model, picked) {
  const known = model?.replace(/^claude-/, "") ?? null;
  const shown = picked?.model && modelAlias(model) !== picked.model ? picked.model : known ?? "—";
  return picked?.effort ? `${shown} · ${picked.effort}` : shown;
}
