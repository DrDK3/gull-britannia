// Writes the step files for the eighth fresh-eyes review (agent critic8): node tools/review8/mk.cjs
// Then, one at a time (tools/review8/run.sh waits for the machine's browser to be free and makes the JPEGs):
//   tools/review8/run.sh http://127.0.0.1:4295/ a f …
// The page helper is tools/review8/helper.js (the fourth review's stranger, unchanged since the seventh). It plays
// through the player's own keys, with the game held still and stepped at 60 Hz from the page. Pictures of places pose
// a free camera (S.ca, S.cg, S.street) or stand the gull (S.stand), and say so in their step.
// A piece named h… runs on the balanced preset (?quality=high); w… at 1280×720 on the default; the rest on the default
// (performance) preset at 960×540. Pictures that retake the seventh review's keep its names.
const fs = require('fs');
const path = require('path');
const T = (s) => JSON.stringify(s);
const helper = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const W = 9000;
const pieces = {};
const logAll = '({ objectives: S.g.mission.objectives.map((o) => o.id + ":" + o.state), log: S.g.messages.log.map((l) => [+l.t.toFixed(0), l.kind, (l.speaker || "") + " " + l.text.slice(0, 160)]) })';
const text = (n) => `document.body.innerText.slice(0, ${n})`;

// Free cameras: `cam2` brings the woods up to the new eye; `cg` an eye dh m over the ground at (e, n) looking at a
// point tdh m over the ground at (te, tn); `ca` absolute heights. `street` is `cg` from the nearest open ground (no
// building over the cell) within r m of (e, n), so a street eye picked from the map is not inside a wall.
const cams = `Object.assign(window.S, {
  cam2(p, t) { const g = S.g; g.frozen = true; g.view.freeCamera(p, t); const d = g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(g.view.camera, 99); return p.map((x) => Math.round(x * 10) / 10).join(); },
  gr(e, n) { return S.g.mission.world.groundAt(e, n); },
  cg(e, n, dh, te, tn, tdh) { return S.cam2([e, n, S.gr(e, n) + dh], [te, tn, S.gr(te, tn) + tdh]); },
  ca(p, t) { return S.cam2(p, t); },
  open2(e, n, r) {
    const w = S.g.mission.world;
    let best = [e, n], bd = 1e9;
    for (let de = -r; de <= r; de += 0.5) for (let dn = -r; dn <= r; dn += 0.5) {
      const x = e + de, y = n + dn, d = Math.hypot(de, dn);
      if (d >= bd) continue;
      const g = w.groundAt(x, y);
      let ok = g > w.waterLevel + 0.2;
      for (const [a, b] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (w.cellTop(x + a, y + b) - w.groundAt(x + a, y + b) > 0.35) ok = false;
      if (ok) { bd = d; best = [x, y]; }
    }
    return best;
  },
  street(e, n, r, dh, te, tn, tdh) { const [x, y] = S.open2(e, n, r); return S.cg(x, y, dh, te, tn, tdh) + ' from ' + [x, y].join(); },
}); 'ok'`;

// a. First impressions: the title, File 1's briefing, its gate, its first three minutes played as the helper's stranger.
pieces.a = [
  { early: 'a01_loading' },
  { eval: helper, wait: 5000, shot: 'a02_title' },
  { eval: text(3000) },
  { eval: press('File 1'), wait: 5000, shot: 'a03_briefing_m1' },
  { eval: "(() => { const el = document.querySelector('.gb-briefing, [class*=brief]'); return el ? el.innerText.slice(0, 3000) : document.body.innerText.slice(0, 3000); })()" },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 8000, shot: 'a04_ready_m1' },
  { eval: text(1500) },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: 'S.instrument(); S.g.frozen = true; S.run(30); S.hud()', wait: W, shot: 'a05_first_second' },
];
for (let s = 10; s <= 180; s += 10) {
  const step = { eval: 'S.play(10, 5).readings.slice(-1)' };
  if ([10, 30, 60, 90, 120, 180].includes(s)) Object.assign(step, { wait: W, shot: `a06_m1_${String(s).padStart(3, '0')}s` });
  pieces.a.push(step);
}
pieces.a.push({ eval: logAll }, { eval: 'S.log' });

