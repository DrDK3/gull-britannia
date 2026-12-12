// Writes the step files for the sixth fresh-eyes review (agent critic6): node tools/review6/mk.cjs
// Then, one at a time (tools/review6/run.sh waits for the machine's browser to be free and makes the JPEGs):
//   tools/review6/run.sh http://127.0.0.1:4260/ a b …
// The page helper is tools/review6/helper.js (the fourth review's stranger, unchanged), with tools/look3/helper.js's
// S.sky() loaded after it where a frozen script needs the sky pushed.
const fs = require('fs');
const path = require('path');
const T = (s) => JSON.stringify(s);
const helper = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');
const look3 = fs.readFileSync(path.join(__dirname, '..', 'look3', 'helper.js'), 'utf8');
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const W = 9000;
const pieces = {};
const logAll = '({ objectives: S.g.mission.objectives.map((o) => o.id + ":" + o.state), log: S.g.messages.log.map((l) => [+l.t.toFixed(0), l.kind, (l.speaker || "") + " " + l.text.slice(0, 140)]) })';

// a. First impressions: the title, File 1's briefing, its gate, its lessons played as a stranger with held keys
// (the helper's brain: it follows the coach's prompt and the marker), pictures through the first two minutes.
pieces.a = [
  { early: 'a01_loading' },
  { eval: helper, wait: 5000, shot: 'a02_title' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('File 1'), wait: 5000, shot: 'a03_briefing_m1' },
  { eval: "(() => { const el = document.querySelector('.gb-briefing, [class*=brief]'); return el ? el.innerText.slice(0, 3000) : document.body.innerText.slice(0, 3000); })()" },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 8000, shot: 'a04_ready_m1' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: 'S.instrument(); S.g.frozen = true; S.run(30); S.hud()', wait: W, shot: 'a05_first_second' },
];
for (let s = 10; s <= 120; s += 10) {
  const step = { eval: 'S.play(10, 5)' };
  if (s === 10 || s === 30 || s === 60 || s === 90 || s === 120) Object.assign(step, { wait: W, shot: `a06_m1_${String(s).padStart(3, '0')}s` });
  pieces.a.push(step);
}
pieces.a.push({ eval: logAll });

// u, r2, k, hk, k2, hk2, e, m: the fifth review's pieces, retaken unchanged under its names (its step files in
// tools/review5/, the same helper), so that each picture sits beside its old one in docs/screenshots/review-5/.
for (const k of ['u', 'r2', 'k', 'hk', 'k2', 'hk2', 'e', 'm']) pieces[k] = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'review5', `${k}.json`), 'utf8'));

// p. The people at a gull's eye: each named person of each file met at 6 m on foot (S.stand) and from 25 m out and
// 8 m up (S.at), placed for the picture only, with the file's lessons skipped and its clock run to `t` with the gull
// parked on its start. `meet` finds the person by name among the file's guards and stands the gull `d` m from them on
// the side `bearing` (deg) gives, looking at them.
const meet = `Object.assign(window.S, { meet(name, d, up, bearing) { const m = S.g.mission; const x = m.guards.find((g) => g.name.includes(name)); if (!x) return 'nobody ' + name; const b = (bearing ?? 180) * Math.PI / 180; const e = x.pos.e + Math.sin(b) * d; const n = x.pos.n + Math.cos(b) * d; const r = up ? S.at(e, n, x.pos.h + up, x.pos.e, x.pos.n, -Math.atan2(up, d) * 0.7) : S.stand(e, n, x.pos.e, x.pos.n); return { who: x.name, at: [x.pos.e, x.pos.n, x.pos.h].map((v) => +v.toFixed(1)), state: x.state, gull: r }; } }); 'ok'`;
const parkP = (t) => `(() => { const g = S.g; g.frozen = true; const m = g.mission; const p = { ...m.gull.pos }; while (m.elapsed < ${t} && m.running) { S.run(60); if (Math.hypot(m.gull.pos.e - p.e, m.gull.pos.n - p.n) > 3) { m.gull.spawn(p, m.gull.yaw, 0); m.gull.setMode(0); } } return +m.elapsed.toFixed(0); })()`;
const cast = [
  ['m1', 20, [['Borovsky', 90], ['Pascoe', 0], ['Dunayev', 180]]],
  ['m2', 5, [['Voronova', 0], ['Osipov', 90]]],
  ['m3', 20, [['Sorokin', 90], ['Voronova', 90]]],
  ['m5', 30, [['Krull', 270], ['Voronova', 270]]],
  ['m6', 30, [['Grushkov', 200], ['Borovsky', 0]]],
];
pieces.p = [{ eval: helper }, { eval: meet }];
for (const [id, t, who] of cast) {
  pieces.p.push({ eval: `S.open('${id}'); S.g.mission.elapsed` }, { eval: parkP(t) });
  for (const [name, b] of who) {
    const tag = name.toLowerCase();
    pieces.p.push({ eval: `S.meet('${name}', 6, 0, ${b})`, wait: W, shot: `p_${id}_${tag}_6m` });
    pieces.p.push({ eval: `S.meet('${name}', 25, 8, ${b})`, wait: W, shot: `p_${id}_${tag}_25m` });
  }
}

