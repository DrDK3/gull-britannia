// The pieces (see mk.cjs). `play` pieces are played by the literal stranger through key events; the rest are posed with a
// free camera or with the gull stood somewhere, and say so.
const { helper, players, press, ready, W, text, logAll, cams } = require('./mk.cjs');
const P = {};
const times = (from, to, every, shots, name) => {
  const out = [];
  for (let s = from; s <= to; s += every) {
    const step = { eval: `S.hplay(${every})` };
    if (shots.includes(s)) Object.assign(step, { wait: W, shot: `${name}_${String(s).padStart(3, '0')}s` });
    out.push(step);
  }
  return out;
};
// a. First impressions: the loading card, the title, File 1's briefing, its gate, its first three minutes (played).
P.a = [
  { early: 'a01_loading' },
  { eval: helper, wait: 5000, shot: 'a02_title' },
  { eval: text(2500) },
  { eval: press('File 1'), wait: 6000, shot: 'a03_briefing_m1' },
  { eval: text(3000) },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: W, shot: 'a04_ready_m1' },
  { eval: text(1500) },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: players },
  { eval: 'S.instrument(); S.g.frozen = true; S.hand(); S.run(30); S.hud()', wait: W, shot: 'a05_first_second' },
  ...times(10, 180, 10, [10, 30, 50, 70, 90, 110, 130], 'a06_m1'),
  { eval: logAll },
  { wait: 6000, shot: 'a07_m1_end' },
  { eval: text(3000) },
];
// f. Free flight's first three minutes (played).
P.f = [
  { eval: helper, wait: 3000 },
  { eval: press('Free flight'), wait: 3000 },
  { eval: press('Breeze'), wait: 1000 },
  { eval: ready, wait: W, shot: 'f02_ready_free' },
  { eval: text(1500) },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: players },
  { eval: 'S.instrument(); S.g.frozen = true; S.hand(); S.run(30); S.hud()' },
  ...times(20, 180, 20, [20, 60, 120, 180], 'f04_free'),
  { eval: logAll },
];

const free = [{ eval: helper }, { eval: cams }, { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 }];
const v = (shot, ev) => ({ eval: ev, wait: W, shot });
const see = (shot, ...a) => v(shot, `S.see(${a.join(', ')})`);
const ca = (shot, p, t) => v(shot, `S.ca([${p}], [${t}])`);

