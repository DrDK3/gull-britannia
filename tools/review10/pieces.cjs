// The tenth review's pictures of the built game. The hands, the literal stranger and the camera helpers are the ninth
// review's; pieces and pictures that keep its names are its own steps, retaken.
const fs = require('fs');
const path = require('path');
const { helper, players, press, ready, W, text, cams } = require('../review9/mk.cjs');
const P9 = require('../review9/pieces.cjs');
const P = {};
const free = [{ eval: helper }, { eval: cams }, { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 }];
const v = (shot, ev) => ({ eval: ev, wait: W, shot });
const see = (shot, ...a) => v(shot, `S.see(${a.join(', ')})`);
const ca = (shot, p, t) => v(shot, `S.ca([${p}], [${t}])`);
const pick = (piece, names) => piece.filter((s) => !s.shot || names.some((n) => s.shot.includes(n)));

// a, f. First impressions, as the ninth review took them: File 1 and free flight, three minutes each, played.
P.a = P9.a;
P.f = P9.f;

// k. Kingswear as someone who lives there would go round it (O-83, O-84), and the slip from the river.
P.k = [
  ...free,
  ca('k01_club_and_slip_river', [-50, -45, 5], [22, -38, 5]),
  ca('k02_slip_close', [0, -62, 4], [30, -50, 3]),
  ca('k03_club_priory_air', [-30, -80, 28], [48, -28, 6]),
  see('k04_priory_street', 45, -45, 8, 1.8, 58, -20, 4, 4),
  ca('k05_priory_back', [85, -5, 22], [52, -25, 9]),
  ca('k06_sea_house', [5, -85, 7], [45, -65, 6]),
  see('k07_square', 14, 36, 6, 1.8, 30, 46, 3, 4),
  see('k08_fore_street_foot', 40, 56, 6, 1.8, 62, 72, 3, 4),
  see('k09_steam_packet_street', 84, 104, 6, 1.8, 95.6, 91, 4, 4),
  ca('k10_steam_packet_perch', [78, 112, 12], [95.6, 91, 9]),
  see('k11_station', 70, 92, 8, 1.8, 95, 115, 2, 4),
  ca('k12_station_air', [40, 130, 24], [90, 100, 4]),
  see('k13_church_hill', 62, 72, 6, 1.8, 72, 82, 3, 3),
  ca('k14_from_dartmouth', [-120, 20, 14], [90, 40, 14]),
];

// r. Twelve ways: from 1.8 m over what is drawn, from 25 m up behind, and from the side whose ground is lower.
const roads = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'geo', 'roads.json'), 'utf8')).roads;
const WAYS = [
  ['victoria_road', 'Victoria Road', 't', 0.8], ['higher_street', 'Higher Street', 'u', 0.5], ['clarence_street', 'Clarence Street', 'r', 0.45], ['south_ford_road', 'South Ford Road', 'r', 0.6],
  ['above_town', 'Above Town', 'u', 0.55], ['crowthers_hill', "Crowther's Hill", 'u', 0.5], ['ridge_hill', 'Ridge Hill', 'r', 0.5],
  ['castle_path', 861, 0, 0.5], ['swannaton_road', 'Swannaton Road', 'u', 0.2],
  ['kw_lower_contour', 'Lower Contour Road', 's', 0.6], ['kw_church_hill', 'Church Hill', 'r', 0.6], ['kw_beacon_road', 'Beacon Road', 'r', 0.5],
];
const len = (l) => l.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
const at = (l, s) => {
  for (let i = 1; i < l.length; i++) {
    const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    if (s <= d || i === l.length - 1) return [l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * s) / d, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * s) / d];
    s -= d;
  }
};
const way = ([id, name, c, f]) => {
  const l = (typeof name === 'number' ? roads[name] : roads.filter((r) => r.n === name && r.c === c).sort((a, b) => len(b.l) - len(a.l))[0]).l;
  const s = len(l) * f;
  const j = JSON.stringify;
  const [a, b, back] = [at(l, s), at(l, Math.min(len(l), s + 18)), at(l, Math.max(0, s - 16))];
  return [
    v(`r_${id}_foot`, `S.road(${j(a)}, ${j(b)})`),
    v(`r_${id}_air`, `S.roadAir(${j(back)}, ${j(b)})`),
    v(`r_${id}_side`, `S.roadSide(${j(a)}, ${j(b)})`),
  ];
};
const roadCams = `Object.assign(window.S, {
  ft(e, n) { return S.g.mission.world.footAt(e, n); },
  road(a, b) { return S.cam2([a[0], a[1], S.ft(a[0], a[1]) + 1.8], [b[0], b[1], S.ft(b[0], b[1]) + 1]); },
  roadAir(a, b) { return S.cam2([a[0], a[1], S.ft(a[0], a[1]) + 25], [b[0], b[1], S.ft(b[0], b[1])]); },
  roadSide(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / L, y = -(b[0] - a[0]) / L;
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = [1, -1].map((s) => S.gr(m[0] + x * 14 * s, m[1] + y * 14 * s));
    const s = k[0] <= k[1] ? 1 : -1, h = S.ft(m[0], m[1]);
    return S.cam2([m[0] + x * 26 * s, m[1] + y * 26 * s, h + 9], [m[0], m[1], h]);
  },
}); 'ok'`;
P.r1 = [...free, { eval: roadCams }, ...WAYS.slice(0, 6).flatMap(way)];
P.r2 = [...free, { eval: roadCams }, ...WAYS.slice(6).flatMap(way)];

