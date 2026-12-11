// Writes the step files for the fourth fresh-eyes review (agent critic4): node tools/review4/mk.cjs
// Then, one at a time (tools/review4/run.sh waits for the machine's browser to be free and makes the JPEGs):
//   tools/review4/run.sh http://127.0.0.1:4249/ a b …
// The page helper is tools/review4/helper.js (a stranger who plays through the player's own input path; see its head).
// a: first impressions, File 1 from the title through its first three minutes.
// b: Files 2 to 6 and free flight, their first three minutes each, as a stranger.
// c, d: the new things, from where a player sees them, and the people's feet (default preset; balanced in h4).
// t: the third review's views retaken under their own names.
const fs = require('fs');
const path = require('path');
const T = (s) => JSON.stringify(s);
const helper = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const gateOf = (id) => `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${T(id)}${id === 'free' ? ", 'breeze'" : ''}); S.st = null; return 1; })()`;
const W = 9000;
const pieces = {};

// a. The title, File 1's briefing, its gate, the first second, then three minutes of play as a stranger.
pieces.a = [
  { early: 'a01_loading' },
  { eval: helper, wait: 5000, shot: 'a02_title' },
  { eval: press('File 1'), wait: 5000, shot: 'a03_briefing_m1' },
  { eval: "(() => { const el = document.querySelector('.gb-briefing, [class*=brief]'); return el ? el.innerText.slice(0, 2500) : document.body.innerText.slice(0, 2500); })()" },
  { eval: press('Begin operation'), wait: 1000 },
  { eval: ready, wait: 8000, shot: 'a04_ready_m1' },
  { eval: 'document.body.innerText.slice(0, 1500)' },
  { eval: press('Keyboard only'), wait: 2000 },
  { eval: 'S.g.frozen = true; S.run(30); S.hud()', wait: W, shot: 'a05_first_second' },
];
for (let s = 10; s <= 180; s += 10) {
  const step = { eval: 'S.play(10, 5)' };
  if (s % 30 === 0 || s === 10 || s === 20) Object.assign(step, { wait: W, shot: `a06_m1_${String(s).padStart(3, '0')}s` });
  pieces.a.push(step);
}
pieces.a.push({ eval: '({ objectives: S.g.mission.objectives.map((o) => o.id + ":" + o.state), log: S.g.messages.log.map((l) => [+l.t.toFixed(0), l.kind, (l.speaker || "") + " " + l.text.slice(0, 90)]) })' });

// b. Each other file's first three minutes, as a stranger.
pieces.b = [{ eval: helper }];
for (const id of ['m2', 'm3', 'm4', 'm5', 'm6', 'free']) {
  pieces.b.push({ eval: gateOf(id) }, { eval: ready, wait: 1500 }, { eval: "(() => { S.g.begin('keys'); S.g.frozen = true; S.run(30); return S.hud(); })()", wait: W, shot: `b_${id}_000s` });
  for (let s = 10; s <= 180; s += 10) {
    const step = { eval: 'S.play(10, 5)' };
    if (s === 60 || s === 120 || s === 180) Object.assign(step, { wait: W, shot: `b_${id}_${String(s).padStart(3, '0')}s` });
    pieces.b.push(step);
  }
  pieces.b.push({ eval: '({ objectives: S.g.mission.objectives.map((o) => o.id + ":" + o.state) })' });
}