// g. Five addresses, from the road at 1.8 m (a clear line found by S.see) and from a perch (posed).
P.g = [
  ...free,
  see('g1_butterwalk_road', -404, 412, 8, 1.8, -389, 422, 4),
  ca('g1_butterwalk_perch', [-415, 402, 16], [-389, 422, 6]),
  see('g2_bayards_cove_road', -306, 74, 6, 1.8, -322, 56, 4),
  ca('g2_bayards_cove_perch', [-285, 40, 12], [-325, 68, 5]),
  see('g3_saviours_lane_road', -372, 352, 10, 1.8, -396, 346, 8, 6),
  see('g3_saviours_south_road', -388, 322, 8, 1.8, -400, 338, 6, 4),
  ca('g3_petrox_perch', [525, -600, 34], [499.5, -648, 20]),
  see('g4_dartmouth_arms_road', -314, 82, 7, 1.8, -333, 89, 3),
  see('g4_royal_castle_road', -352, 392, 7, 1.8, -375, 390, 6),
  ca('g4_royal_castle_perch', [-330, 372, 14], [-375, 391, 7]),
  see('g5_kingswear_station_road', 52, 66, 9, 1.8, 48, 90, 4),
  ca('g5_kingswear_station_perch', [15, 95, 14], [60, 88, 4]),
];
// h. The ground at 0.3 and 1.8 m, the far shores, the eighth review's retakes (posed; the old names).
P.h = [
  ...free,
  see('n1_embankment_03', -283, 330, 3, 0.3, -283, 345, 0.1, 1),
  see('n1_embankment_18', -283, 330, 3, 1.8, -283, 345, 0.1, 1),
  see('n2_the_quay_03', -335, 349, 3, 0.3, -322, 351, 0.1, 1),
  see('n3_bayards_quay_03', -311, 56, 2, 0.3, -311, 42, 0.05, 1),
  see('n3_bayards_quay_18', -311, 56, 2, 1.8, -311, 38, 0.05, 1),
  see('n4_boat_float_quay_03', -352, 392, 4, 0.3, -350, 377, 0.05, 1),
  see('n5_kingswear_platform_03', 80, 105, 3, 0.3, 95, 115, 0.1, 1),
  see('n6_sandquay_hard_03', -245, 1004, 3, 0.3, -262, 1012, 0.2, 1),
  see('g5_lower_ferry_road', -312, 103.5, 6, 1.8, -296, 103, 0.3, 1),
  ca('g2_floating_bridge_perch', [-240, 972, 14], [-269, 957, 4]),
  see('o66_george_dragon', -405, 520, 3, 1.8, -393.5, 536.8, 4),
  ca('n7_kingswear_from_dartmouth', [-262, 330, 6], [40, 90, 12]),
  ca('n8_dartmouth_from_kingswear', [12, 60, 8], [-320, 330, 14]),
  ca('n9_sandquay_from_noss_shore', [-60, 1120, 8], [-330, 1100, 14]),
  ca('h8_00_battery_from_sea', [620, -760, 14], [540, -690, 18]),
  ca('o24_higher_ferry_queue', [-205, 1005, 12], [-250, 975, 2]),
];
// k. The mirror: three places at a gull's height over the water (posed), and the same on Smooth (pk).
const water = (pfx) => [
  ...free,
  ca(`${pfx}m1_quay_with_boats`, [-215, 330, 5], [-262, 365, 2]),
  ca(`${pfx}m1b_embankment_wall`, [-238, 250, 3], [-300, 262, 4]),
  ca(`${pfx}m2_open_river`, [-120, 420, 9], [-150, 700, 4]),
  ca(`${pfx}m3_boat_float`, [-312, 372, 6], [-350, 388, 2]),
  ca(`${pfx}m4_kingswear_moored`, [-40, 200, 5], [30, 130, 6]),
];
P.k = water('');
P.pk = water('p_');

