// The moments (press.cjs): `file` is the operation, `do` poses the gull (or the camera) in the page with S.
module.exports = {
  // The link's preview: the gull on Bayard's Cove, the sentry at his tea behind it, the river past him.
  og_base: { file: 'm1', w: 1200, h: 630, do: "S.m.skipTutorial(); S.perch('gutter', S.toward('gutter', S.m.sentry.pos), -0.3); S.run(2); const s = S.m.sentry.pos, b = S.m.gull.pos; JSON.stringify({ s, b, perches: S.m.perches.map((p) => [p.id, +p.pos.e.toFixed(1), +p.pos.n.toFixed(1), +p.pos.h.toFixed(1)]) })" },
  '01_over_dartmouth': { file: 'free', do: "S.air(-214, 300, 24, -0.62, -0.08, 1.2)" },
  '05_kingswear_station': { file: 'free', do: "S.air(70, 60, 16, 0.4, -0.2, 0.8); JSON.stringify(S.m.world.movers.all.filter((x) => /train|coach|car/.test(x.kind)).slice(0, 6).map((x) => [x.id, x.kind, x.pose]))" },
  '02_the_inspection': { file: 'm2', do: "S.perch('pile', S.toward('pile', S.m.voronova.pos), -0.15)" },
  '03_low_tide': { file: 'm3', hud: true, do: "S.m.skipTutorial(); S.perch('nest', Math.atan2(-318 + 340, 392 - 330), -0.35)" },
  '04_watch_your_steppe': { file: 'm4', do: "S.perch('roof', S.toward('roof', { e: -222, n: 1160 }), -0.25)" },
  '06_the_dachshund_exchange': { file: 'm5', do: "S.perch('inn', 1.5, -0.2)" },
  '07_the_last_ferry': { file: 'm6', do: "S.perch('window', S.toward('window', S.m.warrant.pos), -0.2)" },
};
