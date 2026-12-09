#!/usr/bin/env bash
# (Re)start this agent's preview on port 4211, serving the given build directory (default dist/). Kills only the
# preview this script started before (its process id is kept in $PIDFILE).
dir=${1:-dist}
cd "$(dirname "$0")/../.." || exit 1
PIDFILE=${PIDFILE:-${TMPDIR:-/tmp}/water2-preview.pid}
if [ -f "$PIDFILE" ]; then
  old=$(cat "$PIDFILE")
  if [ -n "$old" ] && [ "$(readlink -f /proc/$old/cwd 2>/dev/null)" = "$(pwd -P)" ]; then
    pkill -P "$old" 2>/dev/null
    kill "$old" 2>/dev/null
  fi
fi
sleep 1
nohup npx vite preview --port 4211 --strictPort --host 127.0.0.1 --outDir "$dir" > "${PIDFILE%.pid}.log" 2>&1 &
echo $! > "$PIDFILE"
sleep 4
cat "${PIDFILE%.pid}.log"
