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

// File 1 at its key moments, posed (the gull is placed; the HUD and the town are as a player sees them).
const fly = (e, n, h, yaw, pitch = -0.15, v = 12) =>
  `(() => { const m = S.g.mission; m.gull.spawn({ e: ${e}, n: ${n}, h: ${h} }, ${yaw}, ${pitch}); m.gull.setMode(1); m.gull.airSpeed = ${v}; m.gull.flyDir = { e: Math.sin(${yaw}), n: Math.cos(${yaw}), h: 0 }; m.gull.vel = { e: ${v}*Math.sin(${yaw}), n: ${v}*Math.cos(${yaw}), h: 0 }; S.g.frozen = false; return 1; })()`;
runs.run2 = [
  { eval: h },
  { eval: "S.g.startOperation('m1'); S.g.begin('keys'); S.g.frozen = true; S.g.mission.skipTutorial(); S.run(30); 1" },
  // Over the Embankment, heading south for Bayard's Cove at roof height: the first objective ahead.
  { eval: fly(-330, 250, 32, Math.PI, -0.2), wait: 14000, shot: 'r2_01_south_to_cove' },
  { eval: 'S.hud()' },
  // On the Custom House gutter, Borovsky below.
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; const gp = m.gutterPerch.pos; m.gull.spawn({ e: gp.e, n: gp.n, h: gp.h + 0.35 }, Math.PI / 2, -0.45); S.run(30); S.g.frozen = false; return [gp.e, gp.n, gp.h]; })()', wait: 14000, shot: 'r2_02_gutter_sentry' },
  { eval: 'S.hud()' },
  // Wait for his back at the river wall, then down to the table.
  { eval: `(() => { const m = S.g.mission; const s = m.sentry; const r = S.until(${T('m.sentry.stepIndex() === 2 && !m.sentry.moving')}, 60); m.gull.spawn({ e: m.dispatch.pos.e + 0.9, n: m.dispatch.pos.n, h: m.dispatch.pos.h - 0.4 }, -Math.PI / 2, -0.3); S.run(20); m.interact(); S.run(10); S.g.frozen = false; return [r, m.beak && m.beak.name, s.stateName]; })()`, wait: 14000, shot: 'r2_03_dispatch_taken' },
  { eval: 'S.hud()' },
  // The drop: on the Dorothy May's wheelhouse, the pot below.
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; const p = m.perches.find(p => /dorothy/.test(p.id)); if (!p) return m.perches.map(p => p.id); m.gull.spawn({ e: p.pos.e, n: p.pos.n, h: p.pos.h + 0.35 }, 0, -0.35); S.run(30); S.g.frozen = false; return [p.id, p.pos.e, p.pos.n, p.pos.h]; })()', wait: 14000, shot: 'r2_04_wheelhouse' },
  { eval: 'S.hud()' },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return S.g.state.screen; })()', wait: 8000, shot: 'r2_05_intercept' },
  { click: 'button:has-text("On to the debrief")', wait: 5000, shot: 'r2_06_debrief' },
  { click: 'button:has-text("On to the review")', wait: 5000, shot: 'r2_07_review' },
  { eval: 'document.querySelector(".gb-sheet, .gb-card")?.innerText.slice(0, 1500)' },
];

