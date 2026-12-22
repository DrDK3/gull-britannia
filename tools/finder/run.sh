#!/bin/bash
# Agent finder's pictures: tools/finder/run.sh <url> <piece>…  (pieces from tools/finder/mk.cjs)
# One browser at a time: waits until no Chromium (by process name) has run on the machine for 20 s. PNGs land in $RAW
# (scratch, never committed); each becomes a 960×540 JPEG at quality 85 in docs/screenshots/finder.
url=$1
shift
cd "$(dirname "$0")/../.." || exit 1
out=docs/screenshots/finder
raw=${RAW:-/tmp/claude-0/s/115872963749/scratchpad/agents/finder/raw}
mkdir -p "$out" "$raw"
for p in "$@"; do
  quiet=0
  until [ "$quiet" -ge 4 ]; do
    if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
    sleep 5
  done
  echo "== $p $(date +%T)"
  case $p in
    b*) QUERY='?quality=high' W=960 H=540 node tools/shoot.cjs "$url" "$raw" "tools/finder/$p.json" ;;
    t1280) W=1280 H=720 node tools/shoot.cjs "$url" "$raw" "tools/finder/$p.json" ;;
    *) W=960 H=540 node tools/shoot.cjs "$url" "$raw" "tools/finder/$p.json" ;;
  esac > "$raw/$p.log" 2>&1
  for f in "$raw"/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    [ "$f" -nt "$j" ] && convert "$f" -resize 960x540 -quality 85 "$j"
  done
  echo "== $p done $(date +%T)"
done
