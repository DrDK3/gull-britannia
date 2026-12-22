// (farewell, W-4) The step files for File 6's 22.45 print: node tools/farewell/mk.cjs, then
//   W=1280 H=720 QUERY='?quality=low' node tools/shoot.cjs http://127.0.0.1:4315/ <outdir> tools/farewell/ferry.json
// The helper `S` is the photographs round's (tools/photographs/mk.cjs).
const fs = require('fs');
const path = require('path');

const [{ eval: base }, { eval: extra }] = JSON.parse(fs.readFileSync(path.join(__dirname, '../photographs/first.json'), 'utf8'));
// The warrant given and the night run on to a second before the ferry, the gull held in the air off the castle.
const NIGHT = `(() => { const g = window.__gull.game; const m = g.mission; const wait = (t) => { while (m.elapsed < t && !m.finished) { g.step(1 / 60); } }; wait(20); m.give(); m.moonSide = true; wait(598.5); g.showQueue = []; S.air(470, -560, 30, 500, -640, -0.05); g.messages.clear(); g.frozen = false; return { t: m.elapsed, given: m.givenAt, outcome: m.outcome, prints: g.state.prints.map((p) => [p.id, !!p.url]) }; })()`;
const UNTIL = `new Promise((ok) => { const g = window.__gull.game; const t0 = performance.now(); const f = () => { if (g.state.print?.id === 'm6:reveal' || performance.now() - t0 > 90000) { g.printLeft = 1e9; ok({ on: g.state.print?.id, caption: g.state.print?.caption, t: g.mission.elapsed, fps: g.state.fps, log: g.printLog.map((l) => [l.id, l.during, Math.round(l.ms)]) }); } else setTimeout(f, 50); }; f(); })`;
const ferry = [
  { eval: base },
  { eval: extra },
  { eval: "S.ready('m6')", wait: 40000 },
  { eval: 'S.prints()' },
  { eval: "window.__gull.game.begin('keys'); window.__gull.game.frozen = true; 1" },
  { eval: NIGHT },
  { eval: UNTIL, shot: 'play' },
  { eval: "S.end('complete')", wait: 12000 },
  { eval: "S.click('On to the debrief')", wait: 5000, shot: 'debrief' },
  { eval: "(() => { const p = window.__gull.game.state.prints.find((q) => q.id === 'm6:reveal'); const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#555'; d.innerHTML = '<img style=\"height:100%\" src=\"' + p.url + '\">'; document.body.appendChild(d); return p.caption; })()", wait: 1000, shot: 'print' },
];
fs.writeFileSync(path.join(__dirname, 'ferry.json'), JSON.stringify(ferry, null, 1));
// The same print in play under reduced motion.
const reduced = [...ferry.slice(0, 2), { eval: "window.__gull.game.updateSettings({ reducedMotion: true }); document.querySelector('.gb-root').className" }, ...ferry.slice(2, 7)];
fs.writeFileSync(path.join(__dirname, 'reduced.json'), JSON.stringify(reduced, null, 1));
