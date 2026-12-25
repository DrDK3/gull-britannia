// Writes the eleventh review's step files into $S/raw: S=<scratch> node tools/review11/mk.cjs [piece…], then run.sh.
// The page's hands are the eighth and ninth reviews' (helper.js, the literal stranger bundled for the browser).
const fs = require('fs');
const path = require('path');
const S = process.env.S;
if (!S) throw new Error('set S to your scratch directory');
process.env.RAW ||= path.join(S, 'raw');
const { helper, players, press, ready, W, text, logAll, cams } = require('../review9/mk.cjs');
const P9 = require('../review9/pieces.cjs');
const P10 = require('../review10/pieces.cjs');
const P = {};
const RESIDENT = 1.6;
const resident = `Object.assign(window.S, {
  ft(e, n) { const w = S.g.mission.world; return Math.max(w.footAt(e, n), w.waterLevel); },
  // On foot: the eye 1.6 m over what is drawn at (e, n), as somebody walking the road, looking at (te, tn).
  foot(e, n, te, tn, up = 1.7, eye = ${RESIDENT}) { const h = S.ft(e, n); return S.cam2([e, n, h + eye], [te, tn, S.g.mission.world.groundAt(te, tn) + up]); },
  // Across the street: from (e, n), walking the way of (te, tn), square to the fronts on the right (1) or the left (-1).
  front(e, n, te, tn, side, back = 2.5, up = 1.7) { const L = Math.hypot(te - e, tn - n), x = (tn - n) / L * side, y = -(te - e) / L * side; const h = S.ft(e, n); return S.cam2([e - x * back, n - y * back, h + ${RESIDENT}], [e + x * 6, n + y * 6, h + up]); },
}); 'ok'`;
const free = [{ eval: helper }, { eval: cams }, { eval: resident }, { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 }];
const v = (shot, ev) => ({ eval: ev, wait: W, shot });
const foot = (shot, ...a) => v(shot, `S.foot(${a.join(', ')})`);
const front = (shot, ...a) => v(shot, `S.front(${a.join(', ')})`);
const see = (shot, ...a) => v(shot, `S.see(${a.join(', ')})`);
const perch = (shot, p, t) => v(shot, `S.ca([${p}], [${t}])`);

// a, f. First impressions, as every review took them.
P.a = P9.a;
P.f = P9.f;

