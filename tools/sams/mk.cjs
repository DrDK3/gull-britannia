// Agent sams' pictures (O-102): node tools/sams/mk.cjs <dir> writes the step files, then tools/sams/run.sh takes them.
//   pieces   every piece of both batteries from about 6, 25 and 80 m, and each site whole from the air (free flight)
//   whole    the whole-site views alone (for Ultra)
//   levels   a frame pair across each switch of level
//   laid     every launcher laid on a gull, a practice begun and the round leaving its rail
const fs = require('fs');
const path = require('path');
const { helper, cams } = require('../review9/mk.cjs');
const look3 = fs.readFileSync(path.join(__dirname, '..', 'look3', 'helper.js'), 'utf8');
const out = process.argv[2];
if (!out || !fs.existsSync(out)) throw new Error('give an output directory that exists');
const W = +(process.env.WAIT || 6000);
const HILL = [-1215, -350];
const PARK = [-292, 812];
const at = (c, x, y) => [c[0] + x, c[1] + y];
const rad = Math.PI / 180;
// Each piece: where, the height looked at (m over its ground), and the bearing the eye stands on from it.
const PIECES = {
  h_launcher: [at(HILL, 52, 0), 2.4, 262], h_snr75: [at(HILL, 0, 0), 4.6, 105], h_p12: [at(HILL, 0, 36), 5.5, 115], h_cabins: [at(HILL, -14, 7), 2.2, 65],
  h_generator: [at(HILL, 13, 8), 2, 235], h_transloader: [at(HILL, 4, -19), 2, 160], h_revetment: [at(HILL, -52, 0), 1.6, 70], h_gate: [at(HILL, -56.7, -47.6), 1.4, 255],
  p_launcher: [at(PARK, 15.6, 15.6), 2.2, 235], p_snr125: [at(PARK, 0, 0), 3.4, 120], p_p15: [at(PARK, 11, -1), 3.8, 200], p_cabin: [at(PARK, -11, -1), 2.2, 130],
  p_generator: [at(PARK, -1, -12), 1.8, 205], p_gate: [at(PARK, -34, 0), 1.4, 290],
};
const start = [{ eval: helper }, { eval: look3 }, { eval: cams }, { eval: "S.open('free', 'breeze'); S.g.mission.sam.following = () => false; S.run(1800); 1", wait: 4000 }];
const shot = (name, ev) => ({ eval: ev, wait: W, shot: name });
const cg = (name, e, n, dh, te, tn, th) => shot(name, `S.cg(${[e, n, dh, te, tn, th].map((x) => +x.toFixed(2)).join(', ')})`);
const eye = (name, k, d) => {
  const [[e, n], h, brg] = PIECES[k];
  const near = d < 12;
  return cg(name, e + Math.sin(brg * rad) * d, n + Math.cos(brg * rad) * d, near ? Math.max(1.6, h * 0.9 + 0.4) : d < 40 ? 5 : 17, e, n, h);
};
const whole = (p) => [
  cg(`${p}whole_hill_air`, HILL[0] - 78, HILL[1] - 72, 38, HILL[0], HILL[1], 0),
  cg(`${p}whole_hill_inside`, HILL[0] - 32, HILL[1] + 34, 9, HILL[0] + 6, HILL[1] - 6, 2),
  cg(`${p}whole_park_air`, PARK[0] - 38, PARK[1] - 34, 20, PARK[0], PARK[1], 0),
  cg(`${p}whole_park_river`, PARK[0] + 112, PARK[1] - 60, 9, PARK[0], PARK[1], 3),
];
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const files = {
  pieces: [...start, ...whole(''), ...Object.keys(PIECES).filter((k) => !only.length || only.includes(k)).flatMap((k) => [[k.includes('snr75') || k.includes('p12') ? 10 : k.includes('launcher') || k.includes('transloader') ? 6.5 : 7, 6], [25, 25], [80, 80]].map(([d, l]) => eye(`${k}_${l}m`, k, d)))],
  whole: [...start, ...whole('')],
};
// Across each switch: the same eye line, a metre each side of the distance (from the site's middle, as THREE.LOD reads it).
const D = JSON.parse(process.env.SWITCH || '{"hill":[165,520],"park":[125,520]}');
const line = (site, c, brg, el) => D[site].flatMap((d) => [d - 1.5, d + 1.5].map((r, i) => {
  const a = [c[0] + Math.sin(brg * rad) * r * Math.cos(el * rad), c[1] + Math.cos(brg * rad) * r * Math.cos(el * rad)];
  return shot(`level_${site}_${d}_${i ? 'beyond' : 'within'}`, `(() => { const h = S.gr(${c[0]}, ${c[1]}); const g = S.cam2([${a[0].toFixed(2)}, ${a[1].toFixed(2)}, h + ${(r * Math.sin(el * rad)).toFixed(2)}], [${c[0]}, ${c[1]}, h + 2]); const c = S.g.view.camera; c.fov = ${d > 300 ? 12 : 34}; c.updateProjectionMatrix(); return g; })()`);
}));
files.levels = [...start, ...line('hill', HILL, 235, 14), ...line('park', PARK, 110, 10)];
// Laid on a gull and a round leaving, as tools/launchers/mk.cjs does it: a gull held still, the battery awake.
const hold = `S.hold = (e, n, up, s, until) => { const m = S.g.mission; const h = m.world.footAt(e, n) + up; let i = 0; for (; i < s * 60 && !(until && until()); i++) { const g = m.gull; if (g.mode !== 1) g.setMode(1); g.launched = true; g.pos.e = e; g.pos.n = n; g.pos.h = h; g.vel = { e: 0, n: 0, h: 0 }; S.run(1); } const r = S.drv('sam').run(S.site); return { t: i / 60, wake: r.wake, state: r.state, lays: r.lays.map((l) => [Math.round(l.traverse * 57.3), Math.round(l.elevation * 57.3)]) }; }; 1`;
const laid = (id, c, up, piece, k) => {
  const g = `${c[0] + 200}, ${c[1] + 40}, ${up}`;
  const near = (name, d, h) => cg(`laid_${k}_${name}`, piece[0] - d * 0.72, piece[1] - d * 0.7, h, piece[0], piece[1], 3);
  return [
    { eval: `(() => { S.site = '${id}'; delete S.g.mission.sam.following; S.drv('sam').wakeFire = 0; return S.hold(${g}, 16); })()` },
    near('launcher', 9, 3.4), near('all', 60, 16),
    { eval: `(() => { const d = S.drv('sam'); const sam = S.g.mission.sam; sam.following = () => false; S.hold(${c[0] + 2000}, ${c[1]}, 60, 30); delete sam.following; const r = d.run(S.site); Object.assign(r, { sleptAt: -1e9, openedAt: -1e9, state: 'rest', onRail: true, t: 0 }); d.stats.windows = 0; sam.allowed = () => true; d.wakeFire = 1; return S.hold(${g}, 40, () => r.state === 'away'); })()` },
    { eval: `S.hold(${g}, 0.2)` }, near('round_leaving', 16, 3.4),
    { eval: `S.hold(${g}, 0.35)` }, near('round_away', 40, 6),
    { eval: `(() => { S.drv('sam').wakeFire = 0; delete S.g.mission.sam.allowed; return S.hold(${c[0] + 2000}, ${c[1]}, 60, 30); })()` },
  ];
};
files.laid = [...start, { eval: hold }, ...laid('s125', PARK, 45, at(PARK, 15.6, 15.6), 'park'), ...laid('s75', HILL, 60, at(HILL, 52, 0), 'hill')];
for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(out, `${k}.json`), JSON.stringify(v));
console.log(Object.entries(files).map(([k, v]) => `${k} ${v.filter((s) => s.shot).length}`).join(', '));
