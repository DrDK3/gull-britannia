// The roads agent's steps files (node tools/roads/mk.cjs writes tools/roads/*.json): the same views before and after,
// posed with the game frozen and a free camera, the HUD hidden. Shoot with tools/shoot.cjs at W=960 H=540; see
// reports/agents/roads.md. a/b/c are the default preset's views (by day, the free flight); dusk and night are File 4's
// and File 6's light, for the other preset (QUERY=?quality=high).
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const W = 7000;
const help = `S.hide = () => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; };
S.cam = (e, n, h, te, tn, th) => { const g = S.g; g.frozen = true; g.view.freeCamera([e, n, h], [te, tn, th]); return [e, n, h, te, tn, th].map(x => +x.toFixed(1)); };
S.at = (e, n, dh, te, tn, tdh) => { const w = S.g.mission.world; return S.cam(e, n, w.groundAt(e, n) + dh, te, tn, w.groundAt(te, tn) + (tdh || 0)); };
S.open = (id, wx) => { const g = S.g; g.startOperation(id, wx); g.begin('keys'); g.frozen = true; S.run(30); return id; };
S.only = (name, on) => { S.g.view.scene.traverse((o) => { if (o.name === name) o.visible = on; }); return name; }; 'ok'`;
const V = {
  cove_south_air: 'S.at(-330, 262, 30, -322, 110, 0)',
  higher_ferry_air40: 'S.at(-300, 905, 40, -235, 965, 0)',
  higher_ferry_review: 'S.at(-300, 930, 18, -180, 1020, 0)',
  bayards_lane_kerb: 'S.at(-318, 92, 1.5, -300, 30, 1)',
  duke_butterwalk_15: 'S.at(-345, 395, 15, -400, 412, 0)',
  quay_kerb: 'S.at(-343, 340, 1.5, -352, 400, 1)',
  hill_clarence_kerb: 'S.at(-430, 578, 1.5, -520, 528, 1.5)',
  newcomen_kerb: 'S.at(-347, 66, 1.5, -357, 150, 1.5)',
  kingswear_sq_kerb: 'S.at(45, 58, 1.5, 80, 85, 1)',
  kingswear_sq_air40: 'S.at(20, 25, 40, 70, 85, 0)',
  lower_ferry_slip_air: 'S.at(-262, 140, 25, -315, 100, 0)',
  kingswear_slip_air: 'S.at(-20, 70, 25, 25, 40, 0)',
};
const shots = (names, pre = '') => names.map((k) => ({ eval: V[k], wait: W, shot: pre + k }));
const free = [{ eval: h }, { eval: help }, { eval: "S.open('free', 'breeze')" }, { eval: 'S.hide()' }];
const runs = {
  a: [...free, ...shots(['cove_south_air', 'higher_ferry_air40', 'higher_ferry_review', 'bayards_lane_kerb'])],
  b: [...free, ...shots(['duke_butterwalk_15', 'quay_kerb', 'hill_clarence_kerb', 'newcomen_kerb'])],
  c: [...free, ...shots(['kingswear_sq_kerb', 'kingswear_sq_air40', 'lower_ferry_slip_air', 'kingswear_slip_air'])],
  dusk: [{ eval: h }, { eval: help }, { eval: "S.open('m4')" }, { eval: 'S.hide()' }, ...shots(['cove_south_air', 'kingswear_sq_kerb'], 'dusk_')],
  night: [{ eval: h }, { eval: help }, { eval: "S.open('m6')" }, { eval: 'S.hide()' }, ...shots(['quay_kerb', 'kingswear_sq_air40'], 'night_')],
  // Which layer draws the Higher Ferry approach's white strips: everything, then the road meshes hidden.
  probe: [...free, { eval: V.higher_ferry_review, wait: W, shot: 'probe_all' }, { eval: "S.only('roads', false)", wait: W, shot: 'probe_noroads' }],
};
for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
