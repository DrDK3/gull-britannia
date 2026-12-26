#!/bin/bash
# tools/review12/run.sh <out dir> <file of batches>: each line "<name> <preset> <sky: day|eve|night> <views, by a pattern>" is one browser, in
# turn, through tools/houses/run.sh (PORT 4365); a batch whose log ends in "exit 0" is not taken twice.
# The views: first.json and places.cjs beside this, near.json for item 4. Pictures in <out dir>/<name>/.
here=$(cd "$(dirname "$0")" && pwd); out=$1; list=$2
[ -n "$out" ] && [ -f "$list" ] || { echo "an output directory and a list"; exit 1; }
mkdir -p "$out"
while read -r name preset sky want; do
  [ -n "$name" ] || continue
  grep -q "== exit 0" "$out/$name.log" 2>/dev/null && continue
  SKY=$sky; [ "$SKY" = day ] && SKY=
  VIEW="$(SUN=$SKY node -e "const f=require('fs');const d='$here/';const {V}=require(d+'places.cjs');const r=(x)=>f.existsSync(d+x)?JSON.parse(f.readFileSync(d+x,'utf8')):{};const o={...r('first.json'),...r('near.json'),...V};if(process.env.SUN)for(const k in o)o[k]={...o[k],sun:process.env.SUN};process.stdout.write(JSON.stringify(o))")" \
  PORT=4365 bash "$here/../houses/run.sh" preview node "$here/../houses/shots.cjs" http://127.0.0.1:4365/ "$out/$name" "$preset" "$want" > "$out/$name.log" 2>&1
done < "$list"