// Free flight: as the gull sees the town, on the pavement (first person) and at roof height (chase camera).
const freeHelp = `S.ground = (e, n, te, tn, cam) => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = w.groundAt(e, n); m.gull.spawn({ e, n, h: h + 0.05 }, yaw, 0.05); m.gull.setMode(0); S.run(20); g.setCamera(cam || 'first'); g.frozen = false; return { h: +h.toFixed(2), top: +w.highestNear(e, n, 1).h.toFixed(2), water: w.isWater(e, n), mode: m.gull.mode, gh: +m.gull.pos.h.toFixed(2) }; };
S.air = (e, n, dh, te, tn) => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); const h = Math.max(w.groundAt(e, n), w.waterLevel) + dh; m.gull.spawn({ e, n, h }, yaw, -0.25); m.gull.setMode(1); m.gull.airSpeed = 11; m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 }; m.gull.vel = { e: 11 * Math.sin(yaw), n: 11 * Math.cos(yaw), h: 0 }; g.setCamera('chase'); g.frozen = false; return { h: +h.toFixed(1) }; }; 'ok'`;
const freeStart = { eval: "S.g.startOperation('free', 'breeze'); S.g.begin('keys'); S.g.frozen = true; S.run(60); 1" };
const W8 = 16000;
runs.run3 = [
  { eval: h }, { eval: freeHelp }, freeStart,
  { eval: 'S.ground(-276, 438, -306, 452)', wait: W8, shot: 'r3_01_embankment_bandstand_ground' },
  { eval: 'S.air(-250, 400, 14, -306, 452)', wait: W8, shot: 'r3_02_embankment_bandstand_air' },
  { eval: 'S.ground(-352, 392, -300, 394)', wait: W8, shot: 'r3_03_boatfloat_ground' },
  { eval: 'S.air(-300, 340, 16, -330, 410)', wait: W8, shot: 'r3_04_boatfloat_air' },
  { eval: 'S.ground(-366, 404, -392, 432)', wait: W8, shot: 'r3_05_butterwalk_ground' },
  { eval: 'S.air(-340, 380, 14, -390, 430)', wait: W8, shot: 'r3_06_butterwalk_air' },
];
runs.run4 = [
  { eval: h }, { eval: freeHelp }, freeStart,
  { eval: 'S.ground(-312, 86, -305, 40)', wait: W8, shot: 'r4_01_bayards_cove_ground' },
  { eval: 'S.air(-270, 120, 14, -315, 50)', wait: W8, shot: 'r4_02_bayards_cove_air' },
  { eval: 'S.ground(20, 52, 70, 95)', wait: W8, shot: 'r4_03_kingswear_station_ground' },
  { eval: 'S.air(-60, 20, 16, 60, 100)', wait: W8, shot: 'r4_04_kingswear_station_air' },
  { eval: 'S.ground(-246, 966, -180, 1000)', wait: W8, shot: 'r4_05_higher_ferry_ground' },
  { eval: 'S.air(-300, 930, 18, -180, 1020)', wait: W8, shot: 'r4_06_higher_ferry_air' },
];

