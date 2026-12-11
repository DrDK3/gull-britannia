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


// e. The ends. File 1 played to its end by the stranger (a real end: it is Compromised at about two and a half minutes),
// then each file ended for the picture through the campaign suite's own hooks (tests/e2e/campaign.e2e.cjs `win`):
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
for (let s = 0; s < 24; s++) pieces.e.push({ eval: "S.g.state.screen === 'playing' ? (S.play(10, 10).readings.map((r) => [r.t, r.objective, r.alert, r.radio, r.gull])) : S.g.state.screen" });
pieces.e.push({ eval: 'S.g.state.screen' }, ...sheets(1, 'lost'));
pieces.e.push({ eval: press('Try again'), wait: 2000 }, { eval: ready, wait: 1500 });
for (let n = 1; n <= 6; n++) {
  if (n > 1) pieces.e.push({ eval: `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('m${n}'); S.st = null; return 1; })()` }, { eval: ready, wait: 1500 });
  pieces.e.push({ eval: "(() => { S.g.begin('keys'); S.g.frozen = true; S.run(30); return 1; })()" }, { eval: win(n) }, ...sheets(n, 'won'));
}
pieces.e.push({ eval: press('Back to the files'), wait: 6000, shot: 'e_title_after' }, { eval: 'document.body.innerText.slice(0, 2500)' });

module.exports = { pieces, helper, look3, press, ready, W, T };
if (require.main === module) {
  for (const [k, steps] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(steps, null, 1) + '\n');
  console.log('wrote', Object.keys(pieces).map((k) => `${k}.json`).join(' '));
}
