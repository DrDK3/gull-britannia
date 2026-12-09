#!/bin/bash
# Serves a built site on port 4213 and takes the close-to survey (agent closeup), one browser at a time.
#   tools/closeup/run.sh <dist dir> <out dir> [files...]    (QUERY="?quality=high" for the balanced preset)
set -u
DIST=$1; OUT=$2; shift 2
FILES=${*:-a b c d e f}
cd "$(dirname "$0")/../.."
npx vite preview --outDir "$DIST" --port 4213 --strictPort --host 127.0.0.1 >/dev/null 2>&1 &
PREV=$!
trap 'kill $PREV 2>/dev/null' EXIT
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:4213/ && break; sleep 1; done
for f in $FILES; do
  for i in $(seq 1 200); do pgrep -f "chrome|chromium" >/dev/null || break; sleep 5; done
  echo "== $f $(date +%T)"
  W=${W:-960} H=${H:-540} node tools/shoot.cjs http://127.0.0.1:4213/ "$OUT" tools/closeup/$f.json
done
