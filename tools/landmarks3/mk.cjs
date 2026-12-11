// The landmarks3 agent's before-and-after views (Dartmouth Castle, the Pannier Market, the Guildhall, the Seven Stars,
// the College's banner, the Duke of Devonshire): node tools/landmarks3/mk.cjs <prefix> > steps.json
// Then: W=960 H=540 node tools/shoot.cjs http://127.0.0.1:<port>/ <outdir> steps.json  (QUERY='?quality=high' for the
// balanced preset). The page helper is tools/review4/helper.js (S.open, S.at, S.stand, S.stationAir).
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8');
const p = process.argv[2] || 'x';
const W = 12000;
const perch = (id, te, tn) => `(() => { const m = S.g.mission; const q = m.perches.find((x) => x.id === ${JSON.stringify(id)}); if (!q) return 'no perch'; const r = S.stand(q.pos.e, q.pos.n, ${te}, ${tn}); return { perch: [+q.pos.e.toFixed(2), +q.pos.n.toFixed(2), +q.pos.h.toFixed(2)], r }; })()`;
const steps = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  // Dartmouth Castle: from 150 m over the harbour, from 40 m, low from the river, at the gull's eye on the path.
  { eval: 'S.at(640, -545, 40, 528, -640)', wait: W, shot: `${p}_castle_150` },
  { eval: 'S.at(562, -612, 22, 528, -640)', wait: W, shot: `${p}_castle_40` },
  { eval: 'S.at(585, -650, 7, 528, -638)', wait: W, shot: `${p}_castle_river_low` },
  { eval: 'S.stand(524.5, -656, 531, -637)', wait: W, shot: `${p}_castle_eye` },
  // The Pannier Market.
  { eval: 'S.at(-400, 520, 50, -492, 405)', wait: W, shot: `${p}_market_150` },
  { eval: 'S.at(-468, 440, 20, -492, 405)', wait: W, shot: `${p}_market_40` },
  { eval: 'S.stand(-487.5, 398, -493, 407)', wait: W, shot: `${p}_market_eye` },
  // The Guildhall.
  { eval: 'S.at(-560, 410, 45, -645, 313)', wait: W, shot: `${p}_guildhall_150` },
  { eval: 'S.at(-628, 345, 16, -645, 313)', wait: W, shot: `${p}_guildhall_40` },
  // The Seven Stars (the review's k01 and x01), the College's banner (k11), the Duke of Devonshire (m08).
  { eval: 'S.at(-372, 300, 18, -387, 321)', wait: W, shot: `${p}_seven_stars_air` },
  { eval: 'S.at(-371, 312, 6, -387, 321)', wait: W, shot: `${p}_seven_stars_eye` },
  { eval: 'S.at(-420, 960, 40, -640, 1001)', wait: W, shot: `${p}_college_banner` },
  // The banner face on (it faces 141°): 100 m and 150 m in front of it.
  { eval: 'S.at(-587, 906, 66, -650, 984)', wait: W, shot: `${p}_college_banner_100` },
  { eval: 'S.at(-556, 867, 64, -650, 984)', wait: W, shot: `${p}_college_banner_150` },
  { eval: "(() => { const m = S.g.mission; const s = m.survey.stations.find((x) => x.id === 'duke'); const q = m.survey.at(s); const a = (200 * Math.PI) / 180; return S.at(q.e + Math.sin(a) * 40, q.n + Math.cos(a) * 40, q.h + 12, q.e, q.n, -Math.atan2(12, 40) * 0.6); })()", wait: W, shot: `${p}_duke` },
  // File 6's perches at the castle, from the chase camera.
  { eval: "S.open('m6'); 1" },
  { eval: perch('castle', 528, -640), wait: W, shot: `${p}_m6_perch_castle` },
  { eval: perch('petrox', 530, -636), wait: W, shot: `${p}_m6_perch_petrox` },
];
process.stdout.write(JSON.stringify(steps, null, 1));
