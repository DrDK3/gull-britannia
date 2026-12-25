#!/bin/bash
# The pieces of one turn, one after another (called by run.sh, inside turn.sh): see run.sh.
S=${S:?set S to your scratch directory}; raw=$S/raw; out=docs/screenshots/review-11; U=http://127.0.0.1:4365/
for p in "$@"; do
  echo "== $p $(date +%T)"
  case $p in
    v:*|D:*) l=${p#?:}; only=; [ "${p%%:*}" = D ] && only=1
       DOOR_ONLY=$only node tools/review11/visitor.cjs "$U" "$raw" ${l//,/ } > "$raw/v_${l//,/_}$only.log" 2>&1 ;;
    trackpad) node tools/review11/trackpad.cjs "$U" "$raw" > "$raw/trackpad.log" 2>&1 ;;
    load) node tools/measure-load.cjs "$U" 3 > "$raw/load.log" 2>&1 ;;
    budget) node tools/budget.cjs "$U" "$raw/budget_balanced.json" balanced > "$raw/budget_b.log" 2>&1; node tools/budget.cjs "$U" "$raw/budget_smooth.json" performance > "$raw/budget_p.log" 2>&1 ;;
    *) gfx=balanced; case $p in p*) gfx=performance ;; esac
       TITLE_MS=900000 GFX=$gfx W=960 H=540 node tools/shoot.cjs "$U" "$raw" "$raw/$p.json" > "$raw/$p.log" 2>&1 ;;
  esac
  echo "exit $?"
  for f in "$raw"/*.png; do
    [ -e "$f" ] && convert "$f" -quality 85 "$out/$(basename "${f%.png}").jpg" && rm "$f"
  done
done
