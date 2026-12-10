// Writes the steps files for the third fresh-eyes review (agent critic3): node tools/review3/mk.cjs
// Then, one at a time (tools/review3/run.sh does the waiting and the JPEGs):
//   tools/review3/run.sh http://127.0.0.1:4229/ a b c …
// Pieces a to g retake the second review's views (tools/review2/) under the same names with a `t` for its `r`, so the
// three reviews can be laid side by side; the rest go where it did not: the owner's lists of 9 December (k), the
// survey's stations not yet seen (m), the gull's eye beside things (n), File 6 by its clock (o), the first two minutes
// of each file with held keys (p, read from the HUD, no pictures), the balanced preset (h), the phone page (phone).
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
 near(p, back, dh, side) { const m = g.mission; const gp = m.gull.pos; let dx = gp.e - p.e, dn = gp.n - p.n; const L = Math.hypot(dx, dn) || 1; dx /= L; dn /= L; const e = p.e + dx * back - dn * (side || 0), n = p.n + dn * back + dx * (side || 0); return S.air(e, n, dh, p.e, p.n, -0.35); },
 // In the air at (e, n, h ODN) looking at (te, tn), held still for the picture (the game left frozen).
 at(e, n, h, te, tn, pitch) { g.frozen = true; const m = g.mission; const yaw = Math.atan2(te - e, tn - n); m.gull.spawn({ e, n, h }, yaw, pitch ?? -0.12); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; g.setCamera('chase'); S.run(2); m.gull.pos.e = e; m.gull.pos.n = n; m.gull.pos.h = h; S.run(1); return { e, n, h }; },
 // Standing on a survey station, facing the bearing brg (deg).
 station(id, brg) { g.frozen = true; const m = g.mission; const s = m.survey.stations.find((x) => x.id === id); const p = m.survey.at(s); const yaw = brg * Math.PI / 180; m.gull.spawn({ e: p.e, n: p.n, h: p.h + 0.3 }, yaw, -0.1); S.run(50); g.setCamera('chase'); S.run(30); g.frozen = false; return { id, gull: [+m.gull.pos.e.toFixed(1), +m.gull.pos.n.toFixed(1), +m.gull.pos.h.toFixed(1), m.gull.mode], fixed: m.survey.count }; },
 // A survey station seen from the air: dist m off on the bearing from, up m above it.
 stationAir(id, from, dist, up) { const m = g.mission; const s = m.survey.stations.find((x) => x.id === id); const p = m.survey.at(s); const a = from * Math.PI / 180; const e = p.e + Math.sin(a) * dist; const n = p.n + Math.cos(a) * dist; return S.at(e, n, p.h + up, p.e, p.n, -Math.atan2(up, dist) * 0.6); },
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
  { early: 't01_loading' },
  { eval: helper, wait: 4000, shot: 't02_title' },
  { eval: press('File 1'), wait: 4000, shot: 't03_briefing_m1' },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 9000, shot: 't04_ready_m1' },
  { eval: press('Keyboard only'), wait: 15000, shot: 't05_first_second' },
  { eval: 'S.hud()' },
  { down: 'Space' },
  { eval: until("g.coach.lessonId() === 'steer'", 6) },
  { eval: 'S.run(60); 1' },
  { up: 'Space' },
  { ...go(W), shot: 't06_lesson_steer' },
  { eval: 'S.g.frozen = true; 1', down: 'ArrowLeft' },
  { eval: 'S.run(50); 1', up: 'ArrowLeft' },
  { down: 'ArrowRight' },
  { eval: 'S.run(50); 1', up: 'ArrowRight' },
  { eval: until("g.coach.lessonId() !== 'steer'", 8) },
  { eval: 'S.hud()' },
  { eval: until('Math.hypot(m.gull.pos.e - m.stationPerch.pos.e, m.gull.pos.n - m.stationPerch.pos.n) < 40', 25) },
  { ...go(W), shot: 't07_lesson_approach' },
  { eval: 'S.g.frozen = true; 1', down: 'KeyR' },
  { eval: until('!m.inLessons() || m.gull.mode === 0', 12) },
  { eval: 'S.run(60); 1', up: 'KeyR' },
  { ...go(W), shot: 't08_landed' },
  { eval: 'S.g.frozen = true; 1', down: 'KeyT' },
  { eval: 'S.run(90); S.g.frozen = false; S.hud()', wait: W, shot: 't09_scout' },
  { up: 'KeyT' },
  { eval: 'S.g.frozen = true; S.run(600); S.g.frozen = false; S.hud()', wait: W, shot: 't10_after_ten_seconds' },
];

