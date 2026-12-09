#!/usr/bin/env bash
# Run water2 shot lists one after another, each only once no other browser is running (the machine is shared).
#   tools/water2/run.sh <outdir> <list> [<list> …]      (QUERY, W, H pass through to tools/shoot.cjs)
out=$1; shift
cd "$(dirname "$0")/../.." || exit 1
for l in "$@"; do
  for i in $(seq 1 360); do pgrep -f "chrome|chromium" >/dev/null || break; sleep 5; done
  echo "== $l $(date +%T)"
  W=${W:-960} H=${H:-540} node tools/shoot.cjs "${URL:-http://127.0.0.1:4211/}" "$out" "tools/water2/$l.json"
done
echo "== done $(date +%T)"