// Files 2 to 6: the opening as the player takes control, and an approach to the current objective.
const fileHelp = `S.open = (id) => { const g = S.g; g.startOperation(id); g.begin('keys'); g.frozen = true; S.run(30); g.setCamera('chase'); g.frozen = false; return id; };
S.approach = (back, up) => { const g = S.g; g.frozen = true; const m = g.mission; const t = m.currentTarget ? m.currentTarget() : null; if (!t) return 'no target'; const yaw = m.gull.yaw; const e = t.e - Math.sin(yaw) * back, n = t.n - Math.cos(yaw) * back; const hh = Math.max(m.world.groundAt(e, n), m.world.waterLevel, t.h) + up; const y2 = Math.atan2(t.e - e, t.n - n); m.gull.spawn({ e, n, h: hh }, y2, -0.3); m.gull.setMode(1); m.gull.airSpeed = 10; m.gull.flyDir = { e: Math.sin(y2), n: Math.cos(y2), h: 0 }; m.gull.vel = { e: 10 * Math.sin(y2), n: 10 * Math.cos(y2), h: 0 }; g.frozen = false; return [t.e, t.n, t.h, e, n, hh].map(x => Math.round(x)); }; 'ok'`;
runs.run5 = [
  { eval: h }, { eval: fileHelp },
  { eval: "S.open('m2')", wait: W8, shot: 'r5_01_m2_opening' },
  { eval: 'S.hud()' },
  { eval: `(() => { const g = S.g; const m = g.mission; g.frozen = true; const ro = m.roostPerch.pos; m.gull.spawn({ e: ro.e, n: ro.n, h: ro.h + 0.35 }, Math.PI / 2); S.run(10); m.signal(); m.setParade(300, -1); S.run(60); const lineE = m.marchers[1].pos.e; const hh = m.world.groundAt(lineE, 230) + 16; m.gull.spawn({ e: lineE + 4, n: 225, h: hh }, 0, -0.35); m.gull.setMode(1); m.gull.airSpeed = 11; m.gull.flyDir = { e: 0, n: 1, h: 0 }; m.gull.vel = { e: 0, n: 11, h: 0 }; S.run(90); g.frozen = false; return [lineE, m.allies.map(a => a.state)]; })()`, wait: W8, shot: 'r5_02_m2_wing_over_parade' },
  { eval: 'S.hud()' },
  { eval: "S.open('m3')", wait: W8, shot: 'r5_03_m3_opening' },
  { eval: 'S.hud()' },
  { eval: `(() => { const g = S.g; const m = g.mission; g.frozen = true; m.skipTutorial && m.skipTutorial(); const l = m.perches.find(p => p.id === 'wall').pos; m.gull.spawn({ e: l.e, n: l.n, h: l.h + 0.3 }, -Math.PI / 2, -0.2); S.run(30); g.frozen = false; return [l.e, l.n, l.h]; })()`, wait: W8, shot: 'r5_04_m3_low_tide_ledge' },
  { eval: 'S.hud()' },
];
runs.run6 = [
  { eval: h }, { eval: fileHelp },
  { eval: "S.open('m4')", wait: W8, shot: 'r6_01_m4_dusk_opening' },
  { eval: 'S.hud()' },
  { eval: "S.open('m5')", wait: W8, shot: 'r6_02_m5_opening' },
  { eval: 'S.hud()' },
  { eval: 'S.g.mission.skipTutorial && S.g.mission.skipTutorial(); S.approach(45, 14)', wait: W8, shot: 'r6_03_m5_approach' },
  { eval: 'S.hud()' },
  { eval: "S.open('m6')", wait: W8, shot: 'r6_04_m6_night_opening' },
  { eval: 'S.hud()' },
  { eval: 'S.g.mission.skipTutorial && S.g.mission.skipTutorial(); S.approach(45, 14)', wait: W8, shot: 'r6_05_m6_approach' },
  { eval: 'S.hud()' },
];

// The tutorial again, with real key presses for each lesson, then the landing and the first perch.
const facing = '(() => { const t = m.currentTarget(); const d = Math.atan2(t.e - m.gull.pos.e, t.n - m.gull.pos.n) - m.gull.yaw; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.1; })()';
runs.run1b = [
  { eval: h },
  { eval: "S.g.startOperation('m1'); 1", wait: 3000 },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})' },
  { click: 'button:has-text("Keyboard only")', wait: 3000 },
  { down: 'Space' },
  { eval: `S.until(${T("g.coach.lessonId() === 'steer'")}, 4)` },
  { eval: `S.until(${T('m.gull.pos.h > m.stationPerch.pos.h + 12')}, 6)` },
  { up: 'Space' },
  { down: 'ArrowRight' },
  { eval: `S.until(${T(facing)}, 4)` },
  { up: 'ArrowRight' },
  { eval: `S.until(${T("g.coach.lessonId() === 'flap'")}, 3)` },
  { eval: 'S.g.frozen=false; 1', wait: 12000, shot: 'r1b_01_prompt3_flap' },
  { eval: 'S.hud()' },
  { down: 'KeyW' },
  { eval: `S.until(${T("g.coach.lessonId() === 'land'")}, 6)` },
  { up: 'KeyW' },
  { eval: 'S.g.frozen=false; 1', wait: 12000, shot: 'r1b_02_prompt4_land' },
  { eval: 'S.hud()' },
  // Down onto the station roof (the gull placed just above it), and what the player is told there.
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; const p = m.stationPerch.pos; m.gull.spawn({ e: p.e, n: p.n, h: p.h + 0.35 }, Math.PI, -0.2); m.gull.setMode(0); m.gull.perch = m.stationPerch; S.run(240); S.g.frozen = false; return [m.gull.perch && m.gull.perch.id, m.objectiveState("perch")]; })()', wait: 14000, shot: 'r1b_03_station_roof' },
  { eval: 'S.hud()' },
];

