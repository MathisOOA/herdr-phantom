import { test } from "node:test";
import assert from "node:assert/strict";
import { MODELS, EFFORTS, modelAlias, slashCommand, keepDefaults, switchLabel } from "../mods/phantom-status/lib/switch.js";

test("the menu's choices", () => {
  assert.deepEqual(MODELS.map((m) => m.id), ["fable", "opus", "sonnet", "haiku"]);
  assert.deepEqual(EFFORTS, ["low", "medium", "high", "xhigh", "max"]);
});

test("modelAlias", () => {
  const cases = [
    { model: "claude-opus-5-5", expected: "opus" },
    { model: "claude-sonnet-5-5[1m]", expected: "sonnet" },
    { model: "claude-fable-5-2", expected: "fable" },
    { model: "claude-haiku-5-5", expected: "haiku" },
    { model: "gpt-9", expected: null },
    { model: null, expected: null },
  ];
  for (const c of cases) assert.equal(modelAlias(c.model), c.expected, String(c.model));
});

test("slashCommand", () => {
  const cases = [
    { kind: "model", value: "sonnet", expected: "/model sonnet" },
    { kind: "effort", value: "high", expected: "/effort high" },
    { kind: "model", value: "rm -rf", expected: null },
    { kind: "effort", value: "turbo", expected: null },
    { kind: "other", value: "high", expected: null },
  ];
  for (const c of cases) assert.equal(slashCommand(c.kind, c.value), c.expected, `${c.kind} ${c.value}`);
});

// Claude Code saves /model and /effort as the default for new sessions; the menu switches one
// agent only, so it puts those keys back as they were and leaves every other change alone.
test("keepDefaults", () => {
  const cases = [
    {
      name: "keys that were absent are removed again",
      before: { theme: "dark" },
      after: { theme: "dark", model: "sonnet", modelSettings: { "claude-sonnet-5-5": { effortLevel: "low" } } },
      expected: { theme: "dark" },
    },
    {
      name: "keys that were there get their old values",
      before: { model: "opus", effortLevel: "high", hooks: {} },
      after: { model: "haiku", effortLevel: "low", hooks: {} },
      expected: { model: "opus", effortLevel: "high", hooks: {} },
    },
    {
      name: "other changes stay",
      before: { model: "opus" },
      after: { model: "haiku", permissions: { allow: ["x"] } },
      expected: { model: "opus", permissions: { allow: ["x"] } },
    },
  ];
  for (const c of cases) assert.deepEqual(keepDefaults(c.before, c.after), c.expected, c.name);
});

test("switchLabel", () => {
  const cases = [
    { name: "from the transcript", model: "claude-opus-5-5", picked: null, expected: "opus-5-5" },
    { name: "with a picked effort", model: "claude-opus-5-5", picked: { effort: "high" }, expected: "opus-5-5 · high" },
    { name: "a picked model the transcript doesn't show yet", model: "claude-opus-5-5", picked: { model: "sonnet" }, expected: "sonnet" },
    { name: "the transcript caught up", model: "claude-sonnet-5-5", picked: { model: "sonnet", effort: "low" }, expected: "sonnet-5-5 · low" },
    { name: "nothing known", model: null, picked: null, expected: "—" },
  ];
  for (const c of cases) assert.equal(switchLabel(c.model, c.picked), c.expected, c.name);
});
