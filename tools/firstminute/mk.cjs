// Builds the firstminute agent's steps files: node tools/firstminute/mk.cjs  (writes tools/firstminute/*.json)
//
// The same poses before and after a change (reports/agents/firstminute.md). Sizes: run them with W=960 H=540, except
// title720 (W=1280 H=720).
//   node tools/shoot.cjs http://127.0.0.1:4201/ <outdir> tools/firstminute/opening.json
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const T = (s) => JSON.stringify(s);
const runs = {};
// A button pressed by its words. (A real click timed out at 15 s on a loaded machine, where a frame of the town takes
// seconds: Playwright waits for the button to hold still over two frames. The DOM click is the same press.)
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); b.click(); return b.textContent.slice(0, 40); })()`;

// The title, File 1's Ready gate, its first second, and the steering lesson (the marker; the gull over pale walls).
runs.opening = [
  { eval: h, wait: 3000, shot: 'fm01_title_960' },
  { eval: press('File 1'), wait: 3000 },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})', wait: 8000, shot: 'fm02_ready_gate' },
  { eval: press('Keyboard only'), wait: 60000, shot: 'fm03_first_second' },
  { eval: 'S.hud()' },
  { down: 'Space' },
  { eval: `S.until(${T("g.coach.lessonId() === 'steer'")}, 4)` },
  { eval: `S.until(${T('m.gull.pos.h > m.stationPerch.pos.h + 10')}, 6)` },
  { up: 'Space' },
  { eval: 'S.g.frozen=false; 1', wait: 10000, shot: 'fm04_steer_marker' },
  { eval: 'S.hud()' },
];

runs.title720 = [{ eval: h, wait: 3000, shot: 'fm05_title_1280' }];

// The end sheets at 960×540 (File 1 finished by hand), then File 2's opening.
runs.ends = [
  { eval: h },
  { eval: "S.g.startOperation('m1'); S.g.begin('keys'); S.g.frozen = true; S.g.mission.skipTutorial(); S.run(30); 1" },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return S.g.state.screen; })()', wait: 6000 },
  { eval: press('On to the debrief'), wait: 5000, shot: 'fm06_debrief' },
  { eval: press('On to the review'), wait: 5000, shot: 'fm07_review' },
  { eval: "(() => { const g = S.g; g.startOperation('m2'); g.begin('keys'); g.frozen = true; S.run(30); g.setCamera('chase'); g.frozen = false; return 1; })()", wait: 16000, shot: 'fm08_m2_opening' },
  { eval: 'S.hud()' },
];

// The gull from the chase camera against slate, the river and a pale wall (File 1, lessons skipped, posed).
const pose = (e, n, dh, yaw, pitch, mode) =>
  `(() => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const top = ${mode === 'perch' ? 'w.cellTop' : 'w.groundAt'}(${e}, ${n}); const hh = ${mode === 'water' ? 'w.waterLevel' : `Math.max(top, w.waterLevel) + ${dh}`}; m.gull.spawn({ e: ${e}, n: ${n}, h: hh }, ${yaw}, ${pitch}); ${mode === 'air' ? `m.gull.setMode(1); m.gull.airSpeed = 11; m.gull.flyDir = { e: Math.sin(${yaw}), n: Math.cos(${yaw}), h: 0 }; m.gull.vel = { e: 11 * Math.sin(${yaw}), n: 11 * Math.cos(${yaw}), h: 0 };` : ''} g.setCamera('chase'); S.run(${mode === 'air' ? 2 : 40}); g.frozen = false; return [+hh.toFixed(1), m.gull.mode]; })()`;
runs.gull = [
  { eval: h },
  { eval: "S.g.startOperation('m1'); S.g.begin('keys'); S.g.frozen = true; S.g.mission.skipTutorial(); S.run(30); 1" },
  // On St Saviour's slate roof.
  { eval: pose(-396, 346, 0.35, Math.PI * 0.75, -0.35, 'perch'), wait: 14000, shot: 'fm09_gull_slate' },
  // Low over the river off the Embankment, looking down on the water.
  { eval: pose(-262, 300, 9, Math.PI, -0.45, 'air'), wait: 14000, shot: 'fm10_gull_river' },
  // Over Bayard's Cove, the Custom House and the pale fronts beyond.
  { eval: pose(-300, 72, 7, -2.2, -0.3, 'air'), wait: 14000, shot: 'fm11_gull_pale_wall' },
];

for (const [name, steps] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${name}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log(Object.keys(runs).join(' '));