// b. The cards: pause, settings, controls; the end of File 1 (by hand) and its sheets; Form 7G; free flight's card.
pieces.b = [
  { eval: helper },
  { eval: "S.open('m1'); S.g.frozen = false; 1", wait: 4000 },
  { eval: 'S.g.pause(); 1', wait: 4000, shot: 't11_pause' },
  { eval: "S.g.setPauseTab('settings'); 1", wait: 3000, shot: 't12_pause_settings' },
  { eval: "S.g.setPauseTab('controls'); 1", wait: 3000, shot: 't13_pause_controls' },
  { eval: 'S.g.resume(); 1', wait: 1000 },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return S.g.state.screen; })()', wait: 6000, shot: 't14_intercept' },
  { eval: press('On to the debrief'), wait: 4000, shot: 't15_debrief' },
  { eval: press('On to the review'), wait: 4000, shot: 't16_review' },
  { eval: press('Form 7G'), wait: 5000, shot: 't17_form7g' },
  { eval: 'S.g.toTitle(); 1', wait: 4000, shot: 't18_title_after_file1' },
  { eval: press('Free flight'), wait: 3000, shot: 't19_weather_card' },
];

// c. Every file's Ready gate.
pieces.c = [{ eval: helper }];
['m2', 'm3', 'm4', 'm5', 'm6', 'free'].forEach((id, i) => {
  pieces.c.push({ eval: gateOf(id) }, { eval: ready, wait: 9000, shot: `t${20 + i}_ready_${id}` });
});

// d. One moment of play per file (the second review's), and S-197 and the dog's master close to.
pieces.d = [
  { eval: helper },
  { eval: "S.open('m2'); S.g.mission.setParade(300, -1); S.run(5); S.near(S.g.mission.anchor(), 35, 14, 10)", wait: W, shot: 't26_m2_parade' },
  { eval: "(() => { const g = S.g; const m = g.mission; g.frozen = true; for (const o of m.objectives) if (o.state === 'active' && o.id !== 'strike' && !o.optional) o.state = 'done'; const s = m.objectives.find((o) => o.id === 'strike'); if (s) s.state = 'active'; S.run(600); return S.near(m.anchor(), 25, 9, 0); })()" },
  { down: 'KeyQ' },
  { eval: 'S.g.frozen = true; S.run(40); 1', up: 'KeyQ' },
  { eval: 'S.g.frozen = true; S.run(180); S.g.frozen = false; S.hud()', wait: W, shot: 't27_m2_strike' },
  { eval: "S.open('m3'); S.stand(-318, 384, -335, 395)", wait: W, shot: 't28_m3_mud' },
  { eval: "S.open('m4'); S.run(600); S.near(S.g.mission.currentTarget(), 40, 18, 12)", wait: W, shot: 't29_m4_boat' },
  { eval: "S.open('m5'); S.run(600); S.near(S.g.mission.watch.dog.pos, 14, 5, 4)", wait: W, shot: 't30_m5_dog' },
  { eval: "S.open('m6'); S.run(600); S.near(S.g.mission.onFerry(0, 0, 0), 45, 16, 15)", wait: W, shot: 't31_m6_ferry' },
  // S-197 close to: standing on her bow perch.
  { eval: "(() => { S.open('m4'); S.run(300); const p = S.g.mission.perches.find((x) => x.id === 'bow') || S.g.mission.perches[0]; return S.stand(p.pos.e, p.pos.n, p.pos.e - 20, p.pos.n + 5); })()", wait: W, shot: 't31b_m4_s197_bow' },
  // The dog and his master, at the gull's eye.
  { eval: "S.open('m5'); S.run(300); const d = S.g.mission.watch.dog.pos; S.stand(d.e + 3, d.n + 2, d.e, d.n)", wait: W, shot: 't31c_m5_dog_master_close' },
];

