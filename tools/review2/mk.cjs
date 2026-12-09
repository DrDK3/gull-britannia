// Writes the steps files for the second fresh-eyes review (agent critic2): node tools/review2/mk.cjs
// Then, one at a time (tools/review2/run.sh does the waiting and the JPEGs):
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4217/ docs/screenshots/review-1210/raw tools/review2/<piece>.json
// The balanced preset: QUERY="?quality=high" with piece h. The phone page: NOWAIT=1 QUERY='?landing' W=390 H=844 (phone).
// Piece a is File 1's first minute with real keys (held down while the game is stepped); the others pose the gull with
// the test hook on window.__gull and then let the game run for the picture.
const fs = require('fs');
const path = require('path');
const T = (s) => JSON.stringify(s);

const helper = `const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 until(src, max) { g.frozen = true; const f = new Function('g','m','return (' + src + ');'); let n = 0; while (n < max*60 && !f(g, g.mission)) { g.step(1/60); n++; } return { ok: !!f(g, g.mission), t: n/60 }; },
 hud() { const q = (s) => [...document.querySelectorAll(s)].map(e => e.innerText.trim()).join(' | '); return { gate: g.state.gate, screen: g.state.screen, lesson: g.coach?.lessonId?.(), prompt: q('[data-hud="prompt"]'), radio: q('[data-hud="radio"]'), orders: q('[data-hud="orders"]'), toast: q('.gb-toast'), place: g.state.hud?.place?.name, gull: g.mission ? [Math.round(g.mission.gull.pos.e), Math.round(g.mission.gull.pos.n), Math.round(g.mission.gull.pos.h), g.mission.gull.mode] : null }; },
 open(id, wind) { g.messages.hold = false; g.startOperation(id, wind); g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); g.setCamera('chase'); return id; },
 air(e, n, dh, te, tn, pitch) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.groundAt(e, n), w.waterLevel) + dh; m.gull.spawn({ e, n, h }, yaw, pitch ?? -0.25); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; m.gull.vel = { e: 11.5 * Math.sin(yaw), n: 11.5 * Math.cos(yaw), h: 0 }; g.setCamera('chase'); S.run(20); g.frozen = false; return S.hud(); },
 stand(e, n, te, tn) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.highestNear(e, n, 0.3).h, w.waterLevel); m.gull.spawn({ e, n, h: h + 0.05 }, yaw, 0.05); m.gull.setMode(0); S.run(30); g.setCamera('chase'); S.run(30); g.frozen = false; return S.hud(); },
 roof(e, n, te, tn) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = w.cellTop(e, n) + 0.35; m.gull.spawn({ e, n, h }, yaw, -0.3); S.run(40); g.setCamera('chase'); S.run(20); g.frozen = false; return S.hud(); },
 swim(e, n, te, tn) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); m.gull.spawn({ e, n, h: w.waterLevel }, yaw, 0); m.gull.setMode(2); S.run(40); g.setCamera('chase'); S.run(20); g.frozen = false; return S.hud(); },
 // In the air short of a point, looking at it.
 near(p, back, dh, side) { const m = g.mission; const gp = m.gull.pos; let dx = gp.e - p.e, dn = gp.n - p.n; const L = Math.hypot(dx, dn) || 1; dx /= L; dn /= L; const e = p.e + dx * back - dn * (side || 0), n = p.n + dn * back + dx * (side || 0); return S.air(e, n, dh, p.e, p.n, -0.35); },
}; 'ok'`;

const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const gateOf = (id) => `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${T(id)}${id === 'free' ? ", 'breeze'" : ''}); return 1; })()`;
const until = (src, max) => `S.until(${T(src)}, ${max})`;
const go = (wait) => ({ eval: 'S.g.frozen = false; S.hud()', wait });
const W = 12000;

const pieces = {};

