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
const cabinet = `(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: ['m1', 'm2', 'm3', 'm4', 'm5'], best: { m1: ${mark}, m2: ${mark}, m3: ${mark}, m4: ${mark}, m5: ${mark} }, second: { m1: { total: 980, grade: 'B' } } } }); return [...document.querySelectorAll('[data-again]')].map((b) => b.textContent); })()`;
const begin = (id) => `(() => { const g = window.__gull.game; g.messages.hold = false; g.startOperation('${id}', undefined, 2); g.begin('keys'); g.frozen = true; S.st = null; S.run(60 * 4); if (S.sky) S.sky(); const m = g.mission; return { sitting: m.sitting, lessons: m.lessons ? m.lessons.length : 0, orders: m.objectives.map((o) => o.id + ':' + o.state).join(' ') }; })()`;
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
// File 5 (sitting5, D218): the coat as it is buttoned, gaping and open, close to; and Kulik on the paddle box over the
// chalk circle, his net in hand. ONLY=m5 leaves the other two files out.
const m5 = [];
m5.push({ eval: "window.__gull.game.toTitle(); window.__gull.game.showBriefing('m5', 2); 1", wait: 4000, shot: 'sit_m5_briefing' });
m5.push({ eval: begin('m5'), wait: W, shot: 'sit_m5_start' });
m5.push({ eval: things(['wheel', 'film', 'circle']) });
const coat = (n) => `(() => { const m = S.g.mission; const d = m.watch.dog; m.coat.buttons = ${n}; m.gull.spawn({ e: d.pos.e + 60, n: d.pos.n - 60, h: 30 }, 0); S.run(20); m.coat.buttons = ${n}; const y = d.yaw; const f = [Math.sin(y), Math.cos(y)]; const r = [Math.cos(y), -Math.sin(y)]; S.cam([d.pos.e + f[0] * 1.35 + r[0] * 0.75, d.pos.n + f[1] * 1.35 + r[1] * 0.75, d.pos.h + 0.62], [d.pos.e, d.pos.n, d.pos.h + 0.32]); return [d.doing, d.pos.e.toFixed(1), d.pos.n.toFixed(1), 'buttons ' + m.dogProp.data.buttons].join(' '); })()`;
m5.push({ eval: coat(2), wait: W, shot: 'sit_m5_coat2' });
m5.push({ eval: coat(1), wait: W, shot: 'sit_m5_coat1' });
m5.push({ eval: coat(0), wait: W, shot: 'sit_m5_coat0' });
m5.push({ eval: "(() => { const m = S.g.mission; const w = m.watch; const a = w.at(-7.5, 6.5); S.cam([a.e, a.n, w.deck + 3.4], [m.circle.pos.e, m.circle.pos.n, w.deck + 1.5]); return 'kulik ' + [w.kulik.pos.e, w.kulik.pos.n, w.kulik.pos.h].map((x) => x.toFixed(1)).join(','); })()", wait: W, shot: 'sit_m5_kulik' });
m5.push({ eval: won, wait: 6000, shot: 'sit_m5_review' });
// File 2 (sitting2, D327): the column under its umbrellas and with them at the slope, the table with the glasses on it,
// Osipov with them to his eyes, the two hitches, and the flag on its way down. ONLY=m2 leaves the other files out.
const m2 = [];
m2.push({ eval: "window.__gull.game.toTitle(); window.__gull.game.showBriefing('m2', 2); 1", wait: 4000, shot: 'sit_m2_briefing' });
m2.push({ eval: begin('m2'), wait: W, shot: 'sit_m2_start' });
const column = (e, n, up) => `(() => { const m = S.g.mission; const x = m.marchers[4].pos; S.cam([x.e + ${e}, x.n + ${n}, x.h + ${up}], [x.e, x.n, x.h + 1.3]); return 'open ' + m.again.open + ' at ' + m.elapsed.toFixed(1); })()`;
m2.push({ eval: column(3.2, -7.5, 2.6), wait: W, shot: 'sit_m2_umbrellas' });
m2.push({ eval: column(5.5, 3.5, 7.5), wait: W, shot: 'sit_m2_umbrellas_above' });
m2.push({ eval: "(() => { const m = S.g.mission; const o = m.osipov; S.cam([o.pos.e + 1.7, o.pos.n - 2.1, o.pos.h + 1.75], [o.pos.e, o.pos.n, o.pos.h + 1.45]); return o.anim; })()", wait: W, shot: 'sit_m2_osipov' });
m2.push({ eval: "S.run(60 * 9.5); " + column(3.2, -7.5, 2.6), wait: W, shot: 'sit_m2_slope' });
m2.push({ eval: "(() => { const m = S.g.mission; const o = m.osipov; for (let i = 0; i < 60 * 20 && !(o.atStep && o.anim === 'read'); i++) S.run(1); S.run(30); S.cam([o.pos.e + 2.6, o.pos.n + 1.6, o.pos.h + 1.9], [o.pos.e, o.pos.n + 0.5, o.pos.h + 1]); return o.anim + ' ' + o.pos.h.toFixed(2); })()", wait: W, shot: 'sit_m2_signing' });
m2.push({ eval: "(() => { const m = S.g.mission; for (let i = 0; i < 60 * 30 && !m.again.unattended(); i++) S.run(1); const t = m.props.find((p) => p.id === 'signing').pos; S.cam([t.e + 1.5, t.n - 0.9, t.h + 1.75], [t.e, t.n, t.h + 0.75]); return m.elapsed.toFixed(1) + ' ' + m.again.glasses.state; })()", wait: W, shot: 'sit_m2_table' });
m2.push({ eval: "(() => { const m = S.g.mission; const p = m.perchById('pile').pos; const t = m.props.find((p) => p.id === 'signing').pos; S.cam([p.e, p.n, p.h + 0.5], [t.e, t.n, t.h + 0.9]); return 1; })()", wait: W, shot: 'sit_m2_from_pile' });
m2.push({ eval: "(() => { const d = S.g.mission.document.pos; S.cam([d.e + 1.5, d.n + 1.3, d.h + 0.75], [d.e, d.n, d.h]); return 1; })()", wait: W, shot: 'sit_m2_hitches' });
m2.push({ eval: "(() => { const d = S.g.mission.document.pos; S.cam([d.e - 7.5, d.n - 3.5, d.h + 1.6], [d.e + 1.4, d.n - 3.5, d.h + 0.6]); return 1; })()", wait: W, shot: 'sit_m2_halyard' });
// The strike and the second hitch, by script: the men saluting, the flag half down; then it is up again, and over.
const flag = "(() => { const m = S.g.mission; S.cam([-291, 292, m.document.pos.h + 1.2], [-279, 300.5, m.document.pos.h + 4]); return 'flag ' + m.again.flag.toFixed(2) + ' over ' + m.again.flagOver; })()";
m2.push({ eval: "(() => { const m = S.g.mission; m.breakFormation && m.breakFormation(); S.run(60 * 3); m.again.hitches = 1; m.slipKnot(m.again); S.run(60 * 3); return m.beak && m.beak.kind; })(); " + flag, wait: W, shot: 'sit_m2_flag' });
m2.push({ eval: "S.g.mission.delivered = true; S.run(60 * 11); " + flag, wait: W, shot: 'sit_m2_flag_over' });
m2.push({ eval: won, wait: 6000, shot: 'sit_m2_review' });
if (process.env.ONLY === 'm5' || process.env.ONLY === 'm2') steps.length = 3;
if (process.env.ONLY !== 'm2') steps.push(...m5);
if (process.env.ONLY !== 'm5') steps.push(...m2);
fs.writeFileSync(path.join(__dirname, 'pictures.json'), JSON.stringify(steps));
console.log(`${steps.length} steps`);