// e. Free flight (breeze) by the town's named places, the second review's views.
const fly = (name, e, n, dh, te, tn) => ({ eval: `S.air(${e}, ${n}, ${dh}, ${te}, ${tn})`, wait: W, shot: name });
pieces.e = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  fly('t32_free_boatfloat', -250, 360, 22, -330, 410),
  fly('t33_free_butterwalk_duke', -330, 400, 14, -400, 420),
  fly('t34_free_gardens_bandstand', -260, 430, 16, -320, 470),
  fly('t35_free_bayards_cove', -250, 40, 16, -320, 70),
  fly('t36_free_lower_ferry', -200, 60, 20, -20, 60),
  fly('t37_free_kingswear_station_wharf', -60, 40, 24, 120, 200),
  fly('t38_free_higher_ferry', -150, 1120, 22, -120, 1130),
  fly('t39_free_sandquay', -180, 1000, 25, -320, 1120),
  fly('t40_free_college', -380, 900, 45, -700, 1030),
  fly('t41_free_castle', 380, -560, 30, 535, -670),
];

// f. The town at the gull's eye, and the files at dusk and night over the town.
pieces.f = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: 'S.stand(-352, 392, -300, 394)', wait: W, shot: 't42_eye_quay' },
  { eval: 'S.roof(-396, 346, -330, 400)', wait: W, shot: 't43_eye_roof_stsaviours' },
  { eval: 'S.stand(-392, 409, -402, 413)', wait: W, shot: 't44_eye_pavement_duke' },
  { eval: 'S.swim(-290, 395, -320, 394)', wait: W, shot: 't45_eye_swimming_boatfloat' },
  { eval: "S.open('m4'); S.air(-240, 300, 30, -330, 410)", wait: W, shot: 't46_dusk_m4_town' },
  { eval: "S.open('m6'); S.air(-240, 300, 30, -330, 410)", wait: W, shot: 't47_night_m6_town' },
];

// g. The HUD at its quietest and its busiest (staged as the layout suite stages it).
const layout = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'e2e', 'layout.e2e.cjs'), 'utf8');
const stageSrc = layout.slice(layout.indexOf('function stage()'), layout.indexOf('return true;\n}', layout.indexOf('function stage()')) + 'return true;\n}'.length);
pieces.g = [
  { eval: helper },
  { eval: "S.open('m1'); S.run(900); S.air(-262, 260, 14, -300, 72)", wait: 20000, shot: 't48_hud_quiet' },
  { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m1'); return 1; })()" },
  { eval: ready, wait: 4000 },
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 3000 },
  { eval: `(${stageSrc})()`, wait: 8000, shot: 't49_hud_busiest' },
];

pieces.phone = [{ wait: 4000, shot: 't50_landing_phone' }];

// k. The owner's lists of 9 December, one by one, from the gull's own camera (free flight, breeze, midday).
pieces.k = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  // The Seven Stars (Smith Street, e -387 n 321) and the Cherub (Higher Street, e -376 n 265).
  { eval: 'S.at(-372, 300, 18, -387, 321)', wait: W, shot: 'k01_seven_stars_air' },
  { eval: 'S.at(-392, 286, 16, -376, 265)', wait: W, shot: 'k02_cherub_air' },
  { eval: 'S.stand(-381, 276, -376, 265)', wait: W, shot: 'k03_cherub_street' },
  // Shop windows in Duke Street and Foss Street at the gull's eye, and from low flight.
  { eval: 'S.stand(-372, 414, -425, 404)', wait: W, shot: 'k04_shops_duke_street' },
  { eval: 'S.at(-340, 300, 6, -350, 330)', wait: W, shot: 'k05_shops_lower_street_low' },
  // Flags: the Royal Dart's flagstaff (the origin) and the castle's.
  { eval: 'S.at(-22, -14, 18, 0, 0)', wait: W, shot: 'k06_flag_royal_dart' },
  // Boat names: the boats moored off the town, low and close.
  { eval: 'S.at(-235, 420, 4, -205, 445)', wait: W, shot: 'k07_moorings_low' },
  // Posters, the kiosk and the cinema in Zion Place; the poster column; the premier's board.
  { eval: 'S.stand(-420, 505, -433, 515)', wait: W, shot: 'k08_cinema_zion_place' },
  { eval: 'S.stand(-293, 466, -296, 471)', wait: W, shot: 'k09_kiosk_embankment' },
  { eval: 'S.stand(-288, 517, -293, 520)', wait: W, shot: 'k10_premier_board' },
  // The College's banner of the premier, from across the river.
  { eval: 'S.at(-420, 960, 40, -640, 1001)', wait: W, shot: 'k11_college_banner' },
];

