#!/bin/bash
# shoot.sh <shot name> [outdir]: one shot of the film from this checkout's dist/ as built, when no other browser runs.
# Environment as tools/promo/capture.cjs; OUT is where the shots' folders go (default: promo-out/ beside the checkout);
# PORT (4393); AFTER=<status file> waits for another of these to say "done" first.
cd "$(dirname "$0")/../.." || exit 1
NAME=$1
OUT=${OUT:-$(pwd)/../promo-out}
DIR=${2:-$OUT/$NAME}
PORT=${PORT:-4393}
mkdir -p "$OUT"
ST=$OUT/status_$NAME
echo waiting > "$ST"
if [ -n "$AFTER" ]; then while ! grep -q '^done' "$AFTER"; do sleep 10; done; fi
n=0; while [ $n -lt 4 ]; do if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" = "0" ]; then n=$((n+1)); else n=0; fi; sleep 3; done
echo shooting > "$ST"
node node_modules/.bin/vite preview --port "$PORT" --strictPort > "$OUT/preview_$NAME.log" 2>&1 &
SRV=$!
sleep 5
node tools/promo/capture.cjs "http://127.0.0.1:$PORT/" "tools/promo/shots/$NAME.js" "$DIR" > "$OUT/log_$NAME.txt" 2>&1; R=$?
kill $SRV
echo "done $R" > "$ST"
