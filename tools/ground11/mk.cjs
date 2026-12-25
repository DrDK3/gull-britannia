// Writes the step files for ground11's pictures into $S/raw (S=<scratch> node tools/ground11/mk.cjs): each place of the
// eleventh review's list from the review's own eye and from a low gull's. tools/ground11/pics.sh takes them.
const fs = require('fs');
const path = require('path');
const S = process.env.S;
if (!S) throw new Error('set S to your scratch directory');
process.env.RAW ||= path.join(S, 'raw');
const { helper, W, cams } = require('../review9/mk.cjs');
const free = [
  { eval: helper }, { eval: cams },
  { eval: "Object.assign(window.S, { foot(e, n, te, tn, up = 1.7, eye = 1.6) { const w = S.g.mission.world; return S.cam2([e, n, Math.max(w.footAt(e, n), w.waterLevel) + eye], [te, tn, w.groundAt(te, tn) + up]); } }); 'ok'" },
  { eval: "S.open('free', 'breeze'); S.run(7200); 1", wait: 4000 },
];
const v = (shot, ev) => ({ eval: ev, wait: W, shot });
const see = (shot, ...a) => v(shot, `S.see(${a.join(', ')})`);
const foot = (shot, ...a) => v(shot, `S.foot(${a.join(', ')})`);
const ca = (shot, p, t) => v(shot, `S.ca([${p}], [${t}])`);
const P = {
  g1: [
    see('g1_coronation_3', -290, 560, 8, 1.6, -281, 549, 1.6),
    see('g1_roadgang_1', -366, 505, 7, 1.6, -358.5, 514.5, 1.4),
    see('g1_c04_embankment_people', -275, 520, 8, 1.8, -275, 535, 1.2, 4),
    ca('g1_gull_low', [-262, 498, 14], [-330, 525, 3]),
    ca('g1_gull_high', [-300, 470, 40], [-335, 530, 3]),
    foot('g1_gravel_foot', -340, 505, -334, 511, 0),
  ],
  g2: [
    see('g2_anzac_1', -368, 332, 8, 1.6, -392, 340, 5),
    see('g2_anzac_2', -380, 322, 7, 1.6, -397, 338, 5),
    ca('g2_anzac_perch', [-368, 318, 20], [-398, 344, 8]),
    ca('g2_gull_low', [-369.3, 356, 12], [-377, 340, 6]),
    ca('g2_front_low', [-372.5, 333.5, 10], [-392, 338, 7]),
  ],
  g3: [
    see('g3_kwsquare_1', 15, 36, 6, 1.6, 30, 46, 3),
    foot('g3_kwsquare_2', 27, 42, 13, 40),
    ca('g3_gull_low', [28, 44, 11], [12, 34, 6]),
  ],
  g4: [
    foot('g4_kwfore_2', 132, 121, 100, 101),
    foot('g4_wall_square', 128, 114, 126, 120, 1),
    ca('g4_gull_low', [140, 118, 16], [116, 114, 8]),
  ],
  g5: [
    foot('g5_k17_fore_street_up', 30, 48, 44, 63, 1.2),
    foot('g5_corner_close', 45, 57, 53, 63, 0.4),
    ca('g5_gull_low', [36, 62, 11], [43, 57, 6]),
  ],
  g6: [
    see('g6_castle_2', 512, -664, 9, 1.6, 535, -668, 6),
    ca('g6_gull_low', [500, -664, 24], [518, -662, 12]),
  ],
};
fs.mkdirSync(process.env.RAW, { recursive: true });
// Frame times: the same view seven times over, the middle five.
const time = (name) => `new Promise((res) => { const t = []; let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; if (t.length < 9) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res('MS ${name} ' + t.slice(2, 7).map((x) => x.toFixed(0)).join(' ')); } }; requestAnimationFrame(f); })`;
const at = (name, ev) => [{ eval: ev, wait: 4000 }, { eval: time(name) }];
P.perf = [
  ...at('gravel_foot', 'S.foot(-340, 505, -334, 511, 0)'), ...at('gull_low', 'S.ca([-262, 498, 14], [-330, 525, 3])'),
  ...at('gull_high', 'S.ca([-300, 470, 40], [-335, 530, 3])'), ...at('kw_wall', 'S.foot(132, 121, 100, 101)'),
];
P.late = [P.g2[3], P.g2[4], P.g5[2]];
P.all = [...Object.entries(P).filter(([k]) => /^g\d$/.test(k)).flatMap(([, x]) => x), ...P.perf];
for (const [k, s] of Object.entries(P)) fs.writeFileSync(path.join(process.env.RAW, `${k}.json`), JSON.stringify([...free, ...s]));
