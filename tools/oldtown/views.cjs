#!/usr/bin/env node
// Gull Britannia (oldtown): the steps file for tools/shoot.cjs that photographs the old town's buildings from a gull
// fixed camera (GullScene.freeCamera), the gull put out of the way, HUD hidden.
//
//   node tools/oldtown/views.cjs <out.json> [names,…] [time]
//   W=640 H=360 node tools/shoot.cjs http://127.0.0.1:4235/ <dir> <out.json>
//
// `time` is "day" (default), "dusk" (File 4's) or "night" (File 6's): the operation opened for the light.
const fs = require('fs');

/** name: [eye e, n, h (m ODN), target e, n, h]. */
const VIEWS = {
  sevenstars: [-380, 298, 16, -388, 318, 10],
  sevenstars_high: [-366, 296, 26, -387, 320, 12],
  cherub: [-385, 284, 13, -377, 265, 9],
  cherub_high: [-398, 286, 24, -376, 264, 11],
  higherstreet: [-392, 306, 16, -371, 287, 10],
  mansionhouse: [-330, 226, 9, -337, 246, 6],
  agincourt: [-316, 104, 12, -334, 94, 7],
  pannier: [-440, 368, 30, -476, 404, 4],
  flavel: [-360, 430, 12, -384, 454, 6],
  stjohn: [-342, 124, 14, -369, 113, 14],
  stbarnabas: [-330, 70, 26, -362, 45, 22],
  hospital: [-272, 236, 10, -309, 247, 6],
  postoffice: [-278, 284, 8, -305, 270, 6],
  fairfax: [-326, 252, 12, -346, 290, 6],
  fossstreet: [-490, 420, 10, -466, 425, 4],
  victoriaroad: [-490, 344, 14, -524, 372, 4],
  floatingbridge: [-244, 940, 10, -269, 957, 6],
  shipindock: [-280, 692, 12, -303, 709, 7],
  harbouroffice: [-272, 196, 10, -303, 198, 8],
  guildhall: [-620, 292, 12, -645, 313, 5],
};

/** Perches checked from the chase camera: name: [gull e, n, facing e, n]; the gull is stood on what is drawn there. */
const PERCHES = {
  perch_sevenstars: [-387.0, 321.0, -388, 300],
  perch_cherub: [-376.6, 264.8, -395, 270],
};

const [out, names, time = 'day'] = process.argv.slice(2);
const pick = names ? names.split(',') : Object.keys(VIEWS);
const op = { day: 'free', dusk: 'm4', night: 'm6' }[time];
const helper = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../frontdoor/q.json'), 'utf8'))[0].eval;
const steps = [
  { eval: helper, wait: 2000 },
  { eval: "(() => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important} .gb-marker{display:none !important}'; document.head.appendChild(s); return 1; })()" },
  { eval: `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${JSON.stringify(op)}); return 1; })()` },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})', wait: 3000 },
  { eval: `S.open(${JSON.stringify(op)}); S.run(60); 1` },
];
for (const n of pick) {
  const p = PERCHES[n];
  if (p) {
    steps.push({ eval: `(() => { const r = S.stand(${p.join(', ')}); S.g.frozen = true; return r.gull; })()`, wait: 2500, shot: `${n}_${time}` });
    continue;
  }
  const v = VIEWS[n];
  if (!v) throw new Error('no view ' + n);
  const [e, nn, h, te, tn, th] = v;
  steps.push({ eval: `(() => { S.g.frozen = true; S.g.mission.gull.spawn({ e: ${e}, n: ${nn} - 400, h: 80 }, 0, 0); S.run(2); S.g.view.freeCamera([${e}, ${nn}, ${h}], [${te}, ${tn}, ${th}]); return 1; })()`, wait: 2500, shot: `${n}_${time}` });
}
fs.writeFileSync(out, JSON.stringify(steps, null, 1));
console.log(out, steps.length, 'steps');
