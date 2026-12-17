# Voice dictation button — design (short, approved 2026-12-17)

**Why:** the person wants to give instructions to an agent by voice instead of typing, from inside the
Phantom layout, without sending their voice off the machine.

**Goals:** a mic button in the status bar. First click records; second click stops, transcribes locally
with Whisper, and pastes the text into the focused agent's terminal (no Enter: the person reviews and sends).

**Non-goals:** pressing Enter for them, wake words, streaming/live transcription, choosing a target other
than the focused terminal, Windows/Linux support, a key binding (only if Herdr lets a mod bind one cheaply).

**Anti-goals:** audio or text leaving the machine; a recording that never stops; losing what the person had
in their clipboard without saying so; secrets or audio files committed.

## Approaches
1. **`bin/voice.sh` plus a thin button in `phantom-status` (chosen).** The script owns record, stop,
   transcribe and copy; the mod only toggles it and shows state. The script is testable without Herdr.
2. Everything in the mod via `exec`: stopping ffmpeg needs `pkill`, hard to test. Rejected.
3. macOS Fn-Fn dictation or Claude Code `/voice`: needs no build but is not a Herdr button. Not chosen.

## Decisions
- Recording: `ffmpeg -f avfoundation -i ":0"` (built-in "Micro MacBook Air", device index 0), 16 kHz mono wav,
  hard limit 120 s so it always ends. State in `~/.config/herdr-app/data/phantom-voice/` (pid file, wav).
- Transcription: `whisper-cli` (Homebrew `whisper-cpp`), model `ggml-small.bin` in the same data folder,
  language auto-detect. Offline; the model was downloaded once from Hugging Face.
- Delivery: text goes to the clipboard (`pbcopy`), then `terminal.paste` into the focused terminal.
  This overwrites the clipboard; the RECIPE says so. Previous clipboard is restored after pasting.
- UI: a square mic button next to the existing red squares in `mods/phantom-status/main.js`; pulses
  while recording and shows a short "…" state while transcribing. State shared via Herdr `shared`.
- First use triggers macOS's microphone prompt for Herdr; documented.
- Audio files are deleted after transcription.

## Left to the builder
Exact glyph and colors, the `shared` key name, how errors (no mic permission, model missing, empty
transcript) are shown, log/state file names, and whether a key binding is feasible.
