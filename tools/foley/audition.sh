#!/usr/bin/env bash
# Everything a person needs to listen through the effects: a reel for each family (each sound three times, three
# takes, with a play's spread), and three one-minute scenes mixed as the game mixes them. WAV and MP3 beside each.
#
#   tools/foley/audition.sh <outdir>
#
# Reels: reel-gull, reel-people, reel-mission, reel-alert, reel-world, reel-file3 … reel-file6.
# Scenes: scene-quay (the Boat Float on a calm morning), scene-river (high over the river in a breeze),
#         scene-below (below decks in S-197). Each prints its loudness (LUFS) and true peak.
set -euo pipefail
out="${1:?usage: tools/foley/audition.sh <outdir>}"
here="$(cd "$(dirname "$0")/../.." && pwd)"
mkdir -p "$out"
tsx="$here/node_modules/.bin/tsx"
for g in gull people mission alert world file3 file4 file5 file6; do
  "$tsx" "$here/tools/foley/render.ts" "$out" group "$g"
done
for s in quay river below; do
  "$tsx" "$here/tools/foley/render.ts" "$out" scene "$s" 60
done
"$tsx" "$here/tools/foley/measure.ts" --md > "$out/measured.md"
echo "Written to $out (measured.md has every effect's figures)."