const buttons = "[...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 70) + (b.disabled ? ' (off)' : ''))";
const over = "(async () => { S.release(); S.g.frozen = false; for (let i = 0; i < 1200 && S.g.state.screen === 'playing'; i++) await new Promise((r) => setTimeout(r, 200)); await new Promise((r) => setTimeout(r, 4000)); S.g.frozen = true; return S.g.state.screen; })()";
const playOn = (secs, every, name, shots) => times(every, secs, every, shots, name);
// s1 / s3. A file closed for the first time and sat again, from the title to the last sheet, by clicks and keys: the
// literal stranger plays both sittings.
const again = (id, n, first, second, shots, marks) => [
  { eval: `(() => { const m = { total: 1240, grade: 'A' }; localStorage.setItem('gull-britannia.progress', JSON.stringify({ done: ${JSON.stringify(marks)}, best: ${JSON.stringify(Object.fromEntries(marks.map((k) => [k, { total: 1240, grade: 'A' }])))} })); location.reload(); return 1; })()`, wait: 60000 },
  { eval: "new Promise((r) => { const i = setInterval(() => { if (window.__gull?.game?.state?.screen === 'title') { clearInterval(i); r(1); } }, 500); })", wait: 3000 },
  { eval: helper },
  { eval: players, wait: 3000, shot: `${n}_01_title_before` },
  { eval: buttons },
  ...(first
    ? [
        { eval: `S.g.showBriefing('${id}'); 1`, wait: 3000 },
        { eval: press('Begin operation'), wait: 1000 },
        { eval: ready, wait: 6000 },
        { eval: press('Keyboard only'), wait: 1000 },
        { eval: 'S.instrument(); S.g.frozen = true; S.hand(); 1' },
        { eval: `S.hplay(${first})` },
        { eval: over, wait: 6000, shot: `${n}_02_first_debrief` },
        { eval: text(2500) },
        { eval: buttons },
        { eval: press('Skip to the review'), wait: 5000, shot: `${n}_03_first_review` },
        { eval: text(3000) },
        { eval: buttons },
        { eval: 'S.g.toTitle(); 1', wait: 6000, shot: `${n}_04_cabinet_after` },
        { eval: buttons },
      ]
    : []),
  { eval: `(() => { const b = document.querySelector('[data-again="${id}"]'); if (!b) return 'no second sitting'; b.click(); return b.textContent; })()`, wait: 6000, shot: `${n}_05_second_briefing` },
  { eval: text(3000) },
  { eval: buttons },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: W, shot: `${n}_06_second_ready` },
  { eval: text(1500) },
  { eval: press('Keyboard only'), wait: 1000 },
  { eval: 'S.log.length = 0; S.instrument(); S.g.frozen = true; S.hand(); S.run(30); S.hud()', wait: W, shot: `${n}_07_second_start` },
  ...playOn(second, 10, `${n}_08`, shots),
  { eval: 'S.log' },
  { eval: `S.g.state.screen === 'playing' ? S.hplay(400) : S.g.state.screen` },
  { eval: over, wait: 6000, shot: `${n}_09_second_debrief` },
  { eval: text(2500) },
  { eval: press('Skip to the review'), wait: 5000, shot: `${n}_10_second_review` },
  { eval: text(3000) },
  { eval: buttons },
  { eval: 'S.g.toTitle(); 1', wait: 6000, shot: `${n}_11_cabinet_last` },
  { eval: buttons },
  { eval: "localStorage.getItem('gull-britannia.progress')" },
];
P.s1 = again('m1', 's1', 130, 170, [10, 30, 50, 70, 90, 110, 130, 150], []);
P.s3 = again('m3', 's3', 0, 100, [10, 20, 30, 40, 50, 60, 70, 80, 90], ['m1', 'm2', 'm3']);
// t1 / t3. The second sittings as the pilot who knows them plays them: flown once to write the controls down, then the
// same controls flown again with pictures on the way.
const known = (id, which, n, end) => [
  { eval: helper },
  { eval: players },
  { eval: `S.instrument(); S.sit('${id}', 2)` },
  { eval: `(() => { const r = S.record('${which}'); S.rec = r; return { steps: r.steps, t: r.t, outcome: r.outcome, err: r.err, log: r.log }; })()` },
  { eval: 'S.rec.said' },
  { eval: `S.g.toTitle(); S.sit('${id}', 2)`, wait: 4000 },
  ...Array.from({ length: Math.floor(end / 15) }, (_, i) => ({ eval: `S.replay(${(i + 1) * 15})`, wait: W, shot: `${n}_${String((i + 1) * 15).padStart(3, '0')}s` })),
  { eval: `S.replay(1000)` },
  { eval: over, wait: 6000, shot: `${n}_debrief` },
  { eval: text(2500) },
];
P.t1 = known('m1', 'one', 't1_pilot', 240);
P.t3 = known('m3', 'three', 't3_pilot', 150);
// w (1280×720) and v (960×540), on the preset the game chooses: the way in, the cabinet and the way out.
const wayIn = (n) => [
  { wait: 5000, shot: `${n}01_title` },
  { eval: buttons },
  { press: 'Tab' },
  { eval: 'document.activeElement && document.activeElement.textContent.trim().slice(0, 60)' },
  { eval: "(() => { const out = []; for (const b of document.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight || r.right > innerWidth) out.push(b.textContent.slice(0, 30) + ' off screen'); } return out; })()" },
  { eval: press('Credits'), wait: 2500, shot: `${n}02_credits` },
  { eval: text(3500) },
  { eval: "[...document.querySelectorAll('.gb-owner a')].map((a) => a.href)" },
  { press: 'Escape', wait: 1500 },
  { eval: press('Settings'), wait: 2500, shot: `${n}03_settings` },
  { eval: text(3000) },
  { eval: buttons },
  { eval: press('Assists'), wait: 1500, shot: `${n}04_assists` },
  { eval: text(3000) },
  { press: 'Escape', wait: 1500 },
  { eval: press('Medal case'), wait: 2500, shot: `${n}05_medals` },
  { eval: text(3500) },
  { press: 'Escape', wait: 1500 },
  { eval: press('Controls'), wait: 2500, shot: `${n}06_controls` },
  { eval: text(2500) },
  { press: 'Escape', wait: 1500 },
  // The keyboard alone: Tab to File 1, Enter, Enter, then fly.
  { eval: "document.activeElement.blur(); 1" },
  { press: 'Tab' }, { press: 'Tab' },
  { eval: 'document.activeElement && document.activeElement.textContent.trim().slice(0, 60)' },
  { eval: "[...document.querySelectorAll('button')].find((b) => b.textContent.includes('File 1')).focus(); 1" },
  { press: 'Enter', wait: 4000, shot: `${n}07_briefing_keys` },
  { eval: 'document.activeElement && document.activeElement.textContent.trim().slice(0, 60)' },
  { press: 'Enter', wait: 3000 },
  { eval: "new Promise(r=>{const i=setInterval(()=>{if(window.__gull.game.state.gate==='ready'){clearInterval(i);r(1)}},100)})", wait: 9000, shot: `${n}08_ready_keys` },
  { eval: 'document.activeElement && document.activeElement.textContent.trim().slice(0, 60)' },
  { press: 'Enter', wait: 20000 },
  { eval: "({ gate: window.__gull.game.state.gate, t: window.__gull.game.mission.elapsed })" },
  { press: 'KeyM', wait: 4000, shot: `${n}09_muted` },
  { eval: "({ muted: window.__gull.game.settings.muted })" },
  { press: 'KeyM', wait: 2000 },
  { press: 'Escape', wait: 5000, shot: `${n}10_paused` },
  { eval: text(2500) },
  { eval: buttons },
  { eval: press('Abandon'), wait: 1500 },
  { eval: text(400) },
  { eval: "[...document.querySelectorAll('[role=alertdialog] button')][0].click()" },
  { wait: 5000, shot: `${n}11_left` },
  { eval: text(1200) },
  { eval: "localStorage.getItem('gull-britannia.progress')" },
];
P.w = wayIn('w');
P.v = wayIn('v');

