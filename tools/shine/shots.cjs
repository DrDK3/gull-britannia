// What shines and what does not (agent shine): the town and the things in it from the same eyes, on one preset, with the
// game held still, for before-and-after pairs and for the glints' numbers.
//   node tools/shine/shots.cjs <url> <outdir> <performance|balanced|ultra> [views, by a pattern]
// Each view is a picture and a line of numbers (tools/shine/glints.py reads the pictures of two runs against each other).
//   TIME=5   also time that many frames a view, each waited for by reading a pixel back: the least and the median (ms)
//   W, H     the picture's size (default 960×540)
// One browser: wait for the machine's to be free first (tools/shine/quiet.sh). FROM a build in another folder:
//   node node_modules/.bin/vite preview --outDir <dist> --port <yours> --strictPort
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', want = '.'] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const { VIEWS: BUDGET } = require('../budget/views.cjs');
const scenery = JSON.parse(fs.readFileSync(path.join(root, '../public/geo/collision.json'), 'utf8')).scenery;
const things = (kind) => scenery.find((s) => s.kind === kind).things;
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
// Beside a thing at `at` (e, n, its heading, its height): eye and look in metres ahead, to starboard and up of it.
const lying = (name) => {
  const v = things('vessels').find((x) => (x.group || '').includes(name));
  return { e: v.at[0], n: v.at[1], heading: v.at[2], h: 0 };
};
const nearest = (kind, e, n, skip = 0) => {
  const t = [...things(kind)].sort((a, b) => Math.hypot(a.at[0] - e, a.at[1] - n) - Math.hypot(b.at[0] - e, b.at[1] - n))[skip];
  return { e: t.at[0], n: t.at[1], heading: t.at[2], h: kind === 'cars' ? t.at[3] : 0 };
};
// name: { op, cam | thing | mover | heli, eye, at, prop: a file's own thing, sun: elevation forced (degrees) }. In the order they are taken:
// one file at a time, free flight first.
const V = {
  car_near: { thing: () => nearest('cars', -345, 325), eye: [4.2, 2.6, 1.7], at: [0, 0, 0.7] },
  car_quay: { thing: () => nearest('cars', -331, 372), eye: [4.4, 2.8, 2.2], at: [0, 0, 0.7] },
  car_tail: { thing: () => nearest('cars', -331, 372, 2), eye: [-4.4, -2.4, 2.2], at: [0, 0, 0.7] },
  cars_row: { thing: () => nearest('cars', -331, 372), eye: [9, 11, 6], at: [0, -6, 0.6] },
  bus: { mover: ['road', 'bus'], eye: [9, 7, 3.2], at: [0, 0, 1.4] },
  tank: { mover: ['garrison', 'tank'], eye: [7, 5, 3.2], at: [0, 0, 1.2] },
  train: { mover: ['trains', 'dmu-motor'], eye: [12, -9, 4], at: [0, 0, 1.6] },
  moored1: { thing: () => nearest('moorings', -120, 560), eye: [7, 7, 3], at: [0, 0, 0.7] },
  moored2: { thing: () => nearest('moorings', -120, 560, 1), eye: [-7, 7, 3], at: [0, 0, 0.7] },
  moored3: { thing: () => nearest('moorings', -60, 330, 2), eye: [7, -7, 3], at: [0, 0, 0.7] },
  steamer: { thing: () => lying('Duke of'), eye: [24, 26, 11], at: [0, 0, 3] },
  riverboat: { thing: () => lying('MV Berry'), eye: [12, 11, 5], at: [0, 0, 1.6] },
  patrol: { thing: () => lying('torpedo boat 41'), eye: [15, 11, 6], at: [0, 0, 1.5] },
  chaser: { thing: () => lying('submarine chaser 138'), eye: [20, -15, 8], at: [0, 0, 2] },
  picket: { thing: () => lying('picket boat'), eye: [9, 7, 4], at: [0, 0, 1] },
  coaster: { thing: () => lying('coaster on'), eye: [30, 22, 11], at: [0, 0, 3] },
  cruiser: { thing: () => lying('cruiser'), eye: [110, 80, 30], at: [0, 0, 8] },
  heli_mi4: { heli: 'mi4', eye: [13, 9, -2], at: [0, 0, 1] },
  heli_ka15: { heli: 'ka15', eye: [8, 6, 1], at: [0, 0, 0.8] },
  shops_quay: { cam: [[-385, 372, 9], [-425, 372, 7]] },
  people: { mover: ['people', 'person', [-342, 330]], eye: [2.6, 1.4, 1.7], at: [0, 0, 1.0] },
  station_roof: { cam: [[-262, 392, 17], [-280, 370, 9]] },
  roofs_low: { cam: [[-330, 300, 32], [-460, 380, 16]] },
  roofs_sun: { cam: [[-480, 420, 42], [-400, 300, 12]] },
  water_sun: { cam: [[-250, 420, 18], [-120, 250, 0]] },
  castle: { cam: [[610, -590, 25], [520, -670, 14]] },
  college: { cam: [[-520, 900, 48], [-640, 1000, 40]] },
  kingswear: { cam: [[-60, 60, 30], [60, 20, 16]] },
  gull: { chase: true },
  m3_float: { op: 'm3', cam: [[-352, 374, 9], [-338, 412, 0]] },
  m3_mud: { op: 'm3', cam: [[-344, 404, 5], [-331, 420, 0]] },
  m4_s197: { op: 'm4', prop: 'submarine', eye: [26, 20, 9], at: [0, 0, 1.5] },
  m4_yard: { op: 'm4', cam: [[-260, 1130, 16], [-320, 1160, 5]] },
  m6_street: { op: 'm6', sun: -3, ground: true, eye: [-338, 430, 2.2], at: [-340, 300, 2] },
  m6_kingswear: { op: 'm6', sun: -3, cam: [[-40, 140, 22], [40, 60, 5]] },
  m6_low: { op: 'm6', sun: 1.0, cam: [[-250, 250, 40], [-450, 380, 5]] },
  m6_late: { op: 'm6', sun: 0.2, cam: [[-250, 250, 40], [-450, 380, 5]] },
  m6_dark: { op: 'm6', sun: -9, cam: [[-250, 250, 30], [-450, 380, 5]] },
};
for (const [k, v] of Object.entries(BUDGET)) if (/^(s0|s1|m\d_opening)/.test(k)) V[k] = v.free ? (v.camG ? { ground: true, eye: v.camG.slice(0, 3), at: v.camG.slice(3) } : { cam: v.cam }) : { op: v.op };

