// Writes the step files for the ninth fresh-eyes review (agent critic9) into $RAW (they hold the bundled players, a
// megabyte each, so they are not kept): node tools/review9/mk.cjs, then tools/review9/run.sh <url> <piece>…
// The page's hands: tools/review8/helper.js (S), then, where a file is played, the tests' literal stranger itself
// (bundle.cjs, drive.js), so that the browser is played by the same player as the figures.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const T = (s) => JSON.stringify(s);
const RAW = process.env.RAW || '/tmp/claude-0/s/115872963749/scratchpad/agents/critic9/raw';
fs.mkdirSync(RAW, { recursive: true });
const helper = fs.readFileSync(path.join(__dirname, '..', 'review8', 'helper.js'), 'utf8');
const hands = path.join(RAW, 'hands.js');
execFileSync('node', [path.join(__dirname, 'bundle.cjs'), hands]);
const players = fs.readFileSync(hands, 'utf8') + '\n;globalThis.HANDS = HANDS;' + fs.readFileSync(path.join(__dirname, 'drive.js'), 'utf8');
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button ' + ${T(text)}; b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const W = +(process.env.WAIT_MS || 12000);
const text = (n) => `document.body.innerText.slice(0, ${n})`;
const logAll = '({ objectives: S.g.mission.objectives.map((o) => o.id + ":" + o.state), log: S.g.messages.log.map((l) => [+l.t.toFixed(0), l.kind, (l.speaker || "") + " " + l.text.slice(0, 160)]) })';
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
  // An eye on open ground near (e, n) whose line to the target is clear, tried in rings: never inside a wall or against one.
  see(e, n, r, dh, te, tn, tdh, clearTo) {
    const w = S.g.mission.world;
    const th = S.gr(te, tn) + tdh;
    let best, bd = 1e9, far, fl = 0;
    for (let de = -r; de <= r; de += 1) for (let dn = -r; dn <= r; dn += 1) {
      const x = e + de, y = n + dn, d = Math.hypot(de, dn);
      if (d > r || d >= bd) continue;
      const g = w.groundAt(x, y);
      if (g < w.waterLevel + 0.2 || w.cellTop(x, y) - g > 0.35) continue;
      const h0 = g + dh, L = Math.hypot(te - x, tn - y);
      let ok = true;
      for (let s = 0.7; s < L - (clearTo ?? 4) && ok; s += 0.5) {
        const k = s / L;
        if (w.footAt(x + (te - x) * k, y + (tn - y) * k) > h0 + (th - h0) * k - 0.05) ok = false;
        else if (ok && s / L > fl) { fl = s / L; far = [x, y]; }
      }
      if (ok) { bd = d; best = [x, y]; }
    }
    if (!best) best = far; // no whole line is clear: the eye that sees furthest towards it
    if (!best) return 'no clear eye';
    return S.cg(best[0], best[1], dh, te, tn, tdh) + ' from ' + best.join();
  },
}); 'ok'`;
module.exports = { T, helper, players, press, ready, W, text, logAll, cams, RAW };
if (require.main === module) {
  const pieces = require('./pieces.cjs');
  for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(RAW, `${k}.json`), JSON.stringify(v));
  console.log(Object.keys(pieces).join(' '));
}