// f. Free flight's first three minutes as a stranger comes to it.
pieces.f = [
  { eval: helper, wait: 3000 },
  { eval: press('Free flight'), wait: 3000, shot: 'f01_weather' },
  { eval: text(1500) },
  { eval: press('Breeze'), wait: 1000 },
  { eval: ready, wait: 8000, shot: 'f02_ready_free' },
  { eval: text(1500) },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: 'S.instrument(); S.g.frozen = true; S.run(30); S.hud()', wait: W, shot: 'f03_first_second' },
];
for (let s = 10; s <= 180; s += 10) {
  const step = { eval: 'S.play(10, 5).readings.slice(-1)' };
  if ([20, 60, 120, 180].includes(s)) Object.assign(step, { wait: W, shot: `f04_free_${String(s).padStart(3, '0')}s` });
  pieces.f.push(step);
}
pieces.f.push({ eval: logAll }, { eval: 'S.log' });

// hg. Going home: five addresses a townsperson looks for first, from the road at 1.8 m and from a perch (balanced).
pieces.hg = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 },
  // 1. A street: Foss Street.
  { eval: 'S.street(-446, 432, 4, 1.8, -440, 408, 1.5)', wait: W, shot: 'g1_foss_street_road' },
  { eval: 'S.ca([-425, 445, 16], [-445, 410, 4])', wait: W, shot: 'g1_foss_street_perch' },
  // 2. A pub: the Floating Bridge Inn.
  { eval: 'S.street(-256, 958, 6, 1.8, -269, 957, 3)', wait: W, shot: 'g2_floating_bridge_road' },
  { eval: 'S.ca([-240, 972, 14], [-269, 957, 4])', wait: W, shot: 'g2_floating_bridge_perch' },
  // 3. A church: St Saviour's.
  { eval: 'S.street(-372, 352, 8, 1.8, -396, 346, 8)', wait: W, shot: 'g3_saviours_road' },
  { eval: 'S.ca([-360, 330, 22], [-396, 346, 14])', wait: W, shot: 'g3_saviours_perch' },
  // 4. The station: the booking office on the South Embankment (the seventh review's view of it, from the road).
  { eval: 'S.cg(-297, 352, 1.8, -275, 374, 3)', wait: W, shot: 'o23_booking_office_road' },
  { eval: 'S.ca([-255, 352, 12], [-277, 372, 5])', wait: W, shot: 'g4_station_perch' },
  // 5. The ferry: the Lower Ferry's Dartmouth slip.
  { eval: 'S.street(-296, 122, 6, 1.8, -296, 100, 1)', wait: W, shot: 'g5_lower_ferry_road' },
  { eval: 'S.ca([-262, 92, 9], [-300, 106, 1])', wait: W, shot: 'o59_permit_lower_ferry' },
  // The Dolphin from Market Street (O-69's headquarters).
  { eval: 'S.street(-483, 441, 4, 1.8, -473, 444, 3.5)', wait: W, shot: 'o69_dolphin_road' },
];

