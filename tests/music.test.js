import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNowPlaying, clock, coverFile, MUSIC_SCRIPT } from "../mods/phantom-kit/lib/music.js";

test("parseNowPlaying reads what Spotify answers", () => {
  const cases = [
    { name: "playing, French decimal comma",
      out: "playing\tHigh Pressure\tAtlus Sound Team\tPERSONA5 OST\t96653\t2,030999898911\tspotify:track:1DHm\thttps://i.scdn.co/image/ab67\n",
      expected: { state: "playing", title: "High Pressure", artist: "Atlus Sound Team", album: "PERSONA5 OST", duration: 96.653, position: 2.031, id: "spotify:track:1DHm", cover: "https://i.scdn.co/image/ab67" } },
    { name: "paused, decimal point, no artwork", out: "paused\tSong\tArtist\tAlbum\t200000\t150.5\tspotify:track:x\t",
      expected: { state: "paused", title: "Song", artist: "Artist", album: "Album", duration: 200, position: 150.5, id: "spotify:track:x", cover: "" } },
    { name: "Spotify not running: nothing", out: "", expected: null },
    { name: "stopped: nothing", out: "stopped\t\t\t\t0\t0\t\t", expected: null },
  ];
  for (const c of cases) assert.deepEqual(parseNowPlaying(c.out), c.expected, c.name);
});

test("clock: m:ss", () => {
  const cases = [{ s: 0, expected: "0:00" }, { s: 61.9, expected: "1:01" }, { s: 3599, expected: "59:59" }, { s: NaN, expected: "0:00" }];
  for (const c of cases) assert.equal(clock(c.s), c.expected, String(c.s));
});

test("coverFile: one safe file name per track", () => {
  const cases = [
    { id: "spotify:track:1DHmohOmdcn1YJKlTV4HHp", expected: "data/phantom-music/1DHmohOmdcn1YJKlTV4HHp.jpg" },
    { id: "spotify:local:Some Artist:Song/..:12", expected: "data/phantom-music/spotify_local_Some_Artist_Song____12.jpg" },
  ];
  for (const c of cases) assert.equal(coverFile(c.id), c.expected, c.id);
});

test("the script never starts Spotify, only asks it if it is running", () => {
  const fixture = { guard: 'if application "Spotify" is running' };
  assert.ok(MUSIC_SCRIPT.includes(fixture.guard));
});
