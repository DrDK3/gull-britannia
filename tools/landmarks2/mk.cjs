// Writes the steps files for the landmarks survey (agent landmarks2): node tools/landmarks2/mk.cjs
// Then, one at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   node tools/shoot.cjs http://127.0.0.1:4219/ docs/screenshots/landmarks2/<dir> tools/landmarks2/<file>.json
// For each Form 27G station: `<id>_a`, the chase camera in the air about 50 m off, looking at the landmark as a player
// flying to the pin sees it; `<id>_s`, the gull standing on the station (chase camera). Files `far*` hold the views
// from the river, 300 to 600 m off. The game is frozen and held through each wait; the HUD is hidden.
const fs = require('fs');
const path = require('path');

const helper = `const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 hide() { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; },
 open(id, wind) { g.startOperation(id, wind); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); return id; },
 spot(id) { const m = g.mission; const s = m.survey.stations.find((x) => x.id === id); return m.survey.at(s); },
 // Standing on station id, facing the bearing brg (deg), chase camera.
 stand(id, brg) { g.frozen = true; const m = g.mission; const p = S.spot(id); const yaw = brg * Math.PI / 180; m.gull.spawn({ e: p.e, n: p.n, h: p.h + 0.3 }, yaw, -0.1); S.run(50); g.setCamera('chase'); S.run(30); return { id, e: +m.gull.pos.e.toFixed(1), n: +m.gull.pos.n.toFixed(1), h: +m.gull.pos.h.toFixed(1), at: +p.h.toFixed(1), mode: m.gull.mode, fixed: m.survey.count }; },
 // In the air dist m from the station, on the bearing from (deg), up m above it, looking at it.
 air(id, from, dist, up) { g.frozen = true; const m = g.mission; const p = S.spot(id); const a = from * Math.PI / 180; const e = p.e + Math.sin(a) * dist; const n = p.n + Math.cos(a) * dist; const yaw = Math.atan2(p.e - e, p.n - n); const h = p.h + up; const pitch = -Math.atan2(up, dist) * 0.6; m.gull.spawn({ e, n, h }, yaw, pitch); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; m.gull.vel = { e: 0.01 * Math.sin(yaw), n: 0.01 * Math.cos(yaw), h: 0 }; g.setCamera('chase'); S.run(2); m.gull.pos.e = e; m.gull.pos.n = n; m.gull.pos.h = h; S.run(1); return { id, e: +e.toFixed(1), n: +n.toFixed(1), h: +h.toFixed(1) }; },
 // In the air at (e, n, h) looking at (te, tn).
 at(e, n, h, te, tn) { g.frozen = true; const m = g.mission; const yaw = Math.atan2(te - e, tn - n); m.gull.spawn({ e, n, h }, yaw, -0.08); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; g.setCamera('chase'); S.run(2); m.gull.pos.e = e; m.gull.pos.n = n; m.gull.pos.h = h; S.run(1); return { e, n, h }; },
}; 'ok'`;

const W = 7000;
// Free flight. The title screen comes up before the town is loaded: startOperation does nothing until it is.
const free = [
  // Asked again every 5 s, as the page's own timers can starve while the town draws.
  ...Array.from({ length: 24 }, () => ({
    eval: "(() => { const g = S.g; if (g.mission && g.mission.survey) return 'free'; if (!g.world || !g.view) return { world: !!g.world, view: !!g.view, screen: g.state.screen }; g.messages.hold = false; g.frozen = false; g.startOperation('free', 'breeze'); return { started: !!(g.mission && g.mission.survey) }; })()",
    wait: 5000,
  })),
  { eval: "(() => { S.g.begin('keys'); S.g.frozen = true; S.hide(); S.run(30); return S.g.mission.survey.total; })()", wait: 1000 },
];

// Station, the bearing to approach from (deg, from the station), and the bearing the gull faces standing on it.
const ST = [
  ['pontoon', 80, 260], ['station', 70, 250], ['lower-ferry', 90, 270], ['custom-house', 110, 290], ['bayards-fort', 120, 300],
  ['boat-float', 80, 260], ['royal-castle', 70, 250], ['butterwalk', 40, 220], ['st-saviours', 90, 270], ['market', 60, 240], ['guildhall', 60, 240],
  ['bandstand', 90, 270], ['newcomen', 90, 270], ['north-embankment', 90, 270], ['higher-ferry', 100, 280], ['sandquay', 80, 260], ['college', 50, 230],
  ['kingswear-station', 290, 110], ['royal-dart', 270, 90], ['goods-yard', 280, 100], ['duke', 250, 70], ['dartmouth-castle', 20, 200],
];

