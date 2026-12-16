// Agent landmarks4's before-and-after views (Dartmouth station's jetty and pontoon, Warfleet, the way to the castle):
//   node tools/landmarks4/mk.cjs <prefix> [only] > steps.json
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:<port>/ <outdir> steps.json   (QUERY='?quality=high' too)
// Helpers: tools/review4/helper.js and tools/look3/helper.js (S.cam, S.sky, S.stand).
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
  station: [
    ['station_air', cam(-205, 300, 45, -258, 357, 2)],
    ['station_gull', cam(-228, 398, 16, -258, 356, 2)],
    ['station_road', cam(-276.5, 330, 1.8, -258, 357, 3.5)],
    ['station_road_n', cam(-274, 395, 1.8, -258, 355, 2.5)],
    ['station_river', cam(-200, 352, 2.5, -262, 358, 3)],
  ],
  warfleet: [
    ['warfleet_air', cam(150, -520, 60, -20, -630, 5)],
    ['warfleet_river', cam(12, -606, 3, -6, -629, 6)],
    ['warfleet_gull', cam(40, -600, 20, -10, -630, 6)],
    ['warfleet_road', cam(-16, -646, 1.8, -5, -628, 7)],
  ],
  castle: [
    ['castle_air', cam(300, -520, 70, 480, -650, 10)],
    ['castle_river', cam(470, -560, 4, 515, -650, 12)],
    ['petrox_path', cam(488, -652, 1.8, 505, -646, 12)],
    ['petrox_west', cam(480, -645, 8, 506, -648, 12)],
  ],
};
const steps = [{ eval: helper }, { eval: look }, { eval: "S.open('free', 'breeze'); S.sky(); 1" }];
for (const [k, list] of Object.entries(views)) {
  if (only && !only.split(',').includes(k)) continue;
  for (const [name, ev] of list) steps.push({ eval: ev, wait: W, shot: `${p}_${name}` });
}
process.stdout.write(JSON.stringify(steps, null, 1));
