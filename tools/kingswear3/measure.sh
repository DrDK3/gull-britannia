#!/bin/bash
# Budget, load time and the report's picture pairs for one built copy of the game, one browser at a time, served on
# port 4248 after the machine has been quiet (no chromium) for 20 seconds.
# Usage: tools/kingswear3/measure.sh <dist dir> <outdir> [pairs|balanced]
#   writes <outdir>/budget-balanced.json, budget-performance.json, load.txt, and with "pairs" the 960×540 pictures of
#   tools/kingswear3/pairs.json on both presets in <outdir>/performance and <outdir>/balanced ("balanced": that one only).
set -u
VITE=node_modules/.bin/vite
DIST=$1 OUT=$2 PAIRS=${3:-}
VIEWS=s06_kingswear_station,m5_opening,m6_opening
mkdir -p "$OUT"
if curl -s -o /dev/null http://127.0.0.1:4248/; then echo "port 4248 is already served: stopping" >&2; exit 1; fi
quiet() {
  local q=0
  while [ $q -lt 2 ]; do
    if [ "$(pgrep -f chrom | wc -l)" -eq 0 ]; then q=$((q + 1)); else q=0; fi
    [ $q -lt 2 ] && sleep 20
  done
}
"$VITE" preview --port 4248 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
URL=http://127.0.0.1:4248/
quiet; node tools/budget.cjs $URL "$OUT/budget-balanced.json" balanced $VIEWS > "$OUT/budget-balanced.txt" 2>&1
quiet; node tools/budget.cjs $URL "$OUT/budget-performance.json" performance $VIEWS > "$OUT/budget-performance.txt" 2>&1
quiet; node tools/measure-load.cjs $URL 3 > "$OUT/load.txt" 2>&1
if [ "$PAIRS" = pairs ]; then
  quiet; W=960 H=540 QUERY='' node tools/shoot.cjs $URL "$OUT/performance" tools/kingswear3/pairs.json > "$OUT/pairs-performance.log" 2>&1
fi
if [ "$PAIRS" = pairs ] || [ "$PAIRS" = balanced ]; then
  quiet; W=960 H=540 QUERY='?quality=high' node tools/shoot.cjs $URL "$OUT/balanced" tools/kingswear3/pairs.json > "$OUT/pairs-balanced.log" 2>&1
fi
kill $SRV
wait $SRV 2> /dev/null
echo done
