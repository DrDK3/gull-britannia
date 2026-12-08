// Builds the camera agent's steps files: node tools/camera/mk.cjs  (writes tools/camera/*.json)
//
// The same views before and after (reports/agents/camera.md), at W=960 H=540:
//   node tools/shoot.cjs http://127.0.0.1:4206/ docs/screenshots/camera/after tools/camera/gates.json
//   node tools/shoot.cjs http://127.0.0.1:4206/ docs/screenshots/camera/after tools/camera/cases.json
//   node tools/shoot.cjs http://127.0.0.1:4206/ docs/screenshots/camera/after tools/camera/perches.json
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const runs = {};

// Each file's Ready gate, as the player first sees it (the card over the scene).
const gate = (id) => [
  { eval: `S.g.startOperation('${id}'); 1` },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})', wait: 12000, shot: `g_${id}_ready` },
];
runs.gates = [{ eval: h }, ...['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].flatMap(gate)];

// Step the game and draw a frame at 60 Hz, as a real machine would (the chase camera's lag shows only so).
const live = `S.live = (n) => { const g = S.g; g.frozen = true; for (let i = 0; i < n; i++) { g.step(1/60); g.renderFrame(1/60); } return 1; }; 1`;
// In the air at a point, heading yaw, at a speed (m/s).
const air = (e, n, hh, yaw, pitch, v = 11) =>
  `(() => { const g = S.g; g.frozen = true; const m = g.mission; m.gull.spawn({ e: ${e}, n: ${n}, h: ${hh} }, ${yaw}, ${pitch}); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = ${v}; m.gull.flyDir = { e: Math.sin(${yaw}), n: Math.cos(${yaw}), h: 0 }; m.gull.vel = { e: ${v} * Math.sin(${yaw}), n: ${v} * Math.cos(${yaw}), h: 0 }; g.setCamera('chase'); return 1; })()`;
const openFile = (id, weather) => `(() => { const g = S.g; g.startOperation('${id}'${weather ? `, '${weather}'` : ''}); g.begin('keys'); g.frozen = true; g.mission.skipTutorial && g.mission.skipTutorial(); S.run(30); return 1; })()`;
runs.cases = [
  { eval: h },
  { eval: live },
  // r1_07: low over the Custom House roof, just past its chimney, flying north: the chimney is behind the gull.
  { eval: openFile('m1') },
  { eval: air(-325, 62.5, 15.3, 0, -0.1) },
  { eval: 'S.live(20)', wait: 6000, shot: 'c1_chimney' },
  // r4_06: free flight at 18 m over the Higher Ferry slip, towards the Kingswear side.
  { eval: openFile('free', 'breeze') },
  { eval: `(() => { const w = S.g.mission.world; const e = -300, n = 930, yaw = Math.atan2(-180 - e, 1020 - n); return ${air('e', 'n', 'Math.max(w.groundAt(e, n), w.waterLevel) + 18', 'yaw', -0.25)}; })()` },
  { eval: 'S.live(20)', wait: 6000, shot: 'c2_higher_ferry_air' },
  // A sharp climb in steady flight: {flap} held with the view 0.35 rad up, over the Embankment.
  { eval: openFile('m1') },
  { eval: air(-300, 330, 20, 0, 0.35, 11.5) },
  { down: 'Space' },
  { eval: 'S.live(70)' },
  { eval: '(() => { const g = S.g.mission.gull; return [g.pos.h.toFixed(1), g.vel.h.toFixed(1)]; })()', wait: 4000, shot: 'c3_climb' },
  { up: 'Space' },
  // File 2: by the lectern, under the stand's canopy.
  { eval: openFile('m2') },
  { eval: '(() => { const m = S.g.mission; const d = m.document.pos; const P = { e: d.e - 3.2, n: d.n - 1.2, h: d.h + 0.9 }; const yaw = Math.atan2(d.e - P.e, d.n - P.n); const pitch = Math.atan2(d.h - P.h, Math.hypot(d.e - P.e, d.n - P.n)); for (let i = 0; i < 60; i++) { m.gull.spawn(P, yaw, pitch); m.gull.setMode(1); m.gull.airSpeed = 1.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; m.gull.vel = { e: 1.5 * Math.sin(yaw), n: 1.5 * Math.cos(yaw), h: 0 }; S.g.step(1/60); S.g.renderFrame(1/60); } return [P.e, P.n, P.h]; })()', wait: 6000, shot: 'c4_lectern' },
];

// Perches, from the chase camera: the gull glides in from the way a player would come and settles; then a few seconds.
const settle = (id, perch, fromE, fromN) => [
  { eval: openFile(id) },
  {
    eval: `(() => { const g = S.g; const m = g.mission; const p = m.perches.find((q) => q.id === '${perch}'); const fe = ${fromE}, fn = ${fromN}; const d = Math.hypot(p.pos.e - fe, p.pos.n - fn); const ue = (p.pos.e - fe) / d, un = (p.pos.n - fn) / d; const yaw = Math.atan2(ue, un); ${air('p.pos.e - ue * 7', 'p.pos.n - un * 7', 'p.pos.h + 2.5', 'yaw', -0.3, 6)}; m.gull.startSnap(p); for (let i = 0; i < 240 && m.gull.mode !== 0; i++) { g.step(1/60); g.renderFrame(1/60); } S.live(60); return [p.id, m.gull.mode, +m.gull.yaw.toFixed(2), +m.gull.pitch.toFixed(2)]; })()`,
    wait: 6000,
    shot: `p_${id}_${perch.replace(/:/g, '_')}`,
  },
];
runs.perches = [
  { eval: h },
  { eval: live },
  // File 1: the Custom House gutter, come to from the nest's side (north).
  ...settle('m1', 'gutter', -320, 120),
  // File 2: the station roof, over the parade route, come to from the church (west).
  ...settle('m2', 'station', -396, 346),
  // File 3: the ledge under the Embankment wall, come to from the nest (south-west).
  ...settle('m3', 'wall', -330, 298),
  // File 4: the jetty's lamp at Sandquay, come to from the hotel roof (west).
  ...settle('m4', 'lamp', -306, 1150),
];

for (const [name, steps] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${name}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(runs).join(', '));