// c. The new things from where a player sees them (default preset, free flight in a breeze unless named).
const tank = "S.drv('garrison').tank";
const near = (e, n) => `(m) => { let best = 1e9; for (const c of S.drv('trains').cars) best = Math.min(best, Math.hypot(c.pose.e - (${e}), c.pose.n - (${n}))); return best < 40; }`;
const things = (pfx) => [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); S.feet()" },
  // Tank 217: out on its round, then behind it at a gull's height, from the air, and ridden.
  { eval: `S.until((m) => ${tank}.active && Math.hypot(${tank}.pose.e + 300, ${tank}.pose.n - 600) < 260, 900)` },
  { eval: `(() => { const p = ${tank}.pose; S.behind(p, 16, 3, 2); return [p.e, p.n, p.h, S.drv('garrison').stats]; })()`, wait: W, shot: `${pfx}c01_tank_behind_low` },
  { eval: `(() => { S.run(240); const p = ${tank}.pose; S.behind(p, -30, 28, 12); return [p.e, p.n, p.h]; })()`, wait: W, shot: `${pfx}c02_tank_from_air` },
  { eval: `(() => { const t = ${tank}; const p = t.pose; const m = S.g.mission; m.gull.spawn({ e: p.e, n: p.n, h: t.topAt(p.e, p.n) + 0.1 }, p.heading + 0.4, -0.1); m.gull.setMode(0); S.run(240); S.g.setCamera('chase'); S.run(30); return { gull: [m.gull.pos.e, m.gull.pos.n, m.gull.pos.h, m.gull.mode, m.gull.riding && m.gull.riding.id], tank: [p.e, p.n, p.h], stats: S.drv('garrison').stats, hud: S.hud() }; })()`, wait: W, shot: `${pfx}c03_tank_ridden` },
  // The guarded places: Dartmouth station's post and tower, Sandquay's with S-197, the boom and the picket boat; Kingswear's.
  { eval: 'S.at(-236, 404, 14, -267, 437)', wait: W, shot: `${pfx}c04_post_dartmouth_station_air` },
  { eval: 'S.stand(-262, 418, -270, 432)', wait: W, shot: `${pfx}c05_post_dartmouth_station_eye` },
  { eval: 'S.at(-290, 1130, 22, -345, 1180)', wait: W, shot: `${pfx}c06_post_sandquay_air` },
  { eval: 'S.at(-150, 1150, 5, -192, 1185)', wait: W, shot: `${pfx}c07_boom_picket_low` },
  { eval: 'S.at(25, 15, 16, 57, 42)', wait: W, shot: `${pfx}c08_post_kingswear_air` },
  // Kingswear's trains: at the platform from a gull's eye, the crossing shut, a train from the air.
  { eval: `S.until(${near(62, 112)}, 1500)` },
  { eval: "(() => { const c = S.drv('trains').cars[0].pose; return [S.stand(64, 108, c.e, c.n), c.e, c.n]; })()", wait: W, shot: `${pfx}c09_train_platform_eye` },
  { eval: "S.until((m) => S.drv('trains').roadShut, 1500)" },
  { eval: "(() => { const x = S.drv('trains').crossingAt; S.at(x.e - 22, x.n - 14, (S.g.mission.world.footAt(x.e, x.n)) + 9, x.e, x.n); return x; })()", wait: W, shot: `${pfx}c10_crossing_shut` },
  { eval: "(() => { const c = S.drv('trains').cars[0].pose; S.behind(c, -40, 30, 25); return [c.e, c.n]; })()", wait: W, shot: `${pfx}c11_train_air` },
  // The jets: a pass forced; the warning, the aircraft coming down the river, the wash behind.
  { eval: "(() => { S.at(-120, 380, S.g.mission.world.waterLevel + 25, -60, 900); const j = S.drv('jets'); j.nextAt = j.clock + 0.5; S.run(60); return S.hud(); })()" },
  { eval: "(() => { S.until((m) => m.jets.stats.passes > 0, 10); S.run(180); return { hud: S.hud(), cue: S.g.mission.jets.cue() }; })()", wait: W, shot: `${pfx}c12_jets_warning` },
  { eval: "(() => { const j = S.drv('jets'); const r = S.until((m) => j.movers.some((a) => a.active !== false && Math.hypot(a.pose.e + 120, a.pose.n - 380) < 420 && a.pose.n > 380), 30); const gu = S.g.mission.gull; return { r, hud: S.hud(), jets: j.movers.map((a) => [Math.round(a.pose.e), Math.round(a.pose.n), Math.round(a.pose.h)]), gull: [gu.pos.e, gu.pos.n, gu.pos.h] }; })()", wait: W, shot: `${pfx}c13_jets_coming` },
  { eval: "(() => { const r = S.until((m) => m.jets.stats.washes + m.jets.stats.strikes > 0 || S.drv('jets').movers.every((a) => a.pose.n < 300), 12); S.run(30); return { r, hud: S.hud(), stats: S.g.mission.jets.stats }; })()", wait: W, shot: `${pfx}c14_jets_after` },
  // The street's people: on foot among them on the South Embankment, an answer; from just above them.
  { eval: "(() => { S.stand(-287, 352, -284, 380); const r = S.until((m) => { const s = m.people.stats; return s.shooed + s.kicked + s.pelted + s.swatted + s.fed > 0; }, 30); return { r, stats: S.g.mission.people.stats, log: S.g.mission.people.log.slice(-6), hud: S.hud() }; })()", wait: W, shot: `${pfx}c15_people_answer_eye` },
  { eval: 'S.at(-270, 395, 6.5, -300, 430)', wait: W, shot: `${pfx}c16_people_embankment_low` },
  // The moored fleet off the town at a gull's eye, the swinging moorings from the air, Sandquay's yard.
  { eval: 'S.at(-215, 432, 2.5, -205, 445)', wait: W, shot: `${pfx}c17_moored_close` },
  { eval: 'S.at(-60, 560, 28, -150, 760)', wait: W, shot: `${pfx}c18_moorings_harbour_air` },
  { eval: 'S.at(-250, 1070, 18, -320, 1135)', wait: W, shot: `${pfx}c19_sandquay_yard_air` },
  { eval: 'S.stand(-305, 1120, -320, 1135)', wait: W, shot: `${pfx}c20_sandquay_yard_eye` },
  // The churches, each as itself, and the garrison's flag on St Saviour's.
  { eval: 'S.at(-365, 325, 26, -396, 346)', wait: W, shot: `${pfx}c21_st_saviours_air` },
  { eval: 'S.stand(-372, 336, -396, 346)', wait: W, shot: `${pfx}c22_st_saviours_eye` },
  { eval: 'S.at(500, -640, 30, 535, -670)', wait: W, shot: `${pfx}c23_st_petrox_air` },
  { eval: 'S.at(-1195, 455, 128, -1227, 481)', wait: W, shot: `${pfx}c24_st_clements_air` },
  { eval: 'S.at(-340, 30, 22, -362, 45)', wait: W, shot: `${pfx}c25_st_barnabas_air` },
  { eval: 'S.at(35, 75, 18, 64, 55)', wait: W, shot: `${pfx}c26_st_thomas_kingswear_air` },
  // The feet of the street's people at four moments a minute apart (free flight: nobody cleared).
  { eval: 'S.feet()' },
  { eval: 'S.run(3600); S.feet()' },
  { eval: 'S.run(3600); S.feet()' },
  { eval: 'S.run(3600); S.feet()' },
];
pieces.c = things('');
// h4. The same on the balanced preset (run.sh runs a piece named h… with ?quality=high).
pieces.h4 = things('h_').filter((s) => !s.shot || /c0[13579]|c1[0357]|c2[01]/.test(s.shot));

