// Writes the steps files for the close-to survey (agent closeup): node tools/closeup/mk.cjs
// Then, one at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   node tools/shoot.cjs http://127.0.0.1:4213/ docs/screenshots/closeup/before tools/closeup/<a|b|c|d|e|f>.json
// Each view is taken twice: the chase camera (`_chase`) and the first-person view (`_first`), the gull standing where a
// player lands: on the quays, the pavements, the mud, the boats. The game is frozen and stepped; the HUD is hidden.
const fs = require('fs');
const path = require('path');

const helper = `const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 hide() { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; },
 open(id, wind) { g.startOperation(id, wind); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); return id; },
 // The gull standing at (e, n) (on the ground, a deck, the mud: the highest surface within 0.3 m), facing (te, tn).
 stand(e, n, te, tn, cam, up) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.highestNear(e, n, 0.3).h, w.waterLevel) + (up || 0); m.gull.spawn({ e, n, h: h + 0.05 }, yaw, 0.05); m.gull.setMode(0); S.run(30); g.setCamera(cam); S.run(30); g.frozen = !!S.hold; return { h: +h.toFixed(2), mode: m.gull.mode, gh: +m.gull.pos.h.toFixed(2) }; },
 // On a perch, by id, facing (te, tn) if given.
 perch(id, cam, te, tn) { g.frozen = true; const m = g.mission; const p = m.perches.find((q) => q.id === id); if (!p) return m.perches.map((q) => q.id); const yaw = te === undefined ? 0 : Math.atan2(te - p.pos.e, tn - p.pos.n); m.gull.spawn({ e: p.pos.e, n: p.pos.n, h: p.pos.h + 0.3 }, yaw, -0.1); S.run(40); g.setCamera(cam); S.run(30); g.frozen = false; return [p.id, p.pos.e, p.pos.n, p.pos.h].map((x) => (typeof x === 'number' ? +x.toFixed(1) : x)); },
 air(e, n, dh, te, tn) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.groundAt(e, n), w.waterLevel) + dh; m.gull.spawn({ e, n, h }, yaw, -0.25); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; m.gull.vel = { e: 11.5 * Math.sin(yaw), n: 11.5 * Math.cos(yaw), h: 0 }; g.setCamera('chase'); S.run(20); g.frozen = false; return { h: +h.toFixed(1) }; },
}; 'ok'`;

const W = 9000;
const both = (name, ev) => [
  { eval: ev.replace('CAM', 'chase'), wait: W, shot: `${name}_chase` },
  { eval: ev.replace('CAM', 'first'), wait: W, shot: `${name}_first` },
];
const free = { eval: "S.open('free', 'breeze'); S.hide()" };

const files = {
  // Free flight: the Quay by the Boat Float (the review's r3_03), the bandstand, the Embankment rail.
  a: [
    { eval: helper },
    free,
    ...both('v01_quay_boatfloat', "S.stand(-352, 392, -300, 394, 'CAM')"),
    ...both('v02_bandstand', "S.stand(-276, 438, -306, 452, 'CAM')"),
    ...both('v03_embankment_rail', "S.stand(-276, 300, -262, 318, 'CAM')"),
  ],
  // Free flight: the Boat Float's south quay, Bayard's Cove (the review's tree), the Lower Ferry slip.
  b: [
    { eval: helper },
    free,
    ...both('v04_boatfloat_south', "S.stand(-340, 360, -318, 368, 'CAM')"),
    ...both('v05_bayards_cove', "S.stand(-312, 86, -305, 40, 'CAM')"),
    ...both('v06_lower_ferry', "S.stand(-318, 112, -300, 104, 'CAM')"),
  ],
  // Free flight: Duke Street's bicycles, Kingswear station, the gardens' trees.
  c: [
    { eval: helper },
    free,
    ...both('v07_duke_street', "S.stand(-392, 409, -402, 413, 'CAM')"),
    ...both('v08_kingswear_station', "S.stand(20, 52, 70, 95, 'CAM')"),
    ...both('v09_gardens', "S.stand(-292, 470, -310, 490, 'CAM')"),
  ],
  // File 2: on the pavement among the crowd, and the stand from the road.
  d: [
    { eval: helper },
    { eval: "S.open('m2'); S.hide(); S.g.mission.setParade(330, -1); S.run(5); 1" },
    ...both('v10_m2_pavement', "S.stand(-293.5, 300, -280.3, 306.5, 'CAM')"),
    ...both('v11_m2_crowd', "S.stand(-291.8, 312, -291, 300, 'CAM')"),
  ],
  // File 3: on the Boat Float's mud at low tide, and on the steps.
  e: [
    { eval: helper },
    { eval: "S.open('m3'); S.hide()" },
    ...both('v12_m3_mud', "S.stand(-318, 384, -335, 395, 'CAM')"),
    ...both('v13_m3_steps', "S.perch('steps', 'CAM', -320, 385)"),
  ],
  // Held still (the game stays frozen through the wait, so the gull cannot wander off): a flower bed underfoot in the
  // gardens, and townspeople a few metres off in File 2's crowd.
  g: [
    { eval: helper },
    free,
    { eval: 'S.hold = true; 1' },
    ...both('v15_bed_held', "S.stand(-292, 470, -310, 490, 'CAM')"),
    { eval: "S.open('m2'); S.hide(); S.g.mission.setParade(330, -1); S.run(5); 1" },
    ...both('v16_crowd_near', "S.stand(-291.7, 309.5, -291, 300, 'CAM')"),
    ...both('v17_crowd_nearer', "S.stand(-291.6, 307.5, -291, 300, 'CAM')"),
  ],
  // File 1: the Dorothy May's wheelhouse; the air views at 20, 40 and 60 m over the Boat Float.
  f: [
    { eval: helper },
    { eval: "S.open('m1'); S.hide()" },
    ...both('v14_m1_wheelhouse', "S.perch('dorothy:wheelhouse', 'CAM', -320, 385)"),
    { eval: "S.air(-290, 330, 20, -330, 410)", wait: W, shot: 'air20' },
    { eval: "S.air(-280, 300, 40, -330, 410)", wait: W, shot: 'air40' },
    { eval: "S.air(-270, 270, 60, -330, 410)", wait: W, shot: 'air60' },
  ],
};

for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(files).map((k) => `${k}.json`).join(' '));
