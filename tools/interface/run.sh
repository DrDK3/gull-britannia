#!/bin/bash
# Takes the interface agent's views: tools/interface/run.sh <url> <outdir> [names…]
# One browser at a time: waits for any other Chromium on the machine to finish before each run.
url=$1
out=$2
shift 2
names=${*:-menus gates day dusk watch ends subs landing trial}
cd "$(dirname "$0")/../.." || exit 1
for n in $names; do
  for i in $(seq 1 200); do pgrep -f "chrome|chromium" >/dev/null || break; sleep 5; done
  echo "== $n"
  if [ "$n" = landing ]; then
    NOWAIT=1 QUERY='?landing' W=390 H=844 node tools/shoot.cjs "$url" "$out" "tools/interface/$n.json"
  else
    W=${W:-960} H=${H:-540} node tools/shoot.cjs "$url" "$out" "tools/interface/$n.json"
  fi
done
