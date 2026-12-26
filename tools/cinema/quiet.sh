#!/bin/bash
# Waits until no browser has been seen on this machine for seven readings 3 s apart, then runs what it is given
# (reports/agents/briefs/dec14.md: one browser at a time).
calm=0
while [ "$calm" -lt 7 ]; do
  if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then calm=$((calm + 1)); else calm=0; fi
  sleep 3
done
exec "$@"
