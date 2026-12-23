// The batteries' crews at the klaxon (the lead; the last of O-79): node tools/launchers/crew.cjs writes crew.json, the
// steps for tools/shoot.cjs (run it once plain and once with GFX=balanced; one browser at a time). At the park's
// battery and at the hill's: the gull is held to the east until the site wakes and three seconds more, and then each
// man is taken from five metres, from the side away from the gull: field glasses pointing it out, the duty officer
// writing it down. Each step prints the man's pose and phase, so a picture can be checked against the game's state.
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review4', 'helper.js'), 'utf8');
const look3 = fs.readFileSync(path.join(__dirname, '..', 'look3', 'helper.js'), 'utf8');
const W = 9000;
const CREW_GROUP = 7000000; // BATTERY_CREW_GROUP, src/gull/game/battery.ts
const SITES = {
  park: { id: 's125', c: [-292, 812], east: [-112, 812], up: 45, men: { glasses: 4, clipboard: 3 } },
  hill: { id: 's75', c: [-1215, -350], east: [-1015, -350], up: 60, men: { glasses: 0, clipboard: 1, gate: 2 } },
};
const hold = `S.hold = (e, n, up, s) => { const m = S.g.mission; const w = m.world; const h = w.footAt(e, n) + up; for (let i = 0; i < s * 60; i++) { const g = m.gull; if (g.mode !== 1) g.setMode(1); g.launched = true; g.pos.e = e; g.pos.n = n; g.pos.h = h; g.vel = { e: 0, n: 0, h: 0 }; S.run(1); } return S.drv('sam').run(S.site).wake; }; 1`;
// Held until the site is awake, then three seconds: every man called is at his answer.
const wake = (s) =>
  `(() => { const r = S.drv('sam').run(S.site); let t = 0; while (r.wake !== 'awake' && t < 16) { S.hold(${s.east[0]}, ${s.east[1]}, ${s.up}, 0.25); t += 0.25; } S.hold(${s.east[0]}, ${s.east[1]}, ${s.up}, 3); const p = S.drv('people'); return { wake: r.wake, after: t, called: p.called, crew: S.g.mission.sam.stats.crew, men: p.folk.filter((f) => f.group >= ${CREW_GROUP} && f.group < ${CREW_GROUP} + 5).map((f) => [f.group - ${CREW_GROUP}, f.pose, f.phase]) }; })()`;
// The camera five metres from a man, on the side away from the gull and a little round, looking past him at it.
const man = (k, round, far = 5) =>
  `(() => { const f = S.drv('people').folk.find((x) => x.group === ${CREW_GROUP + k}); const p = f.mover.pose; const g = S.g.mission.gull.pos; const b = Math.atan2(g.e - p.e, g.n - p.n); const a = b + Math.PI + ${round}; S.cam([p.e + Math.sin(a) * ${far}, p.n + Math.cos(a) * ${far}, p.h + 1.9], [p.e + Math.sin(b) * 1.5, p.n + Math.cos(b) * 1.5, p.h + 1.45]); S.run(1); return { k: ${k}, pose: f.pose, phase: f.phase, t: +f.t.toFixed(2), at: [+p.e.toFixed(1), +p.n.toFixed(1), +p.h.toFixed(1)] }; })()`;

const steps = [{ eval: helper }, { eval: look3 }, { eval: hold }, { eval: "S.open('free', 'breeze'); S.run(60 * 30); S.drv('sam').wakeFire = 0; 1" }];
for (const [name, s] of Object.entries(SITES)) {
  steps.push({ eval: `S.site = '${s.id}'; 1` });
  // At rest first: the same two views, to set beside the answer.
  steps.push({ eval: `(() => { S.g.mission.sam.following = () => false; S.hold(${s.east[0]}, ${s.east[1]}, ${s.up}, 2); return 1; })()` });
  steps.push({ eval: man(s.men.glasses, 0.75), wait: W, shot: `crew_${name}_glasses_rest` });
  steps.push({ eval: `(() => { delete S.g.mission.sam.following; return 1; })()` });
  steps.push({ eval: wake(s) });
  steps.push({ eval: man(s.men.glasses, 0.75), wait: W, shot: `crew_${name}_glasses` });
  steps.push({ eval: man(s.men.clipboard, -0.75), wait: W, shot: `crew_${name}_clipboard` });
  if (s.men.gate !== undefined) steps.push({ eval: man(s.men.gate, 0.6, 6), wait: W, shot: `crew_${name}_gate` });
}
fs.writeFileSync(path.join(__dirname, 'crew.json'), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote crew.json:', steps.filter((s) => s.shot).length, 'pictures');
