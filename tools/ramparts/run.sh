#!/bin/bash
# Agent ramparts: serve a built copy of the game on port 4287 and run a steps file against it, waiting first until no
# browser has run for 20 seconds (the machine is shared; by the browser's process name, which no script can match).
# Usage: tools/ramparts/run.sh <dist dir> <outdir> <steps.json>      (W, H and QUERY pass through to tools/shoot.cjs)
set -u
VITE=node_modules/.bin/vite
DIST=$1 OUT=$2 STEPS=$3
if curl -s -o /dev/null http://127.0.0.1:4287/; then echo "port 4287 is already served: stopping" >&2; exit 1; fi
quiet=0
while [ $quiet -lt 3 ]; do
  if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
  [ $quiet -lt 3 ] && sleep 10
done
node "$VITE" preview --port 4287 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
node tools/shoot.cjs http://127.0.0.1:4287/ "$OUT" "$STEPS"
RC=$?
kill $SRV
wait $SRV 2> /dev/null
exit $RC
