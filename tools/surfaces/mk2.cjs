// The surfaces agent's second round (reports/agents/surfaces.md): the Boat Float's arch from the river and from the
// basin at mid and low water, the foot of the quay walls (Bayard's Cove, Southtown, the South Embankment, Kingswear's
// front), File 3's mud, and two things to identify. Writes tools/surfaces/{arch,walls,mud,check}.json for tools/shoot.cjs.
const fs = require('fs');
const path = require('path');
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'roofs.json'), 'utf8')).slice(0, 4); // helper, free helpers, start, no HUD
const W = 7000;
// The tide held at `lvl` (m ODN): the controller asks waterLevel() each frame.
const tide = (lvl) => ({ eval: `(() => { const g = S.g; g.waterLevel = () => ${lvl}; g.world.waterLevel = ${lvl}; g.view.setWaterLevel(${lvl}); S.run(2); return ${lvl}; })()` });
const cam = (e, n, hh, te, tn, th) => `S.cam(${e}, ${n}, ${hh}, ${te}, ${tn}, ${th})`;
const runs = {};
runs.arch = [...base];
for (const [lvl, tag] of [[0.3, 'mid'], [-1.6, 'low']]) {
  runs.arch.push(tide(lvl));
  runs.arch.push({ eval: cam(-236, 392, 6, -268, 404, 0.5), wait: W, shot: `arch_river_${tag}` });
  runs.arch.push({ eval: cam(-318, 398, 5, -292, 404, 0.5), wait: W, shot: `arch_basin_${tag}` });
}
// The foot of the walls, at low water (the most ground showing), from over the river.
runs.walls = [...base, tide(-1.0),
  { eval: cam(-262, 40, 20, -305, 50, 0), wait: W, shot: 'wall_bayards_cove' },
  { eval: cam(-238, -70, 22, -278, -60, 0), wait: W, shot: 'wall_southtown' },
  { eval: cam(-234, 228, 22, -273, 240, 0), wait: W, shot: 'wall_south_embankment' },
  { eval: cam(32, 188, 20, 66, 156, 0), wait: W, shot: 'wall_kingswear_front' },
];
// File 3: the review's ledge, and the whole Boat Float at low water from about 20 m up.
const run5 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'critic', 'run5.json'), 'utf8'));
runs.mud = [run5[0], run5[1], { ...run5[6], wait: 4000, shot: undefined }, run5[8],
  // Everything on the page but the picture hidden (the HUD, the orders, the radio, the markers' labels).
  { eval: `(() => { const s = document.createElement('style'); s.textContent = 'body * { visibility: hidden !important } canvas { visibility: visible !important }'; document.head.appendChild(s); const g = S.g; g.frozen = true; g.view.freeCamera([-287, 364, 20], [-318, 397, 0]); return 1; })()`, wait: W, shot: 'm3_boat_float_20m' },
];
for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
