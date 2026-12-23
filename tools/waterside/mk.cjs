// The water's edge (agent waterside): writes the step file for tools/shoot.cjs.
//   node tools/waterside/mk.cjs <out.json> <free|m3> [name,name…]
// Then: W=960 H=540 [QUERY="?quality=high"] node tools/shoot.cjs http://127.0.0.1:4319/ <outdir> <out.json>
// Every view is a free camera at a fixed place (metres above datum), the plates put away, the game held still.
const fs = require('fs');
const path = require('path');
const [out, file, only] = process.argv.slice(2);
const helper = fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8');
const page = `Object.assign(window.S, {
  async cam2(p, t) {
    const g = S.g, v = g.view;
    g.frozen = true;
    v.setDynamicScale(1);
    v.freeCamera(p, t);
    const d = v.dart;
    if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(v.camera, 99);
    for (let i = 0; i < 5; i++) await new Promise((k) => requestAnimationFrame(k));
    return { water: +g.mission.world.waterLevel.toFixed(2) };
  },
}); (() => { const s = document.createElement('style'); s.textContent = 'main *:not(canvas):not(:has(canvas)){visibility:hidden!important}'; document.head.append(s); })(); 'ok'`;
// name: [file, eye e, n, h, look e, n, h]
const VIEWS = {
  // Kingswear: the club's rail, low over the water, from the air, and the Square.
  k_rail: ['m3', -17.2, 7.4, 4.6, -27, 2.5, 0],
  k_down: ['m3', -9.5, 5.6, 5.4, -24, 3.3, 0.2],
  k_cott: ['m3', -15.6, 21, 6.4, -20.5, 19.3, 1],
  k_face: ['m3', -38, 12, 5, -17, 11.5, 1.5],
  k_hard: ['m3', 120.5, -106, 6.5, 113.5, -101, 4],
  k_water: ['m3', -46, 12, 1.2, -18, 11, 2.2],
  k_water_free: ['free', -46, 12, 4.2, -18, 11, 2.6],
  k_air: ['m3', -52, -8, 24, -17, 12, 1],
  k_steps: ['m3', -16.4, 27.5, 5.2, -20.5, 17, 0.6],
  k_slipend: ['m3', -34, 0, 0.4, -14, 5, 2.4],
  k_boat: ['m3', 104, -128, 2.2, 116, -96, 5],
  k_boat_air: ['m3', 88, -132, 22, 116, -98, 4],
  k_kiosk: ['free', 17.6, 34.6, 4.3, 13.8, 38.8, 3.9],
  k_card: ['free', 13.6, 37.0, 4.45, 13.8, 38.6, 4.5],
  k_kiosk_air: ['free', 26, 26, 12, 13, 40, 3],
  // Dartmouth: the Embankment's rail, the pontoon's roof, the length of the wall.
  d_rail: ['m3', -270.4, 336, 4.4, -252, 356, -1.5],
  d_rail_s: ['m3', -271.4, 300, 4.4, -262, 262, -1.8],
  d_roof: ['m3', -251.6, 361, 3.2, -262, 326, -2],
  d_roof_n: ['m3', -251.6, 353, 3.2, -258, 396, -2],
  d_water: ['m3', -224, 330, 0.4, -256, 357, -1],
  d_air: ['m3', -215, 300, 34, -262, 345, -2],
  d_air_s: ['m3', -225, 200, 26, -268, 150, -2],
};
const pick = only ? only.split(',') : Object.keys(VIEWS).filter((k) => VIEWS[k][0] === file);
const steps = [
  { eval: helper },
  { eval: `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('${file}'${file === 'free' ? ", 'breeze'" : ''}); return 1; })()`, wait: 3000 },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})', wait: 1500 },
  { eval: page },
  { eval: "S.g.begin('keys'); S.g.frozen = true; if (S.g.mission.skipTutorial) S.g.mission.skipTutorial(); S.run(300); S.g.mission.world.waterLevel" },
];
for (const k of pick) steps.push({ eval: `S.cam2([${VIEWS[k].slice(1, 4)}], [${VIEWS[k].slice(4)}])`, shot: k });
fs.writeFileSync(out, JSON.stringify(steps, null, 1));
