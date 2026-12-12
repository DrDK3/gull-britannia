// Steps for kingswear4's before and after pictures (tools/shoot.cjs), from the review's helper (tools/review4/helper.js)
// and the fifth review's Kingswear views (tools/review5/mk.cjs), with a few of the pass's own.
//   node tools/kingswear4/mk.cjs <prefix> [wait ms] [view,view,...] > steps.json
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review4', 'helper.js'), 'utf8');
const [pre = '', wait = '15000', only] = process.argv.slice(2);
const W = +wait;
const kcam =
  "Object.assign(window.S, { cam2(p, t) { const g = S.g; g.frozen = true; g.view.freeCamera(p, t); const d = g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(g.view.camera, 99); return p.map(Math.round).join(); } }); 'ok'";
const views = [
  // The fifth review's (K-1 to K-9).
  ['k01_from_embankment', 'S.at(-250, 245, 12, 80, 140)'],
  ['k02_midriver_low', 'S.at(-110, 60, 8, 60, 110)'],
  ['k04_along_platform', 'S.at(110, 150, 6, 40, 80)'],
  // The review's k05 puts the gull inside the hill; a free camera over the hill to the south-east stands in for it.
  ['k05_station_from_hill', 'S.cam2([105, 35, 80], [40, 92, 5])'],
  ['k07_royal_dart', 'S.at(-80, 10, 12, 20, 50)'],
  ['k08_wharf_jetty', 'S.at(20, 180, 10, 120, 170)'],
  ['k12_hill_from_water', 'S.at(-120, -120, 15, 200, 80)'],
  ['k09_as_EPW024180', 'S.cam2([-200, -200, 220], [80, 120, 10])'],
  ['k10_as_EPW024214', 'S.cam2([-600, 0, 250], [250, 150, 60])'],
  // This pass's own: the yard from the river to the north-west, the station from mid-river at 150 m, the platform
  // from its middle.
  ['q01_yard_from_river', 'S.at(130, 330, 14, 250, 230)'],
  ['q02_station_150m', 'S.at(-110, 150, 10, 60, 110)'],
  ['q03_platform_mid', 'S.stand(60, 140, 30, 95)'],
  ['q04_goods_shed', 'S.cam2([-20, 140, 40], [40, 85, 6])'],
  // Dartmouth (K-2 is the same rule on both banks): the lead's four views of the old town.
  ['d01_town_roofs', 'S.at(-330, 380, 30, -420, 300)'],
  ['d02_embankment_eye', 'S.stand(-287, 352, -284, 380)'],
  ['d03_old_town_west', 'S.at(-560, 330, 30, -440, 360)'],
  ['d04_duke_street_eye', 'S.stand(-372, 414, -425, 404)'],
];
const pick = only ? views.filter(([n]) => only.split(',').some((o) => n.startsWith(o))) : views;
const steps = [{ eval: helper }, { eval: kcam }, { eval: "S.open('free', 'breeze'); S.run(120); 1" }];
for (const [name, ev] of pick) steps.push({ eval: ev, wait: W, shot: pre + name });
process.stdout.write(JSON.stringify(steps, null, 1));
