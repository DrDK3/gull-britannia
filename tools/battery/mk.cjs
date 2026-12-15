// Writes the steps file for round "battery": node tools/battery/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the higher preset, none for the default):
//   tools/battery/run.sh <dist dir> <outdir> tools/battery/views.json
// Built on the Kingswear rounds' helpers (tools/kingswear/day.json: `at`, `look`). Each site is seen from 60 m up, from
// the nearest road at 1.8 m and as a gull at 20 m; each view twice, with the battery (`<view>`) and with its group
// hidden (`<view>-without`), so that the pairs are the same frame.
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const W = 6000;
const PLACES = {
  // The hill: the field south-west of the town, the ring of trees beyond, the road to the coast below.
  hill_60: 'S.look(-1120, -440, 60, -1215, -350)',
  hill_road: 'S.look(-1288, -404, 1.8, -1215, -350)',
  hill_gull: 'S.look(-1170, -300, 20, -1215, -360)',
  hill_far: 'S.look(-560, -150, 120, -1215, -350)',
  // Coronation Park, from over the river, from the North Embankment and from the path on its west side.
  park_60: 'S.look(-200, 740, 60, -292, 812)',
  park_road: 'S.look(-248, 790, 1.8, -292, 812)',
  park_path: 'S.look(-340, 840, 1.8, -292, 812)',
  park_gull: 'S.look(-262, 770, 20, -295, 815)',
};
const hide = (on) => `(() => { const b = S.g.view.scene.getObjectByName('battery'); if (b) b.visible = ${on}; return !!b; })()`;
const shots = Object.entries(PLACES).flatMap(([k, v]) => [
  { eval: `${v}; ${hide(true)}; S.hide(); S.sky()`, wait: W, shot: k },
  { eval: `${hide(false)}`, wait: W, shot: `${k}-without` },
  { eval: `${hide(true)}` },
]);
const sky = { eval: "S.sky = () => { const g = S.g; g.view.setWeather(g.sceneWeather()); return g.sceneWeather().sunElevationDeg; }; 'ok'" };
fs.writeFileSync(path.join(__dirname, 'views.json'), JSON.stringify([...prefix, sky, ...shots], null, 1));
console.log(`views.json: ${shots.length} steps`);
