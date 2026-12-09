// Writes the steps files for the front-door round (agent frontdoor): node tools/frontdoor/mk.cjs
// Then, one at a time (tools/frontdoor/run.sh waits for other browsers and makes the JPEGs):
//   tools/frontdoor/run.sh http://127.0.0.1:4221/ <piece>…   (W and H default to 960×540)
// The same views as the second review's (tools/review2/mk.cjs), so that before and after sit side by side, and a few
// of this round's own (the full bill called up, the quiet HUD, File 6's gate against its first seconds).
const fs = require('fs');
const path = require('path');

const review = fs.readFileSync(path.join(__dirname, '..', 'review2', 'mk.cjs'), 'utf8');
// The review's helper (window.S), verbatim.
const helper = eval(review.slice(review.indexOf('const helper = `') + 'const helper = '.length, review.indexOf("'ok'`;") + "'ok'`".length));
const T = (s) => JSON.stringify(s);
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const gateOf = (id) => `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${T(id)}${id === 'free' ? ", 'breeze'" : ''}); return 1; })()`;
const until = (src, max) => `S.until(${T(src)}, ${max})`;
const go = (wait) => ({ eval: 'S.g.frozen = false; S.hud()', wait });
const W = 12000;
const layout = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'e2e', 'layout.e2e.cjs'), 'utf8');
const stageSrc = layout.slice(layout.indexOf('function stage()'), layout.indexOf('return true;\n}', layout.indexOf('function stage()')) + 'return true;\n}'.length);

const pieces = {};

// a. Loading, the title, the briefing, File 1's gate, its first second and first landing (real keys, as the review).
pieces.a = [
  { early: 'f01_loading' },
  { eval: helper, wait: 6000, shot: 'f02_title' },
  { eval: press('File 1'), wait: 4000, shot: 'f03_briefing_m1' },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 9000, shot: 'f04_ready_m1' },
  { eval: press('Keyboard only'), wait: 15000, shot: 'f05_first_second' },
  { eval: 'S.hud()' },
  { down: 'Space' },
  { eval: until("g.coach.lessonId() === 'steer'", 6) },
  { eval: 'S.run(60); 1' },
  { up: 'Space' },
  { ...go(W), shot: 'f06_lesson_steer' },
  { eval: 'S.g.frozen = true; 1', down: 'ArrowLeft' },
  { eval: 'S.run(50); 1', up: 'ArrowLeft' },
  { down: 'ArrowRight' },
  { eval: 'S.run(50); 1', up: 'ArrowRight' },
  { eval: until("g.coach.lessonId() !== 'steer'", 8) },
  { eval: until('Math.hypot(m.gull.pos.e - m.stationPerch.pos.e, m.gull.pos.n - m.stationPerch.pos.n) < 40', 25) },
  { eval: 'S.g.frozen = true; 1', down: 'KeyR' },
  { eval: until('!m.inLessons() || m.gull.mode === 0', 12) },
  { eval: 'S.run(60); 1', up: 'KeyR' },
  { ...go(W), shot: 'f08_landed' },
  // The full bill, called up with its key.
  { eval: 'S.g.frozen = true; 1', press: 'KeyO' },
  { eval: 'S.run(10); S.g.frozen = false; S.hud()', wait: 6000, shot: 'f08b_bill' },
];

// b. The cards: pause (orders, settings), the title after File 1, the weather card, all six files open.
pieces.b = [
  { eval: helper },
  { eval: "S.open('m1'); S.g.frozen = false; 1", wait: 4000 },
  { eval: 'S.g.pause(); 1', wait: 4000, shot: 'f11_pause' },
  { eval: "S.g.setPauseTab('settings'); 1", wait: 3000, shot: 'f12_pause_settings' },
  { eval: 'S.g.resume(); 1', wait: 1000 },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return S.g.state.screen; })()', wait: 4000 },
  { eval: 'S.g.toTitle(); 1', wait: 6000, shot: 'f18_title_after_file1' },
  { eval: press('Free flight'), wait: 3000, shot: 'f19_weather_card' },
  { eval: press('Back'), wait: 500 },
  { eval: "(() => { S.g.updateSettings({ unlockAll: true }); return 1; })()", wait: 4000, shot: 'f18b_title_all_open' },
  { eval: "(() => { S.g.updateSettings({ unlockAll: false }); return 1; })()" },
];

// c. Every file's Ready gate, and File 6 two seconds into play beside its gate.
pieces.c = [{ eval: helper }];
['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'free'].forEach((id) => {
  pieces.c.push({ eval: gateOf(id) }, { eval: ready, wait: 9000, shot: `f2_ready_${id}` });
});
pieces.c.push({ eval: "S.open('m6'); S.run(120); S.g.frozen = false; S.hud()", wait: 6000, shot: 'f2_m6_two_seconds_in' });

// g. The HUD at its quietest and busiest, as the review staged them.
pieces.g = [
  { eval: helper },
  { eval: "S.open('m1'); S.run(900); S.air(-262, 260, 14, -300, 72)", wait: 20000, shot: 'f48_hud_quiet' },
  { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m1'); return 1; })()" },
  { eval: ready, wait: 4000 },
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 3000 },
  { eval: `(${stageSrc})()`, wait: 8000, shot: 'f49_hud_busiest' },
  { eval: "(() => { S.g.updateSettings({ fullHud: true }); return 1; })()", wait: 6000, shot: 'f49b_hud_busiest_full' },
  { eval: "(() => { S.g.updateSettings({ fullHud: false }); return 1; })()" },
];

// The title and the quiet HUD at another size (run with W and H set).
pieces.s = [
  { eval: helper, wait: 6000, shot: 'title' },
  { eval: gateOf('m1') },
  { eval: ready, wait: 9000, shot: 'ready_m1' },
  { eval: "S.open('m1'); S.run(900); S.air(-262, 260, 14, -300, 72)", wait: 20000, shot: 'hud_quiet' },
];

// q. A quick look while working: the title, File 1's gate and first second, File 6's gate and two seconds in.
pieces.q = [
  { eval: helper, wait: 6000, shot: 'q_title' },
  { eval: gateOf('m1') },
  { eval: ready, wait: 6000, shot: 'q_ready_m1' },
  { eval: press('Keyboard only'), wait: 8000, shot: 'q_first_second' },
  { eval: gateOf('m6') },
  { eval: ready, wait: 6000, shot: 'q_ready_m6' },
  { eval: "S.open('m6'); S.run(120); S.g.frozen = false; S.hud()", wait: 6000, shot: 'q_m6_two_seconds_in' },
];

// phone: the landing page on a phone (NOWAIT=1 QUERY='?landing' W=390 H=844).
pieces.phone = [{ wait: 4000, shot: 'f50_landing_phone' }];

for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).map((k) => `${k}.json`).join(' '));