// m. The survey's stations the second review did not see; Kingswear's station, the line and the goods yard.
pieces.m = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: "S.stationAir('st-saviours', 120, 40, 18)", wait: W, shot: 'm01_st_saviours' },
  { eval: "S.stationAir('guildhall', 100, 40, 16)", wait: W, shot: 'm02_guildhall' },
  { eval: "S.stationAir('market', 120, 35, 14)", wait: W, shot: 'm03_pannier_market' },
  { eval: "S.stationAir('kingswear-station', 300, 45, 18)", wait: W, shot: 'm04_kingswear_station' },
  { eval: 'S.at(90, 140, 14, 200, 250)', wait: W, shot: 'm05_kingswear_line_north' },
  { eval: "S.stationAir('goods-yard', 250, 45, 18)", wait: W, shot: 'm06_goods_yard' },
  { eval: "S.stationAir('dartmouth-castle', 330, 50, 20)", wait: W, shot: 'm07_castle_st_petrox' },
  { eval: "S.stationAir('duke', 200, 40, 12)", wait: W, shot: 'm08_duke_of_devonshire' },
];

// n. The gull's eye beside things: a roof's edge, a parked car, a moored boat, the ferry; walking; a lamp post.
pieces.n = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: "S.station('royal-castle', 90)", wait: W, shot: 'n01_eye_roof_edge_royal_castle' },
  { eval: "S.station('boat-float', 270)", wait: W, shot: 'n02_eye_boat_float_rail' },
  { eval: 'S.stand(-270, 296, -276, 296)', wait: W, shot: 'n03_eye_parked_cars_embankment' },
  // Walking: hold forward for two seconds on the Embankment; where the gull went is printed.
  { eval: 'S.stand(-262, 330, -262, 340); S.g.frozen = true; ({ before: S.hud().gull })' },
  { down: 'KeyW' },
  { eval: 'S.run(120); ({ after: S.hud().gull })' },
  { up: 'KeyW' },
  { ...go(W), shot: 'n04_eye_walked_two_seconds' },
  // A lamp post at the Boat Float (collision.json's posts): flown at, level, at its height, with steady flight.
  { eval: "(() => { const g = S.g; const m = g.mission; g.frozen = true; const P = { e: -342.1, n: 391 }; m.gull.spawn({ e: P.e, n: P.n - 14, h: 4.2 }, 0, 0); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: 0, n: 1, h: 0 }; m.gull.vel = { e: 0, n: 11.5, h: 0 }; let near = 99, path = []; for (let i = 0; i < 150; i++) { g.step(1/60); const p = m.gull.pos; near = Math.min(near, Math.hypot(p.e - P.e, p.n - P.n)); if (i % 15 === 0) path.push([+p.e.toFixed(2), +p.n.toFixed(2), +p.h.toFixed(2), m.gull.mode]); } return { near: +near.toFixed(2), path }; })()" },
  { eval: "(() => { const g = S.g; const m = g.mission; const P = { e: -342.1, n: 391 }; m.gull.spawn({ e: P.e - 1.5, n: P.n - 6, h: 4.2 }, 0.25, 0); m.gull.setMode(1); m.gull.launched = true; g.setCamera('chase'); S.run(3); g.frozen = true; return 1; })()", wait: W, shot: 'n05_lamp_post_boat_float' },
  { eval: "S.station('pontoon', 160)", wait: W, shot: 'n06_eye_station_pontoon' },
  { eval: "S.open('m6'); S.run(300); const f = S.g.mission.onFerry(0, 0, 0); S.stand(f.e, f.n, f.e + 10, f.n)", wait: W, shot: 'n07_eye_on_ferry_m6' },
  { eval: "S.open('free', 'breeze'); S.station('duke', 90)", wait: W, shot: 'n08_eye_duke_deck' },
];

