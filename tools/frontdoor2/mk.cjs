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

// The chase camera in the old streets (review 3, T-4). The review's own poses (S.at) put the gull inside the grid's
// buildings at (-340, 300), (-389, 336) and (-378, 262): the cell's top is 16.3, 11.3 and 16.1 m ODN over a gull at 6
// to 9 m (tools/frontdoor2/column.ts), where in play it cannot be, and the camera, with no room, sat 0.57 m behind it.
// The first pass (s01-s05 as the review posed them) is kept as `streetsReview`; these are the nearest streets, the
// gull 3 to 4 m above the setts and flying along the street.
out.streetsReview = [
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
];
out.streets = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); S.air(-346, 296, 3.5, -346, 330)", wait: W, shot: 's11_street_west_of_k05' },
  { eval: 'S.cam()' },
  { eval: 'S.air(-379, 334, 3, -366, 334)', wait: W, shot: 's12_lower_street_by_x02' },
  { eval: 'S.cam()' },
  { eval: 'S.air(-383, 255, 3.5, -383, 274)', wait: W, shot: 's14_higher_street_cherub' },
  { eval: 'S.cam()' },
  { eval: 'S.air(-453, 444, 3.5, -453, 462)', wait: W, shot: 's15_foss_street' },
  { eval: 'S.cam()' },
  { eval: 'S.stand(-392, 409, -402, 413)', wait: W, shot: 's06_t44_eye_pavement_duke' },
  { eval: 'S.cam()' },
];

// The HUD at the review's moments (T-2), with the plates counted: File 1's lesson landing (t08) by the keys, as the
// review played it; cruising with the quiet HUD (t48); the busiest moment the layout suite stages (t49); File 1's end,
// its photograph (T-15); File 6 at 22.30 and 22.45 (o02, o03).
const until = (s, max) => `S.until(${T(s)}, ${max})`;
const go = (wait) => ({ eval: 'S.g.frozen = false; S.hud()', wait });
const layout = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'e2e', 'layout.e2e.cjs'), 'utf8');
const stageSrc = layout.slice(layout.indexOf('function stage()'), layout.indexOf('return true;\n}', layout.indexOf('function stage()')) + 'return true;\n}'.length);
out.hud = [
  { eval: helper },
  { eval: gateOf('m1') },
  { eval: ready, wait: 6000 },
  { eval: press('Keyboard only'), wait: 6000 },
  { down: 'Space' },
  { eval: until("g.coach.lessonId() === 'steer'", 6) },
  { eval: 'S.run(60); 1' },
  { up: 'Space' },
  { eval: 'S.g.frozen = true; 1', down: 'ArrowLeft' },
  { eval: 'S.run(50); 1', up: 'ArrowLeft' },
  { down: 'ArrowRight' },
  { eval: 'S.run(50); 1', up: 'ArrowRight' },
  { eval: until("g.coach.lessonId() !== 'steer'", 8) },
  { eval: until('Math.hypot(m.gull.pos.e - m.stationPerch.pos.e, m.gull.pos.n - m.stationPerch.pos.n) < 40', 25) },
  { eval: 'S.g.frozen = true; 1', down: 'KeyR' },
  { eval: until('!m.inLessons() || m.gull.mode === 0', 12) },
  { eval: 'S.run(60); 1', up: 'KeyR' },
  { ...go(W), shot: 'h01_t08_landed' },
  { eval: 'S.plates()' },
  { eval: "S.open('m1'); S.run(900); S.air(-262, 260, 14, -300, 72)", wait: 20000, shot: 'h02_t48_cruising' },
  { eval: 'S.plates()' },
  { eval: gateOf('m1') },
  { eval: ready, wait: 4000 },
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 3000 },
  { eval: `(${stageSrc})()`, wait: 8000, shot: 'h03_t49_busiest' },
  { eval: 'S.plates()' },
  { eval: "S.open('m1'); S.g.frozen = false; S.air(-262, 330, 14, -270, 370); 1", wait: 4000 },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; const t0 = performance.now(); for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return { screen: S.g.state.screen, ms: Math.round(performance.now() - t0), prints: (S.g.state.prints || []).map((p) => ({ id: p.id, url: !!p.url, developing: !!p.developing })) }; })()', wait: 3000, shot: 'h04_t14_intercept' },
  { eval: press('On to the debrief'), wait: 4000, shot: 'h05_t15_debrief' },
  { eval: "S.open('m6'); S.until('m.elapsed >= 375', 400); S.at(-200, 200, 30, -300, 330)", wait: W, shot: 'h06_o02_m6_2230' },
  { eval: 'S.plates()' },
  { eval: "S.until('S.g.mission.elapsed >= 598', 300); ({ screen: S.g.state.screen, el: S.g.mission && S.g.mission.elapsed })" },
  { eval: "S.g.state.screen === 'play' ? S.at(-200, 200, 30, -100, 120) : S.hud()", wait: W, shot: 'h07_o03_m6_2245' },
  { eval: 'S.plates()' },
];

// The small faults: the title at this size, the place line at the Boat Float, the pin on the Duke's deck, the rings.
out.faults = [
  { eval: helper, wait: 4000, shot: 'f01_title' },
  { eval: "S.open('free', 'breeze'); S.station('boat-float', 270)", wait: W, shot: 'f02_place_boat_float' },
  { eval: "S.station('duke', 90)", wait: W, shot: 'f03_duke_deck_pin' },
  { eval: 'S.plates()' },
  { eval: 'S.swim(-290, 395, -320, 394)', wait: W, shot: 'f04_t45_swimming' },
  { eval: "S.stationAir('pontoon', 60, 16, 5)", wait: W, shot: 'f05_x08_pontoon' },
];

// The title at this size, and the longest place name in places.ts on its plate (run at 960×540 and 1920×1080).
out.place = [
  { eval: helper, wait: 4000, shot: 'p01_title' },
  { eval: "S.open('m1'); S.g.mission.skipTutorial(); S.stand(-361, 466, -361, 480)", wait: W, shot: 'p02_place_newcomen' },
  { eval: "(() => document.querySelector('.gb-place')?.textContent)()" },
];

fs.mkdirSync(__dirname, { recursive: true });
for (const [k, v] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
console.log('wrote', Object.keys(out).join(', '));
