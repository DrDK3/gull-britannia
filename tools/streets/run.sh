#!/bin/bash
# The streets round's views: tools/streets/run.sh <url> <tag> <piece>…  (pieces: eye air dusk night perf; tag e.g. before-low)
# QUERY picks the preset ('' the default, '?quality=high' the balanced). One browser at a time: waits for any other
# Chromium first. PNGs land in $RAW/<tag> (default /tmp/streets-raw; not committed); logs beside them.
url=$1
tag=$2
shift 2
cd "$(dirname "$0")/../.." || exit 1
out=${RAW:-/tmp/streets-raw}/$tag
mkdir -p "$out"
for p in "$@"; do
  # Wait until no Chromium has run for 20 s, so that another agent waiting for the browser takes its turn.
  while pgrep -f chrom >/dev/null || { sleep 20; pgrep -f chrom >/dev/null; }; do sleep 10; done
  echo "== $p $(date +%T)"
  W=${W:-640} H=${H:-360} node tools/shoot.cjs "$url" "$out" "tools/streets/$p.json" 2>&1 | tee "$out/$p.log"
  echo "== $p done $(date +%T)"
done
