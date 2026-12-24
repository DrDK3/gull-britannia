// The pictures of the small things (agent things), before and after, from the same eyes: node tools/things/pieces.cjs
// writes the step files into $RAW; tools/things/run.sh takes them. The hands are the ninth and the tenth reviews'.
//   t<n>  the built game: what is in the beak, on File 1's table, in the street, the market, File 7
//   s<n>  sheets of the studio (the dev server)
const fs = require('fs');
const path = require('path');
const { helper, cams, W } = require('../review9/mk.cjs');
const RAW = process.env.RAW;
const P = {};
const v = (shot, ev) => ({ eval: ev, wait: W, shot });
const hands = `Object.assign(window.S, {
  by(p, yaw, ahead, side, up, look = 0.6) { const f = [Math.sin(yaw), Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)]; return S.cam2([p.e + f[0] * ahead + r[0] * side, p.n + f[1] * ahead + r[1] * side, p.h + up], [p.e, p.n, p.h + look]); },
  prop(id, ahead, side, up, look) { const p = S.g.mission.props.find((q) => q.id === id || q.kind === id); return p ? [S.by(p.pos, p.yaw || 0, ahead, side, up, look), p.id, p.pos] : 'none ' + S.g.mission.props.map((q) => q.id).join(' ').slice(0, 900); },
  // Someone who holds a thing, from so many metres off at an angle to the way they face, looking at a point ahead of them.
  folk(what, back = 2.4, i = 0, turn = 0.5, up = 1.5, ahead = 0, look = 0.7) { const d = S.g.mission.world.movers.driver('people'); const c = d.folk.filter((f) => f.prop === what && f.home && !f.home.floating); const f = c[i]; if (!f) return 'none'; const q = f.home; const y = q.facing; return [S.cam2([q.e + Math.sin(y + turn) * back, q.n + Math.cos(y + turn) * back, q.h + up], [q.e + Math.sin(y) * ahead, q.n + Math.cos(y) * ahead, q.h + look]), c.length, q]; },
  // The item in the gull's beak, looked at from beside its head, on its feet or in the air.
  beak(kind, side = 0.9, ahead = 0.9, up = 0.35) {
    const m = S.g.mission, gu = m.gull;
    let it = m.items.find((x) => x.kind === kind);
    if (!it) return 'none ' + m.items.map((x) => x.kind).join();
    if (m.beak !== it) { m.beak = undefined; it.covered = it.locked = it.watched = false; m.grab(it); }
    S.run(30);
    return [S.by(gu.pos, gu.yaw, ahead, side, up, 0.1), kind, it.state, gu.mode];
  },
  // One thing let go on the ground (or a roof) at (e, n), seen from a metre and a half.
  lay(kind, e, n, d = 1.1) {
    const m = S.g.mission, it = m.items.find((x) => x.kind === kind);
    if (!it) return 'none';
    const h = m.world.footAt(e, n);
    if (m.beak === it) m.beak = undefined;
    it.pos = { e, n, h: h + 0.3 }; it.drop({ e: 0, n: 0, h: -0.1 }); S.run(60);
    return [S.cam2([it.pos.e + d * 0.6, it.pos.n - d * 0.6, it.pos.h + d * 0.7], [it.pos.e, it.pos.n, it.pos.h]), it.pos, h];
  },
}); 'ok'`;
const start = [{ eval: helper }, { eval: cams }, { eval: hands }];
const file = (id) => [{ eval: `S.open('${id}'); S.run(120); 1`, wait: 3000 }];
const free = { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 };
// A place in the Pannier Market's own frame (src/gull/game/market.ts marketAt), looked at from (du, dv) beside it.
const B = Math.atan2(36.2, 13.0);
const market = (u, v) => [-504.3 + Math.sin(B) * u - Math.cos(B) * v, 381.5 + Math.cos(B) * u + Math.sin(B) * v].map((x) => +x.toFixed(2));
const stall = (u, v, du, dv, up = 1.7) => `S.cg(${market(u + du, v + dv)}, ${up}, ${market(u, v)}, 1)`;

