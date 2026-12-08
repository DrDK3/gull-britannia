#!/usr/bin/env bash
# Serves a build on port 4206 and takes the camera views into <outdir>, one steps file after another, at 960×540 (W and H to change it).
#   tools/camera/run.sh <built dir> <outdir> [gates cases perches]
set -u
cd "$(dirname "$0")/../.."
dir=$1
out=$2
shift 2
logs=${LOGS:-/tmp}/camera-$(basename "$out")
mkdir -p "$logs"
runs=${*:-gates cases perches}
npx vite preview --port 4206 --strictPort --host 127.0.0.1 --outDir "$dir" > "$logs/preview.log" 2>&1 &
pv=$!
sleep 4
for r in $runs; do
  for i in $(seq 1 200); do pgrep -f "chrome|chromium" > /dev/null || break; sleep 5; done
  W=${W:-960} H=${H:-540} node tools/shoot.cjs http://127.0.0.1:4206/ "$out" "tools/camera/$r.json" > "$logs/$r.log" 2>&1
  echo "$r exit $?" >> "$logs/done"
done
kill $pv
