// The moments (press.cjs): `file` is the operation, `do` poses the gull (or the camera) in the page with S.
// Nobody is moved but the gull: where a man must be somewhere, his own round is run until he is.
const tea = "S.m.skipTutorial(); const s = S.m.sentry; S.perch('church', 2, -0.4); for (let t = 0; t < 900 && !(s.stepIndex() === 1 && Math.hypot(s.pos.e + 314.5, s.pos.n - 55.3) < 0.25); t++) S.run(0.2); S.run(0.9); S.m.gull.spawn({ e: -317.55, n: 58.55, h: s.pos.h + 1.1 }, 2.0, -0.05); S.run(0.9); const b = S.m.gull.pos; ";
module.exports = {
  // The link's preview: the gull on the courier's table in Bayard's Cove, the sentry at his tea with it in full view.
  og_base: { file: 'm1', w: 1200, h: 630, do: tea + "S.cam([b.e + 0.9, b.n + 1.3, b.h + 0.35], [b.e + 0.25, b.n - 6, b.h + 0.75])" },
  // From over the river: the painted houses, the station, the Boat Float, the College on its hill.
  '01_over_dartmouth': { file: 'free', do: "S.g.view.chaseDist = 1.8; S.air(-232, 322, 15, -0.9, 0, 0.5)" },
  '05_kingswear_station': { file: 'free', do: "S.air(20, 146, 13, 2.75, -0.1, 0.4); const b = S.m.gull.pos; S.cam([b.e - 0.6, b.n + 2.6, b.h + 0.9], [b.e + 13, b.n - 50, b.h - 7])" },
  '02_the_inspection': { file: 'm2', do: "S.run(100); S.perch('pile', S.toward('pile', S.m.voronova.pos), -0.1); const b = S.m.gull.pos, v = S.m.voronova.pos; const d = Math.hypot(b.e - v.e, b.n - v.n), x = (b.e - v.e) / d, y = (b.n - v.n) / d; S.cam([b.e + x * 1.6 - y * 0.9, b.n + y * 1.6 + x * 0.9, b.h + 0.5], [v.e, v.n, v.h + 0.5])" },
  '03_low_tide': { file: 'm3', do: "S.air(-330, 372, 13, 0.75, -0.25, 0.4)" },
  '04_watch_your_steppe': { file: 'm4', do: "S.perch('lamp', S.toward('lamp', { e: -222, n: 1160 }), -0.25)" },
  '08_the_intercept': { file: 'm4', hud: true, do: "const m = S.m; m.delivered = true; for (const o of m.objectives) if (!o.optional) m.completeObjective(o.id); m.completeMission(0.5); for (let i = 0; i < 3000 && S.g.state.screen !== 'results'; i++) S.g.step(1 / 60); S.g.state.screen" },
  '06_the_dachshund_exchange': { file: 'm5', do: "S.m.skipTutorial?.(); S.run(120); const w = S.m.watch, d = w.dog.pos, k = w.krull.pos; let ux = d.e - k.e, uy = d.n - k.n; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; S.m.gull.spawn({ e: d.e + ux * 1.5, n: d.n + uy * 1.5, h: d.h + 0.32 }, Math.atan2(-ux, -uy), 0); S.run(0.3); const b = S.m.gull.pos, q = w.dog.pos; S.cam([b.e + ux * 1.6 - uy * 0.9, b.n + uy * 1.6 + ux * 0.9, b.h + 0.7], [q.e - ux * 2, q.n - uy * 2, q.h + 0.8])" },
  '07_the_last_ferry': { file: 'm6', do: "S.perch('pontoon', S.toward('pontoon', S.m.borovsky.pos) + 0.2, -0.15); S.run(3)" },
};
