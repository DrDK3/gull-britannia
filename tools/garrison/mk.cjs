// Writes the steps files for round "garrison": node tools/garrison/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the balanced preset):
//   tools/garrison/run.sh <dist dir> <outdir> tools/garrison/<file>.json
// The helpers are the Kingswear rounds' (tools/kingswear/day.json: `at`, `foot`, `look`) and these:
//   S.tk()                        the tank's driver ('garrison')
//   S.tank(s)                     the tank out on its round and run on (the movers alone) to s m along it
//   S.tv(back, side, up, ahead)   the gull in the air `back` m behind the tank (negative: ahead of it), `side` m to its
//                                 right, `up` m over the road, looking at a point `ahead` m before the tank's middle
//   S.ride()                      the gull standing on the tank's turret, facing along it, chase camera
//   S.dark(id)                    a file opened (its own light), HUD hidden
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const helpers = {
  eval: `Object.assign(window.S, {
 tk() { return S.g.mission.world.movers.driver('garrison'); },
 tank(s) { const g = S.g; g.frozen = true; const m = g.mission; const t = S.tk(); t.setOut(); const mv = m.world.movers; let n = 0; while (t.tank.active && t.s < s && n < 60 * 1500) { mv.step(1 / 60, { waterLevel: m.world.waterLevel }); n++; } const p = t.tank.pose; return { s: +t.s.toFixed(1), at: [+p.e.toFixed(1), +p.n.toFixed(1)], held: t.held, secs: n / 60, enabled: t.enabled }; },
 tv(back, side, up, ahead) { const t = S.tk(); const p = t.tank.pose; const fe = Math.sin(p.heading), fn = Math.cos(p.heading); const e = p.e - fe * back + fn * side, n = p.n - fn * back - fe * side; return S.at(e, n, p.h + up, p.e + fe * (ahead || 0), p.n + fn * (ahead || 0)); },
 ride() { const g = S.g; g.frozen = true; const m = g.mission; const c = S.tk().tank; const h = c.topAt(c.pose.e, c.pose.n); const yaw = c.pose.heading + 0.6; m.gull.spawn({ e: c.pose.e, n: c.pose.n, h: h + 0.32 }, yaw, 0.05); m.gull.setMode(0); S.run(30); g.setCamera('chase'); S.run(20); return { top: +h.toFixed(2), riding: m.gull.riding === c.platform, mode: m.gull.mode }; },
 dark(id) { const g = S.g; g.frozen = false; g.startOperation(id); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); S.hide(); return g.mission.darkness ? g.mission.darkness() : 'day'; },
}); 'ok'`,
};
const W = 6000;
const shot = (name, ...src) => src.map((s, i) => (i === src.length - 1 ? { eval: s, wait: W, shot: name } : { eval: s }));

// The three places: Dartmouth station's post (North Embankment), the road into Sandquay's yard and S-197's berth,
// Kingswear station's forecourt.
const PLACES = {
  station_air: 'S.at(-232, 470, 30, -272, 424)',
  station_eye: 'S.look(-262, 446, 2.2, -280, 414)',
  sandquay_air: 'S.at(-150, 1238, 34, -212, 1176)',
  sandquay_yard: 'S.at(-320, 1210, 18, -350, 1181)',
  sandquay_eye: 'S.look(-333, 1202, 2.2, -350, 1181)',
  kingswear_air: 'S.at(10, 110, 22, 57, 42)',
  kingswear_eye: 'S.look(40, 62, 2.2, 57, 42)',
}
const places = Object.entries(PLACES).flatMap(([k, v]) => shot(k, v));
const TANK = [
  ...shot('tank_close', 'S.tank(300)', 'S.tv(-10, 9, 5, 0)'),
  ...shot('tank_narrow_air', 'S.tank(890)', 'S.tv(30, 6, 32, 10)'),
  ...shot('tank_station', 'S.tank(1190)', 'S.tv(-30, -20, 22, 0)'),
  ...shot('tank_traffic', 'S.tank(1350)', 'S.tv(40, -8, 18, 15)'),
  ...shot('tank_ride', 'S.tank(1400)', 'S.ride()'),
];
const DARK = [
  { eval: "S.dark('m4')", wait: 3000 },
  ...shot('m4_sandquay_air', PLACES.sandquay_air),
  ...shot('m4_sandquay_eye', PLACES.sandquay_eye),
  { eval: "S.dark('m6')", wait: 3000 },
  ...shot('m6_kingswear_air', PLACES.kingswear_air),
  ...shot('m6_station_air', PLACES.station_air),
  ...shot('m6_kingswear_eye', PLACES.kingswear_eye),
];
// The report's pictures (docs/screenshots/garrison/), at 960 by 540 on each preset.
const REPORT = [
  ...['station_air', 'station_eye', 'sandquay_air', 'sandquay_yard', 'kingswear_air', 'kingswear_eye'].flatMap((k) => shot(k, PLACES[k])),
  ...shot('tank_close', 'S.tank(300)', 'S.tv(-10, 9, 5, 0)'),
  ...shot('tank_ride', 'S.tank(1400)', 'S.ride()'),
  { eval: "S.dark('m4')", wait: 3000 },
  ...shot('m4_sandquay_air', PLACES.sandquay_air),
];
const files = {
  report: [...prefix, helpers, ...REPORT],
  look: [...prefix, helpers, ...places, ...TANK, ...DARK],
  places: [...prefix, helpers, ...places],
  tank: [...prefix, helpers, ...TANK],
  dark: [...prefix, helpers, ...DARK],
};
for (const [k, steps] of Object.entries(files)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(files).join(' '));
