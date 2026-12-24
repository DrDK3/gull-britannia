#!/bin/bash
# tools/ships/run.sh <preset> <outdir> <views, by a pattern>: the ships' pictures from the build in dist/ (preview on
# port 4369), when no other browser is up; gives way if one appears as it starts. PNGs become JPEGs.
cd "$(dirname "$0")/../.." || exit 1
busy() { pgrep -x 'chrome|headless_shell' | wc -l; }
node node_modules/.bin/vite preview --port 4369 --strictPort > /dev/null 2>&1 & srv=$!
trap 'kill $srv 2>/dev/null' EXIT
mkdir -p "$2"
while :; do
  calm=0
  while [ "$calm" -lt 5 ]; do [ "$(busy)" -eq 0 ] && calm=$((calm + 1)) || calm=0; sleep 3; done
  sleep $((RANDOM % 8)); [ "$(busy)" -eq 0 ] || continue
  echo "== start $(date +%T)"
  VIEWS=tools/ships/views.cjs node tools/shine/shots.cjs http://127.0.0.1:4369/ "$2" "$1" "$3" & pid=$!
  clash=
  for _ in 1 2 3 4 5 6; do
    sleep 3
    for b in $(pgrep -x 'chrome|headless_shell'); do case "$(readlink /proc/$b/cwd 2>/dev/null)" in "$PWD"*) ;; *) [ -d "/proc/$b" ] && clash=$b ;; esac; done
  done
  if [ -n "$clash" ]; then echo "giving way to $clash"; pkill -P $pid; kill $pid; wait $pid 2>/dev/null; sleep $((10 + RANDOM % 20)); continue; fi
  wait $pid; echo "exit $? $(date +%T)"; break
done
for f in "$2"/*.png; do convert "$f" -quality 82 "${f%.png}.jpg" && rm "$f"; done
