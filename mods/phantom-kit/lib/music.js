// What Spotify is playing, asked of the Spotify app on this Mac (AppleScript, no account or
// token). The script asks only if Spotify is running, so it never starts it.

export const MUSIC_SCRIPT = [
  'if application "Spotify" is running then',
  '  tell application "Spotify"',
  '    if player state is stopped then return ""',
  '    set t to current track',
  '    return (player state as string) & tab & (name of t) & tab & (artist of t) & tab & (album of t) & tab & (duration of t) & tab & (player position) & tab & (id of t) & tab & (artwork url of t)',
  "  end tell",
  "end if",
  'return ""',
].join("\n");

// A command for the Spotify app ("playpause", "next track", "previous track"), never starting it.
export const musicCommand = (verb) => `if application "Spotify" is running then tell application "Spotify" to ${verb}`;

const num = (s) => Number(String(s ?? "").trim().replace(",", ".")) || 0;
const round3 = (n) => Math.round(n * 1000) / 1000;

// The script's answer: { state: "playing" | "paused", title, artist, album, duration (s),
// position (s), id, cover (artwork URL) }, or null when Spotify is closed, stopped or silent.
export function parseNowPlaying(out) {
  const [state, title, artist, album, duration, position, id, cover] = String(out ?? "").replace(/\n$/, "").split("\t");
  if (state !== "playing" && state !== "paused") return null;
  return { state, title: title ?? "", artist: artist ?? "", album: album ?? "", duration: round3(num(duration) / 1000),
    position: round3(num(position)), id: id ?? "", cover: (cover ?? "").trim() };
}

// Seconds as m:ss.
export function clock(s) {
  const n = Number.isFinite(s) && s > 0 ? Math.floor(s) : 0;
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}

// Where a track's cover is kept, under Herdr's home: one file per track, a safe name.
export function coverFile(id) {
  const name = String(id).replace(/^spotify:track:/, "").replace(/[^A-Za-z0-9-]/g, "_");
  return `data/phantom-music/${name}.jpg`;
}
