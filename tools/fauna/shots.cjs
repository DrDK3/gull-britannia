// Pictures of the animals (agent fauna): the game held still, each scene posed by a piece of script in the page.
//   node tools/fauna/shots.cjs <url> <outdir> <performance|balanced|ultra> <scenes.json> [scenes, by a pattern]
//   W, H   the picture's size (960×540)
// A scene: { "name", "file": "free" | "m1" …, "weather", "run": steps of play before it, "js": script (its value is
//   printed; it may set window.CAM = [[e, n, h], [e, n, h]]), "cam": [eye, look], "sun": "eve" | "night" | [elev, az],
//   "fov": degrees, "after": script run once the picture is taken }
// Scenes of one file are played one after another on the same file. One browser: wait for the machine to be free.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', scenes, want = '.'] = process.argv.slice(2);
if (!out || !scenes) throw new Error('usage: shots.cjs <url> <outdir> <preset> <scenes.json> [pattern]');
const root = path.join(__dirname, '..');
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const list = JSON.parse(fs.readFileSync(scenes, 'utf8')).filter((s) => new RegExp(want).test(s.name));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1, reducedMotion: process.env.STILL ? 'reduce' : 'no-preference' });
  await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...g })), PRESETS[preset]);
  page.on('console', (m) => {
    if (/toNonIndexed|GPU stall|swiftshader/i.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 1500));
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
  await page.evaluate(() => window.__budget.hold());
  await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held { visibility: visible !important }' });
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.view.renderer.domElement.classList.add('held');
    // The wildlife by species, and an eye on one: `eye('cat-tabby', 3, 30)` is 3 m off, 30 degrees round from its face.
    window.F = {
      all: (id) => (g.mission.wildlife?.creatures ?? []).filter((c) => c.species === id && c.seen !== false),
      eye(id, d, deg = 40, up = 0.35, k = 0) {
        const c = typeof id === 'string' ? this.all(id)[k] : id;
        if (!c) return `none of ${id}`;
        const w = g.mission.world;
        // From the first side with nothing standing where the eye would be.
        const turn = [0, 180, 60, -60, 120, -120, 30, -30, 90, -90].find((x) => { const b = c.yaw + ((deg + x) * Math.PI) / 180; return w.cellTop(c.pos.e + Math.sin(b) * d, c.pos.n + Math.cos(b) * d) < c.pos.h + d * up + 0.1; }) ?? 0;
        const a = c.yaw + ((deg + turn) * Math.PI) / 180;
        const air = ['flying', 'hovering', 'diving', 'swimming'].includes(c.state);
        // (fauna2) On its feet it is drawn on the drawn ground, which past the fine grids is not the cells'.
        const drawn = (e, n) => g.missionView.fauna.drawnFoot(e, n);
        const off = drawn(c.pos.e, c.pos.n) - w.footAt(c.pos.e, c.pos.n);
        const mid = air ? 0 : Math.min(0.9, c.size * 0.3) + (Math.abs(off) < 1.2 ? off : 0);
        window.CAM = [[c.pos.e + Math.sin(a) * d, c.pos.n + Math.cos(a) * d, c.pos.h + mid + d * up], [c.pos.e, c.pos.n, c.pos.h + mid]];
        // Never under the bank beside it.
        const eye = window.CAM[0];
        eye[2] = Math.max(eye[2], Math.max(w.cellTop(eye[0], eye[1]), drawn(eye[0], eye[1]), w.waterLevel) + 0.35);
        return JSON.stringify({ id: c.id, sp: c.species, st: c.state, p: [c.pos.e, c.pos.n, c.pos.h].map((x) => +x.toFixed(1)) });
      },
    };
  });
  let file = '';
  for (const s of list) {
    const f = s.file || 'free';
    if (f !== file || s.fresh) {
      await page.evaluate(([id, w]) => { const g = window.__gull.game; if (g.mission) { g.frozen = false; g.toTitle(); } window.S.open(id, w); }, [f, s.weather || (f === 'free' ? 'breeze' : undefined)]);
      file = f;
    }
    const said = await page.evaluate((o) => {
      const g = window.__gull.game;
      if (o.run) window.S.run(o.run);
      window.CAM = o.cam;

      const v = o.js ? (0, eval)(o.js) : undefined;
      const w0 = g.sceneWeather();
      g.view.setWeather(o.sun === 'eve' ? { ...w0, sunElevationDeg: 8, sunAzimuthDeg: 300, evening: 1 } : o.sun === 'night' ? { ...w0, sunElevationDeg: -9, sunAzimuthDeg: 325 } : Array.isArray(o.sun) ? { ...w0, sunElevationDeg: o.sun[0], sunAzimuthDeg: o.sun[1] } : w0);
      if (window.CAM) g.view.freeCamera(window.CAM[0], window.CAM[1]);
      return v === undefined ? '' : String(v);
    }, s);
    const frames = (n) => page.evaluate((k) => (async () => { for (let i = 0; i < k; i++) await window.__budget.frame(); })(), n);
    await frames(1);
    await page.evaluate((fov) => { const g = window.__gull.game; const wd = g.dart?.woodland; if (wd) for (let i = 0; i < 8; i++) wd.update(g.view.camera, 1e9); if (fov) { g.view.camera.fov = fov; g.view.camera.updateProjectionMatrix(); } }, s.fov);
    await frames(2);
    if (!s.noshot) await page.screenshot({ path: path.join(out, `${s.name}.jpg`), type: 'jpeg', quality: 86, timeout: 240000 });
    console.log(s.name, said.slice(0, +(process.env.SAY || 400)));
    if (s.after) console.log('  after:', String(await page.evaluate(s.after)).slice(0, 4000));
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
