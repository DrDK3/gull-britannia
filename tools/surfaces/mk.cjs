// The surfaces agent's steps files (node tools/surfaces/mk.cjs writes tools/surfaces/*.json). The same views before and
// after: the review's broken places (tools/critic/ steps reused), and a slate roof and a quay at three distances from a
// fixed camera, with two frames 0.3 m apart for the crawl. Shoot with tools/shoot.cjs; see reports/agents/surfaces.md.
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const runs = {};
const W8 = 16000;
const freeHelp = `S.ground = (e, n, te, tn, cam) => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = w.groundAt(e, n); m.gull.spawn({ e, n, h: h + 0.05 }, yaw, 0.05); m.gull.setMode(0); S.run(20); g.setCamera(cam || 'first'); g.frozen = false; return { h: +h.toFixed(2), top: +w.highestNear(e, n, 1).h.toFixed(2), water: w.isWater(e, n), mode: m.gull.mode, gh: +m.gull.pos.h.toFixed(2) }; };
S.air = (e, n, dh, te, tn) => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.groundAt(e, n), w.waterLevel) + dh; m.gull.spawn({ e, n, h }, yaw, -0.25); m.gull.setMode(1); m.gull.airSpeed = 11; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; m.gull.vel = { e: 11 * Math.sin(yaw), n: 11 * Math.cos(yaw), h: 0 }; g.setCamera('chase'); g.frozen = false; return { h: +h.toFixed(1) }; };
S.hide = () => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; };
S.cam = (e, n, h, te, tn, th, side) => { const g = S.g; g.frozen = true; const dx = te - e, dn = tn - n, l = Math.hypot(dx, dn) || 1; const se = (side || 0) * dn / l, sn = -(side || 0) * dx / l; g.view.freeCamera([e + se, n + sn, h], [te + se, tn + sn, th]); return [e, n, h, te, tn, th].map(x => +x.toFixed(1)); };
S.roofCam = (te, tn, d, side) => { const w = S.g.mission.world; const th = w.highestNear(te, tn, 1).h; const k = d / Math.hypot(0.62, 0.55, 0.56); return S.cam(te + 0.62 * k, tn - 0.55 * k, th + 0.56 * k, te, tn, th, side); };
S.quayCam = (te, tn, d, side) => { const w = S.g.mission.world; const th = w.groundAt(te, tn); const k = d / Math.hypot(0.75, 0.3, 0.55); return S.cam(te + 0.75 * k, tn - 0.3 * k, th + 0.55 * k, te, tn, th, side); }; 'ok'`;
const freeStart = { eval: "S.g.startOperation('free', 'breeze'); S.g.begin('keys'); S.g.frozen = true; S.run(60); 1" };
const fileHelp = `S.open = (id) => { const g = S.g; g.startOperation(id); g.begin('keys'); g.frozen = true; S.run(30); g.setCamera('chase'); g.frozen = false; return id; }; 'ok'`;

// The broken places of the review (its rank 7 and 13), from the same spots.
runs.broken = [
  { eval: h }, { eval: freeHelp }, freeStart,
  { eval: 'S.air(-250, 400, 14, -306, 452)', wait: W8, shot: 'r3_02_embankment_air' },
  { eval: 'S.air(-270, 120, 14, -315, 50)', wait: W8, shot: 'r4_02_bayards_cove_air' },
  { eval: "S.g.setCamera('first'); S.ground(60, 70, 130, 120)", wait: 24000, shot: 'r7_03_kingswear_platform_ground' },
  { eval: 'S.ground(-366, 404, -392, 432)', wait: W8, shot: 'r3_05_butterwalk_ground' },
  { eval: 'S.ground(-312, 86, -305, 40)', wait: W8, shot: 'r4_01_bayards_cove_ground' },
];
// File 2's opening (the van) and File 3's ledge (the mud), File 6's night roof.
runs.files = [
  { eval: h }, { eval: fileHelp },
  { eval: "S.open('m2')", wait: W8, shot: 'r5_01_m2_opening' },
  { eval: "S.open('m3')", wait: 2000 },
  { eval: `(() => { const g = S.g; const m = g.mission; g.frozen = true; m.skipTutorial && m.skipTutorial(); const l = m.perches.find(p => p.id === 'wall').pos; m.gull.spawn({ e: l.e, n: l.n, h: l.h + 0.3 }, -Math.PI / 2, -0.2); S.run(30); g.frozen = false; return [l.e, l.n, l.h]; })()`, wait: W8, shot: 'r5_04_m3_low_tide_ledge' },
  { eval: "S.open('m6')", wait: W8, shot: 'r6_04_m6_night_opening' },
];
// A slate roof by St Saviour's (File 2's opening roof) and the quay at Bayard's Cove from 8, 40 and 150 m, fixed camera,
// no HUD; then two frames 0.3 m apart at 40 m for the crawl.
const roof = [-396, 346];
const quay = [-312, 60];
runs.roofs = [
  { eval: h }, { eval: freeHelp }, freeStart, { eval: 'S.hide()' },
  { eval: `S.roofCam(${roof}, 8)`, wait: 6000, shot: 'roof_08m' },
  { eval: `S.roofCam(${roof}, 40)`, wait: 6000, shot: 'roof_40m' },
  { eval: `S.roofCam(${roof}, 150)`, wait: 6000, shot: 'roof_150m' },
  { eval: `S.roofCam(${roof}, 40, 0.3)`, wait: 6000, shot: 'roof_40m_b' },
];
runs.quays = [
  { eval: h }, { eval: freeHelp }, freeStart, { eval: 'S.hide()' },
  { eval: `S.quayCam(${quay}, 8)`, wait: 6000, shot: 'quay_08m' },
  { eval: `S.quayCam(${quay}, 40)`, wait: 6000, shot: 'quay_40m' },
  { eval: `S.quayCam(${quay}, 150)`, wait: 6000, shot: 'quay_150m' },
  { eval: `S.quayCam(${quay}, 40, 0.3)`, wait: 6000, shot: 'quay_40m_b' },
];
for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
