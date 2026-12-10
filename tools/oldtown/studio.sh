#!/bin/bash
# Gull Britannia (oldtown): pictures of the landmarks studio (src/render/landmarks67/studio.ts) for each view given,
# one browser at a time, against a dev server on port ${PORT:-4235}.
#   tools/oldtown/studio.sh <outdir> "sevenstars&view=street" "cherub&view=gull" …
out=$1
shift
cd "$(dirname "$0")/../.." || exit 1
mkdir -p "$out"
steps="$out/studio-steps.json"
echo '[{"eval":"new Promise(r=>{const i=setInterval(()=>{if(window.__studio67&&window.__studio67.ready){clearInterval(i);r(window.__studio67)}},200)})","wait":500,"shot":"studio"}]' > "$steps"
for v in "$@"; do
  n=$(echo "$v" | tr '&=' '__')
  NOWAIT=1 W=${W:-640} H=${H:-400} QUERY="?show=$v" timeout 300 node tools/shoot.cjs "http://127.0.0.1:${PORT:-4235}/landmarks67.html" "$out/tmp" "$steps" 2>&1 | grep -E "eval|rror" | head -3
  mv "$out/tmp/studio.png" "$out/$n.png" 2>/dev/null
done
