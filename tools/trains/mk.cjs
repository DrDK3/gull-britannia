// Writes the steps files for round "trains": node tools/trains/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   tools/kingswear2/run.sh <dist dir> <outdir> tools/trains/<file>.json
// The helpers are the Kingswear rounds' (tools/kingswear/day.json: `at`, `foot`, `look`) and these:
//   S.tr()                        the trains (the movers' driver 'trains')
//   S.pose(seed, src, max)        a file's morning (reset(seed)), then the trains alone run on until `src` (t: the
//                                 trains) is true, at most `max` s
//   S.side(s, off, dh, ahead)     the gull in the air `off` m to the right of the main line at s, dh m over the rail,
//                                 looking at the line `ahead` m further on
//   S.plat(s, off, ahead)         the gull standing on the platform `off` m to the right of the line at s (on what a
//                                 person would stand on: under the station's roof, not on it), looking `ahead` m on
//   S.roof(i)                     the gull standing on vehicle i's roof (of the train in hand), facing along it
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const helpers = {
  eval: `Object.assign(window.S, {
 tr() { return S.g.mission.world.movers.driver('trains'); },
 pose(seed, src, max) { const t = S.tr(); t.reset(seed); const f = new Function('t', 'return (' + src + ');'); let n = 0; const ctx = { t: 0, waterLevel: S.g.mission.world.waterLevel, emit() {} }; while (!f(t) && n < (max || 900) * 60) { t.step(1 / 60, ctx); n++; } t.step(1 / 60, ctx); return { ok: !!f(t), s: n / 60, leg: t.leg, head: t.rake && +t.rake.head.toFixed(1), eng: t.engine && +t.engine.head.toFixed(1), gate: t.gate, arms: t.arms }; },
 side(s, off, dh, ahead) { const t = S.tr(); const p = t.main.at(s); const q = t.main.at(s + ahead); const e = p.e + p.un * off, n = p.n - p.ue * off; return S.at(e, n, t.main.top(s) + dh, q.e, q.n); },
 plat(s, off, ahead) { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const t = S.tr(); const p = t.main.at(s); const q = t.main.at(s + ahead); const e = p.e + p.un * off, n = p.n - p.ue * off; const yaw = Math.atan2(q.e - e, q.n - n); m.gull.spawn({ e, n, h: w.groundAt(e, n) + 0.05 }, yaw, 0.05); m.gull.setMode(0); for (let k = 0; k < 30; k++) g.step(1 / 60); g.setCamera('chase'); for (let k = 0; k < 30; k++) g.step(1 / 60); return [+e.toFixed(1), +n.toFixed(1), +m.gull.pos.h.toFixed(2), m.gull.mode]; },
 roof(i) { const g = S.g; g.frozen = true; const m = g.mission; const c = S.tr().rake.cars[i].mover; const h = c.topAt(c.pose.e, c.pose.n); const yaw = c.pose.heading + Math.PI * 0.85; m.gull.spawn({ e: c.pose.e, n: c.pose.n, h: h + 0.32 }, yaw, 0.05); m.gull.setMode(0); for (let k = 0; k < 40; k++) g.step(1 / 60); g.setCamera('chase'); for (let k = 0; k < 30; k++) g.step(1 / 60); return { riding: m.gull.riding === c.platform, mode: m.gull.mode, kind: c.kind }; },
}); 'ok'`,
};
const W = 6000;
const shot = (name, ...src) => src.map((s, i) => (i === src.length - 1 ? { eval: s, wait: W, shot: name } : { eval: s }));
// The unit coming in, front at s; the through train standing, its engine run round or not.
const DMU_IN = (s) => `S.pose(1, "t.leg === 'in' && !t.through && t.rake.head < ${s}", 1800)`;
const DMU_STAND = `S.pose(1, "t.leg === 'stand' && !t.through && t.legT > 20", 1800)`;
const THROUGH_STAND = `S.pose(1, "t.leg === 'stand' && t.through && t.legT > 10", 3600)`;
const THROUGH_TURN = `S.pose(1, "t.leg === 'rr-out' && t.engine.head > 250", 3600)`;
const CROSSING = `S.pose(1, "t.leg === 'in' && t.gate > 0.99 && t.rake.head < t.crossingS + 25", 3600)`;

// From over the river on the Dartmouth side, looking at the train's middle.
const DARTSIDE = '(() => { const t = S.tr(); const p = t.main.at(t.rake.head + 30); return S.at(p.e - 85, p.n - 25, 16, p.e, p.n); })()';

const V = {
  // An arrival in four frames: from the Dartmouth side (two), and from the platform (two).
  a1: shot('arrive1_dartmouth', DMU_IN(420), DARTSIDE),
  a2: shot('arrive2_dartmouth', DMU_IN(150), DARTSIDE),
  a3: shot('arrive3_platform', DMU_IN(150), 'S.plat(110, 3.3, 60)'),
  a4: shot('arrive4_platform', DMU_STAND, 'S.plat(108, 3.3, -60)'),
  // Each stock close to.
  dmu: shot('stock_dmu', DMU_STAND, 'S.side(50, -6, 3.2, -14)'),
  coaches: shot('stock_coaches', THROUGH_STAND, 'S.side(175, 9, 4, -18)'),
  loco: shot('stock_engine_running_round', THROUGH_TURN, "(() => { const t = S.tr(); const p = t.rrOut.at(t.engine.head - 9); return S.at(p.e - 14, p.n - 10, t.rrOut.top(t.engine.head) + 6, p.e, p.n); })()"),
  van: shot('stock_van', THROUGH_STAND, '(() => { const t = S.tr(); const r = t.rake; return S.side(r.head + 135, 8, 3.5, 8); })()'),
  // The gull riding a coach's roof.
  roof: shot('gull_on_coach_roof', THROUGH_STAND, 'S.roof(4)'),
  // The garrison's timetable board by the booking office.
  board: [...shot('timetable_board_a', 'S.foot(19, 54, 25, 61)'), ...shot('timetable_board_b', 'S.foot(31, 67, 25, 61)')],
  // The crossing closed to the road.
  cross: shot('crossing_closed', CROSSING, '(() => { const c = S.tr().crossingAt; return S.look(c.e - 26, c.n - 22, 9, c.e, c.n); })()'),
};
const dusk = [
  { eval: "(() => { const g = S.g; g.frozen = false; g.startOperation('m6'); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); return g.mission.darkness(); })()", wait: 3000 },
  { eval: 'S.hide()' },
  ...shot('dusk_lit_windows', THROUGH_STAND, 'S.side(175, 12, 6, -25)'),
  ...shot('dusk_unit', DMU_STAND, 'S.plat(108, 3.3, -60)'),
];

const all = Object.entries(V).filter(([k]) => k !== 'board').map(([, v]) => v).flat();
const files = {
  day: [...prefix, helpers, ...all, ...dusk],
  iter: [...prefix, helpers, ...V.a1, ...V.a2, ...V.coaches, ...V.dmu],
  platform: [...prefix, helpers, ...V.board, ...V.a3, ...V.a4, ...dusk],
  again: [...prefix, helpers, ...V.board, ...V.a4, dusk[0], dusk[1], ...dusk.slice(-2)],
};
for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(files).join(' '));
