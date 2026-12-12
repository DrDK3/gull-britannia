// Agent look4's step files: node tools/look4/mk.cjs, then tools/look4/run.sh <url> <piece>… (one browser at a time).
// Pieces: `views` and `hviews` (before_/after_ by PFX in the environment when written; a piece whose name starts with
// h runs on the balanced preset), each the fifth review's views for V-19 (shops), V-20 (Sandquay), V-21 (the camera
// low), V-15 (the jets), V-17 (File 3's photograph) and the shade; `plates` and `hplates` play File 1 as the review's
// stranger to 90 s (V-13).
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review5', 'helper.js'), 'utf8');
const look3 = fs.readFileSync(path.join(__dirname, '..', 'look3', 'helper.js'), 'utf8');
const T = (s) => JSON.stringify(s);
const W = 9000;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const lead = "S.drv('jets').movers[0].pose";
const card = "(() => { const c = document.querySelector('.gb-overlay [role=\"dialog\"]'); return c ? c.innerText.slice(0, 600) : 'no card: ' + S.g.state.screen; })()";

/** Shops (V-19), Sandquay (V-20), the camera low (V-21), the shade, the jets (V-15), File 3's photograph (V-17). */
function views(pfx, only) {
  const s = (name) => `${pfx}${name}`;
  const all = [
    { eval: helper },
    { eval: look3 },
    { eval: "S.open('free', 'breeze'); S.sky(); 1" },
    // The first view after opening can come out black: look once first.
    { eval: 'S.at(-340, 300, 6, -350, 330)', wait: W, k: 'x' },
    // 1. Shops: the review's two, and each front square on; a street of them.
    { eval: 'S.at(-340, 300, 6, -350, 330)', wait: W, shot: s('s1_lower_street_low'), k: 's3' },
    { eval: 'S.stand(-372, 414, -425, 404)', wait: W, shot: s('s2_duke_street_eye'), k: 'sh' },
    { eval: 'S.cam([-337, 299, 5], [-337, 308, 4])', wait: W, shot: s('s3_tobacconist_front'), k: 's' },
    { eval: 'S.cam([-382, 418.5, 4.2], [-372, 413.2, 3.6])', wait: W, shot: s('s4_duke_street_front'), k: 's' },
    { eval: 'S.cam([-366, 421, 7], [-420, 404, 4])', wait: W, shot: s('s5_duke_street_along'), k: 's' },
    // 2. Sandquay: the review's eye view, the yard from the hotel's roof and from the berth, and from the air.
    { eval: 'S.stand(-245, 1004, -262, 1012)', wait: W, shot: s('q1_sandquay_eye'), k: 'q' },
    { eval: 'S.at(-300, 1150, 14, -300, 1200, -0.25)', wait: W, shot: s('q2_yard_from_roof'), k: 'q' },
    { eval: 'S.at(-225, 1172, 6, -300, 1190, -0.05)', wait: W, shot: s('q3_yard_from_berth'), k: 'q' },
    { eval: 'S.at(-230, 1130, 40, -310, 1190, -0.45)', wait: W, shot: s('q4_yard_air'), k: 'q' },
    { eval: 'S.at(-243.8, 993.5, 12, -261, 1040.5, -0.3)', wait: W, shot: s('q5_apron_along'), k: 'q' },
    { eval: 'S.at(-286, 1180, 11, -322, 1205, -0.2)', wait: W, shot: s('q6_north_yard'), k: 'q' },
    { eval: 'S.at(-285, 1228, 16, -325, 1203, -0.3)', wait: W, shot: s('q7_derrick'), k: 'qd' },
    // 3. The camera low and slow (the review's u09; u03 is s1).
    { eval: 'S.at(-330, 600, 4, -310, 700)', wait: W, shot: s('c1_north_embankment_low'), k: 'c' },
    // The shade: eight views, Files 5 (mist) and 6 (dusk) among them (s2 is the Duke Street pavement).
    { eval: 'S.stand(-287, 352, -284, 380)', wait: W, shot: s('d1_embankment_eye'), k: 'd' },
    { eval: 'S.at(-372, 380, 10, -380, 420, -0.3)', wait: W, shot: s('d2_fairfax_place'), k: 'd' },
    { eval: 'S.at(-300, 40, 8, -320, 70, -0.2)', wait: W, shot: s('d3_bayards_cove'), k: 'd' },
    { eval: 'S.at(20, 100, 15, 60, 60, -0.2)', wait: W, shot: s('d4_kingswear_fore_street'), k: 'd' },
    { eval: 'S.at(-200, 300, 20, -330, 330, -0.1)', wait: W, shot: s('d5_town_from_river'), k: 'd' },
    // V-15: a pass forced over the gull above the harbour (the review's j02 to j04).
    { eval: "(() => { const m = S.g.mission; S.at(-70, 330, m.world.waterLevel + 22, -40, 1040, 0.05); const j = S.drv('jets'); S.p0 = m.jets.stats.passes; j.nextAt = j.clock + 0.5; const r = S.until((m) => m.jets.stats.passes > S.p0, 5); S.run(150); return { r }; })()", k: 'j' },
    { eval: `(() => { const g = S.g.mission.gull; const r = S.until((m) => S.drv('jets').movers[0].active && ${lead}.n - g.pos.n < 700 && ${lead}.n > g.pos.n, 25); return { r }; })()`, wait: W, shot: s('j02_jets_coming_700m'), k: 'j' },
    { eval: `(() => { const g = S.g.mission.gull; const r = S.until((m) => Math.hypot(${lead}.e - g.pos.e, ${lead}.n - g.pos.n) < 160, 10); return { r }; })()`, wait: W, shot: s('j03_jets_overhead'), k: 'j' },
    { eval: 'S.run(90); 1', wait: W, shot: s('j04_jets_gone'), k: 'j' },
    // The shade in File 5's mist and File 6's dusk, from d5's place.
    { eval: "(() => { S.open('m5'); S.sky(); S.at(-200, 300, 20, -330, 330, -0.1); return S.g.sceneWeather().sunElevationDeg; })()", wait: 14000, shot: s('d6_m5_mist'), k: 'd' },
    { eval: "(() => { S.open('m6'); S.until((m) => m.elapsed >= 300, 320); S.sky(); S.at(-200, 300, 20, -330, 330, -0.1); return S.g.sceneWeather().sunElevationDeg; })()", wait: 14000, shot: s('d7_m6_dusk'), k: 'd' },
    // V-17: File 3 ended through the campaign suite's hook, its debrief and the photograph on it.
    { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m3'); S.st = null; return 1; })()", k: 'e' },
    { eval: ready, wait: 1500, k: 'e' },
    { eval: "(() => { S.g.begin('keys'); S.g.frozen = true; S.run(30); const g = S.g; const m = g.mission; m.skipTutorial?.(); m.delivered = true; m.homeEarly = true; m.completeMission(0.2); for (let i = 0; i < 900 && g.state.screen !== 'results'; i++) S.run(1); return g.state.screen; })()", k: 'e' },
    { eval: card, wait: 12000, k: 'e' },
    { eval: press('On to the debrief'), wait: 8000, shot: s('e1_m3_debrief'), k: 'e' },
    { eval: card, k: 'e' },
  ];
  return all.filter((x) => !x.k || !only || x.k === 'x' || only.includes(x.k)).map(({ k: _k, ...x }) => x);
}

/** V-13: File 1 from the title as the review's stranger, to 90 s. */
function plates(pfx) {
  const out = [
    { eval: helper, wait: 3000 },
    { eval: press('File 1'), wait: 3000 },
    { eval: press('Begin operation'), wait: 1000 },
    { eval: ready, wait: 3000 },
    { eval: press('Keyboard only'), wait: 2000 },
    { eval: 'S.g.frozen = true; S.run(30); 1' },
  ];
  for (let t = 10; t <= 90; t += 10) out.push({ eval: 'S.play(10, 5); 1' });
  out.push({ eval: 'S.hud()', wait: W, shot: `${pfx}p1_m1_090s` });
  out.push({ eval: "[...document.querySelectorAll('.gb-hud [class*=plate], .gb-hud section, .gb-hud aside')].map((e) => e.className + ': ' + e.innerText.slice(0, 60))" });
  return out;
}

/**
 * V-13 at a fixed moment: File 1 with its lessons skipped, the gull over the cove 12 m up beside the sentry, the
 * sentry tagged (his routine's plate up, the orders changing, his print due); a picture a second after and five after.
 */
function scene(pfx) {
  const sentry = 'S.g.mission.sentry';
  return [
    { eval: helper, wait: 3000 },
    { eval: press('File 1'), wait: 3000 },
    { eval: press('Begin operation'), wait: 1000 },
    { eval: ready, wait: 3000 },
    { eval: press('Keyboard only'), wait: 2000 },
    { eval: 'S.g.frozen = true; S.run(30); S.g.mission.skipTutorial(); S.g.mission.radioCleared(); S.run(60); 1' },
    { eval: `(() => { const p = ${sentry}.pos; S.at(p.e + 9, p.n - 6, p.h + 12, p.e, p.n, -0.5); S.run(30); return [p.e, p.n]; })()` },
    { eval: `(() => { const m = S.g.mission, s = ${sentry}; s.tagged = true; m.stats.tagged++; m.onTagged(s); S.run(60); return S.hud(); })()`, wait: W, shot: `${pfx}p2_m1_tagged_1s` },
    { eval: 'S.run(240); S.hud()', wait: W, shot: `${pfx}p2_m1_tagged_5s` },
    { eval: 'S.run(300); S.hud()', wait: W, shot: `${pfx}p2_m1_tagged_10s` },
    { eval: "[...document.querySelectorAll('.gb-hud [class*=plate], .gb-hud section, .gb-hud aside, .gb-print')].map((e) => e.className + ': ' + e.innerText.slice(0, 60))" },
  ];
}

const pfx = process.env.PFX || 'before_';
const only = process.env.ONLY ? process.env.ONLY.split(',') : undefined;
const pieces = { views: views(pfx, only), hviews: views(pfx.replace(/_$/, '_h_'), only), plates: plates(pfx), hplates: plates(pfx.replace(/_$/, '_h_')), scene: scene(pfx) };
for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).join(' '), 'prefix', pfx, only ? `only ${only}` : '');