// d (Balanced) and pd (Smooth): two patches met in File 1 as played (a06_m1_030s: black ground in the Embankment's
// parking; a06_m1_050s: white setts at Bayard's Cove), looked at from fixed eyes in File 1.
const patches = (pfx) => [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('m1'); S.run(600); 1", wait: 4000 },
  ca(`${pfx}d1_embankment_bays`, [-280, 262, 10], [-286, 215, 4]),
  see(`${pfx}d1b_embankment_bays_18`, -286, 262, 4, 1.8, -288, 235, 0.3, 1),
  ca(`${pfx}d2_bayards_cove`, [-303, 68, 9], [-318, 56, 5]),
  see(`${pfx}d2b_bayards_cove_18`, -311, 56, 3, 1.8, -314, 38, 0.05, 1),
  ca(`${pfx}d3_embankment_bays_north`, [-270, 560, 14], [-262, 640, 3]),
  { eval: "(() => { const r = S.g.view.renderer || S.g.view.r; return { ctx: !!r, high: S.g.dart && S.g.dart.detail }; })()" },
];
P.d = patches('');
P.pd = patches('p_');

// q<n>. A file from its Ready gate to its last sheet, played by the literal stranger (the first start's seed), with
// pictures on the way; `at` are seconds of play.
const file = (id, at) => {
  const steps = [{ eval: helper }, { eval: players }, { eval: `S.instrument(); S.sit('${id}', 1)` }, { eval: 'S.hand()' }];
  let t = 0;
  for (const s of at) {
    steps.push({ eval: `S.hplay(${s - t})`, wait: W, shot: `q${id.slice(1)}_${String(s).padStart(3, '0')}s` });
    t = s;
  }
  return [...steps, { eval: 'S.hplay(900)' }, { eval: over, wait: 6000, shot: `q${id.slice(1)}_debrief` }, { eval: text(2500) }, { eval: logAll }, { eval: '(S.g.state.prints || []).map((p) => [p.id, p.caption])' }];
};
P.q2 = file('m2', [10, 40, 80]);
P.q4 = file('m4', [10, 40, 70, 90, 110, 130, 150]);
P.q5 = file('m5', [10, 60, 150, 250, 350, 450, 520]);
P.q6 = file('m6', [15, 60, 130, 200, 300, 400, 500, 606, 612, 640]);
P.q7 = file('m7', [10, 40, 70, 90, 105, 120]);
// The cipher sheet comes up at 25 s and stops the clock: put it away, as anyone may, and play on.
P.q7.splice(5, 0, { eval: 'S.hplay(20)' }, { eval: "(() => { const g = S.g; for (let k = 0; k < 40 && !g.mission.decoder.view().crib; k++) g.decode({ turn: 1 }); g.decode({ set: true }); for (let i = 0; i < 60 && !g.mission.decoder.solved; i++) { const v = g.mission.decoder.view(); const o = v.word ? v.word.options.findIndex((x) => !x.tried) : -1; if (o >= 0) g.decode({ choose: o }); } return g.mission.decoder.solved; })()", wait: 3000, shot: 'q7_sheet_read' }, { eval: "(() => { S.g.closeDecode(); return S.g.state.gate; })()" });
P.q8 = file('m8', [5, 15, 25, 35, 45, 55, 70]);
P.q3 = file('m3', [10, 25, 40, 55, 68]);
// b (Balanced) and pb (Smooth): the park's battery asleep and awake, from the road and in the player's own view; the
// gull held 180 m east and 45 m up (as tools/launchers/mk.cjs does), then the player's view with the plates on.
const hold = "S.hold = (e, n, up, s) => { const m = S.g.mission; const h = m.world.footAt(e, n) + up; for (let i = 0; i < s * 60; i++) { const g = m.gull; if (g.mode !== 1) g.setMode(1); g.launched = true; g.pos.e = e; g.pos.n = n; g.pos.h = h; g.vel = { e: 0, n: 0, h: 0 }; S.run(1); } return S.brief ? S.hud() : 1; }; 1";
const battery = (pfx) => [
  { eval: helper },
  { eval: cams },
  { eval: hold },
  { eval: "S.instrument(); S.open('free', 'breeze'); S.run(60 * 30); 1", wait: 3000 },
  { eval: 'S.g.mission.sam.following = () => false; S.hold(-112, 812, 45, 3); 1' },
  ca(`${pfx}b1_asleep_air`, [-362, 757, 34], [-292, 812, 6]),
  { eval: 'S.cg(-338, 812, 1.8, -292, 812, 3)', wait: W, shot: `${pfx}b2_asleep_road` },
  { eval: "delete S.g.mission.sam.following; S.log.length = 0; S.hold(-112, 812, 45, 5); S.hud()" },
  { eval: "(() => { const g = S.g; const gu = g.mission.gull; gu.yaw = -Math.PI / 2; gu.pitch = -0.12; g.setCamera('chase'); S.hold(-150, 812, 35, 3); return S.hud(); })()", wait: W, shot: `${pfx}b3_awake_player` },
  { eval: 'S.hold(-112, 812, 45, 8); S.log' },
  ca(`${pfx}b4_awake_air`, [-362, 757, 34], [-292, 812, 6]),
  { eval: 'S.cg(-338, 812, 1.8, -292, 812, 3)', wait: W, shot: `${pfx}b5_awake_road` },
];
P.b = battery('');
P.pb = battery('p_');
// o. The eighth review's retakes under their old names, and the band.
P.o = [
  { eval: helper },
  { eval: cams },
  { eval: "S.open('m1'); S.run(120); S.g.setCamera('chase'); S.run(2); 1", wait: W, shot: 'o76_scrumpy_chase' },
  { eval: '(() => { const p = S.g.mission.gull.pos; const y = S.g.mission.gull.yaw; return S.cam2([p.e + Math.sin(y + 0.9) * 1.6, p.n + Math.cos(y + 0.9) * 1.6, p.h + 0.7], [p.e, p.n, p.h + 0.25]); })()', wait: W, shot: 'o76_scrumpy_close' },
  { eval: "S.open('m3'); S.run(120); 1" },
  ca('x17_pontoon_m3_low', [-215, 330, 12], [-255, 385, 2]),
  { eval: "S.open('free', 'breeze'); S.run(3600); 1", wait: 3000 },
  { eval: "(() => { const c = S.g.dart.bandstand || null; return c; })()" },
  ca('o82_bandstand_1', [-300, 445, 6.5], [-305.8, 451.8, 5]),
  { eval: 'S.run(40); 1', wait: 4000, shot: 'o82_bandstand_2' },
  see('o51_embankment_cars', -262, 600, 8, 1.8, -258, 640, 1, 2),
];

