#!/bin/bash
# Serve a built copy of the game on port 4331 and run a command against it (http://127.0.0.1:4331/), waiting first until
# no Chromium has run on four readings (the machine is shared; by process name). Only the server started here is stopped.
# Usage: tools/kingswear7/run.sh <dist dir> <command> [args...]
set -u
DIST=$1
shift
if curl -s -o /dev/null http://127.0.0.1:4331/; then echo "port 4331 is already served: stopping" >&2; exit 1; fi
quiet=0
while [ $quiet -lt 4 ]; do
  if [ "$(pgrep -x 'chrome|headless_shell' | wc -l)" -eq 0 ]; then quiet=$((quiet + 1)); else quiet=0; fi
  sleep 3
done
node node_modules/.bin/vite preview --port 4331 --strictPort --outDir "$DIST" > /dev/null 2>&1 &
SRV=$!
sleep 4
"$@"
CODE=$?
kill $SRV 2> /dev/null
wait $SRV 2> /dev/null
exit $CODE
