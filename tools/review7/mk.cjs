// Writes the step files for the seventh fresh-eyes review (agent critic7): node tools/review7/mk.cjs
// Then, one at a time (tools/review7/run.sh waits for the machine's browser to be free and makes the JPEGs):
//   tools/review7/run.sh http://127.0.0.1:4272/ a f …
// The page helper is tools/review7/helper.js (the fourth review's stranger, unchanged): it plays through the player's
// own keys, with the game held still and stepped at 60 Hz from the page. Pictures of places pose the gull (S.at,
// S.stand) or a free camera (S.cam), and say so in their step.
const fs = require('fs');
const path = require('path');
const T = (s) => JSON.stringify(s);
const helper = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const W = 9000;
const pieces = {};
const logAll = '({ objectives: S.g.mission.objectives.map((o) => o.id + ":" + o.state), log: S.g.messages.log.map((l) => [+l.t.toFixed(0), l.kind, (l.speaker || "") + " " + l.text.slice(0, 140)]) })';
const sky = 'S.g.pushSky ? S.g.pushSky() : 0';

// a. First impressions: the title, File 1's briefing, its gate, its first three minutes played as the helper's stranger.
pieces.a = [
  { early: 'a01_loading' },
  { eval: helper, wait: 5000, shot: 'a02_title' },
  { eval: 'document.body.innerText.slice(0, 2500)' },
  { eval: press('File 1'), wait: 5000, shot: 'a03_briefing_m1' },
  { eval: "(() => { const el = document.querySelector('.gb-briefing, [class*=brief]'); return el ? el.innerText.slice(0, 3000) : document.body.innerText.slice(0, 3000); })()" },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 8000, shot: 'a04_ready_m1' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: 'S.instrument(); S.g.frozen = true; S.run(30); S.hud()', wait: W, shot: 'a05_first_second' },
];
for (let s = 10; s <= 180; s += 10) {
  const step = { eval: 'S.play(10, 5).readings.slice(-1)' };
  if ([10, 30, 60, 90, 120, 180].includes(s)) Object.assign(step, { wait: W, shot: `a06_m1_${String(s).padStart(3, '0')}s` });
  pieces.a.push(step);
}
pieces.a.push({ eval: logAll }, { eval: 'S.log' });

// f. Free flight's first three minutes, as a stranger comes to it: the weather card, Breeze, the gate, then the helper
// with whatever marker free flight gives.
pieces.f = [
  { eval: helper, wait: 3000 },
  { eval: press('Free flight'), wait: 3000, shot: 'f01_weather' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('Breeze'), wait: 1000 },
  { eval: ready, wait: 8000, shot: 'f02_ready_free' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: 'S.instrument(); S.g.frozen = true; S.run(30); S.hud()', wait: W, shot: 'f03_first_second' },
];
for (let s = 10; s <= 180; s += 10) {
  const step = { eval: 'S.play(10, 5).readings.slice(-1)' };
  if ([20, 60, 120, 180].includes(s)) Object.assign(step, { wait: W, shot: `f04_free_${String(s).padStart(3, '0')}s` });
  pieces.f.push(step);
}
pieces.f.push({ eval: logAll }, { eval: 'S.log' });

// Free cameras (pictures of places only; the gull is not moved): `cam2` (the fifth review's: the woods are brought up to
// the new eye before the picture), `cg` an eye `dh` m over the ground at (e, n) looking at a point `tdh` m over the
// ground at (te, tn), `ca` absolute heights (m ODN).
const cams = `Object.assign(window.S, {
  cam2(p, t) { const g = S.g; g.frozen = true; g.view.freeCamera(p, t); const d = g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(g.view.camera, 99); return p.map(Math.round).join(); },
  gr(e, n) { return S.g.mission.world.groundAt(e, n); },
  cg(e, n, dh, te, tn, tdh) { return S.cam2([e, n, S.gr(e, n) + dh], [te, tn, S.gr(te, tn) + tdh]); },
  ca(p, t) { return S.cam2(p, t); },
}); 'ok'`;
const shots = (list) => list.map(([shot, ev]) => ({ eval: ev, wait: W, shot }));

