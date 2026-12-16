// Writes the steps file for agent station67's pictures of Kingswear station: node tools/station67/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the higher preset, none for the default):
//   tools/station67/run.sh <dist dir> <outdir> tools/station67/views.json
// Built on the Kingswear rounds' helpers (tools/kingswear/day.json: `at`, `look`): S.look(e, n, up, te, tn) puts the
// chase camera `up` m over the ground at (e, n), looking at (te, tn).
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const W = 6000;
const PLACES = {
  // On the platform at 1.8 m: under the canopy looking back to the buffers and the shed; under the shed looking out.
  plat_south: 'S.look(76.5, 104.5, 1.8, 30, 74)',
  plat_north: 'S.look(31.5, 76.0, 1.8, 90, 113)',
  plat_far: 'S.look(150, 158, 1.8, 200, 215)',
  // From Fore Street before the booking office.
  road: 'S.look(39.5, 62.2, 1.8, 33, 73)',
  // A gull's height: over the river side, over the yard, and at the footbridge.
  gull_river: 'S.look(-5, 140, 35, 60, 85)',
  gull_yard: 'S.look(150, 120, 30, 60, 85)',
  bridge: 'S.look(178, 186, 3.5, 200, 222)',
  bridge_side: 'S.look(150, 225, 5, 190, 200)',
  bridge_air: 'S.look(210, 230, 25, 185, 200)',
};
const shots = Object.entries(PLACES).map(([k, v]) => ({ eval: `${v}; S.hide(); S.sky()`, wait: W, shot: k }));
const sky = { eval: "S.sky = () => { const g = S.g; g.view.setWeather(g.sceneWeather()); return g.sceneWeather().sunElevationDeg; }; 'ok'" };
fs.writeFileSync(path.join(__dirname, 'views.json'), JSON.stringify([...prefix, sky, ...shots], null, 1));
console.log(`views.json: ${shots.length} steps`);