// j. Second look at what c's framings missed: a jet pass from the gull's own place over the river, a strike, the tank
// in a street, a train from the air, the crossing at a gull's eye, Sandquay's yard, a moored boat close to.
const lead = "S.drv('jets').movers[0].pose";
pieces.j = [
  { eval: helper },
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: "(() => { const m = S.g.mission; S.at(-70, 330, m.world.waterLevel + 22, -40, 1040, 0.05); const j = S.drv('jets'); S.p0 = m.jets.stats.passes; j.nextAt = j.clock + 0.5; const r = S.until((m) => m.jets.stats.passes > S.p0, 5); S.run(150); return { r, hud: S.hud(), cue: m.jets.cue() }; })()", wait: W, shot: 'j01_jets_warning_plate' },
  { eval: `(() => { const g = S.g.mission.gull; const r = S.until((m) => S.drv('jets').movers[0].active && ${lead}.n - g.pos.n < 700 && ${lead}.n > g.pos.n, 25); return { r, lead: [${lead}.e, ${lead}.n, ${lead}.h].map(Math.round), gull: [g.pos.e, g.pos.n, g.pos.h].map(Math.round), flock: S.g.mission.flock && S.g.mission.flock.circling && S.g.mission.flock.circling().length }; })()`, wait: W, shot: 'j02_jets_coming_700m' },
  { eval: `(() => { const g = S.g.mission.gull; const r = S.until((m) => Math.hypot(${lead}.e - g.pos.e, ${lead}.n - g.pos.n) < 160, 10); return { r, lead: [${lead}.e, ${lead}.n, ${lead}.h].map(Math.round), gull: [g.pos.e, g.pos.n, g.pos.h].map(Math.round) }; })()`, wait: W, shot: 'j03_jets_overhead' },
  { eval: `(() => { const g = S.g.mission.gull; S.run(90); return { stats: S.g.mission.jets.stats, hud: S.hud(), lead: [${lead}.e, ${lead}.n, ${lead}.h].map(Math.round) }; })()`, wait: W, shot: 'j04_jets_gone' },
  // A strike: the gull put in the aircraft's way at its height, a pass forced.
  { eval: "(() => { const m = S.g.mission; S.run(600); const j = S.drv('jets'); S.p0 = m.jets.stats.passes; j.nextAt = j.clock + 0.5; S.until((m) => m.jets.stats.passes > S.p0, 5); S.at(-25, 460, 44, -5, 780, 0); const r = S.until((m) => { m.gull.pos.e = -25; m.gull.pos.n = 460; m.gull.pos.h = 44; return m.jets.stats.strikes > 0 || Math.hypot(S.drv('jets').movers[0].pose.n - 460) < 3; }, 25); S.run(20); return { r, stats: m.jets.stats, alert: m.alert.name, mode: m.gull.mode, hud: S.hud() }; })()", wait: W, shot: 'j05_jets_strike' },
  { eval: 'S.run(120); S.hud()', wait: W, shot: 'j06_jets_strike_after' },
  // Tank 217 in a street, from just behind and above it at a gull's height.
  { eval: "S.until((m) => { const t = S.drv('garrison').tank; return t.active && Math.hypot(t.pose.e + 330, t.pose.n - 520) < 190; }, 900)" },
  { eval: "(() => { const p = S.drv('garrison').tank.pose; S.behind(p, 13, 4.5, 1.5); return [p.e, p.n, p.h]; })()", wait: W, shot: 'j07_tank_street' },
  { eval: "(() => { S.run(30); const p = S.drv('garrison').tank.pose; S.behind(p, -16, 3, 6); return [p.e, p.n, p.h]; })()", wait: W, shot: 'j08_tank_street_front' },
  // A train from the air, and the crossing shut at a gull's eye.
  { eval: `S.until(${near(62, 112)}, 1500)` },
  { eval: "(() => { const c = S.drv('trains').cars[0].pose; const w = S.g.mission.world; S.at(c.e - 45, c.n - 25, w.footAt(c.e, c.n) + 22, c.e, c.n, -0.35); return [c.e, c.n]; })()", wait: W, shot: 'j09_train_air' },
  { eval: "S.until((m) => S.drv('trains').roadShut, 1500)" },
  { eval: "(() => { const x = S.drv('trains').crossingAt; S.run(240); return [S.stand(x.e - 9, x.n - 7, x.e, x.n), x]; })()", wait: W, shot: 'j10_crossing_eye' },
  // Sandquay's yard, from above its apron and on it.
  { eval: 'S.at(-215, 1005, 14, -262, 1020, -0.3)', wait: W, shot: 'j11_sandquay_yard_air' },
  { eval: 'S.stand(-245, 1004, -262, 1012)', wait: W, shot: 'j12_sandquay_yard_eye' },
  // A moored boat close to (the nearest to the town's side), and two lying beside each other on a trot.
  { eval: "(() => { const d = S.drv('moorings'); let b = null, best = 1e9; for (const v of d.movers) { const k = Math.hypot(v.pose.e + 150, v.pose.n - 480); if (k < best) { best = k; b = v; } } const p = b.pose; S.at(p.e + 9, p.n - 7, S.g.mission.world.waterLevel + 2.2, p.e, p.n, -0.05); return [b.id, p.e, p.n]; })()", wait: W, shot: 'j13_moored_boat_close' },
];

