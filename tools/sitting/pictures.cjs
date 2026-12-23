// The second sittings as a player meets them (the lead, checking agent sitting's work; D174):
// node tools/sitting/pictures.cjs writes pictures.json, the steps for tools/shoot.cjs (once plain, once with
// GFX=balanced; one browser at a time). The cabinet with two files closed and one sat again; each second sitting's
// briefing; each at play with a free camera on what was laid differently (File 1: the mug on the dispatch, the saucer
// on the tea, the corporal, the carbon beside the courier; File 3: the lid on the photographer's bollard, Osipov by
// the Dorothy May); and a second sitting's review, reached by telling the mission it is won (the times on it are the
// script's). Each play step prints what the game says is there, so a picture can be checked against it.
const fs = require('fs');
const path = require('path');
const helper = fs.readFileSync(path.join(__dirname, '..', 'review4', 'helper.js'), 'utf8');
const look3 = fs.readFileSync(path.join(__dirname, '..', 'look3', 'helper.js'), 'utf8');
const W = 9000;
const mark = "{ total: 1240, grade: 'A' }";
const cabinet = `(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: ['m1', 'm2', 'm3'], best: { m1: ${mark}, m2: ${mark}, m3: ${mark} }, second: { m1: { total: 980, grade: 'B' } } } }); return [...document.querySelectorAll('[data-again]')].map((b) => b.textContent); })()`;
const begin = (id) => `(() => { const g = window.__gull.game; g.messages.hold = false; g.startOperation('${id}', undefined, 2); g.begin('keys'); g.frozen = true; S.st = null; S.run(60 * 4); if (S.sky) S.sky(); const m = g.mission; return { sitting: m.sitting, lessons: m.lessons.length, orders: m.objectives.map((o) => o.id + ':' + o.state).join(' ') }; })()`;
// A free eye `up` m over the drawn foot at (e, n), looking at a point `tup` m over the foot at (te, tn).
const eye = (e, n, up, te, tn, tup) => `(() => { const w = S.g.mission.world; S.cam([${e}, ${n}, w.footAt(${e}, ${n}) + ${up}], [${te}, ${tn}, w.footAt(${te}, ${tn}) + ${tup}]); return 1; })()`;
const things = (ids) => `(() => { const m = S.g.mission; const r = (x) => Math.round(x * 10) / 10; return ${JSON.stringify(ids)}.map((k) => { const v = m[k]; const p = v && (v.pos || (v.mover && v.mover.pose)); return k + ' ' + (p ? [r(p.e), r(p.n), r(p.h)].join(',') : 'none') + (v && v.data ? ' ' + JSON.stringify(v.data) : ''); }); })()`;
const won = `(() => { const g = window.__gull.game; g.mission.completeMission(0.5); g.frozen = false; return new Promise((r) => { const i = setInterval(() => { if (g.state.screen !== 'playing' || g.state.results) { clearInterval(i); r(g.state.screen + ' ' + (document.querySelector('.gb-stamp') || {}).textContent); } }, 500); }); })()`;

const steps = [{ eval: helper }, { eval: look3 }];
steps.push({ eval: cabinet, wait: 2500, shot: 'sit_cabinet' });
// File 1.
steps.push({ eval: "window.__gull.game.showBriefing('m1', 2); 1", wait: 4000, shot: 'sit_m1_briefing' });
steps.push({ eval: begin('m1'), wait: W, shot: 'sit_m1_start' });
steps.push({ eval: things(['mug', 'dispatch', 'carbon', 'sentry']) });
steps.push({ eval: "(() => { const c = S.g.mission.watch.corporal; return c ? 'corporal ' + [c.pos.e.toFixed(1), c.pos.n.toFixed(1)].join(',') + ' offDuty ' + !!c.offDuty : 'no corporal'; })()" });
// The table from the river side: the mug on the dispatch, the saucer on the tea.
steps.push({ eval: eye(-314.6, 60.6, 1.7, -317.8, 58.2, 0.85), wait: W, shot: 'sit_m1_table' });
steps.push({ eval: eye(-317.2, 59.6, 1.25, -317.8, 58.2, 0.85), wait: W, shot: 'sit_m1_table_close' });
// The carbon beside the courier at his lunch, up the lane.
steps.push({ eval: eye(-329.6, 82.4, 1.6, -332.1, 80.3, 0.8), wait: W, shot: 'sit_m1_carbon' });
steps.push({ eval: won, wait: 6000, shot: 'sit_m1_review' });
steps.push({ eval: "(() => { const el = document.querySelector('.gb-sheet-body, .gb-sheet'); return document.body.innerText.slice(0, 900); })()" });
// File 3.
steps.push({ eval: "window.__gull.game.toTitle(); window.__gull.game.showBriefing('m3', 2); 1", wait: 4000, shot: 'sit_m3_briefing' });
steps.push({ eval: begin('m3'), wait: W, shot: 'sit_m3_start' });
steps.push({ eval: things(['sardineLid', 'tin', 'photographer']) });
// The lid on the bollard before the Colonel, the photographer minding it.
steps.push({ eval: eye(-272.6, 357.6, 1.6, -269.9, 355.0, 0.7), wait: W, shot: 'sit_m3_lid' });
// Osipov on the mud at the Dorothy May's quarter, from the Embankment's side.
steps.push({ eval: "(() => { const m = S.g.mission; const o = m.watch.osipov.pos; const w = m.world; S.cam([o.e - 7, o.n + 5, o.h + 3.2], [o.e, o.n, o.h + 1.2]); return [o.e.toFixed(1), o.n.toFixed(1), o.h.toFixed(1), 'boat ' + m.watch.boat].join(' '); })()", wait: W, shot: 'sit_m3_osipov' });
fs.writeFileSync(path.join(__dirname, 'pictures.json'), JSON.stringify(steps));
console.log(`${steps.length} steps`);
