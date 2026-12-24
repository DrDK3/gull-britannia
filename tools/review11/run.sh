#!/bin/bash
# The eleventh fresh-eyes review's pictures: S=<scratch> tools/review11/run.sh <piece>…
# Needs a preview of dist/ on port 4365. A piece is a step file $S/raw/<piece>.json (tools/review11/mk.cjs) for
# tools/shoot.cjs on Balanced, or on Smooth if its name starts with p; or v:<visitor>[,<visitor>] for the front door
# (tools/review11/visitor.cjs, the device's own size; D:<visitor> for the landing page only). PNGs land in $S/raw and
# become JPEGs at quality 85 in docs/screenshots/review-11.
cd "$(dirname "$0")/../.." || exit 1
S=${S:?set S to your scratch directory}; export S
raw=$S/raw; out=docs/screenshots/review-11; mkdir -p "$raw" "$out"
U=http://127.0.0.1:4365/
for p in "$@"; do
  case $p in
    v:*|D:*) l=${p#?:}; only=; [ "${p%%:*}" = D ] && only=1
       DOOR_ONLY=$only tools/review11/turn.sh "$raw/v_${l%%,*}$only.log" node tools/review11/visitor.cjs "$U" "$raw" ${l//,/ } ;;
    *) gfx=balanced; case $p in p*) gfx=performance ;; esac
       TITLE_MS=900000 GFX=$gfx W=960 H=540 tools/review11/turn.sh "$raw/$p.log" node tools/shoot.cjs "$U" "$raw" "$raw/$p.json" ;;
  esac
  echo "== $p"
  for f in "$raw"/*.png; do
    [ -e "$f" ] || continue
    convert "$f" -quality 85 "$out/$(basename "${f%.png}").jpg" && rm "$f"
  done
done
