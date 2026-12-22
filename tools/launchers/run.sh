#!/bin/bash
# The launchers pictures: tools/launchers/run.sh <url> <piece>…  (pieces from tools/launchers/mk.cjs)
# One browser at a time: waits until no Chromium has run on the machine for 20 s. PNGs land in $RAW (default: the
# session's scratch directory, never committed); each becomes a 960×540 JPEG at quality 85 in docs/screenshots/launchers.
# A piece named hN runs on the balanced preset (?quality=high).
url=$1
shift
cd "$(dirname "$0")/../.." || exit 1
out=docs/screenshots/launchers
raw=${RAW:-/tmp/claude-0/s/115872963749/scratchpad/agents/launchers/raw}
mkdir -p "$out" "$raw"
for p in "$@"; do
  quiet=0
  until [ "$quiet" -ge 4 ]; do
    if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
    sleep 5
  done
  echo "== $p $(date +%T)"
  case $p in
    h*) QUERY='?quality=high' W=960 H=540 node tools/shoot.cjs "$url" "$raw" "tools/launchers/$p.json" ;;
    *) W=960 H=540 node tools/shoot.cjs "$url" "$raw" "tools/launchers/$p.json" ;;
  esac > "$raw/$p.log" 2>&1
  for f in "$raw"/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    [ "$f" -nt "$j" ] && convert "$f" -resize 960x540 -quality 85 "$j"
  done
  echo "== $p done $(date +%T)"
done
