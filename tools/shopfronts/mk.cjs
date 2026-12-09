// The shopfronts agent's steps files: the same shop streets before and after (node tools/shopfronts/mk.cjs writes
// tools/shopfronts/*.json). A fixed camera at each view (eye `dh` m above the ground there, looking at a point `tdh` m
// above the ground at the target), the gull parked under it, the HUD hidden. Shoot with tools/shoot.cjs, e.g.
//   W=960 H=540 QUERY='?quality=high' node tools/shoot.cjs http://127.0.0.1:4238/ out/high tools/shopfronts/day.json
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4238/ out/low tools/shopfronts/day.json
// See reports/agents/shopfronts.md.
const fs = require('fs');
const path = require('path');
const help = `const g = window.__gull.game; window.S = { g, run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); } };
S.hide = () => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; };
S.view = (e, n, dh, te, tn, tdh) => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const h = Math.max(w.groundAt(e, n), w.waterLevel) + dh; const th = Math.max(w.groundAt(te, tn), w.waterLevel) + tdh; m.gull.spawn({ e, n, h: Math.max(w.groundAt(e, n), w.waterLevel) + 0.05 }, Math.atan2(te - e, tn - n), 0); m.gull.setMode(0); S.run(10); g.view.freeCamera([e, n, h], [te, tn, th]); return [e, n, +h.toFixed(1), te, tn, +th.toFixed(1)]; };
S.open = (id) => { const g = S.g; g.messages.hold = false; g.startOperation(id); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); return id; }; 'ok'`;
const W = 9000;
// [name, camera e, n, eye height, target e, n, target height]
const STREETS = [
  ['s1_fairfax_place', -347, 300, 1.5, -350, 330, 1.6],
  ['s2_duke_street', -372, 414, 1.5, -425, 404, 2],
  // The rest from a shop's wall: 6 m out into the street, 7 m back along it, looking along the shops.
  ['s3_foss_street', -427.9, 385.7, 1.5, -437.0, 393.9, 1.6],
  ['s4_lower_street', -349.5, 183.3, 1.5, -341.5, 174.0, 1.6],
  ['s5_higher_street', -360.8, 234.4, 1.5, -365.1, 245.9, 1.6],
  ['s6_the_quay', -315.0, 357.1, 1.5, -325.0, 349.9, 1.6],
  ['s7_victoria_road', -521.5, 371.0, 1.5, -529.9, 362.1, 1.6],
  ['s8_kingswear_fore_street', 67.5, -9.0, 1.5, 63.0, 6.0, 1.6],
];
// From the air, at the gull's distance (30 to 80 m), and close, as she walks past.
const MORE = [
  ['a1_fairfax_air', -318, 300, 22, -350, 300, 2],
  ['a2_duke_air', -395, 455, 20, -420, 410, 2],
  ['k1_fairfax_close', -347.5, 306, 1.2, -350.2, 312, 1.3],
  ['k2_fairfax_half_metre', -349.3, 319.5, 1.1, -350.3, 321.5, 1.2],
];
const shots = (vs, suffix = '') => vs.map(([name, ...a]) => ({ eval: `S.view(${a.join(', ')})`, wait: W, shot: name + suffix }));
const start = (op) => [{ eval: help }, { eval: `S.open('${op}'); 1`, wait: 4000 }, { eval: 'S.hide()' }];
const runs = {
  day: [...start('free'), ...shots(STREETS), ...shots(MORE)],
  // By night (File 6): a few shops lit.
  night: [...start('m6'), ...shots(STREETS.filter((v) => /s1|s2/.test(v[0])), '_m6')],
  // The six street views placed again after the first pictures (a wall in the way).
  redo: [...start('free'), ...shots(STREETS.filter((v) => /s[3-8]/.test(v[0])))],
  s8: [...start('free'), ...shots(STREETS.filter((v) => /s8/.test(v[0])))],
};
for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
