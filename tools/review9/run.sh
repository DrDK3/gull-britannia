#!/bin/bash
# The ninth fresh-eyes review's views: tools/review9/run.sh <url> <piece>…  (pieces from tools/review9/mk.cjs, in $RAW)
# One browser at a time: it waits until no Chromium (by process name) has been seen four times running, 3 s apart, and
# gives way if another appears in the first 30 s. PNGs land in $RAW (never committed); each becomes a 960×540 JPEG at
# quality 85 in docs/screenshots/review-9. Pieces run on Balanced (GFX=balanced); a name that starts with p on Smooth
# (GFX=performance); one that starts with w at 1280×720 with the preset the game chooses for itself.
url=$1
shift
cd "$(dirname "$0")/../.." || exit 1
out=docs/screenshots/review-9
raw=${RAW:-/tmp/claude-0/s/115872963749/scratchpad/agents/critic9/raw}
mkdir -p "$out" "$raw"
mine() { case "$(readlink /proc/$1/cwd 2>/dev/null)" in "$PWD"*|/tmp/claude-0/s/115872963749/scratchpad/agents/critic9*) return 0 ;; esac; return 1; }
quiet() {
  local q=0
  until [ "$q" -ge 4 ]; do
    if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then q=$((q + 1)); else q=0; fi
    sleep 3
  done
}
for p in "$@"; do
  for try in 1 2 3 4 5 6; do
    quiet
    echo "== $p $(date +%T)"
    gfx=balanced; w=960; h=540
    case $p in p*) gfx=performance ;; w*) gfx=; w=1280; h=720 ;; v*) gfx= ;; esac
    TITLE_MS=900000 GFX=$gfx W=$w H=$h node tools/shoot.cjs "$url" "$raw" "$raw/$p.json" > "$raw/$p.log" 2>&1 &
    pid=$!
    clash=
    for _ in 1 2 3 4 5 6 7 8 9 10; do
      sleep 3
      for b in $(pgrep -x 'chrome|headless_shell'); do mine "$b" || { [ -d /proc/$b ] && clash=$b; }; done
      [ -n "$clash" ] && break
    done
    if [ -n "$clash" ]; then
      echo "another browser ($clash): giving way"; pkill -P $pid; kill $pid; wait $pid 2>/dev/null; sleep $((20 + RANDOM % 26)); continue
    fi
    wait $pid; echo "exit $?"
    break
  done
  for f in "$raw"/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    [ "$f" -nt "$j" ] && convert "$f" -resize 960x540 -quality 85 "$j"
  done
  echo "== $p done $(date +%T)"
done
