#!/bin/bash
# sound.sh <cues.json> <out.wav>: the film's soundtrack (tools/promo/sound.cjs) on a dev server of this checkout.
# It waits until no other browser runs. PORT (4395); OUT for its log and status (default: beside the wav);
# AFTER=<status file> waits for a shoot.sh to say "done" first.
cd "$(dirname "$0")/../.." || exit 1
CUES=$1
WAV=$2
PORT=${PORT:-4395}
OUT=${OUT:-$(dirname "$WAV")}
ST=$OUT/status_sound
LOG=$OUT/log_sound.txt
: > "$LOG"
echo waiting > "$ST"
if [ -n "$AFTER" ]; then while ! grep -q '^done' "$AFTER"; do sleep 10; done; fi
n=0; while [ $n -lt 4 ]; do if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" = "0" ]; then n=$((n+1)); else n=0; fi; sleep 3; done
node node_modules/.bin/vite --port "$PORT" --strictPort > "$OUT/dev_sound.log" 2>&1 &
SRV=$!
sleep 8
echo rendering > "$ST"
R=0
node tools/promo/sound.cjs "http://127.0.0.1:$PORT/" "$CUES" "$WAV" >> "$LOG" 2>&1 || R=$?
kill $SRV
echo "done $R" > "$ST"
