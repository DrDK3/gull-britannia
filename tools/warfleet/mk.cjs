// Agent warfleet's before-and-after views (the bridge of 1863 at Warfleet, the paths about it):
//   node tools/warfleet/mk.cjs <prefix> [only] > steps.json
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:<port>/ <outdir> steps.json   (GFX=balanced too)
// Every eye is a fixed point (m ODN), so that a pair is the same view whatever the ground does under it.
// Helpers: tools/review4/helper.js and tools/look3/helper.js (S.cam, S.sky).
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8');
const look = fs.readFileSync(path.join(__dirname, '../look3/helper.js'), 'utf8');
const p = process.argv[2] || 'x';
const only = process.argv[3];
const W = 9000;
const cam = (e, n, h, te, tn, th) => `(() => { S.cam([${e}, ${n}, ${h}], [${te}, ${tn}, ${th}]); return 1; })()`;
const views = {
  bridge: [
    // Flying Castle Road at 15 m, towards the castle.
    ['road', cam(-46, -570, 30, -12, -632, 9)],
    // Standing on the lower road, south-west of the bridge and north-east of it.
    ['lane_sw', cam(-34, -635.5, 7.6, -19.5, -620.5, 9)],
    ['lane_ne', cam(-5.5, -611, 4.6, -19.7, -620.7, 8.5)],
    // From the creek, a gull on the wing, and from the hill above.
    ['creek', cam(17, -597, 11, -19.7, -620.7, 9)],
    ['hill', cam(-48, -652, 26, -20, -620, 8)],
    // On the road itself, before the crossing.
    ['deck', cam(-33.6, -597, 16.2, -12, -631, 9.5)],
  ],
  path: [
    ['path_air', cam(-70, -425, 40, -100, -443, 22)],
    ['path_road', cam(-62, -458.5, 23.5, -100, -440, 24)],
    ['path_low', cam(-101.5, -438.6, 27.5, -72, -463, 22.5)],
  ],
};
const hide = "const st = document.createElement('style'); st.textContent = '.gb-hudroot, .gb-guard, .gb-marker, .gb-distance, .gb-ring, [data-label], [data-hud] { visibility: hidden !important; }'; document.head.appendChild(st); 1";
const steps = [{ eval: helper }, { eval: look }, { eval: "S.open('free', 'breeze'); S.sky(); 1" }, { eval: hide }];
for (const [k, list] of Object.entries(views)) {
  if (only && !only.split(',').includes(k)) continue;
  for (const [name, ev] of list) steps.push({ eval: ev, wait: W, shot: `${p}_${name}` });
}
process.stdout.write(JSON.stringify(steps, null, 1));