// The higher preset (QUERY=?quality=high): File 1's people close to, and the same places as above.
const WH = 26000;
const near = (who, dist, cam, dh = 0) => `(() => { const g = S.g; const m = g.mission; g.frozen = true; const p = m.${who}.pos; const yaw = ${who === 'clerk' ? 'Math.PI' : '0.6'}; const e = p.e - Math.sin(yaw) * ${dist}, n = p.n - Math.cos(yaw) * ${dist}; const hh = m.world.groundAt(e, n); m.gull.spawn({ e, n, h: hh + 0.05 + ${dh} }, Math.atan2(p.e - e, p.n - n), 0.12); m.gull.setMode(0); g.setCamera('${cam}'); S.run(20); g.frozen = false; return [p.e, p.n, p.h, e, n, hh].map(x => +x.toFixed(1)); })()`;
runs.runH1 = [
  { eval: h },
  { eval: "S.g.startOperation('m1'); S.g.begin('keys'); S.g.frozen = true; S.g.mission.skipTutorial(); S.run(30); 1" },
  { eval: fly(-330, 250, 32, Math.PI, -0.2), wait: WH, shot: 'h1_01_south_to_cove-high' },
  { eval: near('clerk', 1.4, 'first'), wait: WH, shot: 'h1_02_clerk_face_first-high' },
  { eval: near('sentry', 2.5, 'chase'), wait: WH, shot: 'h1_03_sentry_close_chase-high' },
  { eval: 'S.hud()' },
  { eval: `(() => { const m = S.g.mission; S.g.frozen = true; const p = m.dispatch.pos; m.gull.spawn({ e: p.e + 0.9, n: p.n, h: p.h - 0.4 }, -Math.PI / 2, -0.3); m.gull.setMode(0); S.g.setCamera('chase'); S.run(20); S.g.frozen = false; return [p.e, p.n, p.h]; })()`, wait: WH, shot: 'h1_04_table_chase-high' },
];
runs.runH2 = [
  { eval: h }, { eval: freeHelp }, freeStart,
  { eval: 'S.air(-250, 400, 14, -306, 452)', wait: WH, shot: 'h2_01_embankment_air-high' },
  { eval: 'S.air(-300, 340, 16, -330, 410)', wait: WH, shot: 'h2_02_boatfloat_air-high' },
  { eval: 'S.ground(-312, 86, -305, 40)', wait: WH, shot: 'h2_03_bayards_cove_ground-high' },
  { eval: 'S.air(-40, 40, 12, 120, 140)', wait: WH, shot: 'h2_04_kingswear_station_air-high' },
  { eval: 'S.air(-150, 900, 14, -100, 1150)', wait: WH, shot: 'h2_05_higher_ferry_air-high' },
];
// Free flight on the pavement, with the first-person camera set well before the shot.
runs.run7 = [
  { eval: h }, { eval: freeHelp }, freeStart,
  { eval: "S.g.setCamera('first'); S.ground(-276, 438, -306, 452)", wait: 30000, shot: 'r7_01_embankment_bandstand_ground' },
  { eval: 'S.ground(-327, 412, -305, 450)', wait: W8, shot: 'r7_02_boatfloat_north_ground' },
  { eval: 'S.ground(60, 70, 130, 120)', wait: W8, shot: 'r7_03_kingswear_platform_ground' },
  { eval: 'S.ground(-225, 990, -150, 1040)', wait: W8, shot: 'r7_04_higher_ferry_slip_ground' },
];

for (const [k, v] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
