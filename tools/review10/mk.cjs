// Writes the tenth review's step files into $RAW: node tools/review10/mk.cjs, then tools/review10/run.sh <piece>…
// The page's hands are the ninth review's (tools/review9/mk.cjs: the literal stranger bundled for the browser).
const fs = require('fs');
const path = require('path');
process.env.RAW ||= '/tmp/claude-0/s/115872963749/scratchpad/agents/critic10/raw';
const RAW = process.env.RAW;
if (require.main === module) {
  const pieces = { ...require('./sheets.cjs'), ...require('./pieces.cjs') };
  for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(RAW, `${k}.json`), JSON.stringify(v));
  console.log(Object.keys(pieces).join(' '));
}
