#!/bin/bash
# The round's pictures, one browser at a time: tools/frontdoor2/run.sh <outdir> <steps>…  (W, H, QUERY as shoot.cjs)
# Waits until no Chromium has run on the machine for 20 s before each piece; serves dist/ on 4239 if nothing does.
cd "$(dirname "$0")/../.." || exit 1
out=$1
shift
mkdir -p "$out"
if ! curl -s -o /dev/null http://127.0.0.1:4239/; then
  npx vite preview --port 4239 --strictPort >/dev/null 2>&1 &
  sleep 4
fi
for p in "$@"; do
  while true; do
    while pgrep -f chrom >/dev/null; do sleep 5; done
    sleep 20
    pgrep -f chrom >/dev/null || break
  done
  echo "== $p $(date +%T)"
  W=${W:-960} H=${H:-540} node tools/shoot.cjs http://127.0.0.1:4239/ "$out" "tools/frontdoor2/$p.json" 2>&1 | tee "$out/$p.log"
  for f in "$out"/*.png; do
    j="${f%.png}.jpg"
    [ "$f" -nt "$j" ] && convert "$f" -quality 88 "$j"
  done
  echo "== $p done $(date +%T)"
done
