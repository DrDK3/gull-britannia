#!/bin/bash
# tools/sams/pv.sh <out.jpg> <subject> <fine> <fov> <lay|-> "<eye> <at>"...: several views by tools/sams/preview.ts on one sheet.
o=${1:?out}; s=$2; f=$3; v=$4; l=$5; shift 5; [ "$l" = - ] && l=
d=$(mktemp -d "$(dirname "$o")/pv.XXXX"); i=0; a=()
for e in "$@"; do i=$((i + 1)); a+=("$d/$i.ppm"); node node_modules/.bin/tsx tools/sams/preview.ts "$s" "$d/$i.ppm" $e "$f" "$v" "$l" > "$d/$i.log" 2>&1 & done; wait
cat "$d/1.log" | tail -4
montage "${a[@]}" -tile 2x -geometry "${GEO:-800x450}+3+3" -quality 88 "$o"; rm -r "$d"