// h2. What h and g missed ("no clear eye"): the low eyes set down as they are, the streets from the eye that sees furthest.
const low = (shot, e, n, up, te, tn, tup) => v(shot, `S.cg(${e}, ${n}, ${up}, ${te}, ${tn}, ${tup})`);
P.h2 = [
  ...free,
  low('n2_the_quay_03', -335, 349, 0.3, -322, 351, 0.1),
  low('n3_bayards_quay_18', -311, 56, 1.8, -311, 38, 0.05),
  low('n4_boat_float_quay_03', -352, 394, 0.3, -340, 394, 0.05),
  low('n5_kingswear_platform_03', 80, 108, 0.3, 95, 118, 0.1),
  low('n6_sandquay_hard_03', -245, 1004, 0.3, -262, 1012, 0.2),
  see('o66_george_dragon', -405, 520, 5, 1.8, -393.5, 536.8, 4),
  see('g1_butterwalk_road', -404, 412, 10, 1.8, -389, 422, 4),
  see('g2_bayards_cove_road', -309, 72, 5, 1.8, -324, 60, 4),
  see('g3_saviours_lane_road', -372, 352, 12, 1.8, -396, 346, 8, 6),
  see('g4_dartmouth_arms_road', -314, 84, 8, 1.8, -333, 89, 3),
  see('g4_royal_castle_road', -350, 396, 8, 1.8, -375, 391, 6),
  ca('y9_memorial_engine', [-350, 485, 12], [-375, 462, 3]),
  see('y9_memorial_engine_18', -352, 480, 6, 1.8, -368, 466, 1, 2),
];

