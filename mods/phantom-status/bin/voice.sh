#!/bin/sh
# Voice dictation for the Phantom status bar: record, transcribe locally with Whisper, copy.
#   voice.sh start    start recording the microphone (stops by itself after 120 s)
#   voice.sh stop     stop, transcribe, copy the text to the clipboard and print it
#   voice.sh restore  put the clipboard back the way it was before `stop`
#   voice.sh status   print "recording" or "idle"
# Exit codes: 0 ok, 1 not recording, 2 no speech, 3 already recording, 4 model missing, 5 recorder failed,
# 6 busy (another stop is still transcribing).
# Nothing leaves the machine. Env overrides (used by the tests): VOICE_HOME VOICE_MODEL VOICE_MIC FFMPEG WHISPER PBCOPY PBPASTE.
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
# Herdr starts programs without a locale; pbcopy/pbpaste then read UTF-8 as MacRoman ("hâte" becomes "h√¢te").
export LC_ALL=en_US.UTF-8
umask 077   # the saved clipboard may hold a password: keep our files private
DIR="${VOICE_HOME:-$HOME/.config/herdr-app/data/phantom-voice}"
MODEL="${VOICE_MODEL:-$DIR/ggml-small.bin}"
MIC="${VOICE_MIC:-0}"
FFMPEG="${FFMPEG:-ffmpeg}"
WHISPER="${WHISPER:-whisper-cli}"
PBCOPY="${PBCOPY:-pbcopy}"
PBPASTE="${PBPASTE:-pbpaste}"
PIDF="$DIR/rec.pid"
WAV="$DIR/rec.wav"
PREV="$DIR/clip.prev"
LOCK="$DIR/stop.lock"
mkdir -p "$DIR"

alive() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; }

# A stop in progress holds $LOCK (a directory with the stopper's pid). A lock whose owner is gone is stale.
busy() {
  [ -d "$LOCK" ] || return 1
  if [ -f "$LOCK/pid" ]; then
    if ! kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then rm -rf "$LOCK"; return 1; fi
  elif [ -n "$(find "$LOCK" -maxdepth 0 -mmin +2 2>/dev/null)" ]; then
    rm -rf "$LOCK"; return 1   # no owner recorded and older than 2 minutes: left by a killed stop
  fi
  return 0
}

case "${1:-}" in
  status)
    if busy; then echo transcribing; elif alive; then echo recording; else echo idle; fi
    ;;
  start)
    if busy; then echo "Still transcribing" >&2; exit 6; fi
    if alive; then echo "Already recording" >&2; exit 3; fi
    if [ ! -f "$MODEL" ]; then echo "Whisper model missing: $MODEL" >&2; exit 4; fi
    rm -f "$PIDF" "$WAV" "$PREV"   # a clip.prev left by a dictation whose restore never ran is stale
    "$FFMPEG" -hide_banner -loglevel error -f avfoundation -i ":$MIC" -ar 16000 -ac 1 -t 120 -y "$WAV" \
      </dev/null >/dev/null 2>&1 &
    echo $! > "$PIDF"
    sleep 0.5
    if ! alive; then rm -f "$PIDF" "$WAV"; echo "Recorder failed to start (microphone permission?)" >&2; exit 5; fi
    ;;
  stop)
    if busy || ! mkdir "$LOCK" 2>/dev/null; then echo "Still transcribing" >&2; exit 6; fi
    echo $$ > "$LOCK/pid"
    trap 'rm -rf "$LOCK"' EXIT
    if ! alive && [ ! -f "$WAV" ]; then rm -f "$PIDF"; echo "Not recording" >&2; exit 1; fi
    if alive; then
      kill -INT "$(cat "$PIDF")" 2>/dev/null
      i=0
      while alive && [ "$i" -lt 50 ]; do sleep 0.1; i=$((i + 1)); done
      alive && kill -KILL "$(cat "$PIDF")" 2>/dev/null
    fi
    if [ ! -f "$WAV" ]; then rm -f "$PIDF"; echo "No audio captured" >&2; exit 5; fi
    RAW=$("$WHISPER" -m "$MODEL" -f "$WAV" -l auto -nt -np 2>/dev/null)
    rm -f "$WAV" "$PIDF"
    TEXT=$(printf '%s' "$RAW" | tr '\n' ' ' | sed 's/  */ /g; s/^ //; s/ $//')
    SPOKEN=$(printf '%s' "$TEXT" | sed 's/\[[^]]*\]//g; s/([^)]*)//g' | tr -d ' ')
    if [ -z "$SPOKEN" ]; then echo "No speech heard" >&2; exit 2; fi
    "$PBPASTE" > "$PREV" 2>/dev/null
    printf '%s' "$TEXT" | "$PBCOPY"
    printf '%s\n' "$TEXT"
    ;;
  restore)
    if [ -f "$PREV" ]; then "$PBCOPY" < "$PREV"; rm -f "$PREV"; fi
    ;;
  *)
    echo "usage: voice.sh start|stop|restore|status" >&2
    exit 64
    ;;
esac
