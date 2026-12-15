// The roads agent's views for the owner's O-16 and O-20 (December 2026): `node tools/roads/o16.cjs` writes
// tools/roads/o16-*.json; shoot each with tools/shoot.cjs at W=960 H=540, by day in free flight, once on each preset
// (QUERY=?quality=low and the default). The same views before and after; reports/agents/roads.md says what each shows.
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const W = 7000;
const help = `S.hide = () => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; };
S.cam = (e, n, h, te, tn, th) => { const g = S.g; g.frozen = true; g.view.freeCamera([e, n, h], [te, tn, th]); return [e, n, h, te, tn, th].map(x => +x.toFixed(1)); };
S.at = (e, n, dh, te, tn, tdh) => { const w = S.g.mission.world; return S.cam(e, n, w.groundAt(e, n) + dh, te, tn, w.groundAt(te, tn) + (tdh || 0)); };
S.open = (id, wx) => { const g = S.g; g.startOperation(id, wx); g.begin('keys'); g.frozen = true; S.run(30); return id; }; 'ok'`;
const V = {
  // Southtown: an old street drawn at a main road's width, its pavements in the house fronts.
  southtown_kerb: 'S.at(-306, -150, 1.6, -290, -205, 1.2)',
  southtown_air: 'S.at(-250, -150, 40, -300, -190, 0)',
  // Clarence Hill and Lake Street, terraces up the valley's side.
  clarence_air: 'S.at(-590, 545, 45, -645, 488, 0)',
  lake_kerb: 'S.at(-560, 330, 1.6, -620, 312, 1.5)',
  // Victoria Road up the valley from the Market, and the top of the town at Townstal.
  victoria_air: 'S.at(-430, 430, 70, -800, 290, 0)',
  victoria_kerb: 'S.at(-700, 314, 1.6, -800, 276, 1.5)',
  townstal_air: 'S.at(-1000, 330, 90, -1330, 470, 0)',
  // Warfleet and the castle's woods: a road buried in its bank, paths over hollows, trees in the paths.
  warfleet_air: 'S.at(30, -500, 35, -20, -545, 0)',
  gallants_air: 'S.at(240, -640, 55, 380, -760, 0)',
  swannaton_lane: 'S.at(-470, -700, 1.8, -462, -785, 1.5)',
  // Castle Steps behind Bayard's Cove (a bank with no steps drawn), and School Steps.
  castle_steps: 'S.at(-300, 45, 7, -322, 22, 0)',
  school_steps: 'S.at(-372, 200, 6, -388, 210, 0)',
};
const shots = (names) => names.map((k) => ({ eval: V[k], wait: W, shot: k }));
const free = [{ eval: h }, { eval: help }, { eval: "S.open('free', 'breeze')" }, { eval: 'S.hide()' }];
const runs = {
  a: [...free, ...shots(['southtown_kerb', 'southtown_air', 'clarence_air', 'lake_kerb', 'victoria_air', 'victoria_kerb'])],
  b: [...free, ...shots(['townstal_air', 'warfleet_air', 'gallants_air', 'swannaton_lane', 'castle_steps', 'school_steps'])],
};
for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `o16-${k}.json`), JSON.stringify(v, null, 1));