// z. The ninth review's fixed eyes, retaken under their old names.
P.z = [
  ...free,
  ca('m4_kingswear_moored', [-40, 200, 5], [30, 130, 6]),
  ca('g3_petrox_perch', [525, -600, 34], [499.5, -648, 20]),
  ca('h8_00_battery_from_sea', [620, -760, 14], [540, -690, 18]),
  ...P9.h2.filter((s) => (s.shot || '').startsWith('y9_memorial')),
  ...P9.d.filter((s) => s.shot === 'd1_embankment_bays' || s.shot === 'd2_bayards_cove' || s.shot === 'd3_embankment_bays_north'),
];
// g1, g3, g5. File 1's cabinet and second sitting, File 3's second sitting, and File 5's, which no review has seen.
P.g1 = P9.s1;
P.g3 = P9.s3;
const start5 = P9.s3.findIndex((s) => s.shot === 's3_07_second_start');
const dog = (shot, off, up) => v(shot, `(() => { const d = S.g.mission.watch.dog; const p = d.pos, y = d.yaw; return S.cam2([p.e + Math.sin(y + 0.7) * ${off}, p.n + Math.cos(y + 0.7) * ${off}, p.h + ${up}], [p.e, p.n, p.h + 0.2]); })()`);
P.g5 = [
  ...JSON.parse(JSON.stringify(P9.s3.slice(0, start5 + 1)).replaceAll("'m3'", "'m5'").replaceAll('\\"m3\\"', '\\"m5\\"').replaceAll('"s3_', '"s5_').replaceAll('data-again=\\"m3', 'data-again=\\"m5')
    .replace(/done: \[[^\]]*\]/, 'done: [\\"m1\\",\\"m2\\",\\"m3\\",\\"m4\\",\\"m5\\"]').replace(/best: \{.*?\}\}\)\)/, "best: Object.fromEntries(['m1','m2','m3','m4','m5'].map((k) => [k, { total: 1240, grade: 'A' }])) }))")),
  dog('s5_dog_at_start', 1.7, 0.8),
  ...[20, 60, 110, 150, 170, 220, 260, 300, 345, 355, 370, 420, 455].flatMap((t, i, a) => [
    { eval: `S.g.setCamera('chase'); S.hplay(${t - (a[i - 1] || 0)})`, wait: W, shot: `s5_08_${String(t).padStart(3, '0')}s` },
    ...(t === 260 || t === 345 || t === 355 ? [dog(`s5_dog_${t}s`, 1.7, 0.8)] : []),
  ]),
  ...P9.s3.slice(P9.s3.findIndex((s) => s.eval === 'S.log')).map((s) => (s.shot ? { ...s, shot: s.shot.replace('s3_', 's5_') } : s)),
];

// c. Models a player comes close to, where they stand, from a gull's perch or a person's eye (free flight).
P.c = [
  ...free,
  ca('c01_p138_bow', [12, 205, 9], [24, 180, 3]),
  ca('c02_p138_near', [35, 176, 7], [25, 172, 4]),
  ca('c03_gunboat_pontoon', [-243, 452, 7], [-251, 440, 2]),
  see('c04_embankment_people', -275, 520, 8, 1.8, -275, 535, 1.2, 4),
  see('c05_bandstand', -300, 445, 7, 1.8, -305.8, 451.8, 2.2, 4),
  ca('c06_watchtower', [-256, 447, 7], [-267, 437, 5]),
  ca('c07_battery_park', [-322, 806, 4], [-292, 812, 3]),
  ca('c08_battery_hill', [-1236, -352, 5], [-1212, -335, 3]),
  see('c09_town_square_people', -338, 392, 7, 1.8, -350, 400, 1.2, 4),
  see('c10_station_folk', 85, 108, 6, 1.8, 95, 118, 1.2, 3),
  ca('c11_moored_near', [-150, 470, 6], [-120, 500, 1]),
  ca('c12_lookout', [-392, 352, 26], [-396, 346, 24]),
  see('c13_coronation_road_cars', -336, 640, 9, 1.8, -322, 660, 1, 4),
  see('c14_ferry_queue', -300, 100, 7, 1.8, -318, 104, 1, 3),
];
// h. The helicopters from below, as a gull on the river's rail or the water has them (O-86).
const heli = (type, station, shot, off, dh) => [
  { eval: `(() => { const d = S.g.mission.world.movers.driver('helicopters'); d.begin({ t: S.g.mission.elapsed, emit() {} }, { type: '${type}', station: '${station}', dwell: 600 }); S.run(60 * 45); S.hp = { ...d.mover.pose }; return S.hp; })()` },
  { eval: `(() => { const p = S.hp; return S.cam2([p.e + ${off[0]}, p.n + ${off[1]}, p.h + ${dh}], [p.e, p.n, p.h + 1.5]); })()`, wait: W, shot },
];
P.h = [
  { eval: helper }, { eval: cams }, { eval: "S.open('free', 'breeze'); S.run(600); 1", wait: 3000 },
  ...heli('mi4', 'embankment', 'h1_mi4_below', [14, 8], -14),
];
P.x = P9.x;
P.q2 = P9.q2; P.q3 = P9.q3; P.q4 = P9.q4; P.q5 = P9.q5; P.q6 = P9.q6; P.q7 = P9.q7; P.q8 = P9.q8; P.b = P9.b; P.y = P9.y; P.o = P9.o; P.v = P9.v; P.w = P9.w;
module.exports = P;
void [press, ready, text, pick, players];
