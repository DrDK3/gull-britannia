#!/bin/bash
# One browser at a time on the machine: tools/review11/turn.sh <log> <command…>
# Waits until no Chromium (by process name) has been seen six times running, 3 s apart, runs the command, and gives way
# (stops its own command and waits again) if a browser that is not under this worktree or $S appears in the first 30 s.
S=${S:?set S to your scratch directory}
log=${1:?a log file}; shift
mine() { case "$(readlink "/proc/$1/cwd" 2>/dev/null)" in "$PWD"*|"$S"*) return 0 ;; esac; return 1; }
for _ in $(seq 1 40); do
  q=0
  until [ "$q" -ge 6 ]; do
    if [ -z "$(pgrep -x 'chrome|headless_shell')" ]; then q=$((q + 1)); else q=0; fi
    sleep 3
    [ "$q" -eq 6 ] && sleep $((RANDOM % 7)) && [ -n "$(pgrep -x 'chrome|headless_shell')" ] && q=0
  done
  echo "start $(date +%T) $*" | cut -c1-160
  setsid "$@" > "$log" 2>&1 &
  pid=$!
  clash=
  for _ in $(seq 1 10); do
    sleep 3
    for b in $(pgrep -x 'chrome|headless_shell'); do mine "$b" || { [ -d "/proc/$b" ] && clash=$b; }; done
    [ -n "$clash" ] && break
    kill -0 $pid 2>/dev/null || break
  done
  if [ -n "$clash" ]; then
    echo "another browser ($clash): giving way"; kill -- -$pid 2>/dev/null; wait $pid 2>/dev/null; sleep $((20 + RANDOM % 26)); continue
  fi
  wait $pid; code=$?; echo "exit $code $(date +%T)"; exit $code
done
exit 9
