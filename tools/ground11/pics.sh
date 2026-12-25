#!/bin/bash
# tools/ground11/pics.sh <url> <out> <piece> [preset…]: the pictures of one step file (S=<scratch>), as JPEG 960x540.
S=${S:?set S}; url=$1; out=$2; piece=$3; shift 3
for g in ${@:-balanced performance}; do
  mkdir -p "$S/$out/$g"
  W=960 H=540 GFX=$g "$(dirname "$0")/../review11/turn.sh" "$S/$out-$piece-$g.log" node tools/shoot.cjs "$url" "$S/$out/$g" "$S/raw/$piece.json"
  grep -iE "shader error|not valid|error" "$S/$out-$piece-$g.log" | head -5
done
