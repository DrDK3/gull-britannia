// Builds the interface agent's steps files: node tools/interface/mk.cjs  (writes tools/interface/*.json)
//
// The same views before and after the interface pass (reports/agents/interface.md), at 960×540 unless said:
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4209/ docs/screenshots/interface/after tools/interface/menus.json
// landing.json is not the game: NOWAIT=1 QUERY='?landing' W=390 H=844.
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const T = (s) => JSON.stringify(s);
const runs = {};
// A button pressed by its words (a DOM click: a real one can time out on a loaded machine).
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
// Start a file (it opens on its Ready gate).
const start = (id) => `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${T(id)}); return 1; })()`;
// Take control with the keyboard; a few frames later (the lessons start with the first frames in flight), skip the
// file's lessons, and hold the game still.
const fly = [
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 3000 },
  { eval: "(() => { const g = S.g; g.frozen = true; g.mission.skipTutorial?.(); S.run(30); g.setCamera('chase'); return JSON.stringify(g.state.hud.lessons ?? null); })()" },
];
// The gull in the air at a place, looking along yaw (File 1's pose from tools/firstminute).
const pose = (e, n, dh, yaw, pitch) =>
  `(() => { const g = S.g; g.frozen = true; const m = g.mission; const w = m.world; const hh = Math.max(w.groundAt(${e}, ${n}), w.waterLevel) + ${dh}; m.gull.spawn({ e: ${e}, n: ${n}, h: hh }, ${yaw}, ${pitch}); m.gull.setMode(1); m.gull.airSpeed = 11; m.gull.flyDir = { e: Math.sin(${yaw}), n: Math.cos(${yaw}), h: 0 }; m.gull.vel = { e: 11 * Math.sin(${yaw}), n: 11 * Math.cos(${yaw}), h: 0 }; g.setCamera('chase'); S.run(2); return +hh.toFixed(1); })()`;
// Messages: the mission's own calls, drained by a few steps, then held on screen (messages.hold) for the shot.
const msg = (call) => `(() => { const g = S.g; g.messages.hold = false; g.mission.${call}; S.run(3); g.messages.hold = true; return 1; })()`;
const say = (who, text) => msg(`say(${T(who)}, ${T(text)})`);
const toast = (text, tone) => msg(`toast(${T(text)}, ${T(tone)})`);
const stamp = (text, tone) => msg(`banner(${T(text)}, ${T(tone)}, 30)`);

runs.menus = [
  { early: 'i01_loading' },
  { eval: h, wait: 3000, shot: 'i02_title' },
  { eval: press('File 1'), wait: 3000, shot: 'i03_briefing' },
  { eval: press('Back'), wait: 1500 },
  { eval: press('Settings'), wait: 2500, shot: 'i04_settings_remap' },
  { eval: press('Accessibility'), wait: 2500, shot: 'i05_settings_access' },
  { eval: press('Back'), wait: 1500 },
  { eval: press('Credits'), wait: 2500, shot: 'i06_credits' },
];

runs.gates = [
  { eval: h },
  { eval: start('m1') },
  { eval: ready, wait: 10000, shot: 'i07_ready_m1' },
  { eval: start('m6') },
  { eval: ready, wait: 10000, shot: 'i08_ready_m6' },
];

// File 1 by day: over the pale fronts of Bayard's Cove at noon, with Mother on the radio and a toast up; then paused.
runs.day = [
  { eval: h },
  { eval: start('m1') },
  { eval: ready, wait: 6000 },
  ...fly,
  { eval: pose(-300, 72, 7, -2.2, -0.3) },
  { eval: say('Mother', 'The garrison’s sugar. Borovsky takes four lumps. He would notice three.') },
  { eval: toast('Lunch secured', 'food'), wait: 4000, shot: 'i09_hud_day' },
  { eval: 'S.g.messages.hold = false; S.g.frozen = false; S.g.pause(); 1', wait: 4000, shot: 'i10_pause' },
];

// File 4 at dusk and File 6 at night, each with a radio line; File 6 with a stamp up.
runs.dusk = [
  { eval: h },
  { eval: start('m4') },
  { eval: ready, wait: 6000 },
  ...fly,
  { eval: say('Mother', 'You have it. Boat Float, the Dorothy May, the pot on her afterdeck. Stay high. Stay ordinary.'), wait: 4000, shot: 'i11_hud_dusk_m4' },
  { eval: start('m6') },
  { eval: ready, wait: 6000 },
  ...fly,
  { eval: say('Mother', 'One beak, Scrumpy. Set the dispatch down where he won’t find it, or come back for lunch afterwards.') },
  { eval: stamp('Spotted', 'bad'), wait: 4000, shot: 'i12_hud_night_m6' },
];