// y. Free flight on to the Old Battery and after it: what a stranger sees once the station inside is fixed (the memoranda
// of the survey are carried on with their own button).
const onward = (t) => `(async () => { for (let i = 0; i < 12 && S.g.mission.elapsed < ${t} - 0.1; i++) { S.hplay(${t} - S.g.mission.elapsed); const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('Carry on')); if (b) { b.click(); await new Promise((r) => setTimeout(r, 800)); if (S.g.state.gate !== 'flying') S.g.begin('keys'); S.g.frozen = true; } } return S.brief(); })()`;
P.y = [
  { eval: helper },
  { eval: players },
  { eval: "S.instrument(); S.sit('free', 1, 'breeze')" },
  { eval: 'S.hand()' },
  { eval: onward(300) },
  ...[316, 319, 322, 330, 360, 420].map((t) => ({ eval: onward(t), wait: W, shot: `y1_battery_${t}s` })),
  { eval: 'S.log.slice(-14)' },
];

// u. The sound's gains as the settings move, in play, paused and on the end sheet (nothing can be heard here: gains and
// the beds' list only).
const gains = "(async () => { await new Promise((r) => setTimeout(r, 1200)); const a = S.g.audio; const f = (x) => x && +x.gain.value.toFixed(3); return { ctx: a.ctx && a.ctx.state, master: f(a.master), music: f(a.musicBus), effects: f(a.fxBus), beds: (a.scene || []).map((b) => b.name || b.id).slice(0, 12), screen: S.g.state.screen, gate: S.g.state.gate }; })()";
const setTo = (o) => ({ eval: `S.g.updateSettings(${JSON.stringify(o)}); 1` });
P.u = [
  { eval: helper },
  { press: 'Tab' },
  { eval: gains },
  { eval: "S.g.startOperation('m1'); S.g.begin('keys'); S.g.audio.unlock(); 1", wait: 8000 },
  { eval: gains },
  setTo({ master: 0.4 }), { eval: gains },
  setTo({ music: 0 }), { eval: gains },
  setTo({ effects: 0.3 }), { eval: gains },
  setTo({ muted: true }), { eval: gains },
  setTo({ muted: false, master: 0.8, music: 0.6, effects: 0.9 }), { eval: gains },
  { press: 'Escape', wait: 3000 },
  { eval: gains },
  { eval: "S.g.begin('keys'); 1", wait: 3000 },
  { eval: gains },
  { eval: "S.g.mission.complete ? S.g.mission.complete() : 0; S.g.mission.finish && S.g.mission.finish(); 1", wait: 9000 },
  { eval: gains },
  { eval: "S.g.toTitle(); 1", wait: 3000 },
  { eval: gains },
  { eval: "S.g.showBriefing('m2'); 1", wait: 3000 },
  { eval: gains },
];

