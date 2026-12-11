#!/bin/bash
# The budget at the garrison's views and the capped ones, on both presets, for one built copy of the game, one browser at
# a time (waits until no chromium has run for 20 seconds). Then compare two runs with tools/budget-table.cjs.
# Usage: tools/garrison/budget.sh <dist dir> <out prefix>     writes <out prefix>-balanced.json and -performance.json
set -u
VITE=node_modules/.bin/vite
DIST=$1 OUT=$2
VIEWS=s06_kingswear_station,x1_garrison_post,x2_garrison_sandquay,s05_town_roofs_oblique,s08_lower_ferry,m1_opening,m6_opening
if curl -s -o /dev/null http://127.0.0.1:4247/; then echo "port 4247 is already served: stopping" >&2; exit 1; fi
quiet=0
while [ $quiet -lt 2 ]; do
  if [ "$(pgrep -f chrom | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
  [ $quiet -lt 2 ] && sleep 20
done
"$VITE" preview --port 4247 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
for preset in balanced performance; do
  node tools/budget.cjs http://127.0.0.1:4247/ "$OUT-$preset.json" $preset $VIEWS
done
kill $SRV
wait $SRV 2> /dev/null
