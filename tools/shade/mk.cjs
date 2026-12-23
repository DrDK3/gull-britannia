// Shade, cliffs and one blank house (agent shade): writes the step file for tools/shoot.cjs.
//   node tools/shade/mk.cjs <out.json> [name,name…] [terms]
// Then: GFX=balanced|performance W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4337/ <outdir> <out.json>
// Every view is a free camera at a fixed place (metres above datum) in free flight on a breeze, two minutes in, the
// plates put away and the game held still. With `terms`, each view is taken again with one term of the ground's shade
// changed at a time, and the mean of a patch of the picture is printed (see TERMS).
const fs = require('fs');
const path = require('path');
const [out, only, terms] = process.argv.slice(2);
const helper = fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8');
const page = `Object.assign(window.S, {
  async cam2(p, t) {
    const g = S.g, v = g.view;
    g.frozen = true;
    for (const q of [p, t]) if (typeof q[2] === 'string') q[2] = g.mission.world.footAt(q[0], q[1]) + +q[2];
    v.setDynamicScale(1);
    v.freeCamera(p, t);
    const d = v.dart;
    if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(v.camera, 99);
    for (let i = 0; i < 6; i++) await new Promise((k) => requestAnimationFrame(k));
    return 1;
  },
}); (() => { const s = document.createElement('style'); s.textContent = 'main *:not(canvas):not(:has(canvas)){visibility:hidden!important}'; document.head.append(s); })(); 'ok'`;
// name: [eye e, n, h, look e, n, h]
const VIEWS = {
  battery_from_sea: [620, -760, 14, 540, -690, 18],
  petrox_perch: [525, -600, 34, 499.5, -648, 20],
  castle_leads: [545, -628, 34, 527, -650, 22],
  castle_from_river: [590, -600, 9, 520, -655, 12],
  cliff_near: [566, -722, 9, 530, -712, 9],
  cliff_blackstone: [700, -940, 16, 560, -900, 14],
  kettle_side: [640, -520, 14, 760, -470, 16],
  // (a height in quotes is over what is drawn there)
  wood_floor: [505, -668, '9', 470, -662, '0'],
  memorial_engine: [-350, 485, 12, -375, 462, 3],
  newcomen_shards: [-352, 474, 7, -362, 462, 3],
  engine_east: [-344, 470, 6.2, -361, 471, 4.6],
  engine_south: [-362, 452, 6.2, -361, 471, 4.6],
  engine_west: [-378, 472, 6.2, -361, 471, 4.6],
  engine_north: [-360, 490, 6.2, -361, 471, 4.6],
  gardens_air: [-340, 440, 40, -365, 475, 3],
  embankment_wall: [-262, 260, 3, -270, 266, 1.6],
  station_berth: [-215, 300, 34, -262, 345, -2],
};
const TERMS = {
  no_shadow: ["S.sh=[]; S.g.view.scene.traverse((o)=>{ if(o.isLight&&o.castShadow){S.sh.push(o);o.castShadow=false;} }); 1", "S.sh.forEach((o)=>o.castShadow=true); 1"],
  no_trees: ["S.g.view.dart.woodland.group ? (S.tg=S.g.view.dart.woodland.group).visible=false : 'none'", "S.tg&&(S.tg.visible=true); 1"],
  hemi_ground: ["S.hg=S.g.view.hemi.groundColor.clone(); S.g.view.hemi.groundColor.set(1,1,1); 1", "S.g.view.hemi.groundColor.copy(S.hg); 1"],
  hemi_double: ["S.hi=S.g.view.hemi.intensity; S.g.view.hemi.intensity*=2; 1", "S.g.view.hemi.intensity=S.hi; 1"],
};
const names = only ? only.split(',') : Object.keys(VIEWS).slice(0, 12);
const steps = [
  { eval: helper },
  { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('free', 'breeze'); return 1; })()", wait: 3000 },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})', wait: 1500 },
  { eval: page },
  { eval: "S.g.begin('keys'); S.g.frozen = true; if (S.g.mission.skipTutorial) S.g.mission.skipTutorial(); S.run(7200); S.g.mission.world.waterLevel" },
];
for (const k of names) {
  const v = VIEWS[k];
  const cam = `S.cam2(${JSON.stringify(v.slice(0, 3))}, ${JSON.stringify(v.slice(3))})`;
  steps.push({ eval: cam, shot: k });
  if (terms) for (const [t, [on, off]] of Object.entries(TERMS)) steps.push({ eval: on }, { eval: cam, shot: `${k}__${t}` }, { eval: off });
}
fs.writeFileSync(out, JSON.stringify(steps, null, 1));
