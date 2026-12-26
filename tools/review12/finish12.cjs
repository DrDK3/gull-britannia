// Agent finish12's eyes, as tools/houses/shots.cjs reads them (VIEW): the review's own of what was mended, by night, by
// evening and by day, and a few nearer. `node tools/review12/finish12.cjs` prints them.
const { V } = require('./places.cjs');
const near = require('./near.json');
const O = {};
const night = {
  victoria: V.victoria_perch, butter_foot: V.butterwalk_foot, butter_perch: V.butterwalk_perch, kwsquare: V.kwsquare_perch, bayards: V.bayards_perch,
  butter_near: { cam: [[-386.2, 414.2, 3.7], [-388.8, 419.4, 3.1]] },
  market_air: { cam: [[-462, 376, 16], [-492, 404, 5]] },
  market_gate: { cam: [[-483.2, 377.5, 3.4], [-487.4, 391, 3.2]] },
  market_yard: { cam: [[-505.5, 398.5, 4.6], [-498.9, 403.5, 5.2]] },
  foss: V.foss_foot, window: { cam: [[-441, 418, 8], [-452, 427, 8]] },
};
for (const [k, v] of Object.entries(night)) O[`night_${k}`] = { ...v, sun: 'night' };
for (const k of ['victoria', 'butterwalk', 'bayards']) O[`eve_${k}`] = { ...V[`${k}_perch`], sun: 'eve' };
for (const k of ['spittis_foot', 'spittis_perch', 'clarence_perch', 'kwhill_perch', 'foss_foot']) O[`day_${k}`] = V[k];
for (const k of ['c_hall', 'c_shoprule', 'c_church']) O[`day_${k}`] = near[k];
// File 6's own perches at its hour: the Old Battery and St Petrox's tower, up the river to the towns.
O.night_battery = { cam: [[540, -689.6, 22.6], [330, -150, 20]], sun: 'night' };
// Over the Royal Castle Hotel's roof, where File 6 opens, to the ferry's pontoon.
O.night_m6open = { cam: [[-375.2, 390.1, 24], [-255, 376, 4]], sun: 'night' };
O.night_petrox = { cam: [[499.5, -648.2, 26], [-250, 50, 10]], sun: 'night' };
O.day_shelf = near.c_shelf;
O.day_market_corner = { cam: [[-472, 377, 5], [-481, 386, 2]] };
O.day_corner_air = { cam: [[-478, 372, 22], [-480, 385, 2]] };
O.day_chemist = { cam: [[-389.8, 413, 3.9], [-392.0, 419.5, 4.3]] };
O.day_wool = { cam: [[-377.5, 416, 3.9], [-379.5, 421.5, 4.3]] };
O.day_walk = { cam: [[-390, 402, 6], [-388, 419, 4.2]] };
module.exports = O;
if (require.main === module) process.stdout.write(JSON.stringify(O));
