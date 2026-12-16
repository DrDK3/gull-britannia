#!/bin/bash
# shoot.sh <shots file> [shot ...]: shots of tools/promo/shots/<file>.js from this checkout's dist/ as built. With
# shots named, each is taken in a page of its own (so each begins from a first sitting); with none, the whole file in
# one page. It waits until no other browser runs, before every page.
# Environment as tools/promo/capture.cjs; OUT is where the frames go (default: promo-out/ beside the checkout), in
# <OUT>/<TAG or file>/<shot>/; PORT (4393); AFTER=<status file> waits for another of these to say "done" first.
cd "$(dirname "$0")/../.." || exit 1
FILE=$1
shift
TAG=${TAG:-$FILE}
OUT=${OUT:-$(pwd)/../promo-out}
PORT=${PORT:-4393}
mkdir -p "$OUT/$TAG"
ST=$OUT/status_$TAG
LOG=$OUT/log_$TAG.txt
: > "$LOG"
echo waiting > "$ST"
if [ -n "$AFTER" ]; then while ! grep -q '^done' "$AFTER"; do sleep 10; done; fi
quiet() { n=0; while [ $n -lt 4 ]; do if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" = "0" ]; then n=$((n+1)); else n=0; fi; sleep 3; done; }
quiet
node node_modules/.bin/vite preview --port "$PORT" --strictPort > "$OUT/preview_$TAG.log" 2>&1 &
SRV=$!
sleep 5
R=0
if [ $# -eq 0 ]; then
  echo shooting > "$ST"
  node tools/promo/capture.cjs "http://127.0.0.1:$PORT/" "tools/promo/shots/$FILE.js" "$OUT/$TAG" >> "$LOG" 2>&1 || R=$?
else
  for s in "$@"; do
    quiet
    echo "shooting $s" > "$ST"
    echo "==== $s" >> "$LOG"
    ONLY=$s node tools/promo/capture.cjs "http://127.0.0.1:$PORT/" "tools/promo/shots/$FILE.js" "$OUT/$TAG" >> "$LOG" 2>&1 || R=$?
  done
fi
kill $SRV
echo "done $R" > "$ST"
