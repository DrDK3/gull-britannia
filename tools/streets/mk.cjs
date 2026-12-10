// Writes the steps files for the streets round (agent streets): node tools/streets/mk.cjs
// Then, one browser at a time: tools/streets/run.sh <url> <tag> <piece>…   (pieces: eye, air, dusk, night, perf)
// eye: at each place in the brief, the gull on foot with the chase camera (<place>_eye) and a free camera 1.2 m above
// the ground looking along it (<place>_cam). air: the places from 15, 40 and 120 m. dusk/night: a few places in File 4
// and File 6. perf: frame times at fixed views (read from the log, no pictures).
const fs = require('fs');
const path = require('path');

const helper = `const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 open(id, wind) { g.messages.hold = false; g.startOperation(id, wind); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); g.setCamera('chase'); return id; },
 stand(e, n, te, tn) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.groundAt(e, n), w.waterLevel); m.gull.spawn({ e, n, h: h + 0.3 }, yaw, 0.05); m.gull.setMode(0); S.run(30); g.setCamera('chase'); S.run(30); g.frozen = false; return [Math.round(m.gull.pos.e), Math.round(m.gull.pos.n), +m.gull.pos.h.toFixed(1), m.gull.mode]; },
 cam(e, n, te, tn, up, ahead) { g.frozen = true; const m = g.mission; const w = m.world; const L = Math.hypot(te - e, tn - n) || 1; const de = (te - e) / L, dn = (tn - n) / L; const h0 = w.groundAt(e, n); const a = ahead || 10; m.gull.spawn({ e: e - de * 200, n: n - dn * 200, h: h0 + 80 }, 0, 0); m.gull.setMode(1); S.run(2); g.view.freeCamera([e, n, h0 + up], [e + de * a, n + dn * a, w.groundAt(e + de * a, n + dn * a)]); S.run(1); return +h0.toFixed(2); },
 swim(e, n, te, tn) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); m.gull.spawn({ e, n, h: w.waterLevel }, yaw, 0); m.gull.setMode(2); S.run(40); g.setCamera('chase'); S.run(20); g.frozen = false; return 1; },
 air(e, n, te, tn, up, back) { g.frozen = true; const m = g.mission; const w = m.world; const L = Math.hypot(te - e, tn - n) || 1; const de = (te - e) / L, dn = (tn - n) / L; const h0 = w.groundAt(e, n); m.gull.spawn({ e: e - de * 300, n: n - dn * 300, h: h0 + 150 }, 0, 0); m.gull.setMode(1); S.run(2); g.view.freeCamera([e - de * back, n - dn * back, h0 + up], [e + de * 6, n + dn * 6, h0]); S.run(1); return +h0.toFixed(2); },
}; const st = document.createElement('style'); st.textContent = '.gb-hudroot{visibility:hidden !important} .gb-marker{display:none !important}'; document.head.appendChild(st); 'ok'`;

