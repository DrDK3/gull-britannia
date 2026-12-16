// Agent castleway's before-and-after views (St Petrox and its yard, Warfleet's crossing, the castle's paths):
//   node tools/castleway/mk.cjs <prefix> [only] > steps.json
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:<port>/ <outdir> steps.json   (QUERY='?quality=high' too)
// Helpers: tools/review4/helper.js and tools/look3/helper.js (S.cam, S.sky).
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8');
const look = fs.readFileSync(path.join(__dirname, '../look3/helper.js'), 'utf8');
const p = process.argv[2] || 'x';
const only = process.argv[3];
const W = 9000;
// A camera at (e, n) `up` m over what is drawn there (or over the water), looking at (te, tn, th).
const cam = (e, n, up, te, tn, th) => `(() => { const w = S.g.mission.world; const h = Math.max(w.footAt(${e}, ${n}), w.waterLevel) + ${up}; S.cam([${e}, ${n}, h], [${te}, ${tn}, ${th}]); return +h.toFixed(2); })()`;
const views = {
  petrox: [
    ['petrox_air', cam(430, -600, 55, 508, -648, 10)],
    ['petrox_north', cam(494, -631, 1.8, 504, -648, 13)],
    ['petrox_south', cam(522, -662, 1.8, 502, -650, 13)],
    ['petrox_west', cam(482, -660, 6, 506, -646, 12)],
    ['petrox_river', cam(505, -595, 4, 512, -646, 12)],
  ],
  petrox2: [
    ['petrox_door', cam(504, -632, 1.8, 501, -646, 12)],
    ['petrox_westend', cam(497.5, -641, 1.8, 504, -657, 12.5)],
    ['petrox_oblique', cam(462, -700, 32, 506, -648, 12)],
  ],
  warfleet: [
    ['warfleet_lane', cam(-42, -644, 1.8, -18, -619, 7)],
    ['warfleet_gull', cam(15, -585, 22, -20, -622, 6)],
  ],
};
const steps = [{ eval: helper }, { eval: look }, { eval: "S.open('free', 'breeze'); S.sky(); 1" }];
for (const [k, list] of Object.entries(views)) {
  if (only && !only.split(',').includes(k)) continue;
  for (const [name, ev] of list) steps.push({ eval: ev, wait: W, shot: `${p}_${name}` });
}
process.stdout.write(JSON.stringify(steps, null, 1));
