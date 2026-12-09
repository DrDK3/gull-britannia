#!/usr/bin/env bash
# (Re)start this agent's preview on port 4211, serving the given build directory (default dist/). Stops only a
# preview on 4211 whose working directory is this worktree (never another agent's).
dir=${1:-dist}
cd "$(dirname "$0")/../.." || exit 1
here=$(pwd -P)
for p in $(pgrep -f "vite preview --port 4211"); do
  [ "$(readlink -f /proc/$p/cwd 2>/dev/null)" = "$here" ] && kill "$p"
done
sleep 2
LOG=${LOG:-${TMPDIR:-/tmp}/water2-preview.log}
nohup npx vite preview --port 4211 --strictPort --host 127.0.0.1 --outDir "$dir" > "$LOG" 2>&1 &
sleep 5
cat "$LOG"