/** The brief's places: name, where, and a point to look at along the street or quay. */
const PLACES = [
  ['higher_cherub', -378, 268, -381, 292],
  ['smith_seven_stars', -384, 312, -404, 306],
  ['duke_butterwalk', -380, 418, -402, 421],
  ['the_quay', -372, 392, -336, 393],
  ['foss_street', -446, 460, -440, 482],
  ['lower_street', -340, 300, -330, 276],
  ['s_embankment_float', -289, 385, -282, 350],
  ['n_embankment_bays', -258, 520, -251, 552],
  ['bayards_cove', -318, 62, -313, 40],
  ['kw_square', 30, 60, 58, 72],
  ['kw_platform', 60, 88, 86, 112],
  ['kw_yard', 240, 262, 262, 290],
  ['sandquay', -300, 1040, -288, 1068],
];
const W = 9000;
const pieces = {};
pieces.eye = [{ eval: helper }, { eval: "S.open('free', 'breeze'); 1" }];
for (const [name, e, n, te, tn] of PLACES) {
  pieces.eye.push({ eval: `S.stand(${e}, ${n}, ${te}, ${tn})`, wait: W, shot: `${name}_eye` });
  pieces.eye.push({ eval: `S.cam(${e}, ${n}, ${te}, ${tn}, 1.2, 10)`, wait: W, shot: `${name}_cam` });
}
const AIR = ['duke_butterwalk', 'the_quay', 's_embankment_float', 'kw_yard', 'bayards_cove'];
pieces.air = [{ eval: helper }, { eval: "S.open('free', 'breeze'); 1" }];
for (const [name, e, n, te, tn] of PLACES.filter((p) => AIR.includes(p[0]))) {
  for (const [up, back] of [[15, 18], [40, 45], [120, 110]]) pieces.air.push({ eval: `S.air(${e}, ${n}, ${te}, ${tn}, ${up}, ${back})`, wait: W, shot: `${name}_air${up}` });
}
const LATE = ['duke_butterwalk', 'the_quay', 's_embankment_float', 'kw_square'];
for (const [piece, file] of [['dusk', 'm4'], ['night', 'm6']]) {
  pieces[piece] = [{ eval: helper }, { eval: `S.open('${file}'); S.run(60); 1` }];
  for (const [name, e, n, te, tn] of PLACES.filter((p) => LATE.includes(p[0]))) {
    pieces[piece].push({ eval: `S.stand(${e}, ${n}, ${te}, ${tn})`, wait: W, shot: `${name}_eye_${piece}` });
    pieces[piece].push({ eval: `S.cam(${e}, ${n}, ${te}, ${tn}, 1.2, 10)`, wait: W, shot: `${name}_cam_${piece}` });
  }
  pieces[piece].push({ eval: 'S.air(-372, 392, -336, 393, 40, 45)', wait: W, shot: `the_quay_air40_${piece}` });
}
// Frame time: render the same view N times in the page and time it (gl.finish forces the work to complete).
const timeIt = (label) => `new Promise((res) => { const t = []; let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; if (t.length < 7) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res(${JSON.stringify(label)} + ' ms ' + t.slice(1, 6).map((x) => x.toFixed(0)).join(' ')); } }; requestAnimationFrame(f); })`;
pieces.perf = [{ eval: helper }, { eval: "S.open('free', 'breeze'); 1" }];
for (const [name, e, n, te, tn] of PLACES.filter((p) => ['duke_butterwalk', 'the_quay', 'kw_yard'].includes(p[0]))) {
  pieces.perf.push({ eval: `S.cam(${e}, ${n}, ${te}, ${tn}, 1.2, 10)`, wait: 3000 }, { eval: timeIt(`${name} cam`) });
  pieces.perf.push({ eval: `S.air(${e}, ${n}, ${te}, ${tn}, 40, 45)`, wait: 3000 }, { eval: timeIt(`${name} air40`) });
}
// check: a few views to see that every shader compiles before a long run; and the Boat Float's wall from the water.
pieces.check = [{ eval: helper }, { eval: "S.open('free', 'breeze'); 1" }, { eval: 'S.cam(-380, 418, -402, 421, 1.2, 10)', wait: W, shot: 'check_duke_cam' }, { eval: 'S.stand(-289, 385, -282, 350)', wait: W, shot: 'check_float_eye' }, { eval: 'S.air(240, 262, 262, 290, 15, 18)', wait: W, shot: 'check_yard_air15' }, { eval: 'S.swim(-290, 395, -320, 394)', wait: W, shot: 'boatfloat_swim' }];
pieces.eye.push({ eval: 'S.swim(-290, 395, -320, 394)', wait: W, shot: 'boatfloat_swim' });
// best: the views kept in docs/screenshots/streets/, run at W=960 H=540 on a build before and after.
const at = (name) => PLACES.find((p) => p[0] === name).slice(1).join(', ');
pieces.best = [{ eval: helper }, { eval: "S.open('free', 'breeze'); 1" },
  ...[['duke_butterwalk', 'cam'], ['the_quay', 'cam'], ['foss_street', 'eye'], ['n_embankment_bays', 'cam'], ['higher_cherub', 'cam'], ['sandquay', 'cam'], ['kw_square', 'cam']].map(([name, how]) => (
    { eval: how === 'eye' ? `S.stand(${at(name)})` : `S.cam(${at(name)}, 1.2, 10)`, wait: W, shot: `${name}_${how}` })),
  { eval: `S.air(${at('kw_yard')}, 15, 18)`, wait: W, shot: 'kw_yard_air15' },
  { eval: 'S.swim(-290, 395, -320, 394)', wait: W, shot: 'boatfloat_swim' }];
for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
console.log(Object.keys(pieces).join(' '));