// The walk: each place twice or three times on foot (1.6 m), and once from where a gull would sit.
const WALK = {
  butterwalk: [foot('', -374, 416, -400, 411), see('', -400, 413, 5, 1.6, -388, 421, 2.6), front('', -420, 405.5, -430, 402.5, 1), perch('', [-415, 402, 16], [-389, 422, 6])],
  quay: [foot('', -349, 372, -356, 405), see('', -352, 388, 5, 1.6, -372, 388, 3), foot('', -330, 354, -342, 352), perch('', [-330, 372, 14], [-370, 385, 5])],
  fairfax: [foot('', -346.8, 308, -349, 280), foot('', -352.4, 246, -353.4, 222), front('', -348, 285, -349, 275, 1), perch('', [-338, 256, 20], [-357, 244, 4])],
  bayards: [foot('', -302, 30, -320, 68), see('', -306, 74, 6, 1.6, -322, 56, 3), foot('', -322, 74, -304, 34), perch('', [-285, 40, 12], [-325, 68, 5])],
  foss: [foot('', -438, 411, -449, 441), front('', -447, 436, -451, 447, -1), foot('', -462, 471, -451, 446), perch('', [-440, 405, 16], [-455, 455, 4])],
  market: [foot('', -466, 398, -482, 443), see('', -480, 380, 9, 1.6, -478, 402, 2.5), perch('', [-455, 380, 16], [-478, 410, 4])],
  anzac: [see('', -368, 332, 8, 1.6, -392, 340, 5), see('', -380, 322, 7, 1.6, -397, 338, 5), foot('', -349, 303, -372, 304.5), perch('', [-368, 318, 20], [-398, 344, 8])],
  station: [see('', -285, 352, 5, 1.6, -278, 370, 2.6), foot('', -287, 300, -287.5, 262), see('', -262, 362, 9, 1.6, -240, 372, 1.5), perch('', [-258, 345, 11], [-280, 374, 4])],
  gardens: [see('', -320, 441, 7, 1.6, -306, 452, 2), see('', -300, 470, 7, 1.6, -277, 487, 2.2), see('', -338, 470, 7, 1.6, -347, 484, 1.6), perch('', [-326, 424, 13], [-303, 462, 2])],
  coronation: [foot('', -249, 640, -251, 590), see('', -290, 730, 9, 1.6, -315, 790, 1.5), see('', -290, 560, 8, 1.6, -281, 549, 1.6), perch('', [-262, 700, 15], [-310, 770, 2])],
  higherferry: [see('', -286, 932, 5, 1.6, -262, 944, 2), see('', -254, 938, 6, 1.6, -269, 957, 4), perch('', [-240, 972, 14], [-272, 950, 4])],
  newcomen: [foot('', -358, 142, -353.5, 108), foot('', -311, -70, -310.4, -110), foot('', -62, -459, -36, -473), perch('', [-284, -84, 20], [-316, -104, 6])],
  castle: [see('', 470, -640, 10, 1.6, 498, -650, 7), see('', 512, -664, 9, 1.6, 535, -668, 6), see('', 480, -668, 9, 1.6, 505, -652, 5), perch('', [525, -600, 34], [499.5, -648, 20])],
  college: [see('', -500, 745, 8, 1.6, -520, 790, 4), see('', -610, 962, 12, 1.6, -639, 1000, 8), perch('', [-560, 930, 60], [-645, 1003, 45])],
  kwsquare: [see('', 15, 36, 6, 1.6, 30, 46, 3), foot('', 27, 42, 13, 40), see('', 52, 66, 9, 1.6, 48, 88, 3), perch('', [15, 95, 14], [58, 84, 4])],
  kwfore: [foot('', 76, 85, 108, 106), foot('', 132, 121, 100, 101), foot('', 82, 72, 104, 84), perch('', [88, 118, 14], [100, 98, 7])],
  kwclub: [see('', 14, -14, 6, 1.6, 0, -2, 3), see('', 45, -45, 8, 1.6, 58, -20, 4), foot('', 79, -19, 66, -2), perch('', [-14, -30, 12], [22, -20, 5])],
  kwyard: [see('', 20, 94, 7, 1.6, 27.5, 101.5, 1.4), see('', 80, 106, 5, 1.6, 100, 119, 1.6)],
  roadgang: [see('', -366, 505, 7, 1.6, -358.5, 514.5, 1.4), see('', -290, 466, 6, 1.6, -287, 476, 1)],
};
// A step's name is its place: walk_<place>_<n>, the perch last (walk_<place>_perch).
const walk = (names, pre = 'walk') => names.flatMap((k) => WALK[k].map((s, i) => ({ ...s, shot: `${pre}_${k}_${/S\.ca\(/.test(s.eval) ? 'perch' : i + 1}` })));
const keys = Object.keys(WALK);
P.w1 = [...free, ...walk(keys.slice(0, 5))];
P.w2 = [...free, ...walk(keys.slice(5, 10))];
P.w3 = [...free, ...walk(keys.slice(10, 14))];
P.w4 = [...free, ...walk(keys.slice(14))];
// The same on Smooth, three places.
P.pw = [...free, ...walk(['butterwalk', 'bayards', 'kwfore'], 'smooth')];

