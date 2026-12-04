// Builds the critic's steps files: node tools/critic/mk.cjs  (writes tools/critic/run*.json)
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');
const runs = {};
const T = (s) => JSON.stringify(s);

runs.run1 = [
  { early: 'r1_01_loading' },
  { eval: h, wait: 3000, shot: 'r1_02_title' },
  { eval: 'window.__t0=performance.now(); 1', click: 'button:has-text("File 1")', wait: 4000, shot: 'r1_03_briefing' },
  { eval: '[document.querySelector(".gb-brief-short").innerText, document.querySelector(".gb-brief-orders").innerText]' },
  { click: 'button:has-text("Begin operation")', wait: 1000 },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r((performance.now()-window.__t0)/1000)}},100)})', wait: 6000, shot: 'r1_04_ready_gate' },
  { eval: '[...document.querySelectorAll(".gb-ready-card")].map(e=>e.innerText).join()' },
  { click: 'button:has-text("Keyboard only")', wait: 15000, shot: 'r1_05_prompt1_takeoff' },
  { eval: 'S.hud()' },
  { down: 'Space' },
  { eval: `S.until(${T("g.coach.lessonId() === 'steer'")}, 4)` },
  { eval: `S.until(${T('m.gull.pos.h > m.stationPerch.pos.h + 10')}, 6)` },
  { up: 'Space' },
  { eval: 'S.g.frozen=false; 1', wait: 10000, shot: 'r1_06_prompt2_steer' },
  { eval: 'S.hud()' },
  { eval: `S.face(); S.until(${T("g.coach.lessonId() === 'flap'")}, 3)` },
  { eval: 'S.g.frozen=false; 1', wait: 10000, shot: 'r1_07_prompt3_flap' },
  { eval: 'S.hud()' },
  { down: 'KeyW' },
  { eval: `S.until(${T("g.coach.lessonId() === 'land'")}, 6)` },
  { up: 'KeyW' },
  { eval: 'S.g.frozen=false; 1', wait: 10000, shot: 'r1_08_hud_flight' },
  { eval: 'S.hud()' },
];

for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
