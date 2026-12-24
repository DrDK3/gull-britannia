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
  ['victoria_road', 'Victoria Road', 't', 0.8], ['higher_street', 'Higher Street', 'u', 0.5] /* the longest is Dittisham's; Dartmouth's is in piece t */, ['clarence_street', 'Clarence Street', 'r', 0.45], ['south_ford_road', 'South Ford Road', 'r', 0.6],
  ['above_town', 'Above Town', 'u', 0.55], ['crowthers_hill', "Crowther's Hill", 'u', 0.5], ['ridge_hill', 'Ridge Hill', 'r', 0.5],
  ['castle_path', 861, 0, 0.5], ['swannaton_road', 'Swannaton Road', 'u', 0.2],
  ['kw_lower_contour', 'Lower Contour Road', 's', 0.6], ['kw_church_hill', 'Church Hill', 'r', 0.6], ['kw_beacon_road', 'Beacon Road', 'r', 0.5],
];
const HILL = new Set(['above_town', 'crowthers_hill', 'ridge_hill', 'kw_lower_contour', 'kw_church_hill', 'kw_beacon_road', 'castle_path']);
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
    // From the lower side too, where a wall holds the way up.
    ...(HILL.has(id) ? [v(`r_${id}_side`, `S.roadSide(${j(a)}, ${j(b)})`)] : []),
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
  // The Higher Ferry's load at Dartmouth's slip (m04: cars in the air), a minute apart, then in File 5 as it opens.
  ...[0, 60, 60, 60].map((t, i) => ({ eval: `S.run(${t * 60}); S.ca([-212, 926, 12], [-250, 948, 5])`, wait: W, shot: `c2${i}_higher_ferry_load` })),
  { eval: "S.open('m5'); S.run(120); S.ca([-212, 926, 12], [-250, 948, 5])", wait: W, shot: 'c24_file5_load' },
  { eval: "S.cam = null; S.g.setCamera('chase'); S.run(2); 1", wait: W, shot: 'c25_file5_opening' },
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
// m. The worst of the contact sheets where a player meets them: beside a prop (its id), a person of the street (what
// they hold), a moored boat (its type), and the thing in Scrumpy's beak from the player's own camera.
const beside = `Object.assign(window.S, {
  by(p, yaw, ahead, side, up, look = 0.6) { const f = [Math.sin(yaw), Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)]; return S.cam2([p.e + f[0] * ahead + r[0] * side, p.n + f[1] * ahead + r[1] * side, p.h + up], [p.e, p.n, p.h + look]); },
  prop(id, ahead, side, up, look) { const p = S.g.mission.props.find((q) => q.id === id || q.kind === id); return p ? [S.by(p.pos, p.yaw || 0, ahead, side, up, look), p.id, p.pos] : 'none ' + S.g.mission.props.map((q) => q.id).join(' ').slice(0, 900); },
  folk(what, back = 2.4) { const d = S.g.mission.world.movers.driver('people'); const c = d.folk.filter((f) => f.prop === what && f.home && !f.home.floating); const f = c[0]; if (!f) return 'none'; const q = f.home; const y = q.facing; return [S.cam2([q.e + Math.sin(y + 0.5) * back, q.n + Math.cos(y + 0.5) * back, q.h + 1.5], [q.e, q.n, q.h + 0.7]), c.length, q]; },
  moored(type, ahead, side, up) { const d = S.g.mission.world.movers.driver('moorings'); const m = d.movers.find((x) => JSON.stringify([x.id, x.kind, x.data]).includes(type)); return m ? [S.cam2([m.pose.e + ahead, m.pose.n + side, m.pose.h + up], [m.pose.e, m.pose.n, m.pose.h + 0.8]), m.id, m.pose] : JSON.stringify(d.movers.slice(0, 2).map((x) => [x.id, x.kind, x.data])); },
}); 'ok'`;
// u. Boats on their moorings, from a gull's distance: the first of a type off the town (its place in collision.json's list).
const ship = (shot, i) => v(shot, `(() => { const m = S.g.mission.world.movers.driver('moorings').movers.find((x) => x.id === 'moorings:${i}'); return S.by(m.pose, m.pose.yaw || 0, 6, 5, 4, 0.8); })()`);
P.u = [...free, { eval: beside }, ship('u_moored_dinghy', 57), ship('u_moored_crabber', 40), ship('u_moored_sloop', 94), ship('u_moored_launch', 42), ship('u_moored_garrison_launch', 47)];
const openFile = (id) => [{ eval: `S.open('${id}'); S.run(120); 1`, wait: 3000 }];
// Cars in the air over the Higher Ferry's slip when File 5 is opened after File 3 (m04): what they are, and for how long.
const airCars = `(() => { const out = []; const wl = S.g.mission.world.waterLevel; S.g.view.scene.traverse((o) => { if (!o.isInstancedMesh || !o.count) return; let v = true; for (let q = o; q; q = q.parent) v = v && q.visible; if (!v) return; const im = o.matrix.clone(), p = o.position.clone(); let far = 0, one = ''; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); p.setFromMatrixPosition(im).applyMatrix4(o.matrixWorld); if (Math.hypot(p.x + 250, p.z + 945) < 70) { const h = p.y + wl - S.gr(p.x, -p.z); if (h > 2.5 && h < 12) { far++; one = [p.x, -p.z, p.y + wl, h].map((x) => x.toFixed(1)).join(); } } } if (far) out.push(o.name + ' ' + far + ' ' + one); }); return [wl, S.g.mission.elapsed, out]; })()`;
P.n = [
  { eval: helper }, { eval: cams }, { eval: beside },
  ...openFile('m3'), ...openFile('m5'),
  v('m04b_file5_after_file3', "S.ca([-212, 926, 12], [-250, 948, 5])"),
  { eval: airCars },
  { eval: 'S.run(600); 1', wait: 3000 }, { eval: airCars },
  v('m04c_ten_seconds_on', "S.ca([-212, 926, 12], [-250, 948, 5])"),
  v('m04d_staff_car_other_side', "S.prop('staff-car', 4.5, -3, 2.2, 0.7)"),
];
// t. Dartmouth's own Higher Street (r1's longest of that name is Dittisham's), and Kingswear again from its roads.
const pair = (shot, a, b) => [v(`${shot}`, `S.road([${a}], [${b}])`)];
P.t = [
  ...free, { eval: roadCams },
  ...pair('r_dartmouth_higher_street_foot', [-382, 262], [-376, 228]),
  v('r_dartmouth_higher_street_air', 'S.roadAir([-383, 275], [-374, 225])'),
  ...pair('k15_beacon_road_priory', [58, 14], [57, -8]),
  ...pair('k16_church_hill_priory', [79, -19], [66, 0]),
  ...pair('k17_fore_street_up', [30, 48], [44, 63]),
  ...pair('k18_fore_street_to_steam_packet', [72, 82], [95, 97]),
  ...pair('k19_fore_street_down', [112, 108], [90, 93]),
  ca('k20_priory_whole', [15, -5, 22], [48, -28, 12]),
];
P.m = [
  { eval: helper }, { eval: cams }, { eval: beside },
  ...openFile('m1'),
  v('m01_dorothy_bow_file1', "S.prop('dorothy', 11, 2, 2.6, 1)"),
  v('m02_table_file1', "S.cg(-315.4, 60.4, 1.4, -317.8, 58.2, 0.8)"),
  ...openFile('m3'),
  v('m03_dorothy_bow_file3', "S.prop('dorothy', 11, -2, 2.6, 1)"),
  ...openFile('m5'),
  v('m04_staff_car_file5', "S.prop('staff-car', 4.5, 3, 2.2, 0.7)"),
  ...openFile('m7'),
  v('m05_whaler_file7', "S.prop('whaler', 7, 4, 3, 0.6)"),
  v('m06_lighter_file7', "S.prop('lighter', 16, 9, 5, 1)"),
  { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 },
  v('m07_street_dog', "S.folk('dog')"),
  v('m08_basket', "S.folk('basket')"),
  v('m09_band', "S.folk('contrabass', 5)"),
];
module.exports = P;
void [press, ready, text, pick, players];