// ho. The owner's rows of 16 December and the seventh review's findings, retaken (balanced). Old names kept.
pieces.ho = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 },
  { eval: 'S.ca([-205, 1005, 12], [-250, 975, 2])', wait: W, shot: 'o24_higher_ferry_queue' },
  { eval: 'S.cg(-405, 520, 1.8, -393.5, 536.8, 4)', wait: W, shot: 'o66_george_dragon' },
  { eval: 'S.cg(-345, 334, 1.8, -345, 290, 1)', wait: W, shot: 'o51_embankment_cars' },
  { eval: "(() => { const t = S.drv('garrison').tank.pose; const b = 0.7; return S.ca([t.e + Math.sin(t.heading + b) * 9, t.n + Math.cos(t.heading + b) * 9, t.h + 3.5], [t.e, t.n, t.h + 2]); })()", wait: W, shot: 'o36_tank_near' },
  { eval: 'S.ca([-381, 903, 59], [-700, 1030, 30])', wait: W, shot: 'o22_college_river' },
  { eval: 'S.street(-560, 862, 6, 1.8, -578, 862, 2)', wait: W, shot: 'o72_college_gate' },
  { eval: 'S.ca([-545, 880, 14], [-580, 860, 2])', wait: W, shot: 'o72_college_gate_air' },
  { eval: 'S.cg(-560, 330, 1.8, -480, 345, 2)', wait: W, shot: 'o20_victoria_road_eye' },
  { eval: 'S.cg(-280, 780, 1.8, -330, 860, 1)', wait: W, shot: 'o37_coronation_park_road' },
  { eval: 'S.ca([-240, 760, 30], [-292, 812, 2])', wait: W, shot: 'o54_battery_park' },
  { eval: 'S.street(225, 186, 8, 1.8, 250, 200, 1)', wait: W, shot: 'o73_brixham_junction' },
  { eval: 'S.street(140, 130, 8, 1.8, 120, 110, 1)', wait: W, shot: 'o73_fore_street_kingswear' },
  { eval: 'S.cg(-425, 180, 1.8, -430, 250, 1.5)', wait: W, shot: 'o48_above_town_eye' },
  { eval: 'S.ca([-270, -285, 8], [-290, -305, 2])', wait: W, shot: 'o70_above_town_path' },
  { eval: 'S.cg(451, 288, 1.8, 547, 295, 2)', wait: W, shot: 'o17_lower_contour_road' },
  { eval: 'S.cg(330, 195, 1.8, 345.8, 210.1, 4)', wait: W, shot: 'o52_chapel_lower_contour' },
  { eval: 'S.ca([-255, 205, 10], [-290, 225, 4])', wait: W, shot: 'x9_south_embankment' },
  { eval: "(() => { const L = (S.drv('people').movers || []).filter((x) => x.active !== false); let best, bd = 1e9; for (const x of L) { const k = Math.hypot(x.pose.e + 290, x.pose.n - 330); if (k < bd) { bd = k; best = x; } } const p = best.pose; const b = Math.atan2(-290 - p.e, 330 - p.n); return S.cam2([p.e + Math.sin(b) * 5, p.n + Math.cos(b) * 5, p.h + 1.6], [p.e, p.n, p.h + 1]); })()", wait: W, shot: 'c_people_embankment_5m' },
];

// hs. Scrumpy close to, and the start of File 1 from the chase camera (balanced); File 3's low water at the pontoon.
pieces.hs = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('m1'); S.run(120); S.g.setCamera('chase'); S.run(2); 1", wait: W, shot: 'o76_scrumpy_chase' },
  { eval: "(() => { const p = S.g.mission.gull.pos; const y = S.g.mission.gull.yaw; return S.cam2([p.e + Math.sin(y + 0.9) * 1.6, p.n + Math.cos(y + 0.9) * 1.6, p.h + 0.7], [p.e, p.n, p.h + 0.25]); })()", wait: W, shot: 'o76_scrumpy_close' },
  { eval: "(() => { const g = S.g; const m = g.mission; S.at(m.gull.pos.e + 20, m.gull.pos.n + 20, m.gull.pos.h + 12, m.gull.pos.e - 40, m.gull.pos.n - 40, -0.1); g.setCamera('chase'); S.run(20); const p = m.gull.pos; const y = m.gull.yaw; return S.cam2([p.e - Math.sin(y - 1.2) * 2.2, p.n - Math.cos(y - 1.2) * 2.2, p.h + 0.5], [p.e, p.n, p.h]); })()", wait: W, shot: 'o76_scrumpy_flying_close' },
  { eval: "S.open('m3'); S.run(60); S.g.mission.world.waterLevel", wait: 2000 },
  { eval: 'S.ca([-215, 330, 12], [-255, 385, 2])', wait: W, shot: 'x17_pontoon_m3_low' },
];

