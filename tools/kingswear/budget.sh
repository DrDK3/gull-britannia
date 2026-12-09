#!/bin/bash
# The frame budget of a built copy at Kingswear's views, served on port 4233, once no other browser is running.
# Usage: tools/kingswear/budget.sh <dist dir> <out.json> <preset: balanced|performance> [views]
set -u
VITE=node_modules/.bin/vite
DIST=$1 OUT=$2 PRESET=$3 VIEWS=${4:-s06_kingswear_station,g2_kingswear_yard}
if curl -s -o /dev/null http://127.0.0.1:4233/; then echo "port 4233 is already served: stopping" >&2; exit 1; fi
while pgrep -f 'chrome-linux64/chrome |pw-browsers/chromium ' > /dev/null; do sleep 2; done
"$VITE" preview --port 4233 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
node tools/budget.cjs http://127.0.0.1:4233/ "$OUT" "$PRESET" "$VIEWS"
kill $SRV
wait $SRV 2> /dev/null
