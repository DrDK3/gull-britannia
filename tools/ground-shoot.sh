#!/bin/bash
# Gull Britannia (ground): wait until no other browser runs, then take the ground showpiece shots.
#   tools/ground-shoot.sh <outdir> <steps.json> [query]
out=$1; steps=$2; q=${3:-}
while pgrep -f "chrome|chromium" >/dev/null; do sleep 20; done
W=${W:-640} H=${H:-360} TITLE_MS=1500000 QUERY="$q" node tools/shoot.cjs http://127.0.0.1:5453/ "$out" "$steps" > "$out.log" 2>&1
grep -c "program not valid\|Shader Error" "$out.log"
tail -3 "$out.log"
