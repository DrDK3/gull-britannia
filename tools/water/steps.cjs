// The river's surface at seven fixed eyes, and its shimmer at three of them (the owner, 24 December 2026: "too shimmery
// and almost mirror like"; O-94). Nobody building this sees motion, so shimmer is measured: at an eye the game is
// frozen, a frame is taken, the frame clock is put on a thirtieth of a second (the water's time is the frame clock,
// `Game.time`), and the next is taken; tools/water/shimmer.py gives the mean change of the water's pixels.
//
//   node tools/water/steps.cjs <calm|breeze|gale|day> <out.json>     ('day' is free flight's own weather)
//   W=960 H=540 QUERY='?gfx=balanced' node tools/shoot.cjs http://127.0.0.1:<port>/ <outdir> <out.json>
//   python3 tools/water/shimmer.py <outdir> [<another outdir> ...]
//
// The figures before and after the change are in docs/screenshots/water/README.md. A change to src/render/water.ts
// is held to them: take the same frames and say what moved.
const P = require('../review10/pieces.cjs');
const fs = require('fs');
const weather = process.argv[2] || 'breeze';
const out = process.argv[3];
if (!out) throw new Error('usage: node tools/water/steps.cjs <calm|breeze|gale|day> <out.json>');
const opening = weather === 'day' ? `S.open('free')` : `S.open('free', '${weather}')`;
const steps = [...P.t.slice(0, 2), { eval: `${opening}; S.run(7200); 1`, wait: 4000 }];
const J = JSON.stringify;
const VIEWS = [
  // name, the eye [e, n, h], what it looks at, whether two more frames are taken a thirtieth of a second apart
  ['w1_gull_downriver', [-150, 400, 30], [200, -400, 0], false],
  ['w2_low_to_kingswear', [-200, 300, 3], [60, 60, 5], true],
  ['w3_embankment_rail', [-262, 380, 6.5], [0, 200, 0], true],
  ['w8_harbour_high', [-420, 300, 120], [0, 500, 0], false],
  ['w9_south_low', [-100, 500, 8], [-60, -300, 0], true],
  ['w11_kingswear_side', [40, 150, 5], [-260, 380, 5], false],
  ['w12_moorings', [-120, 330, 9], [-60, 420, 0], false],
];
for (const [name, p, t, pair] of VIEWS) {
  steps.push({ eval: `S.cam2(${J(p)},${J(t)})`, wait: 400, shot: name });
  if (pair) for (const k of [1, 2]) steps.push({ eval: `window.__gull.game.time += 1 / 30; 1`, wait: 400, shot: `${name}_t${k}` });
}
fs.writeFileSync(out, J(steps));
console.log(`${steps.length} steps to ${out}`);
