// The Air Regiment's formations (agent jets5): a picture of a flight and what it adds to a frame, in the running game:
//   node tools/jets5/shots.cjs <url> <outdir> <performance|balanced>
// Free flight held still (tools/budget/views.cjs); each flight is the game's own, put where its lead is `s` metres past
// its warning's end. Prints the frame's draw calls and triangles without the flight and with it, at each view. JPEGs of
// 960×540. One browser: wait for the machine's to be free first (CLAUDE.md).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { VIEWS, prepare, place, totals } = require('../budget/views.cjs');
const [url, out, preset = 'performance'] = process.argv.slice(2);
// name: the eye (it looks at the flight's middle) or a budget view's name, the shape, where from, and how far the lead
// is past the river's (or the sea's) entry when it is taken (m).
const SHOTS = {
  'river-five-vic': { eye: [-20, 440, 8], shape: 'vic of five', from: 'river', s: 740 },
  'river-five-straggler': { eye: [-90, 400, 8], shape: 'finger four and a straggler', from: 'river', s: 800 },
  'river-five-echelon': { eye: [40, 450, 8], shape: 'echelon of five', from: 'river', s: 740 },
  'sea-five-castle': { eye: [540, -690, 24], shape: 'vic of five', from: 'sea', s: -60 },
  'sea-three-trail': { eye: [-70, 330, 8], shape: 'three in trail', from: 'sea', s: 1230 },
  // The two capped views of the budget suite that are free flight's, with five in front of the eye.
  s05_town_roofs_oblique: { view: 's05_town_roofs_oblique', shape: 'vic of five', from: 'river' },
  s08_lower_ferry: { view: 's08_lower_ferry', shape: 'vic of five', from: 'river' },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const exe = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: exe });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.on('console', (m) => /Shader Error|program not valid/i.test(m.text()) && console.log('[shader]', m.text().slice(0, 200)));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url + (preset === 'balanced' ? '?play&quality=high' : '?play&quality=low'));
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  await page.evaluate(() => window.__gull.game.flushBuilds?.()); // what the game makes only after the title
  await prepare(page, preset);
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} .gb-canvas, .gb-canvas *{visibility:visible!important}' });
  for (const [name, v] of Object.entries(SHOTS)) {
    await place(page, v.view ? VIEWS[v.view] : { free: true, cam: [v.eye, [v.eye[0], v.eye[1] + 100, 40]] });
    const what = await page.evaluate((v) => {
      const g = window.__gull.game;
      const d = g.mission.world.movers.driver('jets');
      d.nextAt = Infinity;
      d.flight = undefined;
      const f = d.begin({ t: 0, emit() {} }, { shape: v.shape, from: v.from });
      if (v.view) {
        // Side by side 110 m before the eye and 25 m over it, all of them near shapes: the most they can cost.
        const e = g.view.camera.matrixWorld.elements;
        const o = g.view.toScene(0, 0, 0);
        const c = g.view.camera.position;
        f.aircraft.forEach((a, i) => {
          const k = (i - 2) * 22;
          Object.assign(a.mover.pose, { e: c.x - o.x - e[8] * 110 + e[0] * k, n: -(c.z - o.z - e[10] * 110 + e[2] * k), h: c.y - o.y + 25, heading: 1, pitch: 0, roll: 0 });
        });
      } else {
        const want = d.trackOf(f).entry + v.s;
        for (let i = 0; i < 6000 && f.aircraft[0].s < want; i++) d.step(1 / 60, { t: i / 60, waterLevel: 2, emit() {} });
      }
      const mid = [0, 0, 0];
      for (const a of f.aircraft) {
        const p = a.mover.pose;
        Object.assign(a.mover.prev, p);
        [p.e, p.n, p.h].forEach((x, i) => (mid[i] += x / f.aircraft.length));
      }
      if (v.eye) window.__bv.cam(v.eye, mid);
      return f.aircraft.map((a) => `${a.type.id} ${a.role} (${a.mover.pose.e.toFixed(0)}, ${a.mover.pose.n.toFixed(0)}, ${a.mover.pose.h.toFixed(0)})`).join('; ');
    }, v);
    const about = (on) => page.evaluate((x) => window.__gull.game.mission.world.movers.driver('jets').flight.aircraft.forEach((a) => (a.mover.active = x)), on);
    await about(false);
    for (let i = 0; i < 3; i++) await page.evaluate(() => window.__budget.frame().then(() => 1));
    const without = totals(await page.evaluate(() => window.__budget.frame()));
    await about(true);
    // A piece of an aircraft is built a frame (jetsView.ts): ten frames, and two.
    for (let i = 0; i < 12; i++) await page.evaluate(() => window.__budget.frame().then(() => 1));
    const w = await page.evaluate(() => window.__budget.frame());
    const jets = Object.entries(w.groups).filter(([k]) => /jet/i.test(k)).map(([k, g]) => `${k}: ${Object.entries(g).map(([p, q]) => `${p} ${q.calls}/${q.tris}`).join(', ')}`);
    const withThem = totals(w);
    console.log(`${preset} ${name}: ${without.calls} calls ${(without.tris / 1e6).toFixed(3)}M without, ${withThem.calls} calls ${(withThem.tris / 1e6).toFixed(3)}M with | ${jets.join(' | ')} | ${what}`);
    await page.screenshot({ path: path.join(out, `${name}-${preset}.jpg`), type: 'jpeg', quality: 80, timeout: 240000 });
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