// f, hf. The people's feet against what is drawn under them, at four moments a minute apart, both presets.
pieces.f = [{ eval: helper }, { eval: "S.open('free', 'breeze'); S.feet2()" }, { eval: 'S.run(3600); S.feet2()' }, { eval: 'S.run(3600); S.feet2()' }, { eval: 'S.run(3600); S.feet2()' }];
pieces.hf = pieces.f;
// f2. Who is off, and where (compact enough for the log): above by more than 0.15 m, and below by more than 0.5 m, at
// four moments a minute apart; a picture of the worst place for each.
pieces.f2 = [{ eval: helper }, { eval: "S.open('free', 'breeze'); 1" }];
for (let k = 0; k < 4; k++) pieces.f2.push({ eval: `S.run(${k ? 3600 : 0}); [S.g.mission.elapsed.toFixed(0), S.feet3(1, 0.15)]` }, { eval: 'S.feet3(-1, 0.5)' });

// t. The third review's views retaken under their own names, with its own helper and steps (tools/review3/*.json).
const r3 = (p) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'review3', `${p}.json`), 'utf8'));
const shotStep = (p, name) => {
  const s = r3(p).find((x) => x.shot === name);
  if (!s) throw new Error(`no ${name} in review3/${p}`);
  return s;
};
const helper3 = r3('c')[0].eval;
const freeOpen = { eval: "S.open('free', 'breeze'); 1" };
pieces.t = [{ eval: helper3 }];
// Ready gates (T-1).
for (const [id, name] of [['m1', 't04_ready_m1'], ['m3', 't21_ready_m3'], ['m4', 't22_ready_m4'], ['m6', 't24_ready_m6']]) {
  pieces.t.push({ eval: `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${T(id)}); return 1; })()` }, { eval: ready, wait: 9000, shot: name });
}
pieces.t.push(
  freeOpen,
  ...['t38_free_higher_ferry', 't39_free_sandquay', 't40_free_college', 't41_free_castle'].map((n) => shotStep('e', n)),
  freeOpen,
  ...['t42_eye_quay', 't45_eye_swimming_boatfloat'].map((n) => shotStep('f', n)),
  freeOpen,
  ...['k01_seven_stars_air', 'k03_cherub_street', 'k04_shops_duke_street', 'k05_shops_lower_street_low', 'k06_flag_royal_dart', 'k11_college_banner'].map((n) => shotStep('k', n)),
  ...['m02_guildhall', 'm03_pannier_market', 'm04_kingswear_station', 'm06_goods_yard', 'm07_castle_st_petrox', 'm08_duke_of_devonshire'].map((n) => shotStep('m', n)),
  shotStep('n', 'n02_eye_boat_float_rail'),
  ...['x01_seven_stars_front_east', 'x02_seven_stars_front_north', 'x07_moored_boat_close', 'x09c_boat_float_station_side'].map((n) => shotStep('x', n)),
  shotStep('d', 't26_m2_parade'),
  shotStep('d', 't31_m6_ferry'),
  shotStep('f', 't47_night_m6_town'),
  ...r3('o').slice(1),
  ...r3('g').slice(1),
);

for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).map((k) => `${k}.json`).join(' '));
