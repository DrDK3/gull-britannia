// Writes the steps files for the Kingswear round (agent kingswear): node tools/kingswear/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   tools/kingswear/run.sh <dist dir> <outdir> tools/kingswear/<file>.json
// The helper is the grounds round's (tools/grounds/mk.cjs: `at`, the gull in the air at a point looking at another;
// `foot`, standing on what is there; `look`, dh m over the ground). The HUD is hidden; the game is frozen in each wait.
const fs = require('fs');
const path = require('path');
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'landmarks2', 'one-guildhall.json'), 'utf8'));
const helper = base[0].eval;
const free = base.slice(1, base.findIndex((s) => typeof s.eval === 'string' && s.eval.startsWith('S.air(')));
const extra = `Object.assign(window.S, {
 foot(e, n, te, tn) { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.highestNear(e, n, 0.3).h, w.waterLevel); m.gull.spawn({ e, n, h: h + 0.05 }, yaw, 0.05); m.gull.setMode(0); S.run(30); g.setCamera('chase'); S.run(30); return [e, n, +h.toFixed(1)]; },
 look(e, n, dh, te, tn) { const g = S.g; const w = g.mission.world; return S.at(e, n, Math.max(w.groundAt(e, n), w.waterLevel) + dh, te, tn); },
}); 'ok'`;
const W = 6000;
const shot = (name, src) => ({ eval: src, wait: W, shot: name });
const A = (name, ...a) => shot(name, `S.at(${a.join(', ')})`);
const L = (name, ...a) => shot(name, `S.look(${a.join(', ')})`);
const F = (name, ...a) => shot(name, `S.foot(${a.join(', ')})`);

// The views the brief asks for (positions: metres east and north of the RDYC; heights m ODN for `at`).
const V = {
  k01: A('k01_from_embankment', -250, 245, 12, 80, 140),
  k02: A('k02_from_river', -80, 120, 12, 80, 150),
  k03: A('k03_yard_60', 110, 140, 62, 235, 265),
  k04: A('k04_station_60', -20, 20, 60, 90, 130),
  k05: F('k05_platform_end', 200, 222, 60, 95),
  k06: L('k06_footbridge', 172, 236, 10, 60, 100),
  k07: F('k07_fore_street', 128, 118, 70, 80),
  k08: F('k08_square', 18, 22, 40, 60),
  k09: L('k09_church', 110, 10, 22, 70, 45),
  k10: L('k10_waterhead', 150, 360, 18, 228, 392),
  k11: L('k11_britannia_crossing', 95, 1265, 22, 30, 1314),
  k12: shot('k12_goods_yard_s', 'S.stand("goods-yard", 100)'),
};

const files = {};
files.day = [{ eval: helper }, { eval: extra }, ...free, ...Object.values(V)];
files.dusk = [
  { eval: helper },
  { eval: extra },
  ...free,
  { eval: "(() => { S.open('m4'); S.hide(); S.run(600); return 1; })()" },
  ...[V.k01, V.k03, V.k07].map((s) => ({ ...s, shot: s.shot + '_dusk' })),
];
files.night = [
  { eval: helper },
  { eval: extra },
  ...free,
  { eval: "(() => { S.open('m6'); S.hide(); S.run(300); return 1; })()" },
  ...[V.k01, V.k03, V.k05].map((s) => ({ ...s, shot: s.shot + '_night' })),
];
// A few to iterate on.
files.iter = [{ eval: helper }, { eval: extra }, ...free, V.k03, V.k04, V.k05, V.k06];
for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(files).join(' '));
