#!/bin/bash
# tools/ships/run.sh <serve: preview|dev> <a command that opens a browser...>: serves this worktree on port 4369, or PORT (the build
# in dist/, or the studio's dev server), waits until no other browser is up, runs the command, and gives way and
# waits again if another browser appears as it starts. For the ships' pictures:
#   VIEWS=tools/ships/views.cjs tools/ships/run.sh preview node tools/shine/shots.cjs http://127.0.0.1:4369/ <out> balanced 'coaster'
cd "$(dirname "$0")/../.." || exit 1
busy() { pgrep -x 'chrome|headless_shell' | wc -l; }
if [ "$1" = dev ]; then node node_modules/.bin/vite --port "${PORT:-4369}" --strictPort > /dev/null 2>&1 & else node node_modules/.bin/vite preview --port "${PORT:-4369}" --strictPort > /dev/null 2>&1 & fi
srv=$!
shift
trap 'kill $srv 2>/dev/null' EXIT
while :; do
  calm=0
  # Seven readings of none, 3 s apart: the rule is 20 s of calm (reports/agents/briefs/dec14.md), or whoever keeps to it never has a turn.
  while [ "$calm" -lt 7 ]; do [ "$(busy)" -eq 0 ] && calm=$((calm + 1)) || calm=0; sleep 3; done
  sleep $((RANDOM % 3)); [ "$(busy)" -eq 0 ] || continue
  echo "== start $(date +%T)"
  "$@" & pid=$!
  clash=
  for _ in 1 2; do
    sleep 2
    for b in $(pgrep -x 'chrome|headless_shell'); do case "$(readlink "/proc/$b/cwd" 2>/dev/null)" in "$PWD"*) ;; *) [ -d "/proc/$b" ] && clash=$b ;; esac; done
  done
  if [ -n "$clash" ]; then echo "giving way to $clash"; pkill -P $pid; kill $pid; wait $pid 2>/dev/null; sleep $((10 + RANDOM % 20)); continue; fi
  wait $pid; r=$?; echo "== exit $r $(date +%T)"; exit $r
done
