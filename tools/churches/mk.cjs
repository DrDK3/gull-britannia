// Steps files for the churches' pictures (agent churches): node tools/churches/mk.cjs [ids] [out.json], then
// tools/churches/run.sh. For each church: from the air about 60 m off, and at a gull's eye from the street or the
// churchyard, from a fixed camera (the gull parked out of sight); then the gull stood on each tower, from the chase camera. Free flight, so that every church is in reach.
const fs = require('fs');
const path = require('path');
const helper = `const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 at(e, n, h, te, tn, pitch, cam) { g.frozen = true; const m = g.mission; const yaw = Math.atan2(te - e, tn - n); m.gull.spawn({ e, n, h }, yaw, pitch ?? -0.12); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; g.setCamera(cam || 'first'); S.run(2); m.gull.pos.e = e; m.gull.pos.n = n; m.gull.pos.h = h; S.run(1); return { e, n, h }; },
 look(p, t) { g.frozen = true; const m = g.mission; m.gull.spawn({ e: p[0], n: p[1], h: p[2] + 40 }, 0, 0); m.gull.setMode(1); m.gull.launched = true; S.run(2); m.gull.pos.e = p[0]; m.gull.pos.n = p[1]; m.gull.pos.h = p[2] + 40; g.view.freeCamera(p, t); S.run(1); g.view.freeCamera(p, t); return p.map(Math.round); },
 air(ce, cn, brg, dist, up, hh) { const w = g.mission.world; const a = brg * Math.PI / 180; const th = hh ?? w.cellTop(ce, cn) - 3; return S.look([ce + Math.sin(a) * dist, cn + Math.cos(a) * dist, th + up], [ce, cn, th]); },
 eye(e, n, te, tn) { const w = g.mission.world; const h = Math.max(w.groundAt(e, n), w.waterLevel) + 1.6; return S.look([e, n, h], [te, tn, h + 0.25 * Math.hypot(te - e, tn - n)]); },
 stand(e, n, brg) { g.frozen = true; const m = g.mission; const w = m.world; const p = w.highestNear(e, n, 1.2); m.gull.spawn({ e: p.e, n: p.n, h: p.h + 0.3 }, brg * Math.PI / 180, -0.1); m.gull.setMode(0); S.run(50); g.setCamera('chase'); S.run(30); return { at: [+m.gull.pos.e.toFixed(1), +m.gull.pos.n.toFixed(1), +m.gull.pos.h.toFixed(1)], mode: m.gull.mode }; },
}; { const st = document.createElement('style'); st.textContent = 'body * { visibility: hidden } canvas { visibility: visible }'; document.head.appendChild(st); } S.g.messages.hold = false; S.g.startOperation('free', 'breeze'); S.g.begin('keys'); S.g.frozen = true; S.run(30); 'ok'`;
// [name, centre e, n, air bearing, eye e, n, tower e, n (or null)]
const CHURCHES = [
  ['saviours', -396, 346, 150, -368, 330, -411.25, 346],
  ['petrox', 509, -648, 60, 513, -661, 500, -645],
  ['clement', -1227, 481, 80, -1204, 457, null, null, 108],
  ['thomas', 70, 45, 250, 70, 27, 65.6, 53.6],
  ['saviourdoor', -408, 334, 200, -405.5, 328, null],
  ['john', -369, 113, 80, -350, 106, null],
  ['barnabas', -362, 45, 60, -343, 58, null],
  ['flavel', -383, 454, 70, -365, 457, null],
  ['fosschapel', -447, 470, 330, -449, 484, null],
  ['kwchapel', 289, 198, 270, 274, 206, null],
];
const W = 9000;
const steps = [{ eval: helper, wait: 6000 }];
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null;
for (const [id, ce, cn, brg, ee, en, te, tn, hh] of CHURCHES) {
  if (only && !only.includes(id)) continue;
  steps.push({ eval: `S.air(${ce}, ${cn}, ${brg}, 60, 30${hh ? ', ' + hh : ''})`, wait: W, shot: `${id}-air` });
  steps.push({ eval: `S.eye(${ee}, ${en}, ${ce}, ${cn})`, wait: W, shot: `${id}-eye` });
  if (te !== null) steps.push({ eval: `S.stand(${te}, ${tn}, ${(brg + 180) % 360})`, wait: W, shot: `${id}-tower` });
}
const out = process.argv[3] || path.join(__dirname, 'steps.json');
fs.writeFileSync(out, JSON.stringify(steps, null, 1));
console.log(out, steps.length);
