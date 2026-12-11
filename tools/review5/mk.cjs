// Writes the step files for the fifth fresh-eyes review (agent critic5): node tools/review5/mk.cjs
// Then, one at a time (tools/review5/run.sh waits for the machine's browser to be free and makes the JPEGs):
//   tools/review5/run.sh http://127.0.0.1:4255/ a b …
// The page helper is tools/review5/helper.js (the fourth review's stranger, unchanged), with tools/look3/helper.js's
// S.sky() loaded after it where a frozen script needs the sky pushed.
// a: first impressions, File 1 from the title through its first two minutes as a stranger with held keys.
const fs = require('fs');
const path = require('path');
const T = (s) => JSON.stringify(s);
const helper = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');
const look3 = fs.readFileSync(path.join(__dirname, '..', 'look3', 'helper.js'), 'utf8');
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const W = 9000;
const pieces = {};

// a. The title, File 1's briefing, its gate, then two minutes as a stranger.
pieces.a = [
  { early: 'a01_loading' },
  { eval: helper, wait: 5000, shot: 'a02_title' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('File 1'), wait: 5000, shot: 'a03_briefing_m1' },
  { eval: "(() => { const el = document.querySelector('.gb-briefing, [class*=brief]'); return el ? el.innerText.slice(0, 3000) : document.body.innerText.slice(0, 3000); })()" },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 8000, shot: 'a04_ready_m1' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: 'S.g.frozen = true; S.run(30); S.hud()', wait: W, shot: 'a05_first_second' },
];
for (let s = 10; s <= 120; s += 10) {
  const step = { eval: 'S.play(10, 5)' };
  if (s === 20 || s === 40 || s === 60 || s === 90 || s === 120) Object.assign(step, { wait: W, shot: `a06_m1_${String(s).padStart(3, '0')}s` });
  pieces.a.push(step);
}
pieces.a.push({ eval: '({ objectives: S.g.mission.objectives.map((o) => o.id + ":" + o.state), log: S.g.messages.log.map((l) => [+l.t.toFixed(0), l.kind, (l.speaker || "") + " " + l.text.slice(0, 110)]) })' });


