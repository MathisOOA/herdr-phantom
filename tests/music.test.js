import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNowPlaying, musicLabel, MUSIC_SCRIPT } from "../mods/phantom-status/lib/music.js";

test("parseNowPlaying reads what Spotify answers", () => {
  const cases = [
    { name: "playing, French decimal comma", out: "playing\tHigh Pressure\tAtlus Sound Team\tPERSONA5 OST\t96653\t2,030999898911\n",
      expected: { state: "playing", title: "High Pressure", artist: "Atlus Sound Team", album: "PERSONA5 OST", duration: 96.653, position: 2.031 } },
    { name: "paused, decimal point", out: "paused\tSong\tArtist\tAlbum\t200000\t150.5",
      expected: { state: "paused", title: "Song", artist: "Artist", album: "Album", duration: 200, position: 150.5 } },
    { name: "Spotify not running: nothing", out: "", expected: null },
    { name: "stopped: nothing", out: "stopped\t\t\t\t0\t0", expected: null },
  ];
  for (const c of cases) assert.deepEqual(parseNowPlaying(c.out), c.expected, c.name);
});

test("musicLabel: title · artist, cut to fit, and how far into the song", () => {
  const cases = [
    { name: "short", now: { title: "Song", artist: "Band", duration: 200, position: 50 }, max: 40, expected: { text: "Song · Band", ratio: 0.25 } },
    { name: "too long is cut", now: { title: "A very long song title indeed", artist: "Someone", duration: 100, position: 100 }, max: 20, expected: { text: "A very long song ti…", ratio: 1 } },
    { name: "no artist", now: { title: "Song", artist: "", duration: 0, position: 0 }, max: 40, expected: { text: "Song", ratio: 0 } },
  ];
  for (const c of cases) assert.deepEqual(musicLabel(c.now, c.max), c.expected, c.name);
});

test("the script never starts Spotify, only asks it if it is running", () => {
  const fixture = { guard: 'if application "Spotify" is running' };
  assert.ok(MUSIC_SCRIPT.includes(fixture.guard));
});
