// Writes the steps files for File 2's parade pictures (agent parade2): node tools/parade2/mk.cjs
// Then: node tools/shoot.cjs http://127.0.0.1:4207/ <outdir> tools/parade2/<a|b|c|d>.json  (W=960 H=540)
// Each file holds a few shots, posed with the game frozen and stepped (window.__gull.game).
const fs = require('fs');
const path = require('path');

const helper = `const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 hide() { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; },
 start(gate) { g.startOperation('m2'); if (!gate) g.begin('keys'); g.frozen = true; S.run(20); return g.mission.id; },
 cam(e, n, h, te, tn, th) { g.frozen = true; g.view.freeCamera([e, n, h], [te, tn, th]); return 1; },
 eye(e, n, up, te, tn, tup) { const w = g.mission.world; return S.cam(e, n, w.groundAt(e, n) + up, te, tn, w.groundAt(te, tn) + tup); },
 // The gull in level flight at dh over the ground, heading yaw, the Wing formed up on it; stepped k frames, chase camera.
 fly(e, n, dh, yaw, k, bank) { const m = g.mission; const w = m.world; const h = w.groundAt(e, n) + dh; g.setCamera('chase');
   const put = () => { m.gull.spawn({ e, n, h }, yaw, -0.12); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; m.gull.vel = { e: 11.5 * Math.sin(yaw), n: 11.5 * Math.cos(yaw), h: 0 }; if (bank) m.gull.roll = bank; };
   put(); for (const a of m.allies) if (a.state !== 1) a.scramble(); m.snapFlock();
   for (let i = 0; i < k; i++) { put(); m.snapFlock(); g.step(1 / 60); }
   return { gull: [m.gull.pos.e, m.gull.pos.n, m.gull.pos.h].map((x) => +x.toFixed(1)), allies: m.allies.map((a) => a.state) }; },
 counts() { const m = g.mission; const sc = g.dart && g.dart.streetCounts; return { marchers: m.marchers.length, npcs: m.npcs.length, guards: m.guards.length, ranks: (m.ranks || []).length, standing: sc && sc.standing, drawn: sc && sc.drawn }; },
}; 'ok'`;

const files = {
  // The first sight, the hotel roof, and the reviewer's view down the road with the Wing.
  a: [
    { eval: helper },
    { eval: "S.start(true); S.counts()", wait: 6000, shot: 'p01_gate' },
    { eval: "(() => { const m = S.g.mission; m.setParade(318, -1); S.g.setCamera('chase'); const r = m.roostPerch.pos; m.gull.spawn({ e: r.e, n: r.n, h: r.h + 0.05 }, Math.atan2(-283 - r.e, 306 - r.n), -0.15); m.gull.setMode(0); S.g.begin('keys'); S.g.frozen = true; S.run(40); return [r.e, r.n, r.h]; })()", wait: 6000, shot: 'p02_hotel_roof' },
    { eval: "S.g.mission.setParade(300, 1); S.fly(-289, 352, 10, Math.PI, 40)", wait: 6000, shot: 'p03_reviewer_view' },
  ],
  // The chase camera at 14 m down the column, from the north and from the south, the Wing formed up.
  b: [
    { eval: helper },
    { eval: "S.start(); S.g.begin('keys'); S.g.frozen = true; S.hide(); S.g.mission.setParade(312, -1); S.fly(-289.2, 336, 14, Math.PI, 30)", wait: 6000, shot: 'p04_column_from_north' },
    { eval: "S.g.mission.setParade(300, 1); S.fly(-289.2, 276, 14, 0, 30)", wait: 6000, shot: 'p05_column_from_south' },
    { eval: "S.g.mission.setParade(300, 1); S.fly(-289.2, 276, 14, 0, 30, 0.52)", wait: 6000, shot: 'p05b_column_bank30' },
  ],
  // The stand from the road at eye height, the pavement at a child's height, the moment the formation breaks.
  c: [
    { eval: helper },
    { eval: "S.start(); S.g.begin('keys'); S.g.frozen = true; S.hide(); S.g.mission.setParade(330, -1); S.run(5); S.eye(-293.5, 300, 1.65, -280.3, 306.5, 2.4)", wait: 6000, shot: 'p06_stand_eye' },
    { eval: "S.g.mission.setParade(318, -1); S.run(5); S.eye(-296.5, 292, 1.1, -284, 312, 1.2)", wait: 6000, shot: 'p07_child_pavement' },
    { eval: "(() => { const m = S.g.mission; m.setParade(312, -1); S.run(5); m.breakFormation(); S.run(90); return S.eye(-291, 340, 14, -286, 306, 0); })()", wait: 6000, shot: 'p08_formation_breaks' },
  ],
  // The overview from the air, for counting (not in the brief's list).
  d: [
    { eval: helper },
    { eval: "S.start(); S.g.begin('keys'); S.g.frozen = true; S.hide(); S.g.mission.setParade(312, -1); S.run(5); S.cam(-262, 330, 30, -288, 306, 3)", wait: 6000, shot: 'p09_overview' },
  ],
  // Checks, not for the record: straight down on the route, to see who stands where against the kerbs as drawn.
  e: [
    { eval: helper },
    { eval: "S.start(); S.g.begin('keys'); S.g.frozen = true; S.hide(); S.g.mission.setParade(330, -1); S.run(5); S.cam(-288, 292, 32, -288, 293, 0)", wait: 6000, shot: 'e1_down_south' },
    { eval: "S.cam(-286, 330, 32, -286, 331, 0)", wait: 6000, shot: 'e2_down_north' },
  ],
};

for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log(Object.keys(files).map((k) => `tools/parade2/${k}.json`).join('\n'));
