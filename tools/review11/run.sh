#!/bin/bash
# The eleventh fresh-eyes review's pictures: S=<scratch> tools/review11/run.sh <turn>…
# Needs a preview of dist/ on port 4365. A turn is one or more pieces joined with + that share one wait for the machine's
# one browser (turn.sh). A piece is a step file $S/raw/<piece>.json (tools/review11/mk.cjs) for tools/shoot.cjs on
# Balanced, or on Smooth if its name starts with p; v:<visitor>[,<visitor>] the front door (visitor.cjs, the device's
# own size; D:<visitor> its landing page only); load; or budget. PNGs land in $S/raw and become JPEGs at quality 85 in
# docs/screenshots/review-11. After each turn it leaves the machine to the others for four minutes.
cd "$(dirname "$0")/../.." || exit 1
S=${S:?set S to your scratch directory}; export S
mkdir -p "$S/raw" docs/screenshots/review-11
for t in "$@"; do tools/review11/turn.sh "$S/turn_$(date +%H%M%S).log" tools/review11/piece.sh ${t//+/ }; sleep 250; done