// e. The ends. File 1 lost through the campaign suite's own hook (`lose`), then each file ended for the picture through the campaign suite's own hooks (tests/e2e/campaign.e2e.cjs `win`):
// the intercept, the debrief, File 6's Afterwards and the review, each read and photographed; then the next briefing.
const card = "(() => { const c = document.querySelector('.gb-overlay [role=\"dialog\"]'); return c ? c.innerText.slice(0, 3000) : 'no card: ' + S.g.state.screen; })()";
const win = (file) => `(() => { const g = S.g; g.frozen = true; const m = g.mission; m.skipTutorial?.(); m.delivered = true; if (${file} === 1) m.lunchDone = true; if (${file} === 3) m.homeEarly = true; if (${file} === 6) { m.warrantAt = 1; m.givenAt = 2; m.keyAt = 3; m.chainAt = 4; m.atCastle = true; m.ringAt = m.elapsed; } if (${file} !== 1) m.completeMission(0.2); for (let i = 0; i < 900 && g.state.screen !== 'results'; i++) S.run(1); return g.state.screen; })()`;
const sheets = (n, tag) => {
  const out = [
    { eval: card, wait: 12000, shot: `e_m${n}_${tag}1_intercept` },
    { eval: card },
    { eval: press('On to the debrief'), wait: 6000, shot: `e_m${n}_${tag}2_debrief` },
    { eval: card },
  ];
  if (n === 6) out.push({ eval: press('Afterwards'), wait: 6000, shot: `e_m${n}_${tag}3_afterwards` }, { eval: card });
  out.push({ eval: press('On to the review'), wait: 8000, shot: `e_m${n}_${tag}4_review` }, { eval: card });
  return out;
};
pieces.e = [
  { eval: helper },
  { eval: "(() => { localStorage.setItem('gull-britannia.progress', JSON.stringify({ done: ['m1','m2','m3','m4','m5'], best: {} })); return 1; })()" },
  { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m1'); S.st = null; return 1; })()" },
  { eval: ready, wait: 1500 },
  { eval: "(() => { S.g.begin('keys'); S.g.frozen = true; S.run(30); return S.hud(); })()" },
];
pieces.e.push({ eval: "(() => { const g = S.g; g.frozen = true; g.mission.compromise(0.2); for (let i = 0; i < 900 && g.state.screen !== 'results'; i++) S.run(1); return g.state.screen; })()" }, ...sheets(1, 'lost'));
pieces.e.push({ eval: press('Try again'), wait: 4000 }, { eval: "S.g.state.gate" });
for (let n = 1; n <= 6; n++) {
  if (n > 1) pieces.e.push({ eval: `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m${n}'); S.st = null; return 1; })()` }, { eval: ready, wait: 1500 });
  pieces.e.push({ eval: "(() => { S.g.begin('keys'); S.g.frozen = true; S.run(30); return 1; })()" }, { eval: win(n) }, ...sheets(n, 'won'));
}
pieces.e.push({ eval: press('Back to the files'), wait: 6000, shot: 'e_title_after' }, { eval: 'document.body.innerText.slice(0, 2500)' });

// k, hk. Kingswear on both presets: the player's views (from the gull's chase camera) and four free-camera views set to
// match period air photographs (Britain from Above EPW024180, EPW024214, EAW007575, EAW007576), for comparison only.
const kcam = "Object.assign(window.S, { cam2(p, t) { const g = S.g; g.frozen = true; g.view.freeCamera(p, t); const d = g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(g.view.camera, 99); return p.map(Math.round).join(); } }); 'ok'";
const kviews = (pfx) => [
  { eval: helper },
  { eval: kcam },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: 'S.at(-250, 245, 12, 80, 140)', wait: W, shot: `${pfx}k01_from_embankment` },
  { eval: 'S.at(-110, 60, 8, 60, 110)', wait: W, shot: `${pfx}k02_midriver_low` },
  { eval: 'S.stand(18, 22, 40, 60)', wait: W, shot: `${pfx}k03_square_slip_eye` },
  { eval: 'S.at(110, 150, 6, 40, 80)', wait: W, shot: `${pfx}k04_along_platform` },
  { eval: 'S.at(200, 60, 50, 80, 140)', wait: W, shot: `${pfx}k05_station_from_hill` },
  { eval: 'S.at(120, 100, 14, 220, 190)', wait: W, shot: `${pfx}k06_up_fore_street` },
  { eval: 'S.at(-80, 10, 12, 20, 50)', wait: W, shot: `${pfx}k07_royal_dart_yacht_club` },
  { eval: 'S.at(20, 180, 10, 120, 170)', wait: W, shot: `${pfx}k08_wharf_jetty` },
  { eval: 'S.at(-120, -120, 15, 200, 80)', wait: W, shot: `${pfx}k12_hill_from_water` },
  { eval: 'S.cam2([-200, -200, 220], [80, 120, 10])', wait: W, shot: `${pfx}k09_as_EPW024180` },
  { eval: 'S.cam2([-600, 0, 250], [250, 150, 60])', wait: W, shot: `${pfx}k10_as_EPW024214` },
  { eval: 'S.cam2([-700, 1700, 500], [0, 0, 0])', wait: W, shot: `${pfx}k11_as_EAW007575` },
  { eval: 'S.cam2([700, -1500, 450], [0, 300, 0])', wait: W, shot: `${pfx}k13_as_EAW007576` },
];
pieces.k = kviews('');
pieces.hk = kviews('h_');

// r1. The fourth review's U-11 to U-13 views retaken under their names (its steps from tools/review4/t.json, the third
// review's helper), with the sky pushed before each of File 6's pictures (tools/look3/helper.js S.sky()).
const t4 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'review4', 't.json'), 'utf8'));
const t4shot = (name) => t4.find((x) => x.shot === name);
pieces.r1 = [
  t4[0],
  { eval: look3 },
  { eval: "S.open('free', 'breeze'); 1" },
  ...['t40_free_college', 't41_free_castle', 'k06_flag_royal_dart', 'k11_college_banner', 'k01_seven_stars_air', 'm02_guildhall', 'm03_pannier_market', 'm07_castle_st_petrox', 'm04_kingswear_station'].map(t4shot),
  { eval: "S.open('m6'); S.until('m.elapsed >= 150', 200); S.sky(); S.at(-200, 200, 30, -300, 330)", wait: 12000, shot: 'o01_m6_2215' },
  { eval: "S.until('S.g.mission.elapsed >= 375', 300); S.sky(); S.at(-200, 200, 30, -300, 330)", wait: 12000, shot: 'o02_m6_2230' },
  { eval: "S.until('S.g.mission.elapsed >= 598', 300); ({ screen: S.g.state.screen, el: S.g.mission && S.g.mission.elapsed, sun: S.sky() })" },
  { eval: "S.g.state.screen === 'play' ? (S.sky(), S.at(-200, 200, 30, -100, 120)) : S.hud()", wait: 12000, shot: 'o03_m6_2245' },
];

