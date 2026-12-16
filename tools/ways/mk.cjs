// Agent ways's steps files: the worst places of the ways audit (tools/ways/views.json, written by the audit's view
// list), each from the road at 1.8 m over what is drawn, looking along the road at the fault, and from 25 m up.
//   node tools/ways/mk.cjs [views.json] [chunk] [air]  → tools/ways/steps-<i>.json
// Shoot each with tools/shoot.cjs at W=960 H=540, on both presets (QUERY=?quality=high and none).
const fs = require('fs');
const path = require('path');
const views = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'views.json'), 'utf8'));
const chunk = +(process.argv[3] || 10);
const air = process.argv[4] === 'air';
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const help = `S.hide = () => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 1; };
S.cam = (e, n, h, te, tn, th) => { const g = S.g; g.frozen = true; g.view.freeCamera([e, n, h], [te, tn, th]); return [e, n, h]; };
S.open = (id, wx) => { const g = S.g; g.startOperation(id, wx); g.begin('keys'); g.frozen = true; S.run(30); return id; }; 'ok'`;
const W = +(process.env.WAIT || 5000);
const pre = [{ eval: h }, { eval: help }, { eval: "S.open('free', 'breeze')" }, { eval: 'S.hide()' }];
for (let i = 0; i * chunk < views.length; i++) {
  const steps = [...pre];
  for (const v of views.slice(i * chunk, (i + 1) * chunk)) {
    steps.push({ eval: `S.cam(${v.eye.join(',')}, ${v.at[0]}, ${v.at[1]}, ${v.at[2] + 0.5})`, wait: W, shot: v.id });
    if (air) steps.push({ eval: `S.cam(${v.air.join(',')}, ${v.at.join(',')})`, wait: W, shot: `${v.id}_air` });
  }
  fs.writeFileSync(path.join(__dirname, `steps-${i}.json`), JSON.stringify(steps, null, 1));
}
console.log(Math.ceil(views.length / chunk), 'files');
