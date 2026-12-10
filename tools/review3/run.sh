#!/bin/bash
# The third fresh-eyes review's views: tools/review3/run.sh <url> <piece>…  (pieces: a b c d e f g k m n o p h phone)
# One browser at a time: waits for any other Chromium on the machine first. PNGs land in docs/screenshots/review-3/raw
# (not committed); each is turned into a JPEG at quality 88 beside it. The log of each piece is kept in raw/<piece>.log.
url=$1
shift
cd "$(dirname "$0")/../.." || exit 1
out=docs/screenshots/review-3
mkdir -p "$out/raw"
for p in "$@"; do
  for i in $(seq 1 400); do pgrep -f "chrome|chromium" >/dev/null || break; sleep 5; done
  echo "== $p $(date +%T)"
  case $p in
    phone) NOWAIT=1 QUERY='?landing' W=390 H=844 node tools/shoot.cjs "$url" "$out/raw" tools/review3/phone.json ;;
    h) QUERY='?quality=high' W=960 H=540 node tools/shoot.cjs "$url" "$out/raw" tools/review3/h.json ;;
    *) W=960 H=540 node tools/shoot.cjs "$url" "$out/raw" "tools/review3/$p.json" ;;
  esac 2>&1 | tee "$out/raw/$p.log"
  for f in "$out"/raw/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    [ "$f" -nt "$j" ] && convert "$f" -quality 88 "$j"
  done
  echo "== $p done $(date +%T)"
done
