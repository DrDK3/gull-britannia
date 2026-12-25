#!/bin/bash
# tools/ships/preview.sh <vessel> <outdir> [near|far|solid]: six views of a vessel by tools/ships/preview.ts, on one sheet.
v=${1:?a vessel}; d=${2:?an output directory}; t=${3:-near}
[ -d "$d" ] || { echo "no such directory: $d"; exit 1; }
cd "$(dirname "$0")/../.." || exit 1
L=25; [ "$v" = cardiff ] || [ "$v" = dartmouth ] && L=15; [ "$v" = float ] && L=13; [ "$v" = berry ] || [ "$v" = gilbert ] && L=10; [ "$v" = greenway ] && L=7; [ "$v" = tug ] && L=5; [ "$v" = paddler ] || [ "$v" = totnes ] && L=17; [ "$v" = tanker ] && L=20
i=0; f=()
for e in "$((L*7/10+6)),9,$((-L-6)) 0,2,-6" "$((L+6)),5,4 0,2.5,0" "-16,8,$((L+8)) 0,2,6" "9,7,$((L*2/5-12)) -1,3,$((L*3/5))" "-8,6,$((-L)) 0,2,$((-L*2/3+3))" "$((L*2)),16,-20 0,2,0"; do
  i=$((i+1)); f+=("$d/pv_$i.ppm"); node node_modules/.bin/tsx tools/ships/preview.ts "$v" "$d/pv_$i.ppm" $e "$t" > "$d/pv_$i.log" 2>&1 &
done; wait
cat "$d/pv_1.log"
montage "${f[@]}" -tile 2x -geometry 960x540+4+4 -quality 88 "$d/pv_${v}_$t.jpg"
