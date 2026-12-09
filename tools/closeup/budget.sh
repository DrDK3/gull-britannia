#!/bin/bash
# Serves a built site on port 4213 and measures the brief's five views (agent closeup), after any other browser.
#   tools/closeup/budget.sh <dist dir> <out.json> <preset>
set -u
DIST=$1; OUT=$2; PRESET=$3
VIEWS=${VIEWS:-s02_boat_float,s05_town_roofs_oblique,s08_lower_ferry,m1_opening,m6_opening}
cd "$(dirname "$0")/../.."
npx vite preview --outDir "$DIST" --port 4213 --strictPort --host 127.0.0.1 >/dev/null 2>&1 &
PREV=$!
trap 'kill $PREV 2>/dev/null' EXIT
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:4213/ && break; sleep 1; done
for i in $(seq 1 400); do pgrep -f "chrome|chromium" >/dev/null || break; sleep 5; done
echo "== budget $PRESET $DIST $(date +%T)"
node tools/budget.cjs http://127.0.0.1:4213/ "$OUT" "$PRESET" "$VIEWS"
