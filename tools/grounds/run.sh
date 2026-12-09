#!/bin/bash
# Serve built copies of the game on port 4227 and run steps files against them, one browser at a time, waiting first
# until no other chromium is running (the machine is shared).
# Usage: tools/grounds/run.sh <dist dir> <outdir> <steps.json> [<dist dir> <outdir> <steps.json>]...
# W, H and QUERY pass through to tools/shoot.cjs.
set -u
while [ $# -ge 3 ]; do
  DIST=$1 OUT=$2 STEPS=$3
  shift 3
  while pgrep -f 'chrome-linux64/chrome |pw-browsers/chromium ' > /dev/null; do sleep 2; done
  npx vite preview --port 4227 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
  SRV=$!
  sleep 4
  node tools/shoot.cjs http://127.0.0.1:4227/ "$OUT" "$STEPS"
  kill $SRV
  wait $SRV 2> /dev/null
done
