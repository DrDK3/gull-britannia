// The photographs round's step files (tools/shoot.cjs). Run: node tools/photographs/mk.cjs, then
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4225/ <outdir> tools/photographs/<name>.json
// The helper `S` is the review's (tools/review2/mk.cjs), plus:
//   S.ready(id)        open a file at its Ready gate and let the cast's prints be taken (real frames, the slip up)
//   S.fly()            take control, skip File 1's lessons, step frozen
//   S.meet(key)        pose the gull in the air 12 m from one of the cast, facing them, and let the game run
//   S.prints()         what has been taken: ids, captions, sizes and what each cost
//   S.wall()           lay every print taken so far out on the page, full size (the last step of a run: it covers the game)
const fs = require('fs');
const path = require('path');

const base = JSON.parse(fs.readFileSync(path.join(__dirname, '../review2/f.json'), 'utf8'))[0].eval;
const extra = `
Object.assign(window.S, {
 ready(id) { const g = window.__gull.game; g.frozen = false; g.messages.hold = false; g.startOperation(id); return id; },
 fly() { const g = window.__gull.game; g.begin('keys'); g.frozen = true; if (g.mission.skipTutorial) g.mission.skipTutorial(); S.run(30); g.setCamera('chase'); return S.hud(); },
 meet(key, back, dh) { const g = window.__gull.game; const p = key ? g.photographer.cast.find((c) => c.id.endsWith(':' + key)) : g.photographer.cast[0]; const at = p.shot.at; const dx = p.shot.eye.e - at.e, dn = p.shot.eye.n - at.n; const L = Math.hypot(dx, dn) || 1; S.air(at.e + dx / L * (back ?? 25), at.n + dn / L * (back ?? 25), dh ?? 10, at.e, at.n, -0.3); return p.id; },
 prints() { const g = window.__gull.game; return { prints: g.state.prints.map((p) => [p.id, p.caption, p.url ? Math.round(p.url.length * 0.75 / 1024) + ' KB' : 'none']), log: g.printLog.map((l) => [l.id, Math.round(l.ms) + ' ms', Math.round(l.waitMs) + ' ms back, ' + l.frames + ' frames', Math.round(l.developMs) + ' ms dev', l.calls + ' calls', l.triangles + ' tris', l.during]), on: g.state.print?.id, queue: g.showQueue.map((p) => p.id), toTake: g.toTake.map((p) => p.id), noticers: g.state.hud.noticers.length, stamp: !!g.state.msg.stamp, gateFrames: g.gateFrames }; },
 end(outcome) { const g = window.__gull.game; const m = g.mission; g.frozen = true; if (outcome === 'compromised') m.compromise(0.1); else m.completeMission(0.1); for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60); g.frozen = false; return g.state.screen; },
 click(text) { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(text) && !x.disabled); if (!b) return 'no button ' + text; b.click(); return text; },
 wall() { const g = window.__gull.game; const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#555;display:flex;flex-wrap:wrap;gap:8px;padding:8px;overflow:auto'; for (const p of g.state.prints) { const f = document.createElement('figure'); f.style.cssText = 'margin:0;background:#fbf7ec;padding:6px;font:13px monospace;width:300px'; f.innerHTML = '<img style="width:100%;display:block" src="' + p.url + '"><figcaption>' + p.caption + '</figcaption>'; d.appendChild(f); } document.body.appendChild(d); return g.state.prints.length; },
}); 'ok'`;

const write = (name, steps) => fs.writeFileSync(path.join(__dirname, `${name}.json`), JSON.stringify([{ eval: base }, { eval: extra }, ...steps], null, 1));

// A first look: File 1's gate takes the cast's prints; then Borovsky's print comes on in play; then all of them laid out.
write('first', [
  { eval: "S.ready('m1')", wait: 20000, shot: 'p01_ready_m1' },
  { eval: 'S.prints()' },
  { eval: 'S.fly()' },
  { eval: "S.meet('borovsky', 12, 6)", wait: 4000, shot: 'p02_m1_print' },
  { eval: 'S.prints()' },
  { eval: 'S.wall()', wait: 1000, shot: 'p03_wall' },
]);

// What a print costs, against an ordinary frame, at the Ready gate (the cast's three), with the parts of a print.
const FRAME = `(() => { const g = window.__gull.game; const t = []; for (let i = 0; i < 3; i++) { const a = performance.now(); g.renderFrame(0); g.view.renderer.getContext().finish(); t.push(Math.round(performance.now() - a)); } return { frame: t, calls: g.view.renderer.info.render.calls, tris: g.view.renderer.info.render.triangles }; })()`;
const AGAIN = `(() => { const g = window.__gull.game; const out = []; for (const p of g.photographer.cast) { const a = performance.now(); const r = g.view.takePrint(p.shot, [g.model.root]); const b = performance.now(); g.view.renderer.getContext().finish(); const px = r.poll(); out.push([p.id, Math.round(r.ms) + ' ms to draw', Math.round(performance.now() - b) + ' ms for the card', px ? 'read' : 'not read', r.calls + ' calls', r.triangles + ' tris']); if (!px) r.drop(); } return out; })()`;
write('cost', [{ eval: "S.ready('m1')", wait: 25000 }, { eval: 'S.prints()' }, { eval: FRAME }, { eval: FRAME }, { eval: AGAIN }, { eval: AGAIN }]);

