// The facades agent's steps files: the same street views before and after (node tools/facades/mk.cjs writes
// tools/facades/*.json). A fixed camera at each view (eye `dh` m above the ground there, looking at a point `tdh` m above
// the ground at the target), the gull parked under it, the HUD hidden. Shoot with tools/shoot.cjs, e.g.
//   W=640 H=360 node tools/shoot.cjs http://127.0.0.1:4231/ out/low tools/facades/views.json
//   W=640 H=360 QUERY='?quality=high' node tools/shoot.cjs http://127.0.0.1:4231/ out/high tools/facades/views.json
// See reports/agents/facades.md.
const fs = require('fs');
const path = require('path');
const help = `const g = window.__gull.game; window.S = { g, run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); } };
S.hide = () => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; };
S.view = (e, n, dh, te, tn, tdh) => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const h = Math.max(w.groundAt(e, n), w.waterLevel) + dh; const th = Math.max(w.groundAt(te, tn), w.waterLevel) + tdh; m.gull.spawn({ e, n, h: Math.max(w.groundAt(e, n), w.waterLevel) + 0.05 }, Math.atan2(te - e, tn - n), 0); m.gull.setMode(0); S.run(10); g.view.freeCamera([e, n, h], [te, tn, th]); return [e, n, +h.toFixed(1), te, tn, +th.toFixed(1)]; };
S.open = (id) => { const g = S.g; g.messages.hold = false; g.startOperation(id); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); return id; }; 'ok'`;
const W = 9000;
// [name, camera e, n, eye height, target e, n, target height]
const VIEWS = [
  ['v01_embankment_ground', -281, 232, 1.2, -302, 222, 6],
  ['v02_embankment_air', -255, 262, 16, -305, 222, 5],
  ['v03_quay_ground', -349, 375, 1.2, -368, 400, 5],
  ['v04_duke_street', -372, 414, 1.2, -425, 404, 5],
  ['v05_fairfax_place', -347, 272, 1.2, -347, 320, 6],
  ['v06_lower_street', -349, 196, 1.2, -353, 245, 6],
  ['v07_higher_street', -364, 200, 1.2, -374, 262, 6],
  ['v08_newcomen_road', -328, 50, 1.2, -350, 120, 6],
  ['v09_above_town_air', -380, 120, 16, -435, 140, 0],
  ['v10_clarence_hill', -545, 521, 1.2, -610, 505, 6],
  ['v11_clarence_air', -480, 600, 18, -560, 520, 0],
  ['v12_victoria_road', -560, 330, 1.2, -640, 318, 6],
  ['v13_southtown', -300, -70, 1.2, -265, -140, 6],
  ['v14_bayards_cove', -303, 45, 1.2, -322, 78, 5],
  ['v15_crowthers_hill', -470, 262, 1.2, -540, 232, 6],
  ['v16_kingswear_fore_street', 70, 80, 1.2, 130, 118, 6],
  ['v17_kingswear_terraces_air', 20, 110, 20, 150, 130, 10],
  ['v18_kingswear_fore_air', 30, 30, 14, 110, 110, 4],
];
// Close views of fronts the audit found faulty on main (a hole, a cut window): 13 m out from the wall, 5 m to the side.
const CLOSE = [
  ['c1_hole_689_295', -681, 277, 5, -689.9, 287.8, 4],
  ['c2_hole_675_300', -658, 312.5, 5, -667.8, 302.6, 4],
  ['c3_hole_659_308', -677, 296.2, 5, -666.8, 305.6, 4],
  ['c4_cut_449_128', -458.8, 138.6, 5, -449.3, 128.4, 4],
  ['c5_cut_566_133', -573.9, 144.7, 5, -566, 133.2, 4],
  ['c6_cut_716_401', -704.2, 393.9, 5, -716.1, 401.1, 4],
  ['c7_hole_455_404', -444.3, 412.6, 5, -454.9, 403.6, 4],
  ['c8_hole_534_418', -545.8, 428.1, 5, -536.8, 417.4, 4],
];
const shots = (vs, suffix = '') => vs.map(([name, ...a]) => ({ eval: `S.view(${a.join(', ')})`, wait: W, shot: name + suffix }));
const pick = (re) => VIEWS.filter((v) => re.test(v[0]));
const runs = {
  views: [{ eval: help }, { eval: "S.open('free'); 1", wait: 4000 }, { eval: 'S.hide()' }, ...shots(VIEWS)],
  close: [{ eval: help }, { eval: "S.open('free'); 1", wait: 4000 }, { eval: 'S.hide()' }, ...shots(CLOSE)],
  // The pairs kept in docs/screenshots/facades/ (960×540, ?quality=high).
  docs: [{ eval: help }, { eval: "S.open('free'); 1", wait: 4000 }, { eval: 'S.hide()' }, ...shots(CLOSE.filter((v) => /c4|c6|c7/.test(v[0]))), ...shots(pick(/v07|v16/))],
  // Lit windows at File 4's dusk and File 6's night: a lit pane must be a whole window.
  dusk: [{ eval: help }, { eval: "S.open('m4'); 1", wait: 4000 }, { eval: 'S.hide()' }, ...shots(pick(/v02|v05|v10|v16/), '_m4')],
  night: [{ eval: help }, { eval: "S.open('m6'); 1", wait: 4000 }, { eval: 'S.hide()' }, ...shots(pick(/v02|v05|v10|v16/), '_m6')],
};
for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
