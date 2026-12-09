// Writes the steps files for the grounds round (agent grounds): node tools/grounds/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   node tools/shoot.cjs http://127.0.0.1:4227/ <outdir> tools/grounds/<file>.json
// The helper is the landmarks survey's (tools/landmarks2/one-guildhall.json: stand on a station, approach it, a view
// from a point), plus `foot`, the gull standing on the ground at a spot, and `look`, the review's free-flight pose (the
// gull dh m over the ground at (e, n), looking at (te, tn)). The HUD is hidden. The game is frozen through each wait.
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
const L = (name, ...a) => shot(name, `S.look(${a.join(', ')})`);
const A = (name, ...a) => shot(name, `S.at(${a.join(', ')})`);
const F = (name, ...a) => shot(name, `S.foot(${a.join(', ')})`);

const files = {};
// Daylight, free flight: the review's views and the ones the brief asks for.
files.day = [
  { eval: helper },
  { eval: extra },
  ...free,
  L('g01_college_review', -380, 900, 45, -700, 1030),
  A('g02_college_river', -260, 960, 40, -640, 990),
  L('g03_castle_review', 380, -560, 30, 535, -670),
  A('g04_castle_mouth', 760, -760, 30, 470, -580),
  A('g05_sandquay_60', -180, 1000, 62, -320, 1110),
  F('g06_sandquay_eye', -330, 1075, -300, 1110),
  A('g07_kingswear_yard_60', 120, 150, 62, 240, 270),
  F('g08_kingswear_yard_eye', 205, 225, 250, 280),
  A('g09_kingswear_wharf_60', -60, 40, 62, 120, 200),
  A('g10_quay_60', -300, 360, 62, -390, 420),
  F('g11_quay_eye', -352, 392, -385, 412),
  shot('g12_goods_yard_a', 'S.air("goods-yard", 280, 50, 14)'),
  shot('g13_goods_yard_s', 'S.stand("goods-yard", 100)'),
  shot('g14_guildhall_a', 'S.air("guildhall", 60, 50, 14)'),
  shot('g15_guildhall_s', 'S.stand("guildhall", 240)'),
  L('g16_college_parade', -560, 900, 30, -650, 990),
  L('g17_cricket', -880, 895, 30, -955, 955),
  A('g18_guildhall_street', -612, 345, 24, -645, 313),
];
// The pairs for docs/screenshots/grounds, on either preset.
files.pairs = [{ eval: helper }, { eval: extra }, ...free, ...files.day.filter((s) => /g05_|g07_|g16_|g17_|g18_/.test(s.shot || ''))];
// A few views to iterate on the College and the woods.
files.iter = [{ eval: helper }, { eval: extra }, ...free, ...files.day.filter((s) => /g01_|g03_|g07_|g13_|g15_|g16_|g17_/.test(s.shot || ''))];
// File 4's dusk.
files.dusk = [
  { eval: helper },
  { eval: extra },
  ...free,
  { eval: "(() => { S.open('m4'); S.hide(); S.run(600); return 1; })()" },
  L('d01_college_dusk', -380, 900, 45, -700, 1030),
  L('d02_castle_dusk', 380, -560, 30, 535, -670),
  A('d03_kingswear_yard_dusk', 120, 150, 62, 240, 270),
  A('d04_quay_dusk', -300, 360, 62, -390, 420),
  A('d05_guildhall_dusk', -610, 340, 30, -650, 310),
];
for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(files).join(' '));
