// Writes the step files for agent finder's pictures (File 8 found, played and dressed; the title): node tools/finder/mk.cjs
// Then, one at a time: tools/finder/run.sh <url> <piece>… (waits for the machine's browser to be free; PNGs to $RAW,
// 960×540 JPEGs in docs/screenshots/finder). The page helper is the eighth review's (tools/review8/helper.js).
// Pieces: b… on the balanced preset (?quality=high), p… on the default (performance), t… the title (w×h in the name).
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review8', 'helper.js'), 'utf8');
const cams = `Object.assign(window.S, {
  ca(p, t) { const g = S.g; g.frozen = true; g.view.freeCamera(p, t); const d = g.view.dart; if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(g.view.camera, 99); return 1; },
  gr(e, n) { return S.g.mission.world.groundAt(e, n); },
}); 1`;
const W = 9000;
const at = (u, i) => `S.g.mission.at([${u}, ${i}])`;
const stand = (u, i, tu, ti) => `(() => { const m = S.g.mission; const P = window.__passageAt; const a = P(${u}, ${i}); const b = P(${tu}, ${ti}); const r = S.stand(a[0], a[1], b[0], b[1]); S.g.setCamera('chase'); S.run(30); return [r, S.hud().prompt, S.hud().objective]; })()`;
// passageAt, for free flight (no M8 in it): the battery's frame from passages.ts.
const pa = `window.__passageAt = (u, i) => { const o = [545.3, -696.8], e = [557.5, -687.3]; const L = Math.hypot(e[0] - o[0], e[1] - o[1]); const ue = (e[0] - o[0]) / L, un = (e[1] - o[1]) / L; return [o[0] + ue * u - un * i, o[1] + un * u + ue * i]; }; 1`;
const flight = (tag) => [
  { eval: helper },
  { eval: cams },
  { eval: pa },
  { eval: "S.open('free', 'breeze'); S.run(120); 1", wait: 2000 },
  // The gull hung out at sea off the battery, so that the battery's gull is listed; the camera from the sea.
  { eval: "(() => { S.at(640, -800, 40, 550, -690); S.until((m) => { const s = m.elapsed % 25.6; return s > 13.2 && s < 13.4; }, 30); const P = window.__passageAt; const a = P(9, -60), b = P(8, 0); return S.ca([a[0], a[1], 22], [b[0], b[1], 17]); })()", wait: W, shot: `${tag}_00_battery_from_sea` },
  { eval: "(() => { const P = window.__passageAt; const a = P(7, -22), b = P(7, 2); return S.ca([a[0], a[1], 18.5], [b[0], b[1], 16.6]); })()", wait: W, shot: `${tag}_01_gunports_near` },
  { eval: stand(6.4, 2.0, 6.4, 4.0), wait: W, shot: `${tag}_02_found` },
  { eval: stand(10.4, 1.8, 11.5, 3.0), wait: W, shot: `${tag}_03_casemate3` },
  { eval: stand(-2.2, 6.3, -2.2, 3.5), wait: W, shot: `${tag}_04_magazine` },
  { eval: stand(-1.0, 7.4, 6.0, 7.4), wait: W, shot: `${tag}_05_passage` },
  { eval: "S.g.toTitle(); 1", wait: 3000 },
  { eval: "S.open('m8'); S.g.frozen = true; S.run(240); S.hud()", wait: W, shot: `${tag}_06_start` },
  { eval: stand(5.6, 7.35, 5.3, 1.85), wait: W, shot: `${tag}_07_doorway` },
  { eval: "(() => { const m = S.g.mission; const a = m.at([3.75, 3.0]); const b = m.at([2.4, 3.0]); S.stand(a.e, a.n, b.e, b.n); S.until((x) => x.atDesk(), 40); m.interact(); S.until((x) => x.onPenTrip(), 60); S.run(60); return [S.hud().prompt, m.penTrip]; })()", wait: W, shot: `${tag}_08_pen` },
  { eval: "(() => { const m = S.g.mission; S.until((x) => x.atGun() && x.penFoundAt >= 0, 80); return S.hud().prompt; })()" },
  { eval: stand(5.3, 3.5, 5.3, 2.8), wait: W, shot: `${tag}_09_table` },
];
const pieces = {
  b: flight('b'),
  p: flight('p'),
};
const title = (tag) => [
  { eval: "(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: [], found: [] } }); return 1; })()", wait: 4000, shot: `${tag}_fresh` },
  { eval: "(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: [], found: ['m8'] } }); return 1; })()", wait: 4000, shot: `${tag}_found` },
  { eval: "(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: ['m1','m2','m3','m4','m5','m6','m7'], found: ['m8'] } }); return 1; })()", wait: 4000, shot: `${tag}_complete` },
  { eval: "(() => { const c = document.querySelector('.gb-card.gb-menu'); return [c.scrollHeight, c.clientHeight]; })()" },
];
pieces.t1280 = title('t1280');
pieces.t960 = title('t960');
for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1));
console.log(Object.keys(pieces).join(' '));
