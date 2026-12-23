// The Air Regiment's jets, each from the same eyes (agent jets2), in the running game on one preset:
//   node tools/jets2/shots.cjs <url> <outdir> <performance|balanced> [views, by a pattern] [types, by a pattern]
// One aircraft is held still over the harbour (free flight, the game frozen) and looked at from round it: `near` views in
// metres off its own middle (ahead, to starboard, up), `far` ones with the sky or the hill behind. One browser: wait
// for the machine's to be free first (CLAUDE.md). FILE=m4 is the evening's sky.
// DARK=0.8 tells the drawing it is dark, for the navigation lights and the glow in the pipe: no file that has jets does (only
// File 6 has a `darkness`), so those pictures are of what is drawn, not of what a player sees today.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'performance', want = '.', kinds = '.'] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const helper = fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8');
const PRESETS = {
  performance: { resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
};
// name: [eye ahead, to starboard, up; looked at: ahead, to starboard, up]. `L` is half the aircraft's length.
const VIEWS = {
  quarter: (L) => [[L + 5, 8.5, 3], [1.5, 0, 0]],
  starboard: () => [[0.5, 8, 1], [0.5, 0, 0.3]],
  port: () => [[0.5, -8, 1], [0.5, 0, 0.3]],
  above: () => [[-2, 0.5, 14], [0, 0, 0]],
  below: () => [[-1, 0.5, -13], [0, 0, 0]],
  astern: (L) => [[-L - 6, 4, 2.2], [0, 0, 0.3]],
  nose: (L) => [[L + 1.5, -3.2, 1.3], [L - 2.2, 0, 0.1]],
  cockpit: (L) => [[L - 1.2, 3.4, 2.2], [L - 4.2, 0, 0.6]],
  pipe: (L) => [[-L - 2.4, 1.1, 0.5], [-L + 0.6, 0, 0]],
};
// Far: the eye (m from the aircraft: north, east; its height ODN), the aircraft's height, and which way it heads.
const FAR = {
  sky300: { eye: [-290, 60, 8], h: 95, heading: 1.2 },
  sky600: { eye: [590, -160, 40], h: 215, heading: 1.2 },
  hill300: { eye: [-290, 60, 75], h: 44, heading: 1.2 },
  hill600: { eye: [590, -160, 60], h: 44, heading: 1.2 },
  ahead300: { eye: [-300, -90, 12], h: 60, heading: Math.PI },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const exe = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: exe });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 });
  await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', hullFoam: true, spray: true, atmosphere: true, cameraMotion: 0.5, ...g })), PRESETS[preset]);
  page.on('console', (m) => {
    if (/toNonIndexed|GPU stall|swiftshader/i.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 300));
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 600000, polling: 250 });
  await page.evaluate(helper);
  await page.evaluate(`S.open(${JSON.stringify(process.env.FILE || 'free')}, ${JSON.stringify(process.env.WEATHER || 'breeze')}); S.run(60); 1`);
  await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held { visibility: visible !important }' });
  await page.evaluate((dark) => {
    const g = window.__gull.game;
    if (dark) g.mission.darkness = () => dark;
    g.view.renderer.domElement.classList.add('held');
    const d = g.mission.world.movers.driver('jets');
    d.nextAt = Infinity;
    const types = {};
    for (let i = 0; i < 60 && Object.keys(types).length < 3; i++) {
      d.flight = undefined;
      d.flights.length = 0;
      const f = d.begin({ t: 0, emit() {} });
      for (const a of f.aircraft) types[a.type.id] = a.type;
    }
    const a = d.flight.aircraft[0];
    d.flight.aircraft.length = 1;
    d.movers.forEach((m, i) => (m.active = i === 0));
    window.J = {
      types,
      hold(id, h, heading) {
        a.type = types[id];
        a.number = '27';
        a.gone = false;
        const p = { e: 160, n: 520, h, heading, pitch: 0, roll: 0 };
        Object.assign(a.mover.pose, p);
        Object.assign(a.mover.prev, p);
      },
      near(id, eye, at) {
        const hd = 2.2;
        this.hold(id, 60, hd);
        const w = ([f, r, u]) => [160 + Math.sin(hd) * f + Math.cos(hd) * r, 520 + Math.cos(hd) * f - Math.sin(hd) * r, 60 + u];
        g.view.freeCamera(w(eye), w(at));
      },
      far(id, v) {
        this.hold(id, v.h, v.heading);
        g.view.freeCamera([160 + v.eye[1], 520 + v.eye[0], v.eye[2]], [160, 520, v.h]);
      },
    };
  }, +(process.env.DARK || 0));
  const L = { mig21: 7.05, su7: 8.4, mig17: 5.63 };
  const shot = async (name) => {
    // Two frames drawn since the eye moved: the picture is the held one.
    await page.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n > 3 ? r(1) : requestAnimationFrame(f)); requestAnimationFrame(f); }));
    await page.screenshot({ path: path.join(out, `${name}.png`), timeout: 240000 });
    console.log(name);
  };
  for (const id of ['mig21', 'su7', 'mig17'].filter((x) => new RegExp(kinds).test(x))) {
    for (const [v, at] of Object.entries(VIEWS)) {
      if (!new RegExp(want).test(v)) continue;
      const [eye, to] = at(L[id]);
      await page.evaluate(([i, e, t]) => window.J.near(i, e, t), [id, eye, to]);
      await shot(`${id}_${v}-${preset}`);
    }
    for (const [v, f] of Object.entries(FAR)) {
      if (!new RegExp(want).test(v)) continue;
      await page.evaluate(([i, x]) => window.J.far(i, x), [id, f]);
      await shot(`${id}_${v}-${preset}`);
    }
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