// p2. The same people from a free camera at a man's eye, 6 m off on the side towards the file's start (the open side,
// most often), looking at the chest: can they be told apart? Pictures only; the gull is not moved.
const face = `Object.assign(window.S, { face(name, d) { const m = S.g.mission; const x = m.guards.find((g) => g.name.includes(name)) || (m.npcs || []).find((g) => (g.id || '').includes(name.toLowerCase())); if (!x) return 'nobody ' + name; const s = S.start || m.gull.pos; const b = Math.atan2(s.e - x.pos.e, s.n - x.pos.n); const eye = [x.pos.e + Math.sin(b) * d, x.pos.n + Math.cos(b) * d, x.pos.h + 1.7]; S.cam(eye, [x.pos.e, x.pos.n, x.pos.h + 1.2]); return { who: x.name || x.id, at: [x.pos.e, x.pos.n, x.pos.h].map((v) => +v.toFixed(1)) }; } }); 'ok'`;
const cast2 = [
  ['m1', 20, ['Borovsky', 'Pascoe', 'Dunayev']],
  ['m2', 5, ['Voronova', 'Osipov', 'Kulik']],
  ['m3', 20, ['Sorokin']],
  ['m5', 30, ['Krull']],
  ['m6', 30, ['Grushkov', 'Borovsky']],
];
pieces.p2 = [{ eval: helper }, { eval: face }];
for (const [id, t, who] of cast2) {
  pieces.p2.push({ eval: `S.open('${id}'); S.start = { ...S.g.mission.gull.pos }; S.g.mission.elapsed` }, { eval: parkP(t) });
  for (const name of who) pieces.p2.push({ eval: `S.face('${name}', 6)`, wait: W, shot: `p2_${id}_${name.toLowerCase()}_face` });
}

// c. Cars, boats and people of 1967 at a gull's eye, in free flight: the nearest of each kind to a spot, a free camera
// 6 m off at 2 m up (a gull on a wall), looking at it. Pictures only.
const near = `Object.assign(window.S, { near(drv, e, n, d, up) { const L = (S.drv(drv).movers || []).filter((x) => x.active !== false); let best, bd = 1e9; for (const x of L) { const k = Math.hypot(x.pose.e - e, x.pose.n - n); if (k < bd) { bd = k; best = x; } } if (!best) return 'none'; const p = best.pose; const b = Math.atan2(e - p.e, n - p.n); S.cam([p.e + Math.sin(b) * d, p.n + Math.cos(b) * d, p.h + up], [p.e, p.n, p.h + 1]); return { id: best.id, kind: best.kind, at: [p.e, p.n, p.h].map((v) => +v.toFixed(1)) }; } }); 'ok'`;
pieces.c = [
  { eval: helper },
  { eval: near },
  { eval: "S.open('free', 'breeze'); S.run(600); 1" },
  { eval: "S.near('road', -270, 330, 6, 2)", wait: W, shot: 'c_car_embankment_6m' },
  { eval: "S.near('road', -330, 470, 6, 2)", wait: W, shot: 'c_car_town_6m' },
  { eval: "S.near('moorings', -240, 330, 7, 2)", wait: W, shot: 'c_boat_moored_6m' },
  { eval: "S.near('river', -200, 300, 10, 3)", wait: W, shot: 'c_boat_river_10m' },
  { eval: "S.near('people', -290, 330, 5, 1.6)", wait: W, shot: 'c_people_embankment_5m' },
  { eval: "S.near('people', -320, 420, 5, 1.6)", wait: W, shot: 'c_people_town_5m' },
  { eval: "S.near('garrison', -300, 500, 10, 3)", wait: W, shot: 'c_tank_10m' },
];

for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
console.log(Object.keys(pieces).join(' '));
