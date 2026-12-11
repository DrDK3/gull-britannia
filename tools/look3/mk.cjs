// Agent look3's step files: node tools/look3/mk.cjs, then tools/look3/run.sh <url> <piece>… (one browser at a time).
// Each piece retakes the fourth review's views for U-9, U-10, U-11, U-16 and U-18 under a prefix (before_ or after_;
// a piece whose name starts with h runs on the balanced preset and its pictures are named h_…), and measures U-14 (the
// people's feet against footAt and against the drawn ground, by rays through the scene) at 0, 60, 120 and 181 s.
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review4', 'helper.js'), 'utf8');
const mine = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');
const W = 9000;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const lead = "S.drv('jets').movers[0].pose";

function views(pfx) {
  const s = (name) => `${pfx}${name}`;
  return [
    { eval: helper },
    { eval: mine },
    // U-9: the boom and the picket boat low and from 150 m; Dartmouth station's tower at the gull's eye.
    { eval: "S.open('free', 'breeze'); 1" },
    // (The first view after opening can be taken before the town is drawn: look there once first.)
    { eval: 'S.at(-150, 1150, 5, -192, 1185)', wait: W },
    { eval: 'S.at(-150, 1150, 5, -192, 1185)', wait: W, shot: s('c07_boom_picket_low') },
    { eval: 'S.at(-55, 1110, 22, -192, 1180, -0.12)', wait: W, shot: s('c07b_boom_150m') },
    { eval: 'S.stand(-262, 418, -270, 432)', wait: W, shot: s('c05_post_dartmouth_station_eye') },
    { eval: 'S.at(-236, 404, 14, -267, 437)', wait: W, shot: s('c04_post_dartmouth_station_air') },
    // U-10: a pass forced over the gull above the harbour (the review's j01 to j04).
    { eval: "(() => { const m = S.g.mission; S.at(-70, 330, m.world.waterLevel + 22, -40, 1040, 0.05); const j = S.drv('jets'); S.p0 = m.jets.stats.passes; j.nextAt = j.clock + 0.5; const r = S.until((m) => m.jets.stats.passes > S.p0, 5); S.run(150); return { r }; })()" },
    { eval: `(() => { const g = S.g.mission.gull; const r = S.until((m) => S.drv('jets').movers[0].active && ${lead}.n - g.pos.n < 700 && ${lead}.n > g.pos.n, 25); return { r, lead: [${lead}.e, ${lead}.n, ${lead}.h].map(Math.round) }; })()`, wait: W, shot: s('j02_jets_coming_700m') },
    { eval: `(() => { const g = S.g.mission.gull; const r = S.until((m) => Math.hypot(${lead}.e - g.pos.e, ${lead}.n - g.pos.n) < 160, 10); return { r, lead: [${lead}.e, ${lead}.n, ${lead}.h].map(Math.round) }; })()`, wait: W, shot: s('j03_jets_overhead') },
    { eval: 'S.run(90); 1', wait: W, shot: s('j04_jets_gone') },
    // Against the hill: a second pass seen from the Kingswear shore, looking west across the river at Dartmouth's hill.
    { eval: "(() => { const m = S.g.mission; S.run(900); S.at(60, 700, m.world.waterLevel + 10, -250, 820, 0.02); const j = S.drv('jets'); S.p0 = m.jets.stats.passes; j.nextAt = j.clock + 0.5; S.until((m) => m.jets.stats.passes > S.p0, 5); const r = S.until((m) => { const a = S.drv('jets').movers[0]; m.gull.pos.e = 60; m.gull.pos.n = 700; m.gull.pos.h = m.world.waterLevel + 10; return a.active && a.pose.n < 930; }, 40); S.run(1); return { r, lead: [" + lead + ".e, " + lead + ".n, " + lead + ".h].map(Math.round) }; })()", wait: W, shot: s('j05_jets_against_hill') },
    { eval: 'S.run(60); 1', wait: W, shot: s('j06_jets_hill_after') },
    // U-14: the people's feet, four moments a minute apart (free flight in a breeze: nobody cleared).
    { eval: "S.open('free', 'breeze'); S.feetDrawn(14)" },
    { eval: 'S.run(3600); S.feetDrawn(14)' },
    { eval: 'S.run(3600); S.feetDrawn(14)' },
    { eval: 'S.run(3660); S.feetDrawn(14)' },
    // U-16: File 3's Ready gate.
    { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m3'); return 1; })()" },
    { eval: ready, wait: 9000, shot: s('t21_ready_m3') },
    // U-18: the Custom Houses from the quay lamp (the review's a06_m1_090s), and at the gull's eye on the quay.
    { eval: "S.open('m1'); S.at(-309.5, 64.5, 8.2, -321, 52, -0.1)", wait: W, shot: s('a06_custom_house_lamp') },
    { eval: 'S.stand(-311.2, 49.5, -318, 51.6)', wait: W, shot: s('a07_old_custom_house_eye') },
    { eval: 'S.stand(-314.2, 61.2, -320.6, 59.4)', wait: W, shot: s('a08_custom_house_eye') },
    // U-11: File 6 at its start, middle and end from the same place, the sky pushed to the scene each time.
    { eval: "(() => { S.open('m6'); const el = S.sky(); S.at(-200, 200, 30, -300, 330); return { el, t: S.g.mission.elapsed }; })()", wait: 14000, shot: s('o00_m6_start') },
    { eval: "(() => { S.until((m) => m.elapsed >= 300, 320); const el = S.sky(); S.at(-200, 200, 30, -300, 330); return { el, t: S.g.mission.elapsed, screen: S.g.state.screen }; })()", wait: 14000, shot: s('o01_m6_middle') },
    { eval: "(() => { S.until((m) => m.elapsed >= 590, 300); const el = S.sky(); S.at(-200, 200, 30, -300, 330); return { el, t: S.g.mission.elapsed, screen: S.g.state.screen }; })()", wait: 14000, shot: s('o02_m6_end') },
    { eval: "(() => { S.at(-60, -40, 40, 120, -560, -0.08); return 1; })()", wait: 12000, shot: s('o03_m6_end_mouth') },
  ];
}

const fix = (pfx) => views(pfx).filter((x, i) => i < 2 || /j0[56]|a0[678]/.test(x.shot || x.eval) || x.eval === "S.open('free', 'breeze'); 1" || x.eval.startsWith("S.open('m1')"));
const feet = (pfx) => views(pfx).filter((x, i) => i < 2 || /feetDrawn/.test(x.eval));
const pieces = { feet: feet(''), hfeet: feet(''), feet2: feet(''), hfeet2: feet(''), before2: fix('before_'), hbefore2: fix('before_h_'), before: views('before_'), after: views('after_'), hbefore: views('before_h_'), hafter: views('after_h_') };
for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).join(' '));
