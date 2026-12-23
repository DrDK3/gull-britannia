// Writes the steps files for round "motors": node tools/motors/mk.cjs
// Then, one browser at a time (W=960 H=540; QUERY="?quality=low" for the performance preset):
//   tools/garrison/run.sh <dist dir> <outdir> tools/motors/street.json
// Built on the Kingswear rounds' helpers (tools/kingswear/day.json: `at`, `look`). Each place is seen three ways:
// from the pavement (the eye 2.2 m up, a few metres off), from a first-floor sill (10 m) and as a gull cruising past
// (40 m up, about 60 m off).
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const W = 6000;
const PLACES = {
  // The South Embankment's bays: the lorry across three bays and the field car by the Harbour Master's boards.
  emb_pave: 'S.look(-271, 184, 2.2, -281, 170)',
  emb_sill: 'S.look(-262, 196, 10, -281, 176)',
  emb_cruise: 'S.look(-222, 214, 40, -281, 186)',
  // Victoria Road up from the Market: the kerbs' British cars.
  vic_pave: 'S.look(-546, 437, 2.2, -566, 424)',
  vic_sill: 'S.look(-538, 448, 10, -566, 424)',
  vic_cruise: 'S.look(-515, 478, 40, -562, 426)',
  // Kingswear's square, looking to the garrison's post behind the corner house at the foot of Fore Street.
  kw_pave: 'S.look(30, 45, 2.2, 54, 54)',
  kw_sill: 'S.look(24, 38, 10, 52, 52)',
  kw_cruise: 'S.look(-8, 62, 40, 44, 50)',
  // The Kommandatura's line on the parade ground.
  kom_pave: 'S.look(-648, 945, 2.2, -656, 954)',
  kom_sill: 'S.look(-640, 938, 10, -656, 954)',
  kom_cruise: 'S.look(-612, 912, 40, -656, 954)',
};
const shots = Object.entries(PLACES).map(([k, v]) => ({ eval: `${v}; S.hide(); S.sky()`, wait: W, shot: k }));
const sky = { eval: "S.sky = () => { const g = S.g; g.view.setWeather(g.sceneWeather()); return g.sceneWeather().sunElevationDeg; }; 'ok'" };
fs.writeFileSync(path.join(__dirname, 'street.json'), JSON.stringify([...prefix, sky, ...shots], null, 1));
console.log(`street.json: ${shots.length} shots`);
