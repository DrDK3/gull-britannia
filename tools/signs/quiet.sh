#!/bin/sh
# Wait until no browser has run for 20 s, then run the command given: one browser at a time on this machine.
n=0
while [ $n -lt 10 ]; do
  if pgrep -x 'chrome|headless_shell' >/dev/null; then n=0; else n=$((n + 1)); fi
  sleep 2
done
exec "$@"
