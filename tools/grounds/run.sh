#!/bin/bash
# Serve a built copy of the game on port 4227 and run steps files, one browser at a time, waiting first until no
# other chromium is running (the machine is shared). Usage: tools/grounds/run.sh <dist dir> <outdir> <steps.json>...
# W, H and QUERY pass through to tools/shoot.cjs.
set -u
DIST=$1
OUT=$2
shift 2
while pgrep -f 'chrome-linux64/chrome |pw-browsers/chromium ' > /dev/null; do sleep 20; done
npx vite preview --port 4227 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
for f in "$@"; do node tools/shoot.cjs http://127.0.0.1:4227/ "$OUT" "$f"; done
kill $SRV
