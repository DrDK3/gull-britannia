#!/bin/bash
# tools/figures2/run.sh <url> <outdir> <piece>…  One browser at a time (waits for any other Chromium first).
# PNGs land in <outdir>; each becomes a JPEG beside it. QUERY='?quality=high' for the balanced preset.
url=$1
out=$2
shift 2
cd "$(dirname "$0")/../.." || exit 1
mkdir -p "$out"
for p in "$@"; do
  for i in $(seq 1 ${WAIT:-400}); do pgrep -f "chrom" >/dev/null || break; sleep 5; done
  echo "== $p $(date +%T)"
  W=${W:-960} H=${H:-540} node tools/shoot.cjs "$url" "$out" "tools/figures2/$p.json"
  for f in "$out"/*.png; do
    j="${f%.png}.jpg"
    [ "$f" -nt "$j" ] && convert "$f" -quality 85 "$j"
  done
  echo "== $p done $(date +%T)"
done
