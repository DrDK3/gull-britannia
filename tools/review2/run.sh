#!/bin/bash
# The second fresh-eyes review's views: tools/review2/run.sh <url> <piece>…  (pieces: a b c d e f g phone h x xh)
# One browser at a time: waits for any other Chromium on the machine first. PNGs land in docs/screenshots/review-1210/raw
# (not committed); each is turned into a JPEG at quality 88 beside it.
url=$1
shift
cd "$(dirname "$0")/../.." || exit 1
out=docs/screenshots/review-1210
mkdir -p "$out/raw"
for p in "$@"; do
  for i in $(seq 1 400); do pgrep -f "chrome|chromium" >/dev/null || break; sleep 5; done
  echo "== $p $(date +%T)"
  case $p in
    phone) NOWAIT=1 QUERY='?landing' W=390 H=844 node tools/shoot.cjs "$url" "$out/raw" tools/review2/phone.json ;;
    h) QUERY='?quality=high' W=960 H=540 node tools/shoot.cjs "$url" "$out/raw" tools/review2/h.json ;;
    xh) sed 's/"x0/"hx0/' tools/review2/x.json > "$out/raw/xh.json" && QUERY='?quality=high' W=960 H=540 node tools/shoot.cjs "$url" "$out/raw" "$out/raw/xh.json" ;;
    *) W=960 H=540 node tools/shoot.cjs "$url" "$out/raw" "tools/review2/$p.json" ;;
  esac
  for f in "$out"/raw/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    [ "$f" -nt "$j" ] && convert "$f" -quality 88 "$j"
  done
  echo "== $p done $(date +%T)"
done
