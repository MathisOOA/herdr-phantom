// Pure logic for the status bar's mic button. The script it drives is bin/voice.sh.

export const IDLE = "idle";
export const RECORDING = "recording";
export const TRANSCRIBING = "transcribing";

/** What a click does in each state. A click while transcribing is ignored. */
export function nextAction(state) {
  if (state === IDLE) return "start";
  if (state === RECORDING) return "stop";
  return "ignore";
}

/** The state to show at startup: what voice.sh reports wins over whatever was saved before a restart. */
export function reconcile(_saved, scriptStatus) {
  return scriptStatus === RECORDING || scriptStatus === TRANSCRIBING ? scriptStatus : IDLE;
}

const MESSAGES = {
  1: "Not recording",
  2: "No speech heard",
  3: "Already recording",
  4: "Whisper model missing",
  5: "Microphone unavailable: allow Herdr in System Settings > Privacy > Microphone",
  6: "Still transcribing",
};

/** Text for a voice.sh exit code, or null when it succeeded. */
export function messageFor(exitCode) {
  if (exitCode === 0) return null;
  return MESSAGES[exitCode] ?? "Voice failed";
}