P.t1 = [
  ...start, ...file('m1'),
  v('m1_table', 'S.cg(-316.6, 59.3, 1.35, -317.8, 58.2, 0.85)'),
  v('m1_dispatch_beak', "S.beak('dispatch')"),
  v('m1_chip_roof', "S.lay('chip', S.g.mission.gull.pos.e + 0.6, S.g.mission.gull.pos.n)"),
  v('m1_dispatch_roof', "S.lay('dispatch', S.g.mission.gull.pos.e + 0.6, S.g.mission.gull.pos.n)"),
  ...file('m6'),
  v('m6_warrant_beak', "S.beak('warrant')"),
  ...file('m3'),
  v('m3_tin_beak', "S.beak('tin')"),
];
P.t2 = [
  ...start, free,
  v('free_dog', "S.folk('dog', 3.0, 0, 1.5, 1.2, 0.6, 0.55)"),
  v('free_dog_far', "S.folk('dog', 3.0, 3, 0.9, 1.0, 0.6, 0.55)"),
  v('free_basket', "S.folk('basket', 2.4, 0, 1.3, 1.5, 0.3, 0.8)"),
  v('free_band', "S.folk('bayan', 3.4, 0, 0.25, 1.6, 0, 1.0)"),
  v('free_cup', "S.folk('cup', 2.7, 4, 0.8, 1.5, 0.2, 1.1)"),
  v('free_rod', "S.folk('rod', 2.2, 1, 1.9, 1.7, 0.3, 1.0)"),
  v('free_cone', "S.folk('cone', 2.7, 3, 0.8, 1.5, 0.2, 1.1)"),
  v('free_market_greens', stall(11.5, 28.6, 1.7, -2.3)),
  v('free_market_fruit', stall(15.0, 12.6, 1.8, -2.3)),
  v('free_kiosks', 'S.cg(-332.2, 418.9, 1.6, -333.7, 423.2, 1.3)'),
  v('free_pillar', 'S.cg(-321, 423, 1.5, -322, 425.6, 0.9)'),
  v('free_bin', 'S.cg(-277.7, 209.1, 1.35, -279.1, 210.3, 0.85)'),
  v('free_placard', 'S.cg(-344.2, 284.4, 1.3, -344.5, 282.6, 0.5)'),
  v('free_busstop', 'S.cg(-261, 535, 1.6, -258.7, 537.3, 1.9)'),
];
P.t3 = [
  ...start, ...file('m7'),
  v('m7_whaler', "S.prop('whaler', 7, 4, 3, 0.6)"),
  v('m7_lighter', "S.prop('lighter', 16, 9, 5, 1)"),
  v('m7_lighter_deck', "S.prop('lighter', -6, 5, 4.2, 1.6)"),
  v('m7_stage', "S.prop('paint_stage', 3, 3, 1.6, 0.2)"),
  ...file('m2'),
  v('m2_lectern', "S.prop('lectern', 2.6, 1.2, 1.7, 0.9)"),
];
// The lower preset's, and one look at the highest: a few of the same.
P.t4 = [...start, free, ...['free_dog', 'free_band', 'free_market_fruit', 'free_market_greens', 'free_pillar'].map((n) => P.t2.find((x) => x.shot === n)), ...file('m7'), ...P.t3.filter((x) => /^m7_(whaler|lighter)$/.test(x.shot ?? '')), ...file('m1'), P.t1.find((x) => x.shot === 'm1_dispatch_beak')];
P.t5 = [...start, ...file('m1'), P.t1.find((x) => x.shot === 'm1_dispatch_beak')];
const ready = "new Promise((r) => { let n = 0; const i = setInterval(() => { if (window.__studio?.ready || ++n > 900) { clearInterval(i); r([...document.querySelectorAll('.label')].map((x) => x.textContent).join(' ; ')); } }, 200); })";
const sheet = (name, cells, cols) => [
  { eval: `setTimeout(() => { location.href = '/studio.html?cols=${cols}&sheet=' + encodeURIComponent(${JSON.stringify(cells.join(';'))}); }, 50); 1`, wait: 4000 },
  { eval: ready, wait: 800, shot: `s_${name}` },
];
const each = (kind, ids, view, pose = '') => ids.map((i) => `${kind}:${i}|${pose}|${view}`);
const ITEMS = 'chip pasty crust fishhead bun dispatch document worm crab sandwich tin annex lid wheel potato film warrant mackerel sugar biscuit chips dossier carbon paper sandal'.split(' ');
const THINGS = 'dog basket case cup cone rod bucket ball crabline glasses balalaika bayan contrabass tambourine permit clipboard'.split(' ');
P.s1 = [
  ...sheet('items', each('item', ITEMS, 'three'), 7),
  ...sheet('beak', 'dispatch fishhead tin chip crab annex carbon dossier wheel warrant chips worm'.split(' ').map((k, i) => `gull:carry/${k}|${i % 2 ? 'glide' : 'stand'}|close`), 4),
  ...sheet('things', each('thing', THINGS, 'three'), 6),
];
P.s2 = [
  ...sheet('hands', ['folk:1/basket|hold|three', 'folk:0/cup|hold|three', 'folk:3/cone|hold|three', 'folk:2/rod|fish|three', 'folk:0/dog|hold|three', 'folk:4/bayan|hold|three', 'folk:4/clipboard|hold|three', 'folk:4/glasses|watch|three'], 4),
  ...sheet('furniture', each('furn', 'k6 pillar lampbox bench bin placard busstop fingerpost signNew signOld'.split(' '), 'three'), 5),
  ...sheet('m7', ['set:lighter||three', 'set:lighter||rear', 'set:whaler||three', 'set:whaler||side', 'set:paint_stage||three', 'set:boat_boom||three'], 3),
];
module.exports = P;
if (require.main === module) {
  for (const [k, steps] of Object.entries(P)) fs.writeFileSync(path.join(RAW, `${k}.json`), JSON.stringify(steps));
  console.log(Object.keys(P).join(' '));
}
