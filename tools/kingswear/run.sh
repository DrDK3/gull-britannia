#!/bin/bash
# Serve built copies of the game on port 4233 and run steps files against them, one browser at a time, waiting first
# until no other chromium is running (the machine is shared).
# Usage: tools/grounds/run.sh <dist dir> <outdir> <steps.json> [<dist dir> <outdir> <steps.json>]...
# W, H and QUERY pass through to tools/shoot.cjs.
# The server is vite itself, not npx (killing npx leaves vite serving the old build, and the next build is not shot).
set -u
VITE=node_modules/.bin/vite
while [ $# -ge 3 ]; do
  DIST=$1 OUT=$2 STEPS=$3
  shift 3
  if curl -s -o /dev/null http://127.0.0.1:4233/; then echo "port 4233 is already served: stopping" >&2; exit 1; fi
  while pgrep -f 'chrome-linux64/chrome |pw-browsers/chromium ' > /dev/null; do sleep 2; done
  "$VITE" preview --port 4233 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
  SRV=$!
  sleep 4
  node tools/shoot.cjs http://127.0.0.1:4233/ "$OUT" "$STEPS"
  kill $SRV
  wait $SRV 2> /dev/null
done