// h8. File 8, "Casemate Closed" (balanced): the find in free flight, the briefing, the gate, and its rooms from the
// chase camera, the gull stood where the file sends it (posed, said in each step).
const at = (u, i, up) => `S.g.mission.at([${u}, ${i}]${up !== undefined ? ', ' + up : ''})`;
const stand = (u, i, tu, ti) => `(() => { const a = ${at(u, i)}; const b = ${at(tu, ti)}; const r = S.stand(a.e, a.n, b.e, b.n); S.g.setCamera('chase'); S.run(30); return [r, S.hud().prompt, S.hud().objective]; })()`;
pieces.h8 = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('free', 'breeze'); S.run(600); 1", wait: 3000 },
  { eval: 'S.ca([620, -760, 14], [540, -690, 18])', wait: W, shot: 'h8_00_battery_from_sea' },
  { eval: "(() => { const m = S.g.mission; const p = m.perches.find((q) => q.id === 'passages:casemate-2'); const r = S.stand(p.pos.e, p.pos.n, p.pos.e + 5, p.pos.n - 5); S.run(60); return [r, m.passagesFound, S.hud()]; })()", wait: W, shot: 'h8_01_found_offer' },
  { eval: 'S.g.toTitle(); 1', wait: 3000 },
  { eval: "localStorage.getItem('gull-britannia.progress')" },
  { eval: text(3000), wait: 1000, shot: 'h8_02_cabinet_found' },
  { eval: "S.g.showBriefing('m8'); 1", wait: 4000, shot: 'h8_03_briefing' },
  { eval: "(() => { const el = document.querySelector('[class*=brief]'); return el ? el.innerText.slice(0, 3500) : document.body.innerText.slice(0, 3500); })()" },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 6000, shot: 'h8_04_ready' },
  { eval: text(1500) },
  { eval: press('Keyboard only'), wait: 1500 },
  { eval: 'S.instrument(); S.g.frozen = true; S.run(300); S.hud()', wait: W, shot: 'h8_05_start_chase' },
  { eval: stand(5.6, 7.35, 5.3, 1.85), wait: W, shot: 'h8_06_doorway_archivist' },
  { eval: stand(3.75, 3.0, 2.4, 3.0), wait: 1000 },
  { eval: '(() => { const m = S.g.mission; m.interact(); S.run(120); return [S.hud().prompt, S.hud().radio, S.hud().objective]; })()', wait: W, shot: 'h8_07_gun_out_of_true' },
  { eval: stand(5.3, 3.5, 5.3, 2.75), wait: W, shot: 'h8_08_at_the_table' },
  { eval: '(() => { const m = S.g.mission; m.interact(); S.run(30); return [m.beak && m.beak.id, S.hud().prompt]; })()', wait: 1000 },
  { eval: stand(11, 7.45, 13.7, 7.45), wait: W, shot: 'h8_09_passage_to_stair' },
  { eval: stand(13.7, 6.4, 13.7, 1.55), wait: W, shot: 'h8_10_stair_foot' },
  { eval: "(() => { const m = S.g.mission; const a = m.at([13.7, 1.0], 3); const b = m.at([3.0, 10.6]); S.stand(a.e, a.n, b.e, b.n); S.g.setCamera('chase'); S.run(30); return S.hud(); })()", wait: W, shot: 'h8_11_roof_kulik_osipov' },
  { eval: "(() => { const m = S.g.mission; const d = (m.props || []).find((p) => /dorothy/.test(p.id)); if (!d) return 'no dorothy'; return S.ca([d.pos.e + 10, d.pos.n + 8, d.pos.h + 5], [d.pos.e, d.pos.n, d.pos.h + 1]); })()", wait: W, shot: 'h8_12_dorothy_pot' },
  { eval: logAll },
  { eval: 'S.log' },
];

// w. The way in at 1280×720 (default preset): the title, the controls, the settings, the medal case.
pieces.w = [
  { eval: helper, wait: 3000, shot: 'w01_title_1280' },
  { eval: "[...document.querySelectorAll('button,a,[role=button]')].map((b) => b.textContent.trim().slice(0, 40)).filter(Boolean)" },
  { eval: press('Controls'), wait: 2000, shot: 'w02_controls_1280' },
  { eval: text(3000) },
  { press: 'Escape', wait: 1000 },
  { eval: press('Settings'), wait: 2000, shot: 'w03_settings_1280' },
  { eval: text(4000) },
  { press: 'Escape', wait: 1000 },
  { eval: "localStorage.setItem('gull-britannia.progress', JSON.stringify({ done: [], best: {}, found: ['m8'] })); location.reload(); 1", wait: 60000 },
  { eval: "new Promise((r) => { const i = setInterval(() => { if (window.__gull && window.__gull.game && document.querySelector('button')) { clearInterval(i); r(1); } }, 500); })", wait: 5000, shot: 'w04_title_found_1280' },
  { eval: text(3000) },
];
// v. The same title with a found file at 960×540, and its keyboard order (Tab from the top).
pieces.v = [
  { eval: "localStorage.setItem('gull-britannia.progress', JSON.stringify({ done: [], best: {}, found: ['m8'] })); location.reload(); 1", wait: 60000 },
  { eval: "new Promise((r) => { const i = setInterval(() => { if (window.__gull && window.__gull.game && document.querySelector('button')) { clearInterval(i); r(1); } }, 500); })", wait: 5000, shot: 'v01_title_found_960' },
  { press: 'Tab' }, { press: 'Tab', wait: 800, shot: 'v02_first_tab_960' },
  { eval: 'document.activeElement && document.activeElement.textContent.trim().slice(0, 60)' },
];

