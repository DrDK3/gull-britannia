#!/bin/bash
# Serve a built copy of the game on port 4257 and run a steps file against it, waiting first until no chromium has
# run for 20 seconds (the machine is shared). Agent kingswear4.
# Usage: tools/kingswear4/run.sh <dist dir> <outdir> <steps.json>      (W, H and QUERY pass through to tools/shoot.cjs)
set -u
VITE=node_modules/.bin/vite
DIST=$1 OUT=$2 STEPS=$3
if curl -s -o /dev/null http://127.0.0.1:4257/; then echo "port 4257 is already served: stopping" >&2; exit 1; fi
quiet=0
while [ $quiet -lt 5 ]; do
  if [ "$(pgrep -f chrom | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
  [ $quiet -lt 5 ] && sleep 5
done
"$VITE" preview --port 4257 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
node tools/shoot.cjs http://127.0.0.1:4257/ "$OUT" "$STEPS"
CODE=$?
kill $SRV 2> /dev/null
wait $SRV 2> /dev/null
pkill -f "vite preview --port 4257" 2> /dev/null
exit $CODE
