// Writes the steps file for round "ramparts": node tools/ramparts/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=low" for the performance preset, "?quality=high" for the
// higher):  tools/ramparts/run.sh <dist dir> <outdir> tools/ramparts/views.json
// Built on the Kingswear rounds' helpers (tools/kingswear/day.json: `at`, `look`). The College's estate from the river,
// from a gull's height and from 1.8 m at the gate, on the drive, the parade ground, the terrace and the playing fields.
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const W = 6000;
const PLACES = {
  // From the river: off the North Embankment's north end (about 460 m) and mid-stream off Sandquay (about 400 m).
  river_emb: 'S.at(-250, 735, 8, -635, 990)',
  river_mid: 'S.at(-215, 1000, 6, -640, 985)',
  // From the air: a gull over the lawns, 45 m up, looking at the parade ground and the front.
  air_parade: 'S.look(-540, 905, 45, -625, 985)',
  // From the road at 1.8 m: the gate on College Way, the drive, the parade ground, the terrace, the playing fields.
  gate: 'S.look(-566, 838, 1.8, -540, 880)',
  drive: 'S.look(-505, 922, 1.8, -600, 975)',
  parade: 'S.look(-585, 945, 1.8, -640, 1000)',
  terrace: 'S.look(-636, 985, 1.8, -540, 920)',
  fields: 'S.look(-905, 930, 1.8, -720, 975)',
};
const shots = Object.entries(PLACES).map(([k, v]) => ({ eval: `${v}; S.hide(); S.sky()`, wait: W, shot: k }));
const sky = { eval: "S.sky = () => { const g = S.g; g.view.setWeather(g.sceneWeather()); return g.sceneWeather().sunElevationDeg; }; 'ok'" };
fs.writeFileSync(path.join(__dirname, 'views.json'), JSON.stringify([...prefix, sky, ...shots], null, 1));
console.log(`views.json: ${shots.length} shots`);