// p. The performance preset where it differs: Scrumpy, the College's gate, the Floating Bridge.
pieces.p = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('m1'); S.run(120); S.g.setCamera('chase'); S.run(2); 1", wait: W, shot: 'p_o76_scrumpy_chase' },
  { eval: "(() => { const p = S.g.mission.gull.pos; const y = S.g.mission.gull.yaw; return S.cam2([p.e + Math.sin(y + 0.9) * 1.6, p.n + Math.cos(y + 0.9) * 1.6, p.h + 0.7], [p.e, p.n, p.h + 0.25]); })()", wait: W, shot: 'p_o76_scrumpy_close' },
  { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 },
  { eval: 'S.street(-560, 862, 6, 1.8, -578, 862, 2)', wait: W, shot: 'p_o72_college_gate' },
  { eval: 'S.ca([-240, 972, 14], [-269, 957, 4])', wait: W, shot: 'p_g2_floating_bridge_perch' },
];

// hx. Retakes and near views (balanced): the Lower Ferry's slip from the road, a garrison lorry and the town's cars at
// the kerb close to (O-68, agent coachwork's work as merged and not yet verified).
pieces.hx = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 },
  { eval: 'S.street(-310, 112, 8, 1.8, -292, 100, 0.5)', wait: W, shot: 'g5_lower_ferry_road' },
  { eval: 'S.street(-278, 161, 4, 1.8, -284.5, 168, 1.4)', wait: W, shot: 'o68_lorry_near' },
  { eval: 'S.street(-276, 176, 4, 1.6, -286, 186, 0.6)', wait: W, shot: 'o68_kerb_cars_near' },
  { eval: "(() => { const L = (S.drv('road').movers || []).filter((x) => x.active !== false && x.kind === 'car'); let best, bd = 1e9; for (const x of L) { const k = Math.hypot(x.pose.e + 300, x.pose.n - 300); if (k < bd) { bd = k; best = x; } } if (!best) return 'none'; const p = best.pose; return [best.id, S.cam2([p.e + Math.sin(p.heading + 1.1) * 4.5, p.n + Math.cos(p.heading + 1.1) * 4.5, p.h + 1.6], [p.e, p.n, p.h + 0.7])]; })()", wait: W, shot: 'o68_moving_car_near' },
  { eval: "(() => { const L = (S.drv('road').movers || []).filter((x) => x.active !== false && x.kind === 'bus'); const best = L[0]; if (!best) return 'none'; const p = best.pose; return [best.id, S.cam2([p.e + Math.sin(p.heading + 0.9) * 8, p.n + Math.cos(p.heading + 0.9) * 8, p.h + 2], [p.e, p.n, p.h + 1.5])]; })()", wait: W, shot: 'o68_bus_near' },
];

// hy. The College's gate again (the first two cameras ended on the bank and under the ground), and the parade ground.
pieces.hy = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 },
  { eval: 'S.cg(-556, 848, 1.8, -576, 862, 1.5)', wait: W, shot: 'o72_college_gate' },
  { eval: 'S.cg(-548, 852, 12, -578, 864, 1)', wait: W, shot: 'o72_college_gate_air' },
  { eval: 'S.cg(-555, 925, 25, -615, 973, 2)', wait: W, shot: 'o72_parade_ground_air' },
];

for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
console.log(Object.keys(pieces).join(' '));
