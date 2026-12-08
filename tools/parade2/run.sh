#!/usr/bin/env bash
# Serve a built game on port 4207 and take File 2's parade pictures (agent parade2).
#   tools/parade2/run.sh <dist dir> <out dir> [a b c d]     (W, H and QUERY as for tools/shoot.cjs; default 960×540)
# Waits for any other browser on the machine to finish first.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
dist="$(cd "$1" && pwd)"
out="$2"
shift 2
sets="${*:-a b c d}"
node "$here/mk.cjs" >/dev/null
for i in $(seq 1 200); do pgrep -f "chrome|chromium" >/dev/null || break; sleep 5; done
pkill -f -- "--port 4207 --strictPort" 2>/dev/null; sleep 1
(cd "$root" && exec npx vite preview --outDir "$dist" --port 4207 --strictPort --host 127.0.0.1) >/dev/null 2>&1 &
srv=$!
# (npx's child outlives a plain kill of npx, and a stale server would answer the next run: end them all by the port.)
trap 'kill $srv 2>/dev/null; pkill -f -- "--port 4207 --strictPort" 2>/dev/null' EXIT
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:4207/ && break; sleep 1; done
for s in $sets; do
  W="${W:-960}" H="${H:-540}" node "$root/tools/shoot.cjs" http://127.0.0.1:4207/ "$out" "$here/$s.json"
done