// h5a, h5b. The owner's rows O-14 to O-66, one picture a stranger would take at each built place, on the higher preset,
// in free flight (Breeze), the movers stepped two minutes so the street is about.
const open5 = [{ eval: helper }, { eval: cams }, { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 }];
pieces.h5a = [
  ...open5,
  ...shots([
    ['o14_boat_float_from_bridge', 'S.cg(-284, 392, 1.8, -350, 396, 0)'],
    ['o14_boat_float_air', 'S.ca([-345, 368, 16], [-317, 400, 2])'],
    ['o15_o23_station_pontoon', 'S.ca([-225, 352, 6], [-262, 382, 2])'],
    ['o23_booking_office_road', 'S.cg(-297, 352, 1.8, -275, 374, 3)'],
    ['o16_southtown_from_river', 'S.ca([-190, -170, 3], [-290, -120, 6])'],
    ['o25_warfleet_in_hand', 'S.ca([90, -440, 30], [10, -515, 5])'],
    ['o17_lower_contour_road', 'S.cg(451, 288, 1.8, 547, 295, 2)'],
    ['o42_o53_o62_spittis_air', 'S.ca([380, 190, 45], [520, 300, 20])'],
    ['o52_chapel_lower_contour', 'S.cg(330, 195, 1.8, 345.8, 210.1, 4)'],
    ['o18_track_air', 'S.ca([110, 140, 30], [220, 250, 3])'],
    ['o19_kingswear_station_river', 'S.ca([-30, 120, 8], [60, 90, 4])'],
    ['o19_o55_station_forecourt', 'S.cg(28, 40, 1.8, 40, 58, 2)'],
    ['o45_platform_under_canopy', 'S.cg(95, 120, 1.0, 140, 145, 1.5)'],
    ['o41_o50_rdyc_river', 'S.ca([-70, -20, 4], [0, -6, 5])'],
    ['o24_higher_ferry_queue', 'S.ca([-200, 955, 12], [-245, 985, 2])'],
    ['o57_torpedo_boat', 'S.ca([-225, 405, 6], [-258, 430, 1])'],
    ['o57_chaser_kingswear', 'S.ca([0, 160, 10], [30.6, 170.9, 2])'],
    ['o59_permit_lower_ferry', 'S.cg(-288, 122, 1.8, -298, 104, 1.2)'],
    ['o60_noss_river', 'S.ca([-340, 1990, 14], [-235, 2055, 5])'],
    ['o49_sandquay_yard', 'S.ca([-150, 1080, 22], [-260, 1160, 2])'],
    ['o22_college_river', 'S.ca([-400, 950, 25], [-640, 1000, 35])'],
    ['o21_old_mill_creek', 'S.ca([-480, 1300, 60], [-700, 1450, 0])'],
  ]),
];
pieces.h5b = [
  ...open5,
  ...shots([
    ['o20_victoria_road_eye', 'S.cg(-560, 330, 1.8, -480, 345, 2)'],
    ['o48_above_town_eye', 'S.cg(-425, 180, 1.8, -430, 250, 1.5)'],
    ['o44_hillside_houses', 'S.ca([-250, 250, 40], [-450, 330, 30])'],
    ['o65_market_yard', 'S.cg(-476, 396, 1.8, -476, 425, 3)'],
    ['o66_george_dragon', 'S.cg(-405, 520, 1.8, -393.5, 536.8, 4)'],
    ['o29_o43_bandstand', 'S.cg(-296, 440, 1.6, -306, 452, 2)'],
    ['o34_gardens_beds', 'S.cg(-325, 465, 1.8, -300, 505, 0)'],
    ['o58_festival_banner', 'S.cg(-300, 430, 1.8, -312, 530, 5)'],
    ['o55_o56_foss_street_bills', 'S.cg(-446, 432, 1.8, -440, 408, 1.5)'],
    ['o27_o47_saviours_tower', 'S.ca([-375, 365, 30], [-397, 346, 28])'],
    ['o27_trots_ensigns', 'S.ca([-190, 520, 10], [-120, 760, 2])'],
    ['o54_battery_park', 'S.ca([-240, 760, 30], [-292, 812, 2])'],
    ['o54_battery_hill', 'S.ca([-1130, -290, 40], [-1215, -350, 100])'],
    ['o37_coronation_park_road', 'S.cg(-280, 780, 1.8, -330, 860, 1)'],
    ['o51_embankment_cars', 'S.cg(-345, 334, 1.8, -345, 290, 1)'],
    ['o31_cruiser_from_castle', 'S.ca([545, -690, 25], [930, -1000, 10])'],
    ['o36_tank_near', "(() => { const t = S.drv('garrison').tank.pose; const b = 0.7; return S.ca([t.e + Math.sin(t.heading + b) * 9, t.n + Math.cos(t.heading + b) * 9, t.h + 3.5], [t.e, t.n, t.h + 2]); })()"],
    ['o39_patrol_near', "(() => { const L = S.drv('people').folk.filter((f) => /patrol/.test(f.kind || f.nature || f.key || '') && f.mover.active); const f = L[0]; if (!f) return 'none'; const p = f.mover.pose; return S.ca([p.e + 5, p.n + 5, p.h + 1.7], [p.e, p.n, p.h + 1.2]); })()"],
  ]),
];
pieces.h5b.splice(5, 0, { eval: "(() => { const f = S.drv('people').folk; const k = {}; for (const x of f.slice(0, 2000)) { const s = x.kind || x.nature || '?'; k[s] = (k[s] || 0) + 1; } return k; })()" });