// o. File 6 by its own clock: 22.15, 22.30 and 22.45 (operation time 150, 375 and 600 s), the gull over the river.
pieces.o = [
  { eval: helper },
  { eval: "S.open('m6'); S.until('m.elapsed >= 150', 200); S.at(-200, 200, 30, -300, 330)", wait: W, shot: 'o01_m6_2215' },
  { eval: "S.until('S.g.mission.elapsed >= 375', 300); S.at(-200, 200, 30, -300, 330)", wait: W, shot: 'o02_m6_2230' },
  { eval: "S.until('S.g.mission.elapsed >= 598', 300); ({ screen: S.g.state.screen, el: S.g.mission && S.g.mission.elapsed })" },
  { eval: "S.g.state.screen === 'play' ? S.at(-200, 200, 30, -100, 120) : S.hud()", wait: W, shot: 'o03_m6_2245' },
];

// p. Each file's first two minutes as a stranger might play them: Begin, the keyboard, then hold flap for three seconds
// and fly straight; the HUD is read at 0, 5, 15, 30, 60 and 120 s. No pictures: the text is printed.
pieces.p = [{ eval: helper }];
for (const id of ['m2', 'm3', 'm4', 'm5', 'm6']) {
  pieces.p.push(
    { eval: gateOf(id) },
    { eval: ready, wait: 1500 },
    { eval: "(() => { S.g.begin('keys'); S.g.frozen = true; return { t0: S.hud() }; })()" },
    { eval: 'S.run(300); ({ t5: S.hud() })' },
    { down: 'Space' },
    { eval: 'S.run(180); 1' },
    { up: 'Space' },
    { eval: 'S.run(420); ({ t15: S.hud() })' },
    { eval: 'S.run(900); ({ t30: S.hud() })' },
    { eval: 'S.run(1800); ({ t60: S.hud() })' },
    { eval: 'S.run(3600); ({ t120: S.hud(), screen: S.g.state.screen })' },
  );
}
// The glide (steady and natural flight): let go at 30 m over open water and count what it does in 20 s.
pieces.p.push(
  { eval: "S.open('free', 'breeze'); 1" },
  ...['steady', 'natural'].map((style) => ({ eval: `(() => { const g = S.g; const m = g.mission; g.frozen = true; m.gull.flight = ${T(style)}; m.gull.spawn({ e: 100, n: -300, h: m.world.waterLevel + 30 }, 0, 0); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: 0, n: 1, h: 0 }; m.gull.vel = { e: 0, n: 11.5, h: 0 }; const out = []; let land = null; for (let i = 1; i <= 1200; i++) { g.step(1/60); const p = m.gull.pos; if (i % 120 === 0) out.push([i/60, +(p.n + 300).toFixed(0), +(p.h - m.world.waterLevel).toFixed(1), +m.gull.airSpeed.toFixed(1), m.gull.mode]); if (land === null && m.gull.mode !== 1) land = i / 60; } return { style: ${T(style)}, land, out }; })()` })),
);

