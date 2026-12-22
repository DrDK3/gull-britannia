#!/usr/bin/env bash
# The score to listen to (agent maestro): one file a cue (calm, and each file's trouble at each rung), every sting in
# File 1's key, and a two-minute reel. WAV and MP3 of each, at the game's balance raised alike (render.ts LISTEN_DB).
#   tools/music/audition.sh <outdir>
set -euo pipefail
out="${1:?usage: tools/music/audition.sh <outdir>}"
cd "$(dirname "$0")/../.."
mkdir -p "$out"
npx tsx tools/music/render.ts "$out" all
npx tsx tools/music/render.ts "$out" cadence:m1 sting:objective:m1 sting:deliver:m1 sting:medal:m1 sting:complete:m1 sting:lost:m1
npx tsx tools/music/reel.ts "$out/reel.wav"