// h3. The Dartmouth Arms from the cove, the castle's leads near to, and the hill's shade.
P.h3 = [
  ...free,
  see('g4_dartmouth_arms_cove', -318, 94, 6, 1.8, -331, 90, 4),
  ca('z_castle_leads', [545, -628, 34], [527, -650, 22]),
  ca('z_newcomen_shards', [-352, 474, 7], [-362, 462, 3]),
];

// x. Inside the Old Battery in free flight: put in at the gunport (posed), then the literal stranger left to it.
P.x = [
  { eval: helper },
  { eval: players },
  { eval: "S.instrument(); S.sit('free', 1, 'breeze')" },
  { eval: "(() => { const m = S.g.mission; const p = m.perches.find((q) => q.id === 'passages:casemate-2'); const r = S.stand(p.pos.e, p.pos.n, p.pos.e + 5, p.pos.n - 5); S.run(240); return [r, m.passagesFound, S.hud()]; })()", wait: W, shot: 'x1_battery_found' },
  { eval: 'S.hand()' },
  { eval: 'S.hplay(10)', wait: W, shot: 'x1_battery_010s' },
  { eval: 'S.hplay(50)', wait: W, shot: 'x1_battery_060s' },
  { eval: 'S.hplay(60)', wait: W, shot: 'x1_battery_120s' },
  { eval: 'S.log.slice(-12)' },
];

// z. File 1's second sitting: the soldier who comes for the carbon left on the Custom House gutter (at 127 to 128 s).
P.z = [
  { eval: helper },
  { eval: players },
  { eval: cams },
  { eval: "S.instrument(); S.sit('m1', 2)" },
  { eval: "(() => { S.rec = S.record('one'); return S.rec.t; })()" },
  { eval: "S.g.toTitle(); S.sit('m1', 2)", wait: 4000 },
  { eval: "(() => { const m = () => S.g.mission; const up = () => m().guards.find((g) => !g.civilian && (g.pos.h > 9 || g.carrying)); const tr = []; for (let t = 100; t < 200 && !up(); t += 0.1) { S.replay(t); for (const g of m().guards) if (g.state === 7) tr.push([+t.toFixed(1), g.name, +g.pos.e.toFixed(1), +g.pos.n.toFixed(1), +g.pos.h.toFixed(1)]); } const u = up(); S.up = u; return [m().elapsed, u && u.name, u && u.pos, m().items.map((i) => [i.name, i.state, i.pos]), tr.slice(-12)]; })()" },
  { eval: "(() => { const p = S.up.pos; return S.ca([p.e + 11, p.n + 12, p.h + 2], [p.e, p.n, p.h]); })()", wait: W, shot: 'z1_gutter_soldier' },
  { eval: 'S.replay(S.g.mission.elapsed + 2.5)' },
  { eval: "(() => { const p = S.up.pos; return [p, S.ca([p.e + 11, p.n + 12, p.h + 2], [p.e, p.n, p.h])]; })()", wait: W, shot: 'z2_gutter_soldier' },
];