// h7. File 7 at a gull's eye: its start, the cruiser, the punt, the decode sheet stage by stage, the lane, the ladder.
pieces.h7 = [
  { eval: helper },
  { eval: cams },
  { eval: "S.g.toTitle(); S.g.showBriefing('m7'); 1", wait: 4000, shot: 'h7_01_briefing' },
  { eval: "(() => { const el = document.querySelector('[class*=brief]'); return el ? el.innerText.slice(0, 3000) : document.body.innerText.slice(0, 3000); })()" },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 6000, shot: 'h7_02_ready' },
  { eval: press('Keyboard only'), wait: 1500 },
  { eval: 'S.instrument(); S.g.frozen = true; S.run(600); S.hud()', wait: W, shot: 'h7_03_start_10s' },
  { eval: '(() => { const m = S.g.mission; const d = m.props.find((p) => p.id === "dorothy").pos; const s = m.stem(); return S.ca([d.e, d.n, d.h + 3], [s.e, s.n, s.h + 8]); })()', wait: W, shot: 'h7_04_cruiser_from_dorothy' },
  { eval: '(() => { const m = S.g.mission; const p = m.puntDrop.pos; const s = m.stem(); const de = p.e - s.e, dn = p.n - s.n, l = Math.hypot(de, dn); return S.ca([p.e + de / l * 14, p.n + dn / l * 14, p.h + 2.5], [p.e, p.n, p.h + 0.5]); })()', wait: W, shot: 'h7_05_punt_baklanov' },
  { eval: '(() => { const m = S.g.mission; S.g.view.followGull && S.g.view.followGull(); m.interact(); S.run(10); const p = m.puntDrop.pos; m.gull.spawn({ e: p.e, n: p.n, h: p.h + 0.3 }, m.gull.yaw, 0); m.gull.setMode(0); S.g.setCamera("chase"); S.run(30); m.interact(); S.run(10); return { beak: m.beak && m.beak.id, met: m.met, decode: !!S.g.state.decode }; })()', wait: 4000, shot: 'h7_06_decode_note' },
  { eval: 'document.querySelector(".gb-decode") ? document.querySelector(".gb-decode").innerText.slice(0, 2500) : "no sheet"' },
  { eval: "(() => { const b = document.querySelector('[data-decode-work]'); if (b) b.click(); return !!b; })()", wait: 3000, shot: 'h7_07_decode_wheel' },
  { eval: 'document.querySelector(".gb-decode").innerText.slice(0, 2500)' },
  { eval: '(() => { const m = S.g.mission; S.g.decode({ turnTo: m.decoder.key }); return m.decoder.key; })()', wait: 3000, shot: 'h7_08_decode_crib' },
  { eval: "(() => { S.g.decode({ set: true }); return 1; })()", wait: 2500 },
  { eval: "(() => { const b = document.querySelector('[data-decode-work]'); if (b) b.click(); return !!b; })()", wait: 3000, shot: 'h7_09_decode_mime' },
  { eval: 'document.querySelector(".gb-decode").innerText.slice(0, 2500)' },
  { eval: '(() => { for (let i = 0; i < 30 && S.g.state.decode && S.g.state.decode.stage !== "done"; i++) S.g.decode({ ask: true }); return S.g.state.decode && S.g.state.decode.stage; })()', wait: 3000, shot: 'h7_10_decode_done' },
  { eval: 'document.querySelector(".gb-decode").innerText.slice(0, 2500)' },
  { eval: '(() => { S.g.closeDecode(); S.run(600); return S.hud(); })()', wait: W, shot: 'h7_11_after_read_chase' },
  { eval: '(() => { const m = S.g.mission; const g = m.gate(); const s = m.stem(); return S.ca([g.e, g.n, g.h + 1], [s.e, s.n, s.h + 4]); })()', wait: W, shot: 'h7_12_from_the_gate' },
  { eval: '(() => { const m = S.g.mission; const a = m.at(-15.5, -62, 3); const b = m.at(-15.5, -10, 3); return S.ca([a.e, a.n, a.h], [b.e, b.n, b.h]); })()', wait: W, shot: 'h7_13_the_lane' },
  { eval: '(() => { const m = S.g.mission; const a = m.at(-16, -16, 3); const v = m.ventTop(); return S.ca([a.e, a.n, a.h], [v.e, v.n, v.h]); })()', wait: W, shot: 'h7_14_ladder_to_vent' },
  { eval: '(() => { const m = S.g.mission; const v = m.ventTop(); const a = m.at(-6, 6, 16); return S.ca([a.e, a.n, a.h], [v.e, v.n, v.h]); })()', wait: W, shot: 'h7_15_vent_from_above' },
  { eval: logAll },
];