// r2. U-9 (the boom, the towers), U-10 (the jets), U-18 (the Custom House front at a gull's eye), U-6 (the tank seen
// in File 1), with the fourth review's helper; then the people's feet on both presets (f, hf: counts only).
const j4 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'review4', 'j.json'), 'utf8'));
pieces.r2 = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: 'S.stand(-262, 418, -270, 432)', wait: W, shot: 'c05_post_dartmouth_station_eye' },
  { eval: 'S.at(-150, 1150, 5, -192, 1185)', wait: W, shot: 'c07_boom_picket_low' },
  { eval: 'S.at(25, 15, 16, 57, 42)', wait: W, shot: 'c08_post_kingswear_air' },
  ...j4.slice(2, 6),
  { eval: "S.open('m1'); S.stand(-306, 63, -326, 66)", wait: W, shot: 'r_custom_house_front_eye' },
  { eval: "S.at(-300, 55, 6, -326, 68, 0.05)", wait: W, shot: 'r_custom_house_front_low' },
];
pieces.f = [{ eval: helper }, { eval: "S.open('free', 'breeze'); S.feet2()" }, { eval: 'S.run(3600); S.feet2()' }, { eval: 'S.run(3600); S.feet2()' }, { eval: 'S.run(3600); S.feet2()' }];
pieces.hf = pieces.f;

// k2, hk2. Three Kingswear views the chase camera could not take (the gull was inside the hill or a wall): from a
// free camera at a gull's place, as it would see them.
const k2 = (pfx) => [
  { eval: helper },
  { eval: kcam },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: 'S.cam2([235, 45, 75], [90, 130, 5])', wait: W, shot: `${pfx}k05_station_from_hill` },
  { eval: 'S.cam2([120, 105, 24], [215, 185, 14])', wait: W, shot: `${pfx}k06_up_fore_street` },
  { eval: 'S.cam2([30, 70, 9], [120, 160, 6])', wait: W, shot: `${pfx}k14_platform_from_shed` },
  { eval: 'S.cam2([330, 170, 40], [270, 215, 15])', wait: W, shot: `${pfx}k15_terrace_over_yard` },
];
pieces.k2 = k2('');
pieces.hk2 = k2('h_');

// m. The middles of the files, for the picture only: each file opened with its lessons skipped, the gull parked on its
// start while the file's own clock runs to the moment a competent pilot reached (tests/gull/m*pilot.ts, the timeline in
// the review), then put where that pilot was, looking where it looked. The objectives are not done; the people's rounds
// and the clock are the file's own. `park` steps the file with the gull held on its spawn.
const park = (t) => `(() => { const g = S.g; g.frozen = true; const m = g.mission; const p = { ...m.gull.pos }; while (m.elapsed < ${t} && m.running) { S.run(60); if (Math.hypot(m.gull.pos.e - p.e, m.gull.pos.n - p.n) > 3) { m.gull.spawn(p, m.gull.yaw, 0); m.gull.setMode(0); } } return +m.elapsed.toFixed(0); })()`;
const who = "(() => { const m = S.g.mission; const g = m.gull.pos; return { t: +m.elapsed.toFixed(0), hud: S.hud(), near: (m.guards || []).map((x) => [x.name, Math.round(Math.hypot(x.pos.e - g.e, x.pos.n - g.n, x.pos.h - g.h)), x.telling || '']).filter((x) => x[1] < 60).sort((a, b) => a[1] - b[1]).slice(0, 8) }; })()";
const mid = (id, moments) => {
  const out = [{ eval: `S.open('${id}'); S.g.mission.elapsed` }];
  for (const [t, at, name] of moments) out.push({ eval: park(t) }, { eval: at, wait: W, shot: name }, { eval: who });
  return out;
};
pieces.m = [
  { eval: helper },
  { eval: look3 },
  ...mid('m1', [
    [28, 'S.at(-323, 56, 14, -318, 66, -0.6)', 'm_m1_028_gutter_table'],
    [60, 'S.at(-323, 56, 14, -318, 66, -0.6)', 'm_m1_060_window'],
    [110, 'S.at(-308, 372, 9, -318, 392, -0.3)', 'm_m1_110_dorothy_may'],
  ]),
  { eval: 'S.at(-311, 64, 3.5, -332, 68, 0.12)', wait: W, shot: 'r_custom_house_front_eye2' },
  { eval: "S.open('m2'); 1" },
  { eval: 'S.at(-262, 330, 14, -281, 305, -0.3)', wait: W, shot: 'm_m2_000_stand_voronova' },
  { eval: who },
  { eval: "(() => { const m = S.g.mission; S.until((x) => Math.abs(x.anchorN - 305) < 25, 400); return [m.elapsed, m.anchorN]; })()" },
  { eval: "(() => { const m = S.g.mission; return S.at(-262, m.anchorN - 45, 18, -290, m.anchorN, -0.3); })()", wait: W, shot: 'm_m2_parade_at_stand' },
  { eval: who },
  ...mid('m3', [
    [17, 'S.at(-326, 372, 5, -318, 393, -0.1)', 'm_m3_017_wall_boat_float'],
    [33, 'S.at(-311, 381, 7, -318, 393, -0.35)', 'm_m3_033_dorothy_may_search'],
  ]),
  ...mid('m4', [
    [18, 'S.at(-238, 1150, 8, -222, 1151, -0.35)', 'm_m4_018_hatch'],
    [40, 'S.at(-221.5, 1172.5, 4.2, -221, 1177, -0.15)', 'm_m4_040_wireless_office'],
    [100, 'S.at(-214, 1160, 4.2, -221, 1150, -0.15)', 'm_m4_100_inside_walk'],
  ]),
  ...mid('m5', [
    [150, "(() => { const f = S.g.mission.gull; return S.at(-135, 1072, 9, -149, 1090, -0.3); })()", 'm_m5_150_ferry_midriver'],
  ]),
  ...mid('m6', [
    [140, "(() => { S.sky(); return S.at(-742, 994, 75, -752, 1004, -0.2); })()", 'm_m6_140_colonels_window'],
    [205, "(() => { S.sky(); return S.at(-244, 340, 7, -255, 352, -0.25); })()", 'm_m6_205_pontoon_borovsky'],
    [380, "(() => { S.sky(); return S.at(-290, 170, 18, -300, 183, -0.2); })()", 'm_m6_380_wimbush_key'],
    [580, "(() => { S.sky(); return S.at(530, -676, 27, 600, -760, -0.1); })()", 'm_m6_580_castle_chain'],
  ]),
];

