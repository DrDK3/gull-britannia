#!/bin/bash
# The tenth fresh-eyes review's pictures: tools/review10/run.sh <piece>…   (after: node tools/review10/mk.cjs)
# A piece that starts with s is a studio sheet (the dev server); the rest are the built game (vite preview); both are
# served here on port 4349, one at a time. One browser at a time on the machine: it waits until none (by process name)
# has been seen six times running, 3 s apart, and gives way if another appears in the first 30 s. PNGs land in $RAW;
# each becomes a JPEG at quality 85 in docs/screenshots/review-10 (sheets 1440 wide, the rest 960×540). GFX: Balanced;
# a piece that starts with p is on Smooth, one with w at 1280×720 on the preset the game chooses for itself.
cd "$(dirname "$0")/../.." || exit 1
S=/tmp/claude-0/s/115872963749/scratchpad/agents/critic10
out=docs/screenshots/review-10
raw=${RAW:-$S/raw}
mkdir -p "$out" "$raw"
srv=
serve() {
  [ "$srv" = "$1" ] && return
  [ -n "$spid" ] && kill "$spid" && wait "$spid" 2>/dev/null
  if [ "$1" = dev ]; then node node_modules/.bin/vite --port 4349 --strictPort > "$S/serve.log" 2>&1 &
  else node node_modules/.bin/vite preview --port 4349 --strictPort > "$S/serve.log" 2>&1 & fi
  spid=$!; srv=$1; sleep 6
}
trap '[ -n "$spid" ] && kill $spid' EXIT
mine() { case "$(readlink /proc/$1/cwd 2>/dev/null)" in "$PWD"*|$S*) return 0 ;; esac; return 1; }
quiet() {
  local q=0
  until [ "$q" -ge 6 ]; do
    if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then q=$((q + 1)); else q=0; fi
    sleep 3
    # A few seconds at random at the end, then one look more: two that wait alike would start together and both give way.
    [ "$q" -eq 6 ] && sleep $((RANDOM % 9)) && [ -n "$(pgrep -x 'chrome|headless_shell')" ] && q=0
  done
}
turn=0
for p in "$@"; do
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
    # Up to four pieces a turn, one straight after another, while no other browser is up; then the queue again.
    [ "$turn" -ge 1 ] && sleep 2
    if [ "$turn" -ge 1 ] && [ "$turn" -lt 4 ] && [ -z "$(pgrep -x 'chrome|headless_shell')" ]; then :; else quiet; turn=0; fi
    case $p in s*) serve dev ;; *) serve preview ;; esac
    echo "== $p $(date +%T)"
    gfx=balanced; w=960; h=540; now=
    case $p in s*) gfx=; w=1440; h=810; now=1 ;; p*) gfx=performance ;; w*) gfx=; w=1280; h=720 ;; esac
    NOWAIT=$now TITLE_MS=900000 GFX=$gfx W=$w H=$h node tools/shoot.cjs "http://127.0.0.1:4349/$([ -n "$now" ] && echo 'studio.html?show=item:chip')" "$raw" "$raw/$p.json" > "$raw/$p.log" 2>&1 &
    pid=$!
    clash=
    for _ in 1 2 3 4 5 6 7 8 9 10; do
      sleep 3
      for b in $(pgrep -x 'chrome|headless_shell'); do mine "$b" || { [ -d "/proc/$b" ] && clash=$b; }; done
      [ -n "$clash" ] && break
    done
    if [ -n "$clash" ]; then
      echo "another browser ($clash): giving way"; pkill -P $pid; kill $pid 2>/dev/null; wait $pid 2>/dev/null; turn=0; sleep $((5 + RANDOM % 26)); continue
    fi
    wait $pid; echo "exit $?"; turn=$((turn + 1))
    break
  done
  for f in "$raw"/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    size=960x540; case $(basename "$f") in s_*) size=1440x810 ;; esac
    [ "$f" -nt "$j" ] && convert "$f" -resize $size -quality 85 "$j"
  done
  echo "== $p done $(date +%T)"
done
