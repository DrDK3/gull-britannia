#!/bin/bash
# One round of kingswear5's measures against a built copy: pictures on both presets (960×540), the budget on both
# presets at the capped views and Kingswear, and the load time. Each step waits for a quiet machine (serve.sh, run.sh).
# Usage: tools/kingswear5/round.sh <dist dir> <scratch dir> <before|after> [views]
set -u
DIST=$1 OUT=$2 TAG=$3 ONLY=${4:-}
mkdir -p "$OUT/shots"
node tools/kingswear5/mk.cjs "" 15000 "$ONLY" > "$OUT/steps.json"
VIEWS=s05_town_roofs_oblique,s08_lower_ferry,m1_opening,m6_opening,s06_kingswear_station
W=960 H=540 QUERY='' tools/kingswear5/run.sh "$DIST" "$OUT/shots/performance_$TAG" "$OUT/steps.json" > "$OUT/shots_performance_$TAG.log" 2>&1
W=960 H=540 QUERY='?quality=high' tools/kingswear5/run.sh "$DIST" "$OUT/shots/balanced_$TAG" "$OUT/steps.json" > "$OUT/shots_balanced_$TAG.log" 2>&1
[ -n "$ONLY" ] && exit 0
tools/kingswear5/serve.sh "$DIST" node tools/budget.cjs http://127.0.0.1:4257/ "$OUT/budget_balanced_$TAG.json" balanced $VIEWS > "$OUT/budget_balanced_$TAG.log" 2>&1
tools/kingswear5/serve.sh "$DIST" node tools/budget.cjs http://127.0.0.1:4257/ "$OUT/budget_performance_$TAG.json" performance $VIEWS > "$OUT/budget_performance_$TAG.log" 2>&1
tools/kingswear5/serve.sh "$DIST" node tools/measure-load.cjs http://127.0.0.1:4257/ 3 > "$OUT/load_$TAG.log" 2>&1
echo done > "$OUT/round_$TAG.done"
