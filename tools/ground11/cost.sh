#!/bin/bash
# tools/ground11/cost.sh <url> <tag>: frame times (perf.json) and the budget's counts at the New Ground, both presets, into $S.
S=${S:?set S}; url=$1; tag=$2; here=$(dirname "$0")
for g in balanced performance; do
  mkdir -p "$S/$tag-perf"
  W=960 H=540 GFX=$g "$here/../review11/turn.sh" "$S/$tag-perf-$g.log" node tools/shoot.cjs "$url" "$S/$tag-perf" "$S/raw/perf.json"
  "$here/../review11/turn.sh" "$S/$tag-budget-$g.log" node tools/budget.cjs "$url" "$S/$tag-budget-$g.json" $g x3_new_ground,x4_new_ground_near,s05_town_roofs_oblique
done