// File 2's watch plate (the column's clock and cue).
runs.watch = [
  { eval: h },
  { eval: start('m2') },
  { eval: ready, wait: 6000 },
  // The strike made the order of the moment, so that the watch carries the column's cue.
  { eval: "(() => { const g = S.g; g.begin('keys'); g.frozen = true; const m = g.mission; for (const o of m.objectives) if (o.state === 'active' && o.id !== 'strike' && !o.optional) o.state = 'done'; const s = m.objectives.find((o) => o.id === 'strike'); if (s) s.state = 'active'; S.run(600); g.setCamera('chase'); return [m.objectives.map((o) => o.id + ':' + o.state).join(' '), S.hud()]; })()" },
  { eval: toast('The column is forming', 'info'), wait: 4000, shot: 'i13_hud_watch_m2' },
  { eval: "document.querySelector('[data-hud=watch]')?.innerText ?? 'no watch'" },
];

// The end of File 1: the intercept, the debrief and the review.
runs.ends = [
  { eval: h },
  { eval: "S.g.startOperation('m1'); S.g.begin('keys'); S.g.frozen = true; S.g.mission.skipTutorial(); S.run(30); 1" },
  { eval: '(() => { const m = S.g.mission; S.g.frozen = true; m.delivered = true; m.lunchDone = true; for (let i = 0; i < 900 && S.g.state.screen !== "results"; i++) S.g.step(1/60); S.g.frozen = false; return S.g.state.screen; })()', wait: 6000, shot: 'i14_intercept' },
  { eval: press('On to the debrief'), wait: 4000, shot: 'i15_debrief' },
  { eval: press('On to the review'), wait: 4000, shot: 'i16_review' },
];

// The radio line at its largest, on each of its three backgrounds (File 1 over the river).
const subs = (bg) => [
  { eval: `(S.g.updateSettings({ subtitleSize: 1.75, subtitleBg: ${T(bg)} }), 1)` },
  { eval: say('Mother', 'You’ve taken the sugar. He won’t drink it without, and has gone to say so. Tradecraft, of a sort.'), wait: 4000, shot: `i18_sub_${bg}` },
];
runs.subs = [
  { eval: h },
  { eval: start('m1') },
  { eval: ready, wait: 6000 },
  ...fly,
  { eval: pose(-262, 300, 9, Math.PI, -0.45) },
  ...subs('plate'),
  ...subs('opaque'),
  ...subs('paper'),
  { eval: '(S.g.updateSettings({ subtitleSize: 1, subtitleBg: "plate" }), 1)' },
];

runs.landing = [{ wait: 3000, shot: 'i17_landing_phone' }];

// The busiest state there is, staged exactly as the layout suite stages it (tests/e2e/layout.e2e.cjs, stage()).
const layout = fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'e2e', 'layout.e2e.cjs'), 'utf8');
const stageSrc = layout.slice(layout.indexOf('function stage()'), layout.indexOf('return true;\n}', layout.indexOf('function stage()')) + 'return true;\n}'.length);
runs.busy = [
  { eval: h },
  { eval: start('m1') },
  { eval: ready, wait: 6000 },
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 3000 },
  { eval: `(${stageSrc})()`, wait: 8000, shot: 'i19_hud_busiest' },
];

// The paper plate, tried against the ink plate (body.gb-hud-paper in gull.css): noon over pale walls, dusk, night.
const paper = "(document.body.classList.add('gb-hud-paper'), 1)";
runs.trial = [
  { eval: h },
  { eval: start('m1') },
  { eval: ready, wait: 6000 },
  ...fly,
  { eval: pose(-300, 72, 7, -2.2, -0.3) },
  { eval: paper },
  { eval: say('Mother', 'The garrison’s sugar. Borovsky takes four lumps. He would notice three.') },
  { eval: toast('Lunch secured', 'food'), wait: 4000, shot: 't1_paper_day' },
  { eval: start('m4') },
  { eval: ready, wait: 6000 },
  ...fly,
  { eval: say('Mother', 'You have it. Boat Float, the Dorothy May, the pot on her afterdeck. Stay high. Stay ordinary.'), wait: 4000, shot: 't2_paper_dusk_m4' },
  { eval: start('m6') },
  { eval: ready, wait: 6000 },
  ...fly,
  { eval: say('Mother', 'One beak, Scrumpy. Set the dispatch down where he won’t find it, or come back for lunch afterwards.') },
  { eval: stamp('Spotted', 'bad'), wait: 4000, shot: 't3_paper_night_m6' },
];

// Three views to show that the sizes hold: run with W=1920 H=1080 and with W=640 H=360 (file names carry no size).
runs.sizes = [
  { eval: h },
  { eval: start('m1') },
  { eval: ready, wait: 8000, shot: 's1_ready_m1' },
  { ...fly[0], wait: 12000 },
  fly[1],
  { eval: pose(-300, 72, 7, -2.2, -0.3) },
  { eval: say('Mother', 'The garrison’s sugar. Borovsky takes four lumps. He would notice three.') },
  { eval: toast('Lunch secured', 'food'), wait: 20000, shot: 's2_hud_day' },
  { eval: 'S.g.messages.hold = false; S.g.frozen = false; S.g.pause(); 1', wait: 15000, shot: 's3_pause' },
];

for (const [name, steps] of Object.entries(runs)) fs.writeFileSync(path.join(__dirname, `${name}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log(Object.keys(runs).join(' '));