// t, u. The tenth review's pictures, retaken under their old names from its own eyes (its steps are read from its file).
const steps10 = Object.values(P10).flat();
const old = (...names) => names.map((n) => steps10.find((s) => s.shot === n) ?? (() => { throw new Error('no such old picture: ' + n); })());
const handsOf10 = steps10.filter((s) => /^Object\.assign\(window\.S/.test(s.eval || '') && s.eval !== cams).filter((s, i, a) => a.findIndex((q) => q.eval === s.eval) === i);
const openFile = (id) => [{ eval: `S.open('${id}'); S.run(120); 1`, wait: 3000 }];
// A vehicle of the traffic, from in front and to one side; a thing of the street's furniture by its name; a carriage's inside.
const near = `Object.assign(window.S, {
  car(kind, ahead = 5, side = 3, up = 1.6) { const m = S.g.mission.world.movers.all.filter((x) => x.active && JSON.stringify([x.id, x.kind]).includes(kind)); const p = m[0]; return p ? [S.by(p.pose, p.pose.yaw || 0, ahead, side, up, 0.8), p.id, m.length] : [...new Set(S.g.mission.world.movers.all.map((x) => x.id.replace(/[0-9]+/g, '#')))].join(' '); },
  piece(kind, near2, back = 3.4) { const l = S.g.view.dart.dressingPieces?.() ?? S.g.view.dart.dressingPieces ?? []; const q = [...l].filter((x) => JSON.stringify(x).includes(kind) && x.e !== undefined).sort((a, b) => Math.hypot(a.e - near2[0], a.n - near2[1]) - Math.hypot(b.e - near2[0], b.n - near2[1]))[0]; return q ? [S.see(q.e, q.n, back + 2, 1.6, q.e, q.n, 1.3, 1.2), q] : 'none of ' + l.length; },
}); 'ok'`;
P.t1 = [
  ...free, ...handsOf10, { eval: near },
  ...old('m07_street_dog', 'm08_basket', 'c04_embankment_people', 'c14_ferry_queue', 'r_kw_church_hill_foot', 'r_kw_church_hill_air', 'r_crowthers_hill_side', 'r_crowthers_hill_air', 'r_clarence_street_air', 'k03_club_priory_air', 'k20_priory_whole', 'k08_fore_street_foot', 'k17_fore_street_up', 'k18_fore_street_to_steam_packet', 'k19_fore_street_down'),
];
P.t2 = [
  ...free, ...handsOf10, { eval: near },
  ...old('u_moored_dinghy', 'u_moored_garrison_launch', 'u_moored_sloop'),
  v('b21_kiosk', "S.piece('kiosk', [-300, 440])"),
  v('b22_land_rover', "S.car('landrover')"),
  v('b22_milk_float', "S.car('float')"),
  v('b20_carriage_inside', "(() => { const d = S.g.mission.world.movers.driver('trains'); for (let i = 0; i < 2400 && !d.doorsOpen; i++) S.run(60); const c = d.movers.filter((m) => m.active && m.pose.h > 3); return c.length ? [S.by(c[0].pose, c[0].pose.yaw, -3, 0.1, 2.2, 2.0), c.map((m) => m.id).join(' ')] : 'no train'; })()"),
];
P.t3 = [
  { eval: helper }, { eval: cams }, ...handsOf10,
  ...openFile('m1'), ...old('m01_dorothy_bow_file1', 'm02_table_file1'),
  ...openFile('m3'), ...openFile('m5'), ...old('m04b_file5_after_file3', 'm04d_staff_car_other_side'),
  ...openFile('m7'), ...old('m05_whaler_file7', 'm06_lighter_file7'),
];
// e. The cabinet over a week: with one file closed, with five (the tenth review's B-24), with six, with everything.
const title = "new Promise((r) => { const i = setInterval(() => { if (window.__gull?.game.state.screen === 'title') { clearInterval(i); setTimeout(() => r('title'), 3000); } }, 200); })";
const save = (done, extra = {}) => `(() => { const m = { total: 1240, grade: 'A' }; localStorage.setItem('gull-britannia.progress', JSON.stringify({ done: ${JSON.stringify(done)}, best: Object.fromEntries(${JSON.stringify(done)}.map((k) => [k, m])), ...${JSON.stringify(extra)} })); setTimeout(() => location.reload(), 50); return 1; })()`;
const seenAs = (shot, done, extra) => [{ eval: save(done, extra), wait: 4000 }, { eval: title, wait: 6000, shot }, { eval: 'document.body.innerText.slice(0, 2600)' }];
const m = (n) => Array.from({ length: n }, (_, i) => `m${i + 1}`);
P.e = [
  ...seenAs('e_title_after_one', m(1)),
  ...seenAs('s5_01_title_before', m(5)),
  ...seenAs('e_title_after_six', m(6)),
  ...seenAs('e_title_after_all', m(8), { found: ['m8'], second: { m1: { total: 1240, grade: 'A' }, m3: { total: 1240, grade: 'A' }, m5: { total: 1240, grade: 'A' } } }),
  { eval: press('Form 7G'), wait: 4000, shot: 'e_form_7g' },
  { eval: 'document.body.innerText.slice(0, 3000)' },
];
// q, g. Files played by the literal stranger in the built game, under the tenth review's names; and File 5's second sitting.
for (const k of ['q3', 'q5', 'q6', 'g3', 'g5']) P[k] = P10[k];
module.exports = { P, free, v, foot, front, see, perch, old, helper, players, press, ready, W, text, logAll, cams, resident };
if (require.main === module) {
  for (const [k, q] of Object.entries(P)) fs.writeFileSync(path.join(process.env.RAW, `${k}.json`), JSON.stringify(q));
  console.log(Object.keys(P).join(' '));
}
