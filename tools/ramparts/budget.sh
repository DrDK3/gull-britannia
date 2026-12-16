#!/bin/bash
# Agent ramparts: serve a built copy on port 4287 and measure a frame's budget at File 1's and File 6's openings and the
# town's roofs (tools/budget.cjs), waiting first until no browser has run for 20 seconds (the machine is shared).
# Usage: tools/ramparts/budget.sh <dist dir> <out.json> <balanced|performance>
set -u
VITE=node_modules/.bin/vite
DIST=$1 OUT=$2 PRESET=$3
if curl -s -o /dev/null http://127.0.0.1:4287/; then echo "port 4287 is already served: stopping" >&2; exit 1; fi
quiet=0
while [ $quiet -lt 3 ]; do
  if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
  [ $quiet -lt 3 ] && sleep 10
done
node "$VITE" preview --port 4287 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
node tools/budget.cjs http://127.0.0.1:4287/ "$OUT" "$PRESET" m1_opening,m6_opening,s05_town_roofs_oblique
RC=$?
kill $SRV
wait $SRV 2> /dev/null
exit $RC