// (ships) VIEWS=<a module>: that file's views in place of these (tools/ships/views.cjs), given `lying` for its use.
if (process.env.VIEWS) {
  for (const k of Object.keys(V)) delete V[k];
  Object.assign(V, require(path.resolve(process.env.VIEWS))({ lying, nearest }));
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 });
  await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...g })), PRESETS[preset]);
  page.on('console', (m) => {
    if (/toNonIndexed|GPU stall|swiftshader/i.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 400));
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
  await page.evaluate(() => window.__budget.hold());
  await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held { visibility: visible !important }' });
  await page.evaluate(() => window.__gull.game.view.renderer.domElement.classList.add('held'));
  const names = Object.keys(V).filter((k) => new RegExp(want).test(k));
  const ops = [...new Set(names.map((k) => V[k].op || 'free'))].sort((a, b) => (a === 'free' ? -1 : b === 'free' ? 1 : a < b ? -1 : 1));
  const times = {};
  for (const op of ops) {
    await page.evaluate((id) => {
      const { S } = window;
      if (window.__gull.game.state.screen !== 'title') window.__gull.game.toTitle();
      S.open(id, id === 'free' ? 'breeze' : undefined);
      S.run(90);
    }, op);
    for (const name of names.filter((k) => (V[k].op || 'free') === op)) {
      const v = { ...V[name], thing: V[name].thing?.() };
      if (v.run) await page.evaluate((n) => window.S.run(n), v.run * 60); // (ships2) this many seconds of the file first
      const where = await page.evaluate((o) => {
        const g = window.__gull.game;
        const w = g.mission.world;
        const beside = (p) => {
          const at = ([f, r, u]) => [p.e + Math.sin(p.heading) * f + Math.cos(p.heading) * r, p.n + Math.cos(p.heading) * f - Math.sin(p.heading) * r, p.h + u];
          g.view.freeCamera(at(o.eye), at(o.at));
          return [p.e, p.n, p.h].map((x) => +x.toFixed(1)).join(' ');
        };
        g.view.setWeather(o.sun === undefined ? g.sceneWeather() : { ...g.sceneWeather(), sunElevationDeg: o.sun });
        let r = '';
        if (o.thing) r = beside({ ...o.thing, h: o.thing.h || w.waterLevel });
        else if (o.prop) {
          const p = g.mission.props.find((x) => x.kind === o.prop);
          r = beside({ e: p.pos.e, n: p.pos.n, h: p.pos.h, heading: p.yaw });
        } else if (o.heli) {
          const d = w.movers.driver('helicopters');
          const f = d.begin({ t: 0, emit() {} }, { type: o.heli, station: 'embankment' });
          f.s = f.plan.sHover;
          d.place(0, true);
          r = beside(d.mover.pose);
        } else if (o.mover) {
          const [drv, kind, near] = o.mover;
          let list = w.movers.driver(drv).movers.filter((m) => m.kind === kind && (kind === 'tank' || m.active));
          if (typeof near === 'string') list = list.filter((m) => m.id.includes(near));
          else if (near) list = list.sort((a, b) => Math.hypot(a.pose.e - near[0], a.pose.n - near[1]) - Math.hypot(b.pose.e - near[0], b.pose.n - near[1]));
          if (!list[0]) return 'NOTHING THERE';
          r = beside(list[0].pose);
        } else if (o.ground) {
          const on = ([e, n, dh]) => [e, n, w.groundAt(e, n) + dh];
          g.view.freeCamera(on(o.eye), on(o.at));
        } else if (o.cam) g.view.freeCamera(...o.cam);
        else g.setCamera('chase');
        return r;
      }, v);
      const frames = (n) => page.evaluate((k) => (async () => { for (let i = 0; i < k; i++) await window.__budget.frame(); })(), n);
      await frames(1);
      await page.evaluate(() => {
        const g = window.__gull.game;
        const wd = g.dart?.woodland;
        if (wd) for (let i = 0; i < 8; i++) wd.update(g.view.camera, 1e9);
      });
      await frames(2);
      await page.screenshot({ path: path.join(out, `${name}.png`), timeout: 240000 });
      let t = '';
      if (process.env.TIME) {
        times[name] = await page.evaluate((k) => {
          const g = window.__gull.game;
          const gl = g.view.renderer.getContext();
          const px = new Uint8Array(4);
          const ms = [];
          for (let i = 0; i < k; i++) {
            const t0 = performance.now();
            g.renderFrame(0);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            ms.push(performance.now() - t0);
          }
          return ms.sort((a, b) => a - b).map((x) => Math.round(x));
        }, +process.env.TIME);
        t = `frames ${times[name].join(' ')} ms`;
      }
      const sun = await page.evaluate(() => { const v = window.__gull.game.view; return `sun ${v.sunIntensity.toFixed(2)} × ${v.sun.lights.filter((l) => l.intensity > 0).length}`; });
      console.log(name.padEnd(18), sun, where, t);
    }
  }
  if (process.env.TIME) fs.writeFileSync(path.join(out, 'times.json'), JSON.stringify(times));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
