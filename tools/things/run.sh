#!/bin/bash
# tools/things/run.sh <piece>…  (RAW: scratch for step files and PNGs; OUT: where the JPEGs go; DIST: a built game,
# default dist; GFX: balanced or performance). One browser at a time on the machine: it waits until none has been seen,
# by process name, for 20 s, and gives way if another appears as it starts.
cd "$(dirname "$0")/../.." || exit 1
port=4355; raw=${RAW:?}; out=${OUT:?}; dist=${DIST:-dist}; gfx=${GFX:-balanced}
mkdir -p "$raw" "$out"; rm -f "$raw"/*.png
RAW=$raw node tools/things/pieces.cjs > /dev/null || exit 1
trap '[ -n "$spid" ] && kill $spid' EXIT
serve() { [ "$srv" = "$1" ] && return; [ -n "$spid" ] && kill "$spid" && wait "$spid" 2>/dev/null
  if [ "$1" = dev ]; then node node_modules/.bin/vite --port $port --strictPort > "$raw/serve.log" 2>&1 &
  else node node_modules/.bin/vite preview --outDir "$dist" --port $port --strictPort > "$raw/serve.log" 2>&1 & fi
  spid=$!; srv=$1; sleep 6; }
quiet() { local q=0; until [ "$q" -ge 7 ]; do if [ -z "$(pgrep -x 'chrome|headless_shell')" ]; then q=$((q+1)); else q=0; fi; sleep 3; done; sleep $((RANDOM % 7)); }
for p in "$@"; do
  for try in 1 2 3 4 5 6; do
    quiet; [ -n "$(pgrep -x 'chrome|headless_shell')" ] && continue
    now=; w=960; h=540; url="http://127.0.0.1:$port/"
    case $p in s*) serve dev; now=1; w=1440; h=810; url="${url}studio.html?show=item:chip" ;; *) serve preview ;; esac
    echo "== $p $gfx $(date +%T)"
    NOWAIT=$now TITLE_MS=900000 GFX=$([ -z "$now" ] && echo "$gfx") W=$w H=$h timeout 3000 node tools/shoot.cjs "$url" "$raw" "$raw/$p.json" > "$raw/$p.$gfx.log" 2>&1
    e=$?; echo "exit $e"; [ $e -eq 0 ] && break
  done
  for f in "$raw"/*.png; do [ -f "$f" ] && convert "$f" -quality 84 "$out/$(basename "${f%.png}").jpg" && rm "$f"; done
done