// mm. The rest of m after it stuck: a parked File 5 is lost at 267 s (the wheel never set), and the file's clock stops
// there, so park now stops when the file ends. The gate is taken before the end, with Krull and his dog at their post.
pieces.mm = [
  { eval: helper },
  { eval: look3 },
  ...mid('m5', [[255, 'S.at(-2, 1302, 6, 10, 1317, -0.2)', 'm_m5_255_kingswear_gate_dog']]),
  ...pieces.m.slice(pieces.m.findIndex((x) => x.eval && x.eval.includes("S.open('m6')"))),
];

// u. Looking for the ugliest and the most modern things left, from where a player would be (free flight, a breeze).
// The first picture after a file opens has come out black twice (a05, t40): a throwaway shot goes first.
pieces.u = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); S.run(120); 1", wait: 4000, shot: 'u00_throwaway' },
  { eval: 'S.at(-381, 903, 59, -700, 1030)', wait: W, shot: 't40_free_college' },
  { eval: 'S.stand(-287, 352, -284, 380)', wait: W, shot: 'u02_embankment_eye' },
  { eval: 'S.at(-340, 300, 6, -350, 330)', wait: W, shot: 'u03_lower_street_low' },
  { eval: 'S.at(-300, 420, 10, -330, 395, -0.25)', wait: W, shot: 'u04_boat_float_low' },
  { eval: 'S.stand(-245, 1004, -262, 1012)', wait: W, shot: 'u05_sandquay_yard_eye' },
  { eval: 'S.at(-700, 500, 90, -1200, 480)', wait: W, shot: 'u06_townstal_hill' },
  { eval: 'S.at(300, -420, 20, 200, -480)', wait: W, shot: 'u07_warfleet' },
  { eval: 'S.at(-150, 1120, 22, -120, 1130)', wait: W, shot: 'u08_higher_ferry' },
  { eval: 'S.at(-330, 600, 4, -310, 700)', wait: W, shot: 'u09_north_embankment_low' },
  { eval: 'S.at(330, 20, 40, 200, 110)', wait: W, shot: 'u10_kingswear_hill_road' },
  { eval: 'S.stand(-372, 414, -425, 404)', wait: W, shot: 'u11_duke_street_eye' },
  { eval: 'S.at(-560, 330, 30, -440, 360)', wait: W, shot: 'u12_old_town_from_west' },
];

module.exports = { pieces, helper, look3, press, ready, W, T };
if (require.main === module) {
  for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
  console.log('wrote', Object.keys(pieces).map((k) => `${k}.json`).join(' '));
}
