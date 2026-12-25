#!/bin/bash
# tools/fronts/sheet.sh <dir of pictures> <out.jpg> <columns> <width> <files...>: a contact sheet, each picture named.
dir=$1; out=$2; cols=$3; w=$4; shift 4
args=(); for f in "$@"; do [ -f "$dir/$f.jpg" ] && args+=(-label "$f" "$dir/$f.jpg"); done
montage "${args[@]}" -tile "${cols}x" -resize "${w}x" -geometry +3+3 -pointsize 13 -background '#222' -fill white -quality 80 "$out"