// x. Follow-ups, nearer: the Seven Stars' front, the cinema, the premier's board, the flags, boat names and ensigns
// close to, S-197's hull, Kingswear's platform at the gull's eye.
pieces.x = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: 'S.at(-371, 324, 7, -387, 321)', wait: W, shot: 'x01_seven_stars_front_east' },
  { eval: 'S.at(-389, 336, 7, -387, 321)', wait: W, shot: 'x02_seven_stars_front_north' },
  { eval: 'S.air(-427.5, 509.5, 1.6, -433.6, 514.6, 0)', wait: W, shot: 'x03_cinema_close' },
  { eval: 'S.air(-290.6, 517.6, 1.6, -293, 520, 0)', wait: W, shot: 'x04_premier_board_close' },
  { eval: 'S.at(-12, -10, 12, -3.6, -3.6)', wait: W, shot: 'x05_flag_rdyc_close' },
  { eval: 'S.at(-300, 378, 3, -312, 392)', wait: W, shot: 'x06_boat_float_names' },
  { eval: 'S.at(-215, 432, 2.5, -205, 445)', wait: W, shot: 'x07_moored_boat_close' },
  { eval: "S.stationAir('pontoon', 60, 16, 5)", wait: W, shot: 'x08_pontoon_ferries_ensigns' },
  { eval: 'S.stand(62, 112, 45, 86)', wait: W, shot: 'x09_kingswear_platform_eye' },
  // Beside a parked car on the South Embankment (the street's own list of where they stand), at the gull's eye.
  { eval: "(() => { const P = S.g.view.dart.street.parkedAt; let b = null, d = 1e9; for (const [e, n] of P) { const k = Math.hypot(e + 280, n - 300); if (k < d) { d = k; b = [e, n]; } } const r = S.stand(b[0] + 2.6, b[1] + 1.2, b[0], b[1]); return { car: b, gull: r.gull }; })()", wait: W, shot: 'x09b_eye_parked_car' },
  // The Boat Float's station: the gull stood on it, seen from the side by a fixed camera (a check of what it stands on).
  { eval: "(() => { const r = S.station('boat-float', 270); const g = S.g; const m = g.mission; g.frozen = true; const w = m.world; const p = m.gull.pos; g.view.freeCamera([p.e + 1, p.n - 9, p.h + 1.5], [p.e, p.n, p.h]); return { r, foot: +w.footAt(p.e, p.n).toFixed(2), top: +w.cellTop(p.e, p.n).toFixed(2), water: w.waterLevel }; })()", wait: W, shot: 'x09c_boat_float_station_side' },
  // The lamp post at the Boat Float again, in calm air, flown straight at its column: is it solid?
  { eval: "(() => { const g = S.g; const m = g.mission; g.frozen = true; const P = { e: -342.1, n: 391 }; m.gull.spawn({ e: P.e, n: P.n - 8, h: 4.2 }, 0, 0); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 9; m.gull.flyDir = { e: 0, n: 1, h: 0 }; m.gull.vel = { e: 0, n: 9, h: 0 }; let near = 99; const path = []; for (let i = 0; i < 90; i++) { m.gull.pos.e = P.e; g.step(1/60); const p = m.gull.pos; near = Math.min(near, Math.hypot(p.e - P.e, p.n - P.n)); if (i % 10 === 0) path.push([+p.e.toFixed(2), +p.n.toFixed(2), +p.h.toFixed(2), m.gull.mode]); } return { posts: m.world.posts.length, near: +near.toFixed(2), path }; })()" },
  { eval: "S.open('m4'); S.run(300); S.near(S.g.mission.currentTarget(), 12, 3, 9)", wait: W, shot: 'x10_s197_hull_close' },
];