// Every file: the cast's prints taken at the gate, the first of them on screen in play, the end sheets (complete) with
// their prints, Form 7G's page of prints at the end. Then the compromised endings (endings.json).
const FILES = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
const files = [];
for (const id of FILES) {
  files.push({ eval: `S.ready('${id}')`, wait: 30000, shot: id === 'm1' ? `${id}_ready` : undefined });
  files.push({ eval: 'S.fly() && S.meet()', wait: 30000 });
  files.push({ eval: 'S.prints()', wait: 500, shot: `${id}_print_in_play` });
  files.push({ eval: "S.end('complete')", wait: 15000, shot: `${id}_intercept` });
  files.push({ eval: "S.click('On to the debrief')", wait: 4000, shot: `${id}_debrief` });
}
files.push({ eval: "S.click('Afterwards') && S.click('On to the review')", wait: 4000 });
files.push({ eval: "S.click('On to the review')", wait: 3000 });
files.push({ eval: "S.click('Form 7G')", wait: 5000, shot: 'form7g' });
files.push({ eval: "(() => { const el = document.querySelector('[data-prints]'); el?.scrollIntoView(); return !!el; })()", wait: 3000, shot: 'form7g_prints' });
files.push({ eval: 'S.prints()' });
files.push({ eval: 'S.wall()', wait: 2000, shot: 'wall' });
write('files', files.map((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined))));

const endings = [];
for (const id of FILES) {
  endings.push({ eval: `S.ready('${id}')`, wait: 15000 });
  endings.push({ eval: "S.fly() && S.end('compromised')", wait: 40000, shot: `${id}_intercept_lost` });
}
write('endings', endings);

// The gull on her feet and on the water, the review's stands (tools/review2/f.json), and on File 1's table.
write('ground', [
  { eval: "S.open('free', 'breeze'); 1" },
  { eval: 'S.stand(-352, 392, -300, 394)', wait: 12000, shot: 'g42_eye_quay' },
  { eval: 'S.roof(-396, 346, -330, 400)', wait: 12000, shot: 'g43_eye_roof_stsaviours' },
  { eval: 'S.stand(-392, 409, -402, 413)', wait: 12000, shot: 'g44_eye_pavement_duke' },
  { eval: 'S.swim(-290, 395, -320, 394)', wait: 12000, shot: 'g45_eye_swimming_boatfloat' },
  { eval: "S.open('m1'); (() => { const m = S.g.mission; const t = m.props.find((p) => p.id === 'table').pos; const b = m.guards.find((x) => x.id === 'borovsky').pos; S.g.frozen = true; m.gull.spawn({ e: t.e, n: t.n, h: t.h + 0.9 }, Math.atan2(b.e - t.e, b.n - t.n), -0.12); m.gull.setMode(0); S.run(40); S.g.setCamera('chase'); S.g.frozen = false; return S.hud(); })()", wait: 8000, shot: 'g_m1_table' },
]);

// One print and one end sheet, for the other preset (QUERY='?quality=high'), other sizes, and reduced motion ('one_reduced').
const one = (pre) => [
  ...pre,
  { eval: "S.ready('m1')", wait: 30000 },
  { eval: "S.fly() && S.meet('borovsky', 12, 6)", wait: 30000, shot: 'one_print_in_play' },
  { eval: 'S.prints()' },
  { eval: "S.end('complete')", wait: 40000, shot: 'one_intercept' },
  { eval: "S.click('On to the debrief')", wait: 8000, shot: 'one_debrief' },
  { eval: 'S.prints()' },
];
write('one', one([]));
write('one_reduced', one([{ eval: "window.__gull.game.updateSettings({ reducedMotion: true }); document.querySelector('.gb-root').className" }]));

// File 1's table alone, from the chase camera (before and after the close camera).
const G = JSON.parse(fs.readFileSync(path.join(__dirname, 'ground.json'), 'utf8'));
write('table', [G[2], { ...G[3], wait: 30000 }, G.at(-1)]);

// 640×360: a print waits for the radio at the foot; here the radio is cleared, and the print comes on.
write('short', [
  { eval: "S.ready('m1')", wait: 30000 },
  { eval: "S.fly() && S.meet('borovsky', 12, 6)", wait: 30000, shot: 'short_waiting_for_radio' },
  { eval: "(() => { const g = window.__gull.game; g.messages.clear(true); g.messages.hold = true; return S.prints(); })()", wait: 20000, shot: 'short_print_in_play' },
  { eval: 'S.prints()' },
]);

// The ground camera's pictures, with the camera already come in. It eases in over about a second of play, which on a
// software renderer is many seconds of frames; the scene's own easing value is set to where a second of play takes it.
write('groundsnap', G.slice(2).flatMap((st) => (st.shot ? [{ eval: st.eval, wait: 3000 }, { eval: 'window.__gull.game.view.groundK = 1', wait: st.wait, shot: st.shot }] : [st])));
