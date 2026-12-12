// Steps for kingswear5's before and after pictures (tools/shoot.cjs), from the review's helper (tools/review4/helper.js)
// and kingswear4's views (tools/kingswear4/mk.cjs), with this pass's own.
//   node tools/kingswear5/mk.cjs <prefix> [wait ms] [view,view,...] > steps.json
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review4', 'helper.js'), 'utf8');
const [pre = '', wait = '15000', only] = process.argv.slice(2);
const W = +wait;
const kcam =
  "Object.assign(window.S, { cam2(p, t) { const g = S.g; g.frozen = true; g.view.freeCamera(p, t); const d = g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(g.view.camera, 99); return p.map(Math.round).join(); } }); 'ok'";
const views = [
  // Kingswear from Dartmouth, where every player first sees it (300 to 500 m).
  ['k01_from_embankment', 'S.at(-250, 245, 12, 80, 140)'],
  ['e02_embankment_500m', 'S.cam2([-300, 300, 9], [150, 60, 35])'],
  // From mid-river, the platform and the hill.
  ['k02_midriver_low', 'S.at(-110, 60, 8, 60, 110)'],
  ['q02_station_150m', 'S.at(-110, 150, 10, 60, 110)'],
  ['k12_hill_from_water', 'S.at(-120, -120, 15, 200, 80)'],
  ['q01_yard_from_river', 'S.at(130, 330, 14, 250, 230)'],
  ['q03_platform_mid', 'S.stand(60, 140, 30, 95)'],
  ['k05_station_from_hill', 'S.cam2([105, 35, 80], [40, 92, 5])'],
  ['k10_as_EPW024214', 'S.cam2([-600, 0, 250], [250, 150, 60])'],
  // The seven flat-topped houses (D44): Kittery Court and the one by the Yacht Club; the two to the south; the hill.
  ['h01_kittery_rdyc', 'S.cam2([-120, -70, 18], [25, -20, 8])'],
  ['h02_south_shore', 'S.cam2([20, -270, 40], [200, -110, 15])'],
  ['h03_hill_houses', 'S.cam2([60, -70, 75], [210, 10, 55])'],
  ['h04_upper_house', 'S.cam2([250, -30, 115], [341, 61, 82])'],
  ['h05_kittery_close', 'S.cam2([-25, -75, 12], [40, -48, 8])'],
  ['h06_rdyc_house_close', 'S.cam2([-60, 45, 14], [0, 22, 6])'],
  ['h07_double_pile', 'S.cam2([150, -15, 72], [190, 16, 58])'],
  // The man by the release road's stub.
  ['r01_release_stub', 'S.cam2([30, 112, 9], [48.7, 95.5, 3])'],
  // Dartmouth's hill from Kingswear (the facade's fade draws both banks).
  ['x01_dartmouth_from_quay', 'S.cam2([5, 60, 7], [-420, 360, 30])'],
  ['x02_dartmouth_from_hill', 'S.cam2([160, -10, 65], [-420, 360, 40])'],
];
const pick = only ? views.filter(([n]) => only.split(',').some((o) => n.startsWith(o))) : views;
// The HUD and the world's labels are hidden: these are pictures of the town. A first shot warms the picture up (the
// first frame after the title can be black).
const hide = "const st = document.createElement('style'); st.textContent = '.gb-hudroot, .gb-guard, .gb-marker, .gb-distance, .gb-ring, [data-label], [data-hud] { visibility: hidden !important; }'; document.head.appendChild(st); 1";
const steps = [{ eval: helper }, { eval: kcam }, { eval: "S.open('free', 'breeze'); S.run(120); 1" }, { eval: hide }, { eval: 'S.at(-250, 245, 12, 80, 140)', wait: W, shot: pre + '_warm' }];
for (const [name, ev] of pick) steps.push({ eval: ev, wait: W, shot: pre + name });
process.stdout.write(JSON.stringify(steps, null, 1));
