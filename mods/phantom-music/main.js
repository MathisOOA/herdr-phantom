// Music: what the Spotify app on this Mac plays, as a panel beside FILES, CHANGES and SESSIONS.
// The cover, the title in the crew's ransom-note letters, the artist and album, a time line, and
// previous / play-pause / next. The status bar polls Spotify and shares the song ("phantom.music");
// this panel only reads it, and after a button asks once more so the panel answers at once.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, shared, setShared, exec } from "herdr";
import { cutout, DISPLAY_FONT } from "./kit/ui.js";
import { MUSIC_SCRIPT, parseNowPlaying, musicCommand, clock } from "./kit/lib/music.js";

const MUSIC_KEY = "phantom.music";

export default class Music extends View {
  init(_props, cx) {
    // the time line moves every second while a song plays
    cx.timer.every(1000, (cx) => { if (shared(MUSIC_KEY)?.state === "playing") cx.notify(); });
  }

  press(cx, verb) {
    cx.spawn(async (cx) => {
      try { await exec("osascript", ["-e", musicCommand(verb)], { timeout: 4000 }); } catch {}
      let now = null;
      try { now = parseNowPlaying((await exec("osascript", ["-e", MUSIC_SCRIPT], { timeout: 4000 })).stdout); } catch {}
      const was = shared(MUSIC_KEY);
      setShared(MUSIC_KEY, now && { ...now, at: Date.now(), coverFile: was?.id === now.id ? was.coverFile : null });
      cx.notify();
    });
  }

  render(cx) {
    const t = theme();
    const m = shared(MUSIC_KEY);
    const header = h_flex().h(44).flex_none().px(12).gap(8).items_center().child(cutout(t, "MUSIC", 13));
    if (!m) {
      return v_flex().size_full().bg(t.surface ?? t.background).child(header)
        .child(v_flex().px(14).pt(10).gap(6)
          .child(div().font_family(DISPLAY_FONT).text_size(18).text_color(t.foreground).child("SILENCE IN THE HIDEOUT"))
          .child(div().text_size(12).text_color(t.dim).child("Open Spotify on this Mac and play something: the song shows up here and the record player at the bar starts spinning.")));
    }
    const playing = m.state === "playing";
    const pos = Math.min(m.duration || 0, m.position + (playing ? (Date.now() - (m.at ?? Date.now())) / 1000 : 0));
    const ratio = m.duration > 0 ? pos / m.duration : 0;
    const button = (id, glyph, verb, big = false) => h_flex().id(id).flex_none().h(big ? 38 : 30).w(big ? 54 : 40).justify_center().items_center()
      .bg(big ? t.accent : "#1a1a1a").text_color(big ? t.accent_foreground : t.foreground).cursor_pointer()
      .hover((s) => s.bg(big ? t.accent : t.hover)).font_family(DISPLAY_FONT).text_size(big ? 18 : 14).child(glyph)
      .on_click((_e, cx) => this.press(cx, verb));
    // the cover in a black frame on a red offset, like a photo pinned to the wall
    const cover = div().relative().w(232).h(232).flex_none().mx_auto().mt(4)
      .child(div().absolute().left(8).top(8).w(224).h(224).bg(t.accent))
      .child(div().absolute().left(0).top(0).w(224).h(224).bg("#000").border_2().border_color("#000")
        .child(m.coverFile ? image(m.coverFile).size_full() : div().size_full().flex().items_center().justify_center()
          .font_family(DISPLAY_FONT).text_size(64).text_color(t.accent).child("♪")));
    return v_flex().size_full().bg(t.surface ?? t.background).overflow_hidden().child(header)
      .child(v_flex().px(14).gap(10)
        .child(cover)
        .child(v_flex().gap(2).mt(6)
          .child(div().text_size(10).font_bold().text_color(playing ? t.accent : t.dim).child(playing ? "NOW PLAYING ♪" : "PAUSED"))
          .child(div().font_family(DISPLAY_FONT).text_size(20).text_color(t.foreground).truncate().child(m.title))
          .child(div().text_size(12).text_color(t.dim).truncate().child([m.artist, m.album].filter(Boolean).join(" · "))))
        .child(v_flex().gap(3)
          .child(div().h(4).w_full().bg("#2a2a2a").child(div().h_full().w(`${(ratio * 100).toFixed(2)}%`).bg(t.accent)))
          .child(h_flex().justify_between().text_size(10.5).text_color(t.dim).child(clock(pos)).child(clock(m.duration))))
        .child(h_flex().justify_center().items_center().gap(10).mt(2)
          .child(button("mu-prev", "⏮", "previous track"))
          .child(button("mu-play", playing ? "❚❚" : "▶", "playpause", true))
          .child(button("mu-next", "⏭", "next track"))));
  }
}
