#!/bin/bash
# The front-door round's views: tools/frontdoor/run.sh <url> <outdir> <piece>…  (pieces: a b c g s phone)
# One browser of ours at a time (the pieces run one after another). PNGs land in <outdir>/raw (not committed);
# each is turned into a JPEG at quality 88 in <outdir>. W and H set the size (960×540 by default; phone is 390×844).
url=$1
out=$2
shift 2
cd "$(dirname "$0")/../.." || exit 1
mkdir -p "$out/raw"
for p in "$@"; do
  echo "== $p $(date +%T)"
  case $p in
    phone) NOWAIT=1 QUERY='?landing' W=390 H=844 node tools/shoot.cjs "$url" "$out/raw" tools/frontdoor/phone.json ;;
    *) W=${W:-960} H=${H:-540} node tools/shoot.cjs "$url" "$out/raw" "tools/frontdoor/$p.json" ;;
  esac
  for f in "$out"/raw/*.png; do
    j="$out/$(basename "${f%.png}").jpg"
    [ "$f" -nt "$j" ] && convert "$f" -quality 88 "$j"
  done
  echo "== $p done $(date +%T)"
done
