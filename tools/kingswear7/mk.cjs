// Steps for kingswear7's before and after pictures (tools/shoot.cjs), from the review's helper (tools/review4/helper.js).
//   node tools/kingswear7/mk.cjs <file: m3 (low water) | free> <prefix> [view,view,...] > steps.json
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review4', 'helper.js'), 'utf8');
const [file = 'm3', pre = '', only] = process.argv.slice(2);
const W = +(process.env.WAIT || 9000);
const kcam =
  "Object.assign(window.S, { cam2(p, t) { const g = S.g; g.frozen = true; g.view.freeCamera(p, t); const d = g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(g.view.camera, 99); return p.map(Math.round).join(); } }); 'ok'";
const views = [
  // The lead's own three (docs/screenshots/kingswear7/before_k_*.jpg).
  ['front', [-75, -12, 16], [8, -12, 6]],
  ['south', [-48, -52, 14], [6, -22, 3]],
  ['area', [-70, -70, 60], [22, -22, 4]],
  // The club's slip: from the river 20 m up looking east, from a boat, and down it from its head.
  ['slip', [-50, -26, 20], [6, -19, 1]],
  ['boat', [-46, -27, 1.5], [6, -18, 3]],
  ['top', [4, -24, 34], [6, -20, 2]],
  ['yard', [30, -30, 16], [10, -20, 2]],
  ['head', [20, -14, 7], [-10, -21, 0]],
  // The Priory and its walls, from the river side, the street, and over the garden.
  ['priory', [-8, -26, 13], [26, -8, 5]],
  ['priory_street', [14, 14, 5.2], [18, -12, 4.2]],
  ['priory_garden', [2, 40, 24], [26, -2, 4]],
  ['gateway', [22, 27, 6], [27, 19, 4.4]],
  // The house on the sea wall, and Kittery Court.
  ['sea_house', [-22, -52, 8], [14, -38, 4]],
  ['kittery', [-8, -92, 14], [36, -48, 7]],
  ['kittery_door', [14, -46, 5.5], [22, -40, 3.6]],
  // The quay north of the club, from over the river.
  ['north', [-44, 34, 14], [-12, 22, 2]],
  // The rest: Fore Street and the Square, the almshouses, the church, the contour roads.
  ['square', [5, 48, 12], [40, 28, 6]],
  ['church', [90, 20, 34], [55, -5, 18]],
  ['shore', [40, -150, 26], [90, -80, 12]],
  // Beacon Road, the road above it and the contour road; the almshouses; the house with the dormers over the Square.
  ['beacon', [95, -110, 34], [110, -40, 12]],
  ['beacon_street', [70, -46, 19], [112, -72, 16]],
  ['upper', [110, -22, 34], [170, -30, 39]],
  ['contour', [150, -20, 70], [180, 10, 52]],
  ['almshouses', [36, -6, 27], [60, 2, 20]],
  ['dormers', [4, 6, 21], [48, 17, 12]],
  ['battery', [880, -632, 14], [909, -604, 4]],
  ['mill', [1180, -575, 22], [1216, -534, 9]],
  ['hill', [-60, -40, 70], [120, -10, 32]],
];
const pick = only ? views.filter(([n]) => only.split(',').includes(n)) : views;
const hide = "const st = document.createElement('style'); st.textContent = '.gb-hudroot, .gb-guard, .gb-marker, .gb-distance, .gb-ring, [data-label], [data-hud] { visibility: hidden !important; }'; document.head.appendChild(st); 1";
const steps = [{ eval: helper }, { eval: kcam }, { eval: `S.open('${file}', 'breeze'); S.run(60); 1` }, { eval: hide }, { eval: 'S.cam2([-75, -12, 16], [8, -12, 6])', wait: 2000 }];
for (const [name, p, t] of pick) steps.push({ eval: `S.cam2(${JSON.stringify(p)}, ${JSON.stringify(t)})`, wait: W, shot: pre + name });
process.stdout.write(JSON.stringify(steps, null, 1));
