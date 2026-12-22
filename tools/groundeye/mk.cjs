// The ground at a gull's eye (agent groundeye): writes the step file for tools/shoot.cjs.
//   node tools/groundeye/mk.cjs <out.json> [name,name…]     (all the views when none is named)
// Then: W=1280 H=720 [QUERY="?quality=high"] node tools/shoot.cjs http://127.0.0.1:4313/ <outdir> <out.json>
// Every view is a free camera at a fixed place, drawn at the preset's whole resolution (the frame rate's scaling is
// held off), with the plates put away; `ms` is the mean of five draws of the scene there, each read back.
const fs = require('fs');
const path = require('path');
const [out, only] = process.argv.slice(2);
const T = (s) => JSON.stringify(s);
const helper = fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8');
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); if (!b) return 'no button'; b.click(); return b.textContent.slice(0, 40); })()`;
const page = `Object.assign(window.S, {
  cam2(p, t) {
    const g = S.g, v = g.view;
    g.frozen = true;
    v.setDynamicScale(1);
    v.setDynamicScale = () => {};
    v.freeCamera(p, t);
    const d = v.dart;
    if (d && d.woodland) for (let i = 0; i < 16; i++) d.woodland.update(v.camera, 99);
  },
  gr(e, n) { return S.g.mission.world.groundAt(e, n); },
  // The nearest open ground to (e, n) within r m: no wall, car or person's box over it.
  open2(e, n, r) {
    const w = S.g.mission.world;
    let best = [e, n], bd = 1e9;
    for (let de = -r; de <= r; de += 0.5) for (let dn = -r; dn <= r; dn += 0.5) {
      const x = e + de, y = n + dn, d = Math.hypot(de, dn);
      if (d >= bd) continue;
      let ok = w.groundAt(x, y) > w.waterLevel + 0.2;
      for (const [a, b] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (w.cellTop(x + a, y + b) - w.groundAt(x + a, y + b) > 0.35) ok = false;
      if (ok) { bd = d; best = [x, y]; }
    }
    return best;
  },
  async v(e, n, r, dh, te, tn, tdh) {
    const [x, y] = r < 0 ? [e, n] : S.open2(e, n, r);
    const gh = S.gr(x, y);
    S.cam2([x, y, (r < 0 ? 0 : gh) + dh], [te, tn, r < 0 ? tdh : S.gr(te, tn) + tdh]);
    for (let i = 0; i < 3; i++) await new Promise((k) => requestAnimationFrame(k));
    const V = S.g.view, R = V.renderer, gl = R.getContext(), px = new Uint8Array(4);
    const draw = () => { const a = performance.now(); R.setRenderTarget(null); R.render(V.scene, V.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
    draw();
    const ms = [];
    for (let i = 0; i < 5; i++) ms.push(draw());
    for (let i = 0; i < 2; i++) await new Promise((k) => requestAnimationFrame(k));
    return { at: [x, y, +gh.toFixed(2)], ms: Math.round(ms.reduce((a, b) => a + b, 0) / ms.length), min: Math.round(Math.min(...ms)) };
  },
}); (() => { const s = document.createElement('style'); s.textContent = 'main *:not(canvas):not(:has(canvas)){visibility:hidden!important}'; document.head.append(s); })(); 'ok'`;

// name: [e, n, search radius (−1: heights are absolute), eye m over the ground, look e, n, m over the ground]
const VIEWS = {
  emb_035: [-283, 330, 3, 0.35, -283, 345, 0.1],
  emb_18: [-283, 330, 3, 1.8, -283, 345, 0.1],
  nemb_18: [-247, 560, 3, 1.8, -246, 580, 0.3],
  quay_035: [-335, 349, 3, 0.35, -322, 351, 0.1],
  quay_18: [-335, 349, 3, 1.8, -322, 351, 0.1],
  bay_035: [-311, 56, 2, 0.35, -311, 42, 0],
  bay_18: [-311, 56, 2, 1.8, -311, 38, 0],
  float_035: [-352, 392, 4, 0.35, -350, 377, 0],
  float_18: [-352, 392, 4, 1.8, -350, 375, 0],
  kplat_035: [80, 105, 3, 0.35, 95, 115, 0.1],
  kplat_18: [80, 105, 3, 1.8, 95, 115, 0.1],
  ksq_035: [25.5, 23, 1.5, 0.35, 25, 36, 0],
  ksq_18: [25.5, 23, 1.5, 1.8, 25, 38, 0],
  sq_035: [-245, 1004, 3, 0.35, -262, 1012, 0.2],
  sq_18: [-245, 1004, 3, 1.8, -262, 1012, 0.2],
  lf_road_18: [-318, 103.5, 2, 1.8, -298, 103.5, 0],
  lf_road_035: [-308, 103.5, 2, 0.35, -296, 103, 0],
  klf_road_18: [26, 41, 3, 1.8, 8, 39, 0],
  hf_slip_18: [-240, 951, 3, 1.8, -224, 975, 0],
  fb_road_18: [-254, 946, 3, 1.8, -269, 957, 1.5],
  fb_perch: [-240, 972, -1, 14, -269, 957, 4],
  fb_air: [-215, 925, -1, 40, -265, 952, 3],
  ng_035: [-380, 512, 3, 0.35, -350, 522, 0.2],
  gd_18: [-405, 520, 3, 1.8, -393.5, 536.8, 3],
  ng_18: [-398, 512, 3, 1.8, -340, 525, 0.3],
  ng_air: [-420, 465, -1, 32, -345, 530, 2],
  bus_18: [-374, 530, 3, 1.8, -368, 546, 2],
  sav_east: [-372, 352, 8, 1.8, -396, 346, 6],
  sav_south: [-388, 326, 3, 1.8, -400, 338, 5],
  sav_perch: [-360, 330, -1, 22, -396, 346, 12],
  quay_air: [-300, 330, -1, 28, -335, 360, 3],
};
// The sixth review's own three pictures, by its own cameras.
const REVIEW = {
  c_people_embankment_5m: "(() => { const L = (S.g.mission.world.movers.driver('people').movers || []).filter((x) => x.active !== false); let best, bd = 1e9; for (const x of L) { const k = Math.hypot(x.pose.e + 290, x.pose.n - 330); if (k < bd) { bd = k; best = x; } } const p = best.pose, b = Math.atan2(-290 - p.e, 330 - p.n); return S.cam2([p.e + Math.sin(b) * 5, p.n + Math.cos(b) * 5, p.h + 1.6], [p.e, p.n, p.h + 1]); })()",
  u05_sandquay_yard_eye: 'S.stand(-245, 1004, -262, 1012)',
  k04_along_platform: 'S.at(110, 150, 6, 40, 80)',
};
const pick = only ? only.split(',') : Object.keys(VIEWS);
const steps = [
  { eval: helper },
  { eval: press('Free flight'), wait: 3000 },
  { eval: press('Breeze'), wait: 1000 },
  { eval: 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})', wait: 2000 },
  { eval: page },
  { eval: "S.g.begin('keys'); S.g.frozen = true; if (S.g.mission.skipTutorial) S.g.mission.skipTutorial(); S.run(1800); 1" },
];
for (const k of pick) {
  if (REVIEW[k]) { steps.push({ eval: `(async () => { await ${REVIEW[k]}; for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r)); return 1; })()`, wait: 2500, shot: k }); continue; }
  if (!VIEWS[k]) throw new Error(`no view ${k}`);
  steps.push({ eval: `S.v(${VIEWS[k].join(', ')})`, shot: k });
}
fs.writeFileSync(out, JSON.stringify(steps, null, 1));
