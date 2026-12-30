// The fixed views the frame budget is read at (tools/budget.cjs, tests/e2e/budget.e2e.cjs), and how to reach them in
// the page: free flight held still for the survey views (tools/survey1967.json), each operation's opening (chase
// camera) for the rest. Needs tools/budget/probe.js in the page.
const fs = require('fs');
const path = require('path');

const VIEWS = {
  s01_embankment_street: { free: true, camG: [-338, 430, 2.2, -340, 300, 1.5] },
  s02_boat_float: { free: true, cam: [[-345, 368, 16], [-400, 392, 2]] },
  s05_town_roofs_oblique: { free: true, cam: [[-250, 250, 60], [-450, 380, 5]] },
  s06_kingswear_station: { free: true, cam: [[-40, 140, 25], [40, 60, 5]] },
  s08_lower_ferry: { free: true, cam: [[-170, 20, 14], [-150, 80, 2]] },
  s11_trots_midriver: { free: true, cam: [[-190, 520, 10], [-120, 760, 2]] },
  s15_embankment_cars_close: { free: true, camG: [-345, 334, 1.8, -345, 290, 1] },
  s16_bayards_cove: { free: true, cam: [[-230, 20, 10], [-290, 60, 3]] },
  // Agent trees: a broadleaf from 8 m at eye level (the close form, tools/trees1967.json t1); not in the e2e caps.
  t1_crown_close: { free: true, cam: [[391.9, -133.9, 12.7], [391.9, -119, 12.7]] },
  // Sandquay and Noss (reports/agents/sandquay.md): the survey's view of Dart Marina, and Noss from the river.
  s10_dart_marina: { free: true, cam: [[-150, 1080, 22], [-260, 1160, 2]] },
  s17_noss_river: { free: true, cam: [[-340, 1990, 14], [-235, 2055, 5]] },
  // Agent grounds: the College's grounds (parade, mast, avenues, cricket field) from over the river, and Kingswear's
  // goods yard (wagons, turntable, coal bays) from 60 m. Not in the e2e caps.
  g1_college_grounds: { free: true, cam: [[-380, 900, 45], [-700, 1030, 5]] },
  g2_kingswear_yard: { free: true, cam: [[120, 150, 62], [240, 270, 2]] },
  // Agent garrison: the guards' post on the North Embankment, by Dartmouth station. Not in the e2e caps.
  x1_garrison_post: { free: true, cam: [[-258, 424, 14], [-275, 404, 2]] },
  // Agent garrison, second sitting: the boom and the picket boat off S-197's berth, the yard's tower beyond. Not in the caps.
  x2_garrison_sandquay: { free: true, cam: [[-150, 1238, 34], [-212, 1176, 0]] },
  // Agent ground11: the New Ground with its cars, and the stones before the gull's own feet; the near one is in the caps (agent windscreen).
  x3_new_ground: { free: true, cam: [[-262, 498, 14], [-330, 525, 3]] },
  x4_new_ground_near: { free: true, cam: [[-340, 505, 5], [-330, 515, 3]] },
  // Agent nearlens: the band on the Embankment from two metres, thinned as the lens has them. Not in the e2e caps.
  n1_people_close: { free: true, camG: [-301.2, 447.2, 1.9, -305.8, 451.8, 1.7] },
  m1_opening: { op: 'm1' },
  m2_opening: { op: 'm2' },
  // Agent parade2: down File 2's column from over the road's north end, the stand, band, companies and crowd in view.
  m2_column: { op: 'm2', cam: [[-287, 346, 14], [-288, 300, 3]] },
  m3_opening: { op: 'm3' },
  m4_opening: { op: 'm4' },
  m5_opening: { op: 'm5' },
  m6_opening: { op: 'm6' },
  // File 9 (O-116): its opening in the bay, and the lighter off Warfleet with the town lit behind it, which is the
  // frame the burst is watched in. The lighter's is in the e2e caps; the opening is read with tools/budget.cjs.
  m9_opening: { op: 'm9' },
  m9_lighter: { op: 'm9', cam: [[60, -385, 9], [-60, -330, 14]] },
};

const SETUP = `(() => {
  const g = window.__gull.game;
  window.__bv = {
    g,
    started: null,
    start(id, w) {
      g.frozen = false; g.toTitle(); g.startOperation(id, w); g.begin('keys');
      g.mission.skipTutorial && g.mission.skipTutorial();
      g.frozen = true;
      for (let i = 0; i < (id === 'free' ? 60 : 120); i++) g.step(1 / 60);
      this.started = id;
      return id;
    },
    gr(e, n) { return g.mission.world.groundAt(e, n); },
    cam(p, t) { g.view.freeCamera(p, t); return p.join(); },
    camG(e, n, dh, te, tn, tdh) { const p = [e, n, this.gr(e, n) + dh], t = [te, tn, this.gr(te, tn) + tdh]; g.view.freeCamera(p, t); return p.map(Math.round).join(); },
  };
  return true;
})()`;

/** Put the probe and the helpers in the page, apply the preset's options and hold the picture still. */
async function prepare(page, preset) {
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'probe.js'), 'utf8'));
  await page.evaluate(SETUP);
  await page.evaluate((p) => window.__budget.apply(p), preset);
  await page.evaluate(() => window.__budget.hold());
}

/** Place a view; returns once drawn twice there (the chase camera settles, the cascades re-split). */
async function place(page, v) {
  if (v.free) {
    const started = await page.evaluate(() => window.__bv.started);
    if (started !== 'free') await page.evaluate(() => window.__bv.start('free', 'breeze'));
    if (v.cam) await page.evaluate(([p, t]) => window.__bv.cam(p, t), v.cam);
    else await page.evaluate((a) => window.__bv.camG(...a), v.camG);
  } else {
    await page.evaluate((id) => window.__bv.start(id), v.op);
    if (v.cam) await page.evaluate(([p, t]) => window.__bv.cam(p, t), v.cam);
  }
  await page.evaluate(() => window.__budget.frame().then(() => 1));
  // The woods are planted a few chunks every eighth frame as the camera moves: plant all of them now, so every view
  // shows its trees as it settles to (and runs compare like with like).
  await page.evaluate(() => {
    const g = window.__gull.game;
    const w = g.dart?.woodland;
    if (w) for (let i = 0; i < 8; i++) w.update(g.view.camera, 1e9);
  });
  await page.evaluate(() => window.__budget.frame().then(() => 1));
}

/** Place a view and read the next frame's cost. */
async function measure(page, name) {
  const v = VIEWS[name];
  if (!v) throw new Error(`no view ${name}`);
  await place(page, v);
  return page.evaluate(() => window.__budget.frame());
}

const totals = (r) => Object.values(r.passes).reduce((a, p) => ({ calls: a.calls + p.calls, tris: a.tris + p.tris }), { calls: 0, tris: 0 });

module.exports = { VIEWS, SETUP, prepare, place, measure, totals };
