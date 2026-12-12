#!/bin/bash
# The look4 pictures: tools/look4/run.sh <url> <piece>…  (pieces from tools/look4/mk.cjs)
# One browser at a time: waits until no Chromium has run on the machine for 20 s. PNGs land in $RAW (default: the
# session's scratch directory, never committed); each becomes a JPEG at quality 85 in $OUT (default
# docs/screenshots/look4). A piece named h… runs on the balanced preset (?quality=high). Size: W, H (960×540).
url=$1
shift
cd "$(dirname "$0")/../.." || exit 1
out=${OUT:-docs/screenshots/look4}
raw=${RAW:-/tmp/claude-0/s/115872963749/scratchpad/look4/raw}
mkdir -p "$out" "$raw"
for p in "$@"; do
  quiet=0
  until [ "$quiet" -ge 4 ]; do
    if [ "$(pgrep -f chrom | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
    sleep 5
  done
  echo "== $p $(date +%T)"
  case $p in
    h*) QUERY='?quality=high' W=${W:-960} H=${H:-540} node tools/shoot.cjs "$url" "$raw" "tools/look4/$p.json" ;;
    *) W=${W:-960} H=${H:-540} node tools/shoot.cjs "$url" "$raw" "tools/look4/$p.json" ;;
  esac > "$raw/$p.log" 2>&1
  for f in "$raw"/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    [ "$f" -nt "$j" ] && convert "$f" -quality 85 "$j"
  done
  echo "== $p done $(date +%T)"
done
