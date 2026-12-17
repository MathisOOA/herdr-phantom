#!/bin/sh
# Marks the herdr terminal this Claude Code session runs in while it waits on a question
# (AskUserQuestion), so herdr's agent list can show it as Pending rather than Needs you.
# Usage: herdr-ask.sh set|clear. Does nothing outside herdr; never fails the hook.
[ -n "$HC_TERMINAL_ID" ] || exit 0
command -v hc >/dev/null 2>&1 || exit 0
case "$1" in
  set) hc label "$HC_TERMINAL_ID" claude.ask=1 >/dev/null 2>&1 ;;
  clear) hc label "$HC_TERMINAL_ID" claude.ask= >/dev/null 2>&1 ;;
esac
exit 0
