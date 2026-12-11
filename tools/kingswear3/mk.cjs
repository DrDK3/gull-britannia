// Writes the steps files for the third Kingswear round (agent kingswear3): node tools/kingswear3/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   tools/kingswear3/run.sh <dist dir> <outdir> tools/kingswear3/<file>.json
// Helpers: the first round's (tools/kingswear/day.json: `at`, `foot`, `look`) and the trains round's
// (tools/trains/mk.cjs: `pose`, `side`, `plat`). Positions: metres east and north of the RDYC; `at` heights m ODN.
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const trains = fs.readFileSync(path.join(__dirname, '..', 'trains', 'mk.cjs'), 'utf8');
const helpers = { eval: trains.slice(trains.indexOf('`Object.assign') + 1, trains.indexOf("'ok'`,") + 4) };
const cams = {
  eval: `Object.assign(window.S, {
 gr(e, n) { return S.g.mission.world.groundAt(e, n); },
 w() { const d = S.g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(S.g.view.camera, 99); },
 cam(p, t) { S.g.view.freeCamera(p, t); S.w(); return p.map(Math.round).join(); },
 camG(e, n, dh, te, tn, tdh) { return S.cam([e, n, S.gr(e, n) + dh], [te, tn, S.gr(te, tn) + tdh]); },
}); 'ok'`,
};
const W = 6000;
const shot = (name, src) => ({ eval: src, wait: W, shot: name });
const A = (name, ...a) => shot(name, `S.at(${a.join(', ')})`);
const L = (name, ...a) => shot(name, `S.look(${a.join(', ')})`);
const F = (name, ...a) => shot(name, `S.foot(${a.join(', ')})`);
const P = (name, ...a) => shot(name, `S.plat(${a.join(', ')})`);
const C = (name, p, t) => shot(name, `S.cam([${p.join(', ')}], [${t.join(', ')}])`);
const G = (name, ...a) => shot(name, `S.camG(${a.join(', ')})`);
// The unit standing in platform 1 (the trains' own pose), so the platform has its train.
const DMU_STAND = { eval: `S.pose(1, "t.leg === 'stand' && !t.through && t.legT > 20", 1800)` };

const V = {
  v01: A('v01_from_embankment', -250, 245, 12, 80, 140),
  v02: A('v02_lower_ferry_midriver', -110, 15, 6, 40, 60),
  v03: A('v03_station_60', 10, 40, 62, 200, 230),
  v04: P('v04_platform_canopy_n', 110, 3.3, 60),
  v05: P('v05_platform_canopy_s', 108, 3.3, -60),
  v06: L('v06_forecourt_air', -5, 25, 12, 45, 65),
  v07: F('v07_forecourt_ground', 22, 44, 45, 62),
  v08: F('v08_square', 18, 22, 40, 60),
  v09: A('v09_yard_from_river', 60, 240, 9, 160, 180),
  v10: L('v10_platform1_bank', 135, 105, 6, 80, 135),
  v11: L('v11_waterhead', 150, 360, 18, 228, 392),
  v12: A('v12_hillside', -40, 160, 55, 250, 40),
  v13: L('v13_britannia_crossing', 95, 1265, 22, 30, 1314),
  v14: L('v14_higher_ferry_slip', -70, 1300, 8, 25, 1335),
  v15: A('v15_line_north', 160, 420, 30, 60, 900),
};
const night = [
  { eval: "(() => { const g = S.g; g.frozen = false; g.startOperation('m6'); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); return g.mission.darkness(); })()", wait: 3000 },
  { eval: 'S.hide()' },
  A('n01_station_60_night', 10, 40, 62, 200, 230),
  P('n02_platform_night', 60, 3.3, 60),
  A('n03_from_river_night', -110, 60, 10, 80, 130),
];

// Free-camera views for working (not the player's): the plan from above, the corners the lead named.
const X = {
  plan: C('x01_plan', [110, 60, 300], [110, 175, 0]),
  plan2: C('x02_plan_north', [200, 260, 260], [200, 370, 0]),
  conifer: G('x03_conifer', 128, 104, 4, 100, 128, 2),
  bank: G('x04_bank_track', 110, 150, 6, 75, 130, 1),
  forecourt: G('x05_forecourt', 70, 40, 8, 35, 60, 2),
  yard: G('x06_yard', 260, 180, 14, 180, 220, 0),
};
// The report's before-and-after pairs (the same views on both builds).
const PAIRS = [
  A('p01_from_dartmouth', -200, 180, 14, 90, 160),
  A('p02_station_60', 10, 40, 62, 200, 230),
  A('p03_yard_from_river', 40, 250, 25, 160, 170),
  DMU_STAND,
  P('p04_platform_north', 110, 3.3, 60),
  P('p05_platform_south', 108, 3.3, -60),
  G('p06_yard_from_fore_street', 260, 180, 14, 180, 220, 0),
  L('p07_wharf', 60, 150, 6, 140, 190),
  L('p08_waterhead', 150, 360, 18, 228, 392),
  A('p09_hillside', -40, 160, 55, 250, 40),
  L('p10_forecourt', -5, 25, 12, 45, 65),
  G('p11_crossing', -25, 1305, 10, 20.6, 1332.8, 1),
  ...night.slice(0, 2),
  A('p12_station_60_dusk', 10, 40, 62, 200, 230),
  P('p13_platform_dusk', 108, 3.3, -60),
];
const files = {};
files.pairs = [...prefix, helpers, cams, ...PAIRS];
files.day = [...prefix, helpers, cams, ...Object.values(V).slice(0, 3), DMU_STAND, V.v04, V.v05, ...Object.values(V).slice(5), ...night];
files.station = [...prefix, helpers, V.v03, DMU_STAND, V.v04, V.v05, V.v06, V.v07, V.v10];
const byName = (n) => PAIRS.find((p) => p.shot === n);
files.iter = [...prefix, helpers, cams, G('x07_platform2_wall', 128, 122, 3, 85, 95, 4), byName('p03_yard_from_river'), DMU_STAND, byName('p04_platform_north'), byName('p05_platform_south'), byName('p09_hillside'), A('x08_jetty', 0, 190, 12, 50, 150), L('x09_yard', 200, 230, 10, 280, 290), X.plan, night[0], night[1], P('x10_platform_dusk', 108, 3.3, -60), A('x11_station_dusk', 10, 40, 62, 200, 230)];
for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(files).join(' '));