// a. The load, the title, and File 1 from the briefing through its first minute, with the keys a player presses.
pieces.a = [
  { early: 'r01_loading' },
  { eval: helper, wait: 4000, shot: 'r02_title' },
  { eval: press('File 1'), wait: 4000, shot: 'r03_briefing_m1' },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 9000, shot: 'r04_ready_m1' },
  { eval: press('Keyboard only'), wait: 15000, shot: 'r05_first_second' },
  { eval: 'S.hud()' },
  // Take off: hold flap until the steering lesson.
  { down: 'Space' },
  { eval: until("g.coach.lessonId() === 'steer'", 6) },
  { eval: 'S.run(60); 1' },
  { up: 'Space' },
  { ...go(W), shot: 'r06_lesson_steer' },
  // Steer: away to the left and back to the marker.
  { eval: 'S.g.frozen = true; 1', down: 'ArrowLeft' },
  { eval: 'S.run(50); 1', up: 'ArrowLeft' },
  { down: 'ArrowRight' },
  { eval: 'S.run(50); 1', up: 'ArrowRight' },
  { eval: until("g.coach.lessonId() !== 'steer'", 8) },
  { eval: 'S.hud()' },
  { eval: until('Math.hypot(m.gull.pos.e - m.stationPerch.pos.e, m.gull.pos.n - m.stationPerch.pos.n) < 40', 25) },
  { ...go(W), shot: 'r07_lesson_approach' },
  { eval: 'S.g.frozen = true; 1', down: 'KeyR' },
  { eval: until('!m.inLessons() || m.gull.mode === 0', 12) },
  { eval: 'S.run(60); 1', up: 'KeyR' },
  { ...go(W), shot: 'r08_landed' },
  { eval: 'S.g.frozen = true; 1', down: 'KeyT' },
  { eval: 'S.run(90); S.g.frozen = false; S.hud()', wait: W, shot: 'r09_scout' },
  { up: 'KeyT' },
  { eval: 'S.g.frozen = true; S.run(600); S.g.frozen = false; S.hud()', wait: W, shot: 'r10_after_ten_seconds' },
];

// b. The cards: pause, settings, controls, the radio log; the end of File 1 (by hand) and its sheets; Form 7G; credits;
// free flight's weather card.
pieces.b = [
  { eval: helper },
  { eval: "S.open('m1'); S.g.frozen = false; 1", wait: 4000 },
  { eval: 'S.g.pause(); 1', wait: 4000, shot: 'r11_pause' },
  { eval: "S.g.setPauseTab('settings'); 1", wait: 3000, shot: 'r12_pause_settings' },
  { eval: "S.g.setPauseTab('controls'); 1", wait: 3000, shot: 'r13_pause_controls' },
  { eval: 'S.g.resume(); 1', wait: 1000 },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return S.g.state.screen; })()', wait: 6000, shot: 'r14_intercept' },
  { eval: press('On to the debrief'), wait: 4000, shot: 'r15_debrief' },
  { eval: press('On to the review'), wait: 4000, shot: 'r16_review' },
  { eval: press('Form 7G'), wait: 5000, shot: 'r17_form7g' },
  { eval: 'S.g.toTitle(); 1', wait: 4000, shot: 'r18_title_after_file1' },
  { eval: press('Free flight'), wait: 3000, shot: 'r19_weather_card' },
];

// c. Every file's Ready gate.
pieces.c = [{ eval: helper }];
['m2', 'm3', 'm4', 'm5', 'm6', 'free'].forEach((id, i) => {
  pieces.c.push({ eval: gateOf(id) }, { eval: ready, wait: 9000, shot: `r${20 + i}_ready_${id}` });
});

// d. One moment of play per file.
pieces.d = [
  { eval: helper },
  // File 2: the parade coming along the Embankment, from above the crowd.
  { eval: "S.open('m2'); S.g.mission.setParade(300, -1); S.run(5); S.near(S.g.mission.anchor(), 35, 14, 10)", wait: W, shot: 'r26_m2_parade' },
  // File 2: the strike, its order the order of the moment (the column breaks when the Wing drops).
  { eval: "(() => { const g = S.g; const m = g.mission; g.frozen = true; for (const o of m.objectives) if (o.state === 'active' && o.id !== 'strike' && !o.optional) o.state = 'done'; const s = m.objectives.find((o) => o.id === 'strike'); if (s) s.state = 'active'; S.run(600); return S.near(m.anchor(), 25, 9, 0); })()" },
  { down: 'KeyQ' },
  { eval: 'S.g.frozen = true; S.run(40); 1', up: 'KeyQ' },
  { eval: 'S.g.frozen = true; S.run(180); S.g.frozen = false; S.hud()', wait: W, shot: 'r27_m2_strike' },
  // File 3: on the Boat Float's mud.
  { eval: "S.open('m3'); S.stand(-318, 384, -335, 395)", wait: W, shot: 'r28_m3_mud' },
  // File 4: the boat at dusk, from the air.
  { eval: "S.open('m4'); S.run(600); S.near(S.g.mission.currentTarget(), 40, 18, 12)", wait: W, shot: 'r29_m4_boat' },
  // File 5: the dog.
  { eval: "S.open('m5'); S.run(600); S.near(S.g.mission.watch.dog.pos, 14, 5, 4)", wait: W, shot: 'r30_m5_dog' },
  // File 6: the ferry at night.
  { eval: "S.open('m6'); S.run(600); S.near(S.g.mission.onFerry(0, 0, 0), 45, 16, 15)", wait: W, shot: 'r31_m6_ferry' },
];