const shots = (id, from, face) => [
  { eval: `S.air(${JSON.stringify(id)}, ${from}, 50, 14)`, wait: W, shot: `${id}_a` },
  { eval: `S.stand(${JSON.stringify(id)}, ${face})`, wait: W, shot: `${id}_s` },
];

const files = {};
const per = 6;
for (let i = 0; i < ST.length; i += per) {
  files[`s${i / per + 1}`] = [{ eval: helper }, ...free, ...ST.slice(i, i + per).flatMap((x) => shots(...x))];
}
// One file, a single station by id: node tools/landmarks2/mk.cjs, then tools/landmarks2/one-<id>.json.
for (const x of ST) files[`one-${x[0]}`] = [{ eval: helper }, ...free, ...shots(...x)];

// From the river, 300 to 600 m off (h ~ 25 m over the water), looking at the landmark.
const FAR = {
  college: [-180, 820, 30, -640, 1001],
  'dartmouth-castle': [380, -330, 25, 525, -650],
  'st-saviours': [-60, 300, 25, -405, 346],
  duke: [-200, 1000, 20, 22, 1236],
  'kingswear-station': [-200, 400, 25, 40, 80],
  'royal-dart': [-220, 330, 25, 12, 56],
  // The review's S-6 view of the castle's ground (free flight, 30 m).
  'castle-ground': [380, -560, 30, 535, -670],
};
files.far = [{ eval: helper }, ...free, ...Object.entries(FAR).map(([id, a]) => ({ eval: `S.at(${a.join(', ')})`, wait: W, shot: `${id}_far` }))];
for (const [id, a] of Object.entries(FAR)) files[`far-${id}`] = [{ eval: helper }, ...free, { eval: `S.at(${a.join(', ')})`, wait: W, shot: `${id}_far` }];

// The changed landmarks (after the fixes), with the castle also from the water, and the far views.
const CHANGED = ['pontoon', 'station', 'bayards-fort', 'st-saviours', 'higher-ferry', 'sandquay', 'college', 'royal-dart', 'duke', 'dartmouth-castle'];
files.chg = [{ eval: helper }, ...free, ...ST.filter((x) => CHANGED.includes(x[0])).flatMap((x) => shots(...x)),
  { eval: 'S.air("dartmouth-castle", 300, 60, 12)', wait: W, shot: 'dartmouth-castle_a2' },
  ...Object.entries(FAR).map(([id, a]) => ({ eval: `S.at(${a.join(', ')})`, wait: W, shot: `${id}_far` }))];
// The far views before any station is fixed (Mother's memorandum after the eighth covers the picture), then the pontoon.
files.fix2 = [{ eval: helper }, ...free, ...Object.entries(FAR).map(([id, a]) => ({ eval: `S.at(${a.join(', ')})`, wait: W, shot: `${id}_far` })), ...shots('pontoon', 80, 260)];
files['castle-a2'] = [{ eval: helper }, ...free, { eval: 'S.air("dartmouth-castle", 300, 60, 12)', wait: W, shot: 'dartmouth-castle_a2' }];
// The review's S-4 roofs at File 4's and File 5's Ready gate (Sandquay's hotel wing; the Higher Ferry's shelter).
const gate = (op) => [
  ...Array.from({ length: 24 }, () => ({ eval: `(() => { const g = S.g; if (g.mission && g.state.operation === '${op}') return '${op}'; if (!g.world || !g.view) return 'loading'; g.messages.hold = false; g.startOperation('${op}', 'breeze'); return 'started'; })()`, wait: 5000 })),
  { eval: 'S.hide()', wait: W, shot: `${op}_ready` },
];
files.gates = [{ eval: helper }, ...gate('m4')];
files.gate5 = [{ eval: helper }, ...gate('m5')];

for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1) + '\n');
console.log('wrote', Object.keys(files).length, 'files');
