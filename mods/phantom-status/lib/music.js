// What Spotify is playing, asked of the Spotify app on this Mac (AppleScript, no account or
// token). The script asks only if Spotify is running, so it never starts it.

export const MUSIC_SCRIPT = [
  'if application "Spotify" is running then',
  '  tell application "Spotify"',
  '    if player state is stopped then return ""',
  '    return (player state as string) & tab & (name of current track) & tab & (artist of current track) & tab & (album of current track) & tab & (duration of current track) & tab & (player position)',
  "  end tell",
  "end if",
  'return ""',
].join("\n");

const num = (s) => Number(String(s ?? "").trim().replace(",", ".")) || 0;
const round3 = (n) => Math.round(n * 1000) / 1000;

// The script's answer: { state: "playing" | "paused", title, artist, album, duration (s),
// position (s) }, or null when Spotify is closed, stopped or said nothing.
export function parseNowPlaying(out) {
  const [state, title, artist, album, duration, position] = String(out ?? "").replace(/\n$/, "").split("\t");
  if (state !== "playing" && state !== "paused") return null;
  return { state, title: title ?? "", artist: artist ?? "", album: album ?? "", duration: round3(num(duration) / 1000), position: round3(num(position)) };
}

// The chip's text, "title · artist" cut to `max` characters, and how far into the song (0..1).
export function musicLabel(now, max = 40) {
  const full = now.artist ? `${now.title} · ${now.artist}` : now.title;
  const text = full.length > max ? `${full.slice(0, max - 1)}…` : full;
  const ratio = now.duration > 0 ? Math.min(1, Math.max(0, now.position / now.duration)) : 0;
  return { text, ratio };
}