// e. Free flight (breeze) by the town's named places, from the chase camera at roof height and a little over.
const fly = (name, e, n, dh, te, tn) => ({ eval: `S.air(${e}, ${n}, ${dh}, ${te}, ${tn})`, wait: W, shot: name });
pieces.e = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  fly('r32_free_boatfloat', -250, 360, 22, -330, 410),
  fly('r33_free_butterwalk_duke', -330, 400, 14, -400, 420),
  fly('r34_free_gardens_bandstand', -260, 430, 16, -320, 470),
  fly('r35_free_bayards_cove', -250, 40, 16, -320, 70),
  fly('r36_free_lower_ferry', -200, 60, 20, -20, 60),
  fly('r37_free_kingswear_station_wharf', -60, 40, 24, 120, 200),
  fly('r38_free_higher_ferry', -150, 1120, 22, -120, 1130),
  fly('r39_free_sandquay', -180, 1000, 25, -320, 1120),
  fly('r40_free_college', -380, 900, 45, -700, 1030),
  fly('r41_free_castle', 380, -560, 30, 535, -670),
];

// f. The town at the gull's eye (free flight), and the files at dusk and night over the town.
pieces.f = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: 'S.stand(-352, 392, -300, 394)', wait: W, shot: 'r42_eye_quay' },
  { eval: 'S.roof(-396, 346, -330, 400)', wait: W, shot: 'r43_eye_roof_stsaviours' },
  { eval: 'S.stand(-392, 409, -402, 413)', wait: W, shot: 'r44_eye_pavement_duke' },
  { eval: 'S.swim(-290, 395, -320, 394)', wait: W, shot: 'r45_eye_swimming_boatfloat' },
  { eval: "S.open('m4'); S.air(-240, 300, 30, -330, 410)", wait: W, shot: 'r46_dusk_m4_town' },
  { eval: "S.open('m6'); S.air(-240, 300, 30, -330, 410)", wait: W, shot: 'r47_night_m6_town' },
];

// g. The HUD at its quietest (File 1 cruising, nothing said) and its busiest (staged as the layout suite stages it).
const layout = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'e2e', 'layout.e2e.cjs'), 'utf8');
const stageSrc = layout.slice(layout.indexOf('function stage()'), layout.indexOf('return true;\n}', layout.indexOf('function stage()')) + 'return true;\n}'.length);
pieces.g = [
  { eval: helper },
  { eval: "S.open('m1'); S.run(900); S.air(-262, 260, 14, -300, 72)", wait: 20000, shot: 'r48_hud_quiet' },
  { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m1'); return 1; })()" },
  { eval: ready, wait: 4000 },
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 3000 },
  { eval: `(${stageSrc})()`, wait: 8000, shot: 'r49_hud_busiest' },
];

// phone: the landing page on a phone (NOWAIT=1 QUERY='?landing' W=390 H=844).
pieces.phone = [{ wait: 4000, shot: 'r50_landing_phone' }];

// h. The balanced preset (QUERY="?quality=high"): a few of the same views.
pieces.h = [
  { eval: helper, wait: 3000, shot: 'h01_title' },
  { eval: "S.open('free', 'breeze'); 1" },
  fly('h02_free_boatfloat', -250, 360, 22, -330, 410),
  fly('h03_free_bayards_cove', -250, 40, 16, -320, 70),
  { eval: 'S.stand(-392, 409, -402, 413)', wait: W, shot: 'h04_eye_pavement_duke' },
  fly('h05_free_kingswear_station_wharf', -60, 40, 24, 120, 200),
  { eval: "S.open('m4'); S.air(-240, 300, 30, -330, 410)", wait: W, shot: 'h06_dusk_m4_town' },
];

// x. Follow-ups (run twice: default, and QUERY="?quality=high" with the names given an `h` by run.sh's caller):
// the speckled ground of Files 4 and 5's gates; the dachshund close to; a townsman close to.
pieces.x = [
  { eval: helper },
  { eval: gateOf('m4') },
  { eval: ready, wait: 9000, shot: 'x01_ready_m4' },
  { eval: gateOf('m5') },
  { eval: ready, wait: 9000, shot: 'x02_ready_m5' },
  { eval: "S.open('m5'); S.run(300); const d = S.g.mission.watch.dog.pos; S.stand(d.e + 2.5, d.n + 1.5, d.e, d.n)", wait: W, shot: 'x03_m5_dog_close' },
  { eval: "S.open('m1'); S.stand(-296, 300, -293.5, 302)", wait: W, shot: 'x04_m1_embankment_people' },
];

for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).map((k) => `${k}.json`).join(' '));
