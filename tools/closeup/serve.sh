#!/bin/bash
# Sourced by run.sh and budget.sh (agent closeup): serve $DIST on port 4213 in its own process group, stopped on exit.
# It refuses to start if the port is taken: a server left over from an earlier run would otherwise be measured instead.
if curl -s -o /dev/null http://127.0.0.1:4213/; then echo "port 4213 is in use: stop that server first" >&2; exit 3; fi
setsid node node_modules/vite/bin/vite.js preview --outDir "$DIST" --port 4213 --strictPort --host 127.0.0.1 >/dev/null 2>&1 &
PREV=$!
trap 'kill -- -$PREV 2>/dev/null; kill $PREV 2>/dev/null' EXIT
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:4213/ && break; sleep 1; done
curl -s http://127.0.0.1:4213/ | cmp -s - "$DIST/index.html" || { echo "port 4213 is not serving $DIST" >&2; exit 4; }