// hk. Kingswear's station and platform roads, retaken after main's fa154cc (the platform roads on ash), as h5a.
pieces.hk = [
  ...open5,
  ...shots([
    ['o18_track_air', 'S.ca([110, 140, 30], [220, 250, 3])'],
    ['o19_kingswear_station_river', 'S.ca([-30, 120, 8], [60, 90, 4])'],
    ['o19_o55_station_forecourt', 'S.cg(28, 40, 1.8, 40, 58, 2)'],
    ['o45_platform_under_canopy', 'S.cg(95, 120, 1.0, 140, 145, 1.5)'],
    ['o42_o53_o62_spittis_air', 'S.ca([400, 150, 110], [560, 300, 45])'],
  ]),
];

// hr. Retakes of h5a views whose eye was under the hill or against a wall (said in the review).
pieces.hr = [
  ...open5,
  ...shots([
    ['o22_college_river', 'S.ca([-381, 903, 59], [-700, 1030, 30])'],
    ['o59_permit_lower_ferry', 'S.ca([-262, 92, 9], [-300, 106, 1])'],
    ['o24_higher_ferry_queue', 'S.ca([-205, 1005, 12], [-250, 975, 2])'],
    ['o15_o23_station_pontoon', 'S.ca([-215, 330, 12], [-255, 385, 2])'],
  ]),
];

