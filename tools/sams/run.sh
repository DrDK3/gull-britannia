#!/bin/bash
# tools/sams/run.sh <balanced|performance|ultra> <steps.json> <raw dir> <jpeg dir>: agent sams' pictures of the built game,
# served here on port 4385. One browser at a time on the machine: it waits until none (by process name) has been seen for
# seven readings 3 s apart, and gives way if another appears as this one starts. JPEGs of 960x540 land in <jpeg dir>.
cd "$(dirname "$0")/../.." || exit 1
gfx=${1:?preset}; steps=${2:?steps}; raw=${3:?raw dir}; out=${4:?jpeg dir}
mkdir -p "$raw" "$out"
mine() { case "$(readlink /proc/$1/cwd 2>/dev/null)" in "$PWD"*) return 0 ;; esac; return 1; }
quiet() { local q=0; until [ "$q" -ge 7 ]; do if [ -z "$(pgrep -x 'chrome|headless_shell')" ]; then q=$((q + 1)); else q=0; fi; sleep 3; done; sleep $((RANDOM % 7)); [ -z "$(pgrep -x 'chrome|headless_shell')" ] || quiet; }
node node_modules/.bin/vite preview --port 4385 --strictPort > "$raw/serve.log" 2>&1 & spid=$!
trap 'kill $spid 2>/dev/null' EXIT
sleep 4
for _ in $(seq 1 40); do
  quiet
  echo "start $(date +%T)"
  if [ -n "$CMD" ]; then bash -c "$CMD" > "$raw/$(basename "${steps%.json}").log" 2>&1 & else
  TITLE_MS=900000 GFX=$gfx W=${W:-960} H=${H:-540} node tools/shoot.cjs "http://127.0.0.1:4385/" "$raw" "$steps" > "$raw/$(basename "${steps%.json}")-$gfx.log" 2>&1 & fi
  pid=$!; clash=
  for _ in 1 2 3 4 5 6; do sleep 3; for b in $(pgrep -x 'chrome|headless_shell'); do mine "$b" || { [ -d "/proc/$b" ] && clash=$b; }; done; [ -n "$clash" ] && break; done
  if [ -n "$clash" ]; then echo "another browser ($clash): giving way"; pkill -P $pid; kill $pid 2>/dev/null; wait $pid 2>/dev/null; sleep $((5 + RANDOM % 20)); continue; fi
  wait $pid; code=$?; echo "exit $code $(date +%T)"; break
done
for f in "$raw"/*.png; do [ -e "$f" ] && convert "$f" -resize 960x540 -quality 84 "$out/$(basename "${f%.png}").jpg" && rm "$f"; done
exit ${code:-9}
