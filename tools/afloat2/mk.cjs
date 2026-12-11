// Steps files for agent afloat2's pictures: node tools/afloat2/mk.cjs <set> [out.json], then tools/afloat2/run.sh.
// Sets: 'views' (the three review views first, then the moorings from the Embankment, the Lower Ferry and Kingswear,
// and Sandquay's yard), 'tide' (the same views of the harbour's swinging moorings at the ebb, turning and the flood),
// 'deck' (the gull stood on a swinging boat's deck, from the chase camera, through a turn). Free flight, the gull
// parked out of sight, the HUD hidden.
const fs = require('fs');
const path = require('path');
const helper = `const g = window.__gull.game; window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 look(p, t) { g.frozen = true; const m = g.mission; m.gull.spawn({ e: p[0], n: p[1], h: p[2] + 40 }, 0, 0); m.gull.setMode(1); m.gull.launched = true; S.run(2); m.gull.pos.e = p[0]; m.gull.pos.n = p[1]; m.gull.pos.h = p[2] + 40; g.view.freeCamera(p, t); S.run(1); g.view.freeCamera(p, t); return p.map(Math.round); },
 tide(k, settle) { const geo = g.data.geo; g.mooringStream = (t, e, n) => { const d = geo.streamPattern(n, e).tidal; return { e: d.e * k, n: d.n * k }; }; const d = g.mission.world.movers.driver('moorings'); if (settle) d.reset(g.mission.world.movers.t, g.mission.world.waterLevel); return k; },
 swingers() { const d = g.mission.world.movers.driver('moorings'); return d.swinging.length; },
 stand(e, n, brg, hd = 0) { g.frozen = true; const m = g.mission; const w = m.world; let p = w.highestNear(e, n, 1.2); for (const d of [2, -2, 1, -1, 2.8, -2.8, 0]) { const pe = e + Math.sin(hd) * d; const pn = n + Math.cos(hd) * d; const s = w.surfaceAt(pe, pn); if (!s.water && s.h < w.waterLevel + 3) { p = { e: pe, n: pn, h: s.h }; break; } } m.gull.spawn({ e: p.e, n: p.n, h: p.h + 0.3 }, brg * Math.PI / 180, -0.1); m.gull.setMode(0); S.run(50); g.setCamera('chase'); S.run(30); return { at: [+m.gull.pos.e.toFixed(1), +m.gull.pos.n.toFixed(1), +m.gull.pos.h.toFixed(1)], mode: m.gull.mode }; },
}; { const st = document.createElement('style'); st.textContent = 'body * { visibility: hidden } canvas { visibility: visible }'; document.head.appendChild(st); } S.g.messages.hold = false; S.g.startOperation('free', 'breeze'); S.g.begin('keys'); S.g.frozen = true; S.run(30); 'ok'`;
// [name, camera [e, n, h], target [e, n, h]]
const VIEWS = [
  ['r38_higher_ferry', [-150, 1150, 22], [60, 930, 0]],
  ['r06_station_roofs', [-345, 300, 28], [-110, 600, 0]],
  ['r39_sandquay', [-205, 955, 25], [-290, 1085, 2]],
  ['v1_embankment', [-215, 610, 7], [10, 760, 0]],
  ['v2_lower_ferry', [-150, 160, 16], [-40, 380, 0]],
  ['v3_kingswear', [200, 560, 22], [30, 800, 0]],
  ['v4_sandquay_yard', [-225, 1000, 16], [-275, 1035, 2]],
];
const TIDE_VIEWS = [
  ['t1_trots_embankment', [-200, 640, 30], [20, 760, 0]],
  ['t2_lower_ferry', [-170, 230, 35], [-50, 360, 0]],
];
const W = 9000;
const set = process.argv[2] || 'views';
const steps = [{ eval: helper, wait: 6000 }];
if (set === 'views') {
  for (const [id, p, t] of VIEWS) steps.push({ eval: `S.tide(0.4, true); S.look(${JSON.stringify(p)}, ${JSON.stringify(t)})`, wait: W, shot: id });
} else if (set === 'tide') {
  for (const [id, p, t] of TIDE_VIEWS) {
    steps.push({ eval: `S.tide(0.4, true); S.look(${JSON.stringify(p)}, ${JSON.stringify(t)})`, wait: W, shot: `${id}_a_ebb` });
    // The flood makes: each boat comes round at her own pace (90 to 240 s): a minute and a half in.
    steps.push({ eval: `S.tide(-0.4, false); S.run(90 * 60); S.look(${JSON.stringify(p)}, ${JSON.stringify(t)})`, wait: W, shot: `${id}_b_turning` });
    steps.push({ eval: `S.tide(-0.4, true); S.look(${JSON.stringify(p)}, ${JSON.stringify(t)})`, wait: W, shot: `${id}_c_flood` });
  }
} else if (set === 'deck') {
  const [e, n] = (process.argv[4] || '0,0').split(',').map(Number);
  steps.push({ eval: `S.tide(0.4, true); S.run(2); const b = S.g.mission.world.movers.driver('moorings').swinging.reduce((a, x) => (Math.hypot(x.buoy[0] - ${e}, x.buoy[1] - ${n}) < Math.hypot(a.buoy[0] - ${e}, a.buoy[1] - ${n}) ? x : a)).m; S.stand(b.pose.e, b.pose.n, 0, b.pose.heading)`, wait: W, shot: 'd1_on_deck_ebb' });
  steps.push({ eval: `S.tide(-0.4, false); S.run(60 * 60); 'turning'`, wait: W, shot: 'd2_on_deck_turning' });
  steps.push({ eval: `S.run(120 * 60); 'later'`, wait: W, shot: 'd3_on_deck_flood' });
}
const out = process.argv[3] && process.argv[3] !== '-' ? process.argv[3] : path.join(__dirname, `${set}.json`);
fs.writeFileSync(out, JSON.stringify(steps, null, 1));
console.log(out, steps.length);
