#!/bin/bash
# final.sh <shots file> <plan>: the film's frames at full size, each shot in a page of its own, from this checkout's
# dist/ as built. The plan is a text file, a shot a line: "<shot> <from> <seconds>", where <from> is seconds into what
# the shot sets up ("-" for the shot's own) and <seconds> how long to take ("-" for the shot's own); a line that
# begins with # is passed over, and so is a shot whose directory already holds its frames (take it again by removing
# them). It waits until no other browser runs, before every page.
# Environment as tools/promo/capture.cjs (W, H, GFX, JPEG); OUT is where the frames go, in <OUT>/<TAG>/<shot>/
# (TAG: final); PORT (4393); AFTER=<status file> waits for another of these to say "done" first.
cd "$(dirname "$0")/../.." || exit 1
FILE=$1
PLAN=$2
TAG=${TAG:-final}
# The shots file by its name in tools/promo/shots/, or a file of its own (a copy kept still while the shots are worked on).
SHOTS=tools/promo/shots/$FILE.js
if [ -f "$FILE" ]; then SHOTS=$FILE; fi
OUT=${OUT:-$(pwd)/../promo-out}
PORT=${PORT:-4393}
mkdir -p "$OUT/$TAG"
ST=$OUT/status_$TAG
LOG=$OUT/log_$TAG.txt
echo waiting > "$ST"
if [ -n "$AFTER" ]; then while ! grep -q '^done' "$AFTER"; do sleep 10; done; fi
quiet() { n=0; while [ $n -lt 4 ]; do if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" = "0" ]; then n=$((n+1)); else n=0; fi; sleep 3; done; }
quiet
node node_modules/.bin/vite preview --port "$PORT" --strictPort > "$OUT/preview_$TAG.log" 2>&1 &
SRV=$!
sleep 5
R=0
while read -r shot from secs; do
  case "$shot" in ''|\#*) continue ;; esac
  if [ -f "$OUT/$TAG/$shot/done" ]; then continue; fi
  quiet
  echo "shooting $shot" > "$ST"
  echo "==== $shot $from $secs" >> "$LOG"
  # (SECONDS is the shell's own clock: it is given to the capture through env, never set here.)
  E=("ONLY=$shot")
  if [ "$from" != "-" ]; then E+=("FROM_S=$from"); fi
  if [ "$secs" != "-" ]; then E+=("SECONDS=$secs"); fi
  env "${E[@]}" node tools/promo/capture.cjs "http://127.0.0.1:$PORT/" "$SHOTS" "$OUT/$TAG" >> "$LOG" 2>&1 < /dev/null
  rc=$?
  if [ $rc -eq 0 ]; then echo "$from $secs" > "$OUT/$TAG/$shot/done"; else R=$rc; fi
done < "$PLAN"
kill $SRV
echo "done $R" > "$ST"
