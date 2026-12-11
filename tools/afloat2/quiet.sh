#!/bin/bash
# Waits until no browser has run on this machine for 20 s (one browser at a time: CLAUDE.md, the lead's rule).
while true; do
  if [ "$(pgrep -f chrom | wc -l)" = 0 ]; then
    sleep 20
    [ "$(pgrep -f chrom | wc -l)" = 0 ] && break
  else
    sleep 10
  fi
done