// v. Checks by state of what the stills could not settle, with the game running on its own frames (messages run on
// the frame clock): the kite lesson in free flight, File 1's orders after the landing, the end sheets' photograph.
// A counter of animation frames is printed with each reading.
const frameCounter = "window.__f = 0; (function tick() { window.__f++; requestAnimationFrame(tick); })(); 1";
const read = (label) => ({ eval: `({ ${label}: S.hud(), frames: window.__f })` });
pieces.v = [
  { eval: helper },
  { eval: frameCounter },
  { eval: "S.open('free', 'breeze'); S.air(-250, 360, 22, -330, 410)" },
  read('kite0'),
  { wait: 30000 },
  read('kite30'),
  { wait: 30000 },
  { ...read('kite60'), shot: 'v01_free_after_sixty_seconds' },
  { eval: gateOf('m1') },
  { eval: ready, wait: 1500 },
  { eval: "(() => { S.g.begin('keys'); S.g.frozen = true; return 1; })()" },
  { down: 'Space' },
  { eval: until("g.coach.lessonId() === 'steer'", 6) },
  { eval: 'S.run(60); 1' },
  { up: 'Space' },
  { eval: until('Math.hypot(m.gull.pos.e - m.stationPerch.pos.e, m.gull.pos.n - m.stationPerch.pos.n) < 40', 25) },
  { down: 'KeyR' },
  { eval: until('!m.inLessons() || m.gull.mode === 0', 12) },
  { eval: 'S.run(60); S.g.frozen = false; 1', up: 'KeyR' },
  read('landed0'),
  { wait: 30000 },
  read('landed30'),
  { wait: 30000 },
  { ...read('landed60'), shot: 'v02_m1_sixty_seconds_after_landing' },
  { eval: "(() => { S.g.frozen = false; return ({ objectives: S.g.mission.objectives.map((o) => o.id + ':' + o.state) }); })()" },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return S.g.state.screen; })()' },
  { wait: 60000 },
  { eval: "({ prints: (S.g.st?.prints || S.g.state.prints || []).map((p) => [p.id, !!p.url]), toTake: (S.g.toTake || []).map((p) => p.id), frames: window.__f })", shot: 'v03_intercept_after_sixty_seconds' },
];

// v (end): the glide again in calm air (no lift off the hills), both styles, let go at 30 m over the harbour.
pieces.v.push(
  { eval: "S.open('free', 'calm'); 1" },
  ...['steady', 'natural'].map((style) => ({ eval: `(() => { const g = S.g; const m = g.mission; g.frozen = true; m.gull.flight = ${T(style)}; m.gull.spawn({ e: 100, n: -300, h: m.world.waterLevel + 30 }, 0, 0); m.gull.setMode(1); m.gull.launched = true; m.gull.airSpeed = 11.5; m.gull.flyDir = { e: 0, n: 1, h: 0 }; m.gull.vel = { e: 0, n: 11.5, h: 0 }; const out = []; let land = null; for (let i = 1; i <= 1800; i++) { g.step(1/60); const p = m.gull.pos; if (i % 180 === 0) out.push([i/60, +(p.n + 300).toFixed(0), +(p.h - m.world.waterLevel).toFixed(1), +m.gull.airSpeed.toFixed(1), m.gull.mode]); if (land === null && m.gull.mode !== 1) land = i / 60; } return { calm: ${T(style)}, land, out }; })()` })),
);

// w. Walking on the ground: stood on the Quay, hold forward for two seconds of the game; where the gull went is printed.
pieces.w = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); S.stand(-352, 392, -300, 394); S.g.frozen = true; ({ before: S.hud().gull })" },
  { down: 'KeyW' },
  { eval: 'S.run(120); ({ after: S.hud().gull })' },
  { up: 'KeyW' },
  { ...go(W), shot: 'w01_eye_walked_on_quay' },
];

// h. The balanced preset (QUERY="?quality=high"): a few of the same views, and the owner's.
pieces.h = [
  { eval: helper, wait: 3000, shot: 'h01_title' },
  { eval: "S.open('free', 'breeze'); 1" },
  fly('h02_free_boatfloat', -250, 360, 22, -330, 410),
  fly('h03_free_bayards_cove', -250, 40, 16, -320, 70),
  { eval: 'S.stand(-392, 409, -402, 413)', wait: W, shot: 'h04_eye_pavement_duke' },
  fly('h05_free_kingswear_station_wharf', -60, 40, 24, 120, 200),
  { eval: 'S.at(-372, 300, 18, -387, 321)', wait: W, shot: 'h06_seven_stars_air' },
  { eval: 'S.stand(-372, 414, -425, 404)', wait: W, shot: 'h07_shops_duke_street' },
  { eval: 'S.stand(-420, 505, -433, 515)', wait: W, shot: 'h08_cinema_zion_place' },
  { eval: "S.stationAir('kingswear-station', 300, 45, 18)", wait: W, shot: 'h09_kingswear_station' },
  { eval: "S.open('m4'); S.air(-240, 300, 30, -330, 410)", wait: W, shot: 'h10_dusk_m4_town' },
];

for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).map((k) => `${k}.json`).join(' '));
