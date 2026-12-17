#!/bin/sh
# Install the Phantom Heist layout into Herdr's home.
# Default: copy each piece (Herdr does not notice edits behind symlinks). --link: symlink instead.
set -eu
SRC="$(cd "$(dirname "$0")" && pwd)"
DEST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
MODE="${1:---copy}"; [ "$MODE" = "--link" ] && MODE=""

place() { # $1 = path relative to SRC
  [ -e "$SRC/$1" ] || return 0
  mkdir -p "$DEST/$(dirname "$1")"
  if [ "$MODE" = "--copy" ]; then
    if [ -L "$DEST/$1" ]; then unlink "$DEST/$1"; fi
    if [ -d "$SRC/$1" ]; then mkdir -p "$DEST/$1"; cp -R "$SRC/$1/." "$DEST/$1/"; else cp "$SRC/$1" "$DEST/$1"; fi
  else
    # Never delete anything: a real file or folder in the way stops the install.
    if [ -e "$DEST/$1" ] && [ ! -L "$DEST/$1" ]; then
      echo "  ! $DEST/$1 exists and is not a link; move it away, then rerun" >&2; exit 1
    fi
    ln -sfn "$SRC/$1" "$DEST/$1"
  fi
  echo "  $1"
}

# Herdr only lets a mod import files inside its own folder (links included),
# so every mod gets a real copy of the shared kit in mods/<mod>/kit/ (git-ignored).
for m in "$SRC"/mods/phantom-*; do
  case "$(basename "$m")" in phantom-kit) continue;; esac
  mkdir -p "$m/kit/lib"
  cp "$SRC/mods/phantom-kit/ui.js" "$m/kit/ui.js"
  cp "$SRC/mods/phantom-kit/lib/cutout.js" "$SRC/mods/phantom-kit/lib/music.js" "$m/kit/lib/"
done

echo "Installing into $DEST"
place themes/phantom.json
place layouts/phantom.json
place layouts/phantom.svg
for m in "$SRC"/mods/phantom-*; do [ -d "$m" ] && place "mods/$(basename "$m")"; done
echo "Done. Switch with: herdr-app do layout.switch '{\"name\":\"phantom\"}'"
