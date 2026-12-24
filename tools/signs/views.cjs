// Every lettered thing as it is met (agent signs), for tools/shine/shots.cjs with VIEWS=tools/signs/views.cjs and
// BOARDS=<boards.json written by SIGNS_OUT=<dir> npx vitest run tests/gull/signsFit.test.ts>: b_<its words> are the town's boards,
// one of each kind, square on; v_ the vehicles, r_ the river, f_ the files' own things, s_ the shops, k_ the kiosks.
const fs = require('fs');
module.exports = ({ lying, nearest }) => {
  const V = {};
  const seen = new Set();
  const rows = process.env.BOARDS ? JSON.parse(fs.readFileSync(process.env.BOARDS, 'utf8')).filter((r) => r.where === 'town') : [];
  rows.forEach((r) => {
    if (seen.has(r.words)) return;
    seen.add(r.words);
    const [e, n, h] = r.at;
    const d = Math.min(24, Math.max(1.1, r.field[0] * 0.62, r.field[1] * 1.15));
    V[`b_${r.words.toLowerCase().replace(/[^a-z0-9а-яё]+/g, '_').slice(0, 24)}`] = { cam: [[e + r.out[0] * d, n + r.out[1] * d, h + d * 0.05 + (r.out[2] > 0.5 ? d : 0)], [e, n, h]] };
  });
  const L = (name, eye, at) => ({ thing: () => lying(name), eye, at });
  const M = (drv, kind, id, eye, at) => ({ mover: [drv, kind, id].filter((x) => x !== undefined), eye, at });
  Object.assign(V, {
    v_bus_front: M('road', 'bus', undefined, [8.5, 1.2, 2.6], [3.5, 0, 2.2]),
    v_bus_side: M('road', 'bus', undefined, [0, 7, 2.2], [0, 0, 1.7]),
    v_bus_tail: M('road', 'bus', undefined, [-9, 1.5, 2.2], [-3, 0, 1.4]),
    v_van: M('road', 'car', 'bedford', [1.5, 4.6, 1.9], [-0.4, 0, 1]),
    v_tank: M('garrison', 'tank', undefined, [0.5, 6, 2.6], [0, 0, 1.7]),
    v_tank_port: M('garrison', 'tank', undefined, [0.5, -6, 2.6], [0, 0, 1.7]),
    v_car: { thing: () => nearest('cars', -331, 372), eye: [4.2, 1.4, 1.2], at: [1.5, 0, 0.5] },
    v_car_tail: { thing: () => nearest('cars', -331, 372, 2), eye: [-4.2, -1.4, 1.2], at: [-1.5, 0, 0.5] },
    r_p122: L('submarine chaser 138', [20, 9, 4], [15, 0, 2]),
    r_p122_port: L('submarine chaser 138', [20, -9, 4], [15, 0, 2]),
    r_p183: L('torpedo boat 41', [11, 6.5, 3], [8, 0, 1.4]),
    r_picket: L('picket boat', [5, -4.2, 1.8], [3, 0, 0.6]),
    r_cruiser: L('cruiser', [82, 22, 8], [77, 6, 5]),
    r_cruiser_stern: L('cruiser', [-98, 14, 5], [-94, 6, 3]),
    r_tug: M('river', 'ferry', 'Lower Ferry#0', [6, -11, 4], [0, 0, 1]),
    r_float: M('river', 'ferry', 'Lower Ferry#0', [2, 9, 3.4], [0, 0, 1.6]),
    r_bridge: M('river', 'ferry', 'Higher', [4, 17, 4], [0, 0, 2.6]),
    r_gilbert: M('river', 'ferry', 'Pedestrian', [6, 7, 2.2], [4.5, 0, 0.8]),
    r_cardiff: M('river', 'ferry', 'Totnes', [10, 8, 2.6], [8, 0, 1]),
    r_dcastle: L('MV Dartmouth', [10, 8, 2.6], [8, 0, 1]),
    r_kcastle: L('PS Kingswear Castle', [4, 13, 4], [1, 0, 2.2]),
    r_tcastle: L('PS Totnes Castle', [4, 13, 4], [1, 0, 2.2]),
    r_coaster: L('coaster on', [24, 12, 5], [20, 0, 3]),
    r_tanker: L('coastal tanker', [24, 12, 5], [20, 0, 3]),
    h_mi4: { heli: 'mi4', eye: [-1, 9, 0.5], at: [-1, 0, 0.8] },
    h_mi6: { heli: 'mi6', eye: [-1, 20, 1], at: [-1, 0, 1.5] },
    h_ka15: { heli: 'ka15', eye: [-0.5, 6, 0.6], at: [-0.5, 0, 0.8] },
    k_kiosk: { cam: [[-331.5, 425.5, 5.2], [-333.9, 423, 4.6]] },
    f_m3_bow: { op: 'm3', prop: 'crabber', eye: [4.6, 3.2, 1.6], at: [2.6, 0, 0.9] },
    f_m3_port: { op: 'm3', prop: 'crabber', eye: [4.6, -3.2, 1.6], at: [2.6, 0, 0.9] },
    f_m3_stern: { op: 'm3', prop: 'crabber', eye: [-8.5, 0.6, 1.8], at: [-4.8, 0, 0.9] },
    f_m4_tower: { op: 'm4', prop: 'submarine', eye: [-10.8, 9, 6.5], at: [-10.8, 0, 6] },
    f_m6_launch: { op: 'm6', prop: 'launch', eye: [-3.5, 6, 2], at: [-3.5, 0, 1.2] },
  });
  // One shop of each trade: its number in src/render/fabric/shops.ts, the middle of its front, and the way the front looks.
  for (const [t, e, n, x, y] of [[1, -366.2, 300.6, 0.12, 0.99], [2, -446.9, 429.2, 0.94, 0.33], [3, -354.4, 262.7, 1.0, -0.04], [4, -319.6, 89.2, -1.0, -0.08], [5, -374.2, 241.8, -1.0, -0.08], [6, -515.2, 366.8, -0.32, 0.95], [7, -446.3, 450.4, 0.3, -0.95], [8, -365.5, 241.5, 0.99, -0.11], [9, -453.2, 459.1, -0.94, -0.35], [10, -331.8, 348.1, -0.16, 0.99], [11, -374.8, 249.2, -1.0, -0.08], [12, -458.5, 458.9, 0.91, 0.41], [13, -430.1, 375.1, 0.95, 0.33], [14, -407.0, 405.6, -0.21, 0.98], [15, -413.5, 424.0, -0.27, 0.96], [16, -384.6, 261.7, 0.99, 0.14], [17, -326.9, 96.9, 1.0, 0.05], [18, -353.5, 278.3, 0.99, -0.14], [19, -334.0, 117.5, 0.98, 0.18], [20, -373.6, 234.9, -1.0, -0.08], [21, -364.9, 404.3, 0.98, 0.22], [22, -323.8, 186.9, -0.24, 0.97], [23, -381.9, 311.4, -0.27, -0.96], [24, -349.8, 215.7, -1.0, -0.05], [25, -349.9, 327.9, 1.0, -0.01]])
    V[`s_${String(t).padStart(2, '0')}`] = { ground: true, eye: [e + x * 5, n + y * 5, 2], at: [e, n, 2.2] };
  return V;
};
