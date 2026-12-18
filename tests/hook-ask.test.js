import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HOOK = new URL("../hooks/herdr-ask.sh", import.meta.url).pathname;

// Runs the hook with a fake `hc` that writes down what it was asked; returns its arguments.
function run(mode, input, env = { HC_TERMINAL_ID: "t1" }) {
  const dir = mkdtempSync(join(tmpdir(), "herdr-ask-"));
  const log = join(dir, "hc.log");
  writeFileSync(join(dir, "hc"), `#!/bin/sh\necho "$*" >> "${log}"\n`);
  chmodSync(join(dir, "hc"), 0o755);
  execFileSync("/bin/sh", [HOOK, mode], { input, env: { PATH: `${dir}:/usr/bin:/bin`, ...env } });
  return existsSync(log) ? readFileSync(log, "utf8").trim() : "";
}

const SET = "label t1 claude.ask=1";
const CLEAR = "label t1 claude.ask=";

// At the end of a turn, an agent whose last words ask you something is waiting on you:
// NEED INTEL until you answer, not a finished job.
test("stop: a turn that ends on a question keeps NEED INTEL", () => {
  const cases = [
    { name: "ends on a question", message: "J'ai trouvé deux pistes.\n\nTu veux que je pousse ?", expected: SET },
    { name: "a question with a non-breaking space", message: "Je fusionne la branche\u00a0?", expected: SET },
    { name: "a question in bold", message: "Done.\n\n**Want me to push this to main?**", expected: SET },
    { name: "a question then blank lines", message: "Which one do you prefer?\n\n\n", expected: SET },
    { name: "finished, no question", message: "C'est poussé : GitHub est à 592b4bc.", expected: CLEAR },
    { name: "a question earlier, a statement last", message: "Pourquoi ça gèle ? La boucle rejouait tout.\n\nC'est corrigé.", expected: CLEAR },
    { name: "a question inside code, then a statement", message: "```js\nconst a = b ? c : d;\n```\nCorrigé.", expected: CLEAR },
    { name: "empty", message: "", expected: CLEAR },
  ];
  for (const c of cases) assert.equal(run("stop", JSON.stringify({ last_assistant_message: c.message })), c.expected, c.name);
});

test("stop: reads the transcript when the hook gives no last message", () => {
  const dir = mkdtempSync(join(tmpdir(), "herdr-ask-t-"));
  const cases = [
    { name: "the last assistant text asks", texts: ["Je regarde.", "On garde le calendrier ou la cible ?"], expected: SET },
    { name: "the last assistant text does not ask", texts: ["On garde lequel ?", "C'est fait."], expected: CLEAR },
  ];
  for (const c of cases) {
    const path = join(dir, `${c.texts.length}-${c.expected.length}.jsonl`);
    const lines = c.texts.map((text) => JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text }] } }));
    lines.splice(1, 0, JSON.stringify({ type: "user", message: { content: "ok" } }));
    writeFileSync(path, lines.join("\n") + "\n");
    assert.equal(run("stop", JSON.stringify({ transcript_path: path })), c.expected, c.name);
  }
});

test("set, clear, and nothing outside herdr", () => {
  const cases = [
    { name: "set", mode: "set", env: { HC_TERMINAL_ID: "t1" }, expected: SET },
    { name: "clear", mode: "clear", env: { HC_TERMINAL_ID: "t1" }, expected: CLEAR },
    { name: "stop outside herdr", mode: "stop", env: {}, expected: "" },
  ];
  for (const c of cases) assert.equal(run(c.mode, JSON.stringify({ last_assistant_message: "Ok ?" }), c.env), c.expected, c.name);
});
