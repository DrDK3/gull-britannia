// Agent launchers' pictures: node tools/launchers/mk.cjs, then tools/launchers/run.sh <url> <piece>… (one browser at a
// time). Each piece takes, at the park's battery and the hill's: the site at rest, every launcher laid on a gull held
// to the east and then to the north (from the air and from the road at 1.8 m), the lamp, a practice by waking with the
// round leaving, and the site back at rest. A piece whose name starts with h runs on the balanced preset.
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review4', 'helper.js'), 'utf8');
const look3 = fs.readFileSync(path.join(__dirname, '..', 'look3', 'helper.js'), 'utf8');
const W = 9000;
const SITES = {
  park: { id: 's125', c: [-292, 812], east: [-112, 812], north: [-292, 1000], up: 45, road: [-338, 812], lamp: [-302, 814] },
  hill: { id: 's75', c: [-1215, -350], east: [-1015, -350], north: [-1215, -150], up: 60, road: [-1285, -409], lamp: [-1228, -340] },
};
// Hold the gull flying at a point for s seconds (the battery sees a gull that keeps still; the tests do the same).
const hold = `S.hold = (e, n, up, s) => { const m = S.g.mission; const w = m.world; const h = w.footAt(e, n) + up; for (let i = 0; i < s * 60; i++) { const g = m.gull; if (g.mode !== 1) g.setMode(1); g.launched = true; g.pos.e = e; g.pos.n = n; g.pos.h = h; g.vel = { e: 0, n: 0, h: 0 }; S.run(1); } const r = S.drv('sam').run(S.site); return { wake: r.wake, state: r.state, lays: r.lays.map((l) => [Math.round(l.traverse * 57.3), Math.round(l.elevation * 57.3)]) }; }; 1`;
const cam = (e, n, up, te, tn, tup) => `(() => { const w = S.g.mission.world; const h = w.footAt(${e}, ${n}) + ${up}; S.cam([${e}, ${n}, h], [${te}, ${tn}, w.footAt(${te}, ${tn}) + ${tup}]); S.run(1); return +h.toFixed(1); })()`;

function site(pfx, k) {
  const s = SITES[k];
  const [ce, cn] = s.c;
  const sh = (n) => `${pfx}${k}_${n}`;
  return [
    { eval: `S.site = '${s.id}'; 1` },
    // At rest: the battery told it may not wake.
    { eval: `(() => { S.g.mission.sam.following = () => false; return S.hold(${s.east[0]}, ${s.east[1]}, ${s.up}, 3); })()` },
    { eval: cam(ce - 70, cn - 55, 30, ce, cn, 3), wait: W, shot: sh('a_rest') },
    // Awake: a gull to the east, then to the north; every launcher laid on it.
    { eval: `(() => { delete S.g.mission.sam.following; return S.hold(${s.east[0]}, ${s.east[1]}, ${s.up}, 14); })()` },
    { eval: cam(ce - 70, cn - 55, 30, ce, cn, 3), wait: W, shot: sh('b_east') },
    { eval: cam(s.road[0], s.road[1], 1.8, ce, cn, 3), wait: W, shot: sh('b_east_road') },
    { eval: `S.hold(${s.north[0]}, ${s.north[1]}, ${s.up}, 14)` },
    { eval: cam(ce + 65, cn - 60, 28, ce, cn, 3), wait: W, shot: sh('c_north') },
    { eval: cam(s.road[0], s.road[1], 1.8, ce, cn, 3), wait: W, shot: sh('c_north_road') },
    { eval: cam(s.lamp[0] - 5, s.lamp[1] + 5, 4.6, s.lamp[0], s.lamp[1], 3.2), wait: W, shot: sh('d_lamp') },
    // A practice by waking: asleep again a long while, then the gull to the east and the draw forced.
    { eval: `(() => { const d = S.drv('sam'); const sam = S.g.mission.sam; sam.following = () => false; S.hold(${ce + 2000}, ${cn}, 60, 30); delete sam.following; const r = d.run(S.site); Object.assign(r, { sleptAt: -1e9, openedAt: -1e9, state: 'rest', onRail: true, t: 0 }); d.stats.windows = 0; sam.allowed = () => true; d.wakeFire = 1; return { wake: r.wake, state: r.state, allowed: S.g.mission.sam.allowed() }; })()` },
    { eval: `(() => { const d = S.drv('sam'); const r = d.run(S.site); const m = S.g.mission; const w = m.world; const h = w.footAt(${s.east[0]}, ${s.east[1]}) + ${s.up}; let n = 0; while (r.state !== 'away' && n < 40 * 60) { const g = m.gull; if (g.mode !== 1) g.setMode(1); g.launched = true; g.pos.e = ${s.east[0]}; g.pos.n = ${s.east[1]}; g.pos.h = h; g.vel = { e: 0, n: 0, h: 0 }; S.run(1); n++; } S.run(12); return { t: n / 60, state: r.state, byWake: d.stats.byWake, fired: d.stats.fired }; })()` },
    { eval: cam(ce - 70, cn - 55, 30, ce + 60, cn, 25), wait: W, shot: sh('e_practice_round') },
    // Back at rest: the gull gone far off.
    { eval: `(() => { S.drv('sam').wakeFire = 0; delete S.g.mission.sam.allowed; return S.hold(${ce + 2000}, ${cn}, 60, 40); })()` },
    { eval: cam(ce - 70, cn - 55, 30, ce, cn, 3), wait: W, shot: sh('f_back_at_rest') },
  ];
}

function views(pfx) {
  return [{ eval: helper }, { eval: look3 }, { eval: hold }, { eval: "S.open('free', 'breeze'); S.run(60 * 30); S.drv('sam').wakeFire = 0; 1" }, ...site(pfx, 'park'), ...site(pfx, 'hill')];
}

// Only the lamps: lit, at each site.
const lamp = (pfx) => {
  const out = [];
  for (const k of ['park', 'hill']) {
    const s = SITES[k];
    out.push({ eval: `S.site = '${s.id}'; 1` }, { eval: `S.hold(${s.east[0]}, ${s.east[1]}, ${s.up}, 8)` });
    out.push({ eval: cam(s.lamp[0] - 5, s.lamp[1] + 5, 4.6, s.lamp[0], s.lamp[1], 3.2), wait: W, shot: `${pfx}${k}_d_lamp` });
  }
  return [{ eval: helper }, { eval: look3 }, { eval: hold }, { eval: "S.open('free', 'breeze'); S.run(60 * 30); S.drv('sam').wakeFire = 0; 1" }, ...out];
};
const pieces = { p: views('p_'), h: views('h_'), l: lamp('p_'), hl: lamp('h_') };
for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).join(' '));