// mm. The cream field on Balanced at Kingswear's moorings: what is it? The same eye twice, ten metres off, and the movers by it.
const byEye = "S.g.mission.world.movers.all.map((m) => [m.id, m.kind, +(m.e ?? m.pose?.e ?? m.platform.pos?.e), +(m.n ?? m.pose?.n ?? m.platform.pos?.n)]).filter((m) => Math.hypot(m[2] + 40, m[3] - 200) < 45)";
P.mm = [
  ...free,
  ca('m4_kingswear_moored_again', [-40, 200, 5], [30, 130, 6]),
  { eval: byEye },
  ca('m4b_kingswear_moored_8m', [-40, 200, 8], [30, 130, 6]),
  ca('m4c_kingswear_moored_aside', [-52, 215, 5], [30, 130, 6]),
];

const whatIsBy = "(() => { const w = S.g.mission.world; const out = []; const seen = new Set(); for (const s of w.sceneryNear(-40, 200, 14)) { const m = s.mover; const k = m ? m.id + ' ' + m.kind : s.tag; if (!seen.has(k)) { seen.add(k); out.push([k, JSON.stringify(s, (a, b) => (a === 'mover' ? undefined : typeof b === 'number' ? +b.toFixed(1) : b)).slice(0, 160)]); } } return out; })()";
P.mn = [
  ...free,
  { eval: whatIsBy },
  { eval: "(() => { const g = S.g; const c = []; g.view.scene.traverse((o) => { if (!o.isMesh || !o.visible) return; const p = o.getWorldPosition(new o.position.constructor()); if (Math.hypot(p.x + 40, p.z + 200) < 14) c.push([o.name || o.parent?.name || o.type, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]); }); return c.slice(0, 40); })()" },
  ca('m5_what_is_there', [-62, 222, 12], [-40, 200, 4]),
];
P.pmn = [...free, { eval: whatIsBy }, ca('p_m5_what_is_there', [-62, 222, 12], [-40, 200, 4])];

// mo. Which thing drawn makes the cream field: hide one at a time and read the picture's middle, low down.
P.mo = [
  ...free,
  ca('m4_kingswear_moored', [-40, 200, 5], [30, 130, 6]),
  { eval: `(() => { const v = S.g.view, r = v.renderer, sc = v.scene, cam = v.camera; const cv = r.domElement;
    const c2 = document.createElement('canvas'); c2.width = 96; c2.height = 54; const x2 = c2.getContext('2d', { willReadFrequently: true });
    const at = (x, y) => [...x2.getImageData(x, y, 1, 1).data].slice(0, 3).join();
    const look = () => { r.setRenderTarget(null); r.render(sc, cam); x2.drawImage(cv, 0, 0, 96, 54); return [at(30, 30), at(80, 40), at(48, 50)].join(' | '); };
    S.look = look; const base = look(); const out = [['cam', cam.position.toArray(), v.waterLevel, cam.near], ['base', base]];
    if (!base.includes('243,231,207') && !base.includes('24')) return out;
    const go = (o, depth, path) => { for (const c of o.children) { if (!c.visible) continue; c.visible = false; const l = look(); c.visible = true; if (l !== base) { out.push([path + '/' + (c.name || c.type), l]); if (depth < 5 && c.children.length) go(c, depth + 1, path + '/' + (c.name || c.type)); } } };
    go(sc, 0, ''); return out; })()` },
  ...[[-40, 200, 4], [-40, 200, 6], [-38, 200, 5], [-44, 200, 5], [-40, 204, 5]].map((p) => ({ eval: `(() => { S.ca([${p}], [30, 130, 6]); return [S.g.view.camera.position.toArray(), S.look()]; })()` })),
];

module.exports = P;
