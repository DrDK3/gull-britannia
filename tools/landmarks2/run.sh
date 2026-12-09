#!/bin/bash
# Serves a built site on port 4219 and runs steps files one after another (agent landmarks2).
#   tools/landmarks2/run.sh <dist dir> <out dir> <file> [file...]   (W, H, QUERY as for tools/shoot.cjs)
set -u
DIST=$1; OUT=$2; shift 2
cd "$(dirname "$0")/../.."
if curl -s -o /dev/null http://127.0.0.1:4219/; then echo "port 4219 is in use" >&2; exit 3; fi
setsid node node_modules/vite/bin/vite.js preview --outDir "$DIST" --port 4219 --strictPort --host 127.0.0.1 >/dev/null 2>&1 &
PREV=$!
trap 'kill -- -$PREV 2>/dev/null; kill $PREV 2>/dev/null' EXIT
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:4219/ && break; sleep 1; done
for f in "$@"; do
  echo "== $f $(date +%T)"
  W=${W:-960} H=${H:-540} node tools/shoot.cjs http://127.0.0.1:4219/ "$OUT" tools/landmarks2/$f.json
done
