// Writes the steps files for the second Kingswear round (agent kingswear2): node tools/kingswear2/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   tools/kingswear2/run.sh <dist dir> <outdir> tools/kingswear2/<file>.json
// The helpers are the first round's (tools/kingswear/mk.cjs, from tools/grounds/mk.cjs): `at`, the gull in the air at
// (e, n, h m ODN) looking at (te, tn); `foot`, standing on what is there; `look`, dh m over the ground. The HUD is
// hidden and the game frozen in each wait.
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
// The first round's prefix: the helpers, starting free flight, hiding the HUD (everything before its first shot).
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const W = 6000;
const shot = (name, src) => ({ eval: src, wait: W, shot: name });
const A = (name, ...a) => shot(name, `S.at(${a.join(', ')})`);
const L = (name, ...a) => shot(name, `S.look(${a.join(', ')})`);
const F = (name, ...a) => shot(name, `S.foot(${a.join(', ')})`);

// The views the brief asks for (positions: metres east and north of the RDYC; heights m ODN for `at`).
const V = {
  v01: A('v01_from_river', -70, 10, 14, 90, 120),
  v02: A('v02_above_station', 0, 30, 45, 190, 230),
  v03: L('v03_from_footbridge', 192, 204, 8, 60, 100),
  v04: F('v04_platform_shed', 40, 81, 140, 150),
  v05: F('v05_platform_canopy', 72, 103, 170, 175),
  v06: L('v06_forecourt_from_slip', 6, 28, 3, 32, 72),
  v07: F('v07_square', 18, 22, 40, 60),
  v08: F('v08_fore_street', 128, 118, 70, 80),
  v09: F('v09_higher_street', 96, 30, 50, 60),
  v10: A('v10_from_bayards_cove', -330, 40, 14, 120, 60),
  v11: L('v11_creek', 220, 300, 25, 340, 380),
  v12: A('v12_yard_above', 110, 140, 62, 235, 265),
  v13: A('v13_hillside', -40, 160, 55, 250, 40),
};

const files = {};
files.day = [...prefix, ...Object.values(V)];
files.iter = [...prefix, V.v02, V.v04, V.v05];
files.station = [...prefix, V.v01, V.v02, V.v03, V.v04, V.v05, V.v06];
files.village = [...prefix, V.v07, V.v08, V.v09, V.v10, V.v11, V.v12, V.v13];
for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(files).join(' '));
