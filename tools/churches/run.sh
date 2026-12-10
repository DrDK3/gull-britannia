#!/bin/bash
# tools/churches/run.sh <url> <outdir> <steps.json> [query]: one browser at a time (waits for 20 s of quiet first).
# PNGs are turned into JPEGs at quality 85. W and H default to 960×540.
url=$1
out=$2
steps=$3
q=${4:-}
cd "$(dirname "$0")/../.." || exit 1
mkdir -p "$out"
while true; do
  if [ "$(pgrep -f chrom | wc -l)" = 0 ]; then
    sleep 20
    [ "$(pgrep -f chrom | wc -l)" = 0 ] && break
  else
    sleep 10
  fi
done
QUERY="$q" W=${W:-960} H=${H:-540} node tools/shoot.cjs "$url" "$out" "$steps"
for f in "$out"/*.png; do convert "$f" -quality 85 "${f%.png}.jpg" && rm "$f"; done
