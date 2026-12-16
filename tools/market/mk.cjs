// Writes the steps file for round "market": node tools/market/mk.cjs [views...]
// Then, one browser at a time (W=960 H=540; QUERY="?quality=high" for the higher preset, none for the default):
//   tools/market/run.sh <dist dir> <outdir> tools/market/views.json
// Built on the Kingswear rounds' helpers (tools/kingswear/day.json: `at`, `look`, `foot`). The Pannier Market from the
// air, from its streets at 1.8 m, from its yard and under its arcades at a gull's height; the George & Dragon from
// Mayor's Avenue and from the air.
const fs = require('fs');
const path = require('path');
const day = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kingswear', 'day.json'), 'utf8'));
const prefix = day.slice(0, day.findIndex((s) => s.shot));
const W = 6000;
const PLACES = {
  market_air: 'S.look(-445, 352, 55, -493, 406)',
  market_air_n: 'S.look(-530, 470, 45, -492, 405)',
  market_victoria: 'S.look(-478, 372, 1.8, -489, 398)',
  market_square_n: 'S.look(-503, 446, 1.8, -497, 416)',
  market_street_e: 'S.look(-455, 404, 1.8, -478, 400)',
  market_yard: 'S.look(-501, 396, 0.6, -483, 414)',
  market_yard_s: 'S.look(-488, 418, 0.8, -492, 392)',
  market_arcade: 'S.look(-499.5, 392.2, 0.6, -484, 397.6)',
  gd_road: 'S.look(-382, 514, 1.8, -394, 536)',
  gd_air: 'S.look(-360, 500, 30, -394, 537)',
};
const only = process.argv.slice(2);
const shots = Object.entries(PLACES)
  .filter(([k]) => !only.length || only.includes(k))
  .map(([k, v]) => ({ eval: `${v}; S.hide(); S.sky()`, wait: W, shot: k }));
const sky = { eval: "S.sky = () => { const g = S.g; g.view.setWeather(g.sceneWeather()); return g.sceneWeather().sunElevationDeg; }; 'ok'" };
fs.writeFileSync(path.join(__dirname, 'views.json'), JSON.stringify([...prefix, sky, ...shots], null, 1));
console.log(`views.json: ${shots.length} steps`);
