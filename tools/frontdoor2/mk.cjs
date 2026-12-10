// Writes the steps files for the round "frontdoor2" (review 3: T-1, T-2, T-4, T-15 and the small faults):
//   node tools/frontdoor2/mk.cjs
// then, one browser at a time, e.g.  W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4239/ <out> tools/frontdoor2/gates.json
// The helper `S` is the third review's (tools/review3/mk.cjs), read from that file, so that the same moments are posed
// the same way; `S.cam()` adds what the camera is doing.
const fs = require('fs');
const path = require('path');
const T = (s) => JSON.stringify(s);

const src = fs.readFileSync(path.join(__dirname, '../review3/mk.cjs'), 'utf8');
const helper0 = src.match(/const helper = `([\s\S]*?)`;\n/)[1];
const helper = helper0.replace(
  "}; 'ok'",
  ` cam() { const m = g.mission; const c = g.view.camera.position; const p = m.gull.pos; const wl = m.world.waterLevel; const s = g.view.screenOf(p.e, p.n, p.h + 0.3); return { mode: m.gull.mode, air: m.gull.isAirborne(), camDist: +Math.hypot(c.x - p.e, -c.z - p.n, c.y + wl - p.h).toFixed(2), camUp: +(c.y + wl - p.h).toFixed(2), gullOnScreen: [+s.x.toFixed(2), +s.y.toFixed(2)], top: +m.world.cellTop(p.e, p.n).toFixed(2), h: +p.h.toFixed(2) }; },
 plates() { const r = [...document.querySelectorAll('[data-hud]')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).visibility !== 'hidden'; }); const marks = [...document.querySelectorAll('.gb-marker, .gb-guard, .gb-drop')].filter((e) => e.style.visibility !== 'hidden' && e.getBoundingClientRect().width > 2); return { plates: r.length, names: r.map((e) => e.dataset.hud), pinned: marks.length, orderLines: [...document.querySelectorAll('[data-hud="orders"] > div')].filter((e) => !e.classList.contains('gb-sr')).length }; },
}; 'ok'`,
);

const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const gateOf = (id) => `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${T(id)}); return 1; })()`;
const W = 9000;
const out = {};

// The Ready gates of Files 1, 3 and 4, and the first second of File 1 (keyboard only), as the review took them.
out.gates = [
  { eval: helper },
  { eval: gateOf('m1') },
  { eval: ready, wait: W, shot: 'g01_ready_m1' },
  { eval: press('Keyboard only'), wait: 15000, shot: 'g02_first_second_m1' },
  { eval: 'S.cam()' },
  { eval: "S.g.toTitle(); 1" },
  { eval: gateOf('m3') },
  { eval: ready, wait: W, shot: 'g03_ready_m3' },
  { eval: "S.g.toTitle(); 1" },
  { eval: gateOf('m4') },
  { eval: ready, wait: W, shot: 'g04_ready_m4' },
  { eval: press('Keyboard only'), wait: 12000, shot: 'g05_first_second_m4' },
];

// The chase camera in the old streets (review 3, T-4): the review's poses, in free flight.
out.streets = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); S.at(-340, 300, 6, -350, 330)", wait: W, shot: 's01_k05_lower_street' },
  { eval: 'S.cam()' },
  { eval: 'S.at(-389, 336, 7, -387, 321)', wait: W, shot: 's02_x02_seven_stars_north' },
  { eval: 'S.cam()' },
  { eval: 'S.at(-371, 324, 7, -390, 324)', wait: W, shot: 's03_lower_street_west' },
  { eval: 'S.cam()' },
  { eval: 'S.at(-378, 262, 9, -378, 290)', wait: W, shot: 's04_higher_street_cherub' },
  { eval: 'S.cam()' },
  { eval: 'S.at(-446, 452, 9, -446, 480)', wait: W, shot: 's05_foss_street' },
  { eval: 'S.cam()' },
  { eval: 'S.stand(-392, 409, -402, 413)', wait: W, shot: 's06_t44_eye_pavement_duke' },
  { eval: 'S.cam()' },
];

// The HUD at the review's moments (T-2), with the plates counted.
fs.mkdirSync(__dirname, { recursive: true });
for (const [k, v] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
console.log('wrote', Object.keys(out).join(', '));
