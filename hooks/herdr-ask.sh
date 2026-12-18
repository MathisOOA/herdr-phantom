#!/bin/sh
# Marks the herdr terminal this Claude Code session runs in while it waits on you, so the
# heist board shows it as NEED INTEL (pending) rather than CORNERED or STOLEN.
# Usage: herdr-ask.sh set|clear|stop. Does nothing outside herdr; never fails the hook.
#   set    a question is up (AskUserQuestion).
#   clear  answered, or a new prompt.
#   stop   the turn ended: if its last words ask you something (the last line ends with "?"),
#          the agent is waiting on your answer and keeps the label; otherwise it is cleared.
#          Reads the Stop hook's JSON on stdin: last_assistant_message, else the transcript.
[ -n "$HC_TERMINAL_ID" ] || { cat >/dev/null 2>&1; exit 0; }
command -v hc >/dev/null 2>&1 || { cat >/dev/null 2>&1; exit 0; }

label() { hc label "$HC_TERMINAL_ID" "claude.ask=$1" >/dev/null 2>&1; }

# The turn's last assistant text, from the hook's input or the end of its transcript.
last_words() {
  command -v jq >/dev/null 2>&1 || return 0
  input=$(cat)
  text=$(printf '%s' "$input" | jq -r '.last_assistant_message // empty' 2>/dev/null)
  if [ -z "$text" ]; then
    transcript=$(printf '%s' "$input" | jq -r '.transcript_path // empty' 2>/dev/null)
    [ -f "$transcript" ] && text=$(tail -n 400 "$transcript" | jq -rs '
      [ .[] | select(.type == "assistant") | .message.content
        | if type == "array" then ([ .[] | select(.type == "text") | .text ] | join("\n")) else . end
        | select(. != "") ] | last // empty' 2>/dev/null)
  fi
  printf '%s' "$text"
}

# True when the last non-blank line, past closing markup (** _ ) quotes » `), ends with "?".
asks() {
  printf '%s\n' "$1" | awk 'NF { last = $0 } END {
    sub(/[[:space:]*_)"»`'"'"']+$/, "", last); exit !(last ~ /\?$/) }'
}

case "$1" in
  set) cat >/dev/null 2>&1; label 1 ;;
  clear) cat >/dev/null 2>&1; label "" ;;
  stop) if asks "$(last_words)"; then label 1; else label ""; fi ;;
esac
exit 0