// hw. The sixth review's open findings retaken under their old names (W-7: the people's faces; W-15: the ground).
const face = `Object.assign(window.S, { face(name, d) { const m = S.g.mission; const x = m.guards.find((g) => g.name.includes(name)) || (m.npcs || []).find((g) => (g.id || '').includes(name.toLowerCase())); if (!x) return 'nobody ' + name; const s = S.start || m.gull.pos; const b = Math.atan2(s.e - x.pos.e, s.n - x.pos.n); const eye = [x.pos.e + Math.sin(b) * d, x.pos.n + Math.cos(b) * d, x.pos.h + 1.7]; S.cam2(eye, [x.pos.e, x.pos.n, x.pos.h + 1.2]); return { who: x.name || x.id, at: [x.pos.e, x.pos.n, x.pos.h].map((v) => +v.toFixed(1)) }; } }); 'ok'`;
const parkP = (t) => `(() => { const g = S.g; g.frozen = true; const m = g.mission; const p = { ...m.gull.pos }; while (m.elapsed < ${t} && m.running) { S.run(60); if (Math.hypot(m.gull.pos.e - p.e, m.gull.pos.n - p.n) > 3) { m.gull.spawn(p, m.gull.yaw, 0); m.gull.setMode(0); } } return +m.elapsed.toFixed(0); })()`;
const near = `Object.assign(window.S, { near(drv, e, n, d, up) { const L = (S.drv(drv).movers || []).filter((x) => x.active !== false); let best, bd = 1e9; for (const x of L) { const k = Math.hypot(x.pose.e - e, x.pose.n - n); if (k < bd) { bd = k; best = x; } } if (!best) return 'none'; const p = best.pose; const b = Math.atan2(e - p.e, n - p.n); S.cam2([p.e + Math.sin(b) * d, p.n + Math.cos(b) * d, p.h + up], [p.e, p.n, p.h + 1]); return { id: best.id, kind: best.kind, at: [p.e, p.n, p.h].map((v) => +v.toFixed(1)) }; } }); 'ok'`;
pieces.hw = [
  { eval: helper },
  { eval: cams },
  { eval: face },
  { eval: near },
  { eval: "S.open('m2'); S.start = { ...S.g.mission.gull.pos }; S.g.mission.elapsed" },
  { eval: parkP(5) },
  { eval: "S.face('Voronova', 6)", wait: W, shot: 'p2_m2_voronova_face' },
  { eval: "S.face('Kulik', 6)", wait: W, shot: 'p2_m2_kulik_face' },
  { eval: "S.open('m1'); S.start = { ...S.g.mission.gull.pos }; S.g.mission.elapsed" },
  { eval: parkP(20) },
  { eval: "S.face('Borovsky', 6)", wait: W, shot: 'p2_m1_borovsky_face' },
  { eval: "S.open('free', 'breeze'); S.run(600); 1" },
  { eval: "S.near('people', -290, 330, 5, 1.6)", wait: W, shot: 'c_people_embankment_5m' },
  { eval: 'S.stand(-245, 1004, -262, 1012)', wait: W, shot: 'u05_sandquay_yard_eye' },
  { eval: 'S.at(110, 150, 6, 40, 80)', wait: W, shot: 'k04_along_platform' },
];

// d5. A few of the owner's places on the default (performance) preset, where the two presets differ most.
pieces.d5 = [
  ...open5,
  ...shots([
    ['d_o14_boat_float_from_bridge', 'S.cg(-284, 392, 1.8, -350, 396, 0)'],
    ['d_o22_college_river', 'S.ca([-400, 950, 25], [-640, 1000, 35])'],
    ['d_o19_kingswear_station_river', 'S.ca([-30, 120, 8], [60, 90, 4])'],
    ['d_o20_victoria_road_eye', 'S.cg(-560, 330, 1.8, -480, 345, 2)'],
    ['d_o65_market_yard', 'S.cg(-476, 396, 1.8, -476, 425, 3)'],
  ]),
];

for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
console.log(Object.keys(pieces).join(' '));
