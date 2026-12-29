/* global g */
// The director of photography's twenty frames (agent cinema): the same eyes, hours and weathers for every sitting on the
// picture, on any preset, with what each frame cost.
//   node tools/cinema/frames.cjs <url> <outdir> <performance|balanced|ultra> [pattern] [frames.json]
//   W, H    the picture's size (960×540);  SWAP=<file.js>  a script run in the page once the title is up (a trial)
//   MINUTES the longest it may hold the browser (12): it stops there and says which frames are left
// A frame: { name, file: 'title' | 'free' | 'm1' …, weather, run: steps of play first, js: a function's body (may set window.CAM),
//   cam: [eye, look] in [e, n, h ODN], camG: [e, n, over the ground, e, n, over the ground], chase: the file's own view,
//   sun: [elevation, azimuth], evening: 0 … 1, wet: 0 … 1 (the town after rain: src/render/patina.ts), dark: the operation's darkness (lamps), fov }
// Pictures are JPEG; costs go to <outdir>/costs.json. The HUD is hidden. One browser: tools/cinema/quiet.sh waits for it.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', want = '.', listFile = path.join(__dirname, 'frames.json')] = process.argv.slice(2);
if (!url || !out) throw new Error('usage: frames.cjs <url> <outdir> <preset> [pattern] [frames.json]');
const root = path.join(__dirname, '..');
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 1, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  const list = JSON.parse(fs.readFileSync(listFile, 'utf8')).filter((s) => new RegExp(want).test(s.name));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 });
  await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...g })), PRESETS[preset]);
  page.on('console', (m) => {
    if (/toNonIndexed|GPU stall|swiftshader/i.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 1500));
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url + '?play');
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  const t1 = Date.now();
  console.log(`title ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
  await page.evaluate(async () => {
    window.g = window.__gull.game;
    g.flushBuilds?.();
    await g.groundsCame; // handoff: (canopy) the photographed grounds and leaves: laid as a file is opened
    window.__budget.hold();
    g.view.renderer.domElement.classList.add('held');
  });
  if (!process.env.HUD) await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held, body .gb-lens { visibility: visible !important }' });
  if (process.env.SWAP) await page.evaluate(fs.readFileSync(process.env.SWAP, 'utf8'));
  const costFile = path.join(out, 'costs.json');
  const costs = fs.existsSync(costFile) ? JSON.parse(fs.readFileSync(costFile, 'utf8')) : {};
  let open = '';
  for (const [k, s] of list.entries()) {
    if ((Date.now() - t1) / 60000 > +(process.env.MINUTES || 12)) {
      console.log('time is up; left:', list.slice(k).map((x) => x.name).join('|'));
      break;
    }
    const key = `${s.file} ${s.weather || ''}`;
    if (s.file !== 'title' && key !== open) {
      await page.evaluate(([id, w]) => { if (g.mission) { g.frozen = false; g.toTitle(); } window.S.open(id, w); }, [s.file, s.weather || (s.file === 'free' ? 'breeze' : undefined)]);
      open = key;
    }
    const said = s.file === 'title' ? '' : await page.evaluate((o) => {
      if (o.run) window.S.run(o.run);
      const W = g.mission.world;
      const up = ([e, n, dh]) => [e, n, W.groundAt(e, n) + dh];
      window.CAM = o.cam || (o.camG && [up(o.camG.slice(0, 3)), up(o.camG.slice(3))]);
const v = o.js ? new Function(o.js)() : '';
      const w0 = g.sceneWeather();
      delete g.mission.darkness;
      if (o.dark !== undefined) g.mission.darkness = () => o.dark; // (the picture's lamps; the page is thrown away)
      g.view.setWeather({ ...w0, ...(o.sun ? { sunElevationDeg: o.sun[0], sunAzimuthDeg: o.sun[1] } : {}), ...(o.evening !== undefined ? { evening: o.evening } : {}), ...(o.wet !== undefined ? { wet: o.wet } : {}) });
      if (window.CAM) g.view.freeCamera(window.CAM[0], window.CAM[1]);
      else g.setCamera('chase');
      return String(v ?? '');
    }, s);
    const frame = () => page.evaluate(() => window.__budget.frame().then((r) => ({ passes: r.passes, programs: r.info?.programs, ms: r.cpu })));
    await frame();
    await page.evaluate((fov) => { const wd = g.dart?.woodland; if (wd) for (let i = 0; i < 8; i++) wd.update(g.view.camera, 1e9); if (fov) { g.view.camera.fov = fov; g.view.camera.updateProjectionMatrix(); } }, s.fov);
    const a = Date.now();
    const r = await frame();
    await page.evaluate(() => { const gl = g.view.renderer.getContext(); gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); });
    const ms = Date.now() - a;
    await page.screenshot({ path: path.join(out, `${s.name}.jpg`), type: 'jpeg', quality: 88, timeout: 240000 });
    // (limewash) the same frame three times over, without loss: the picture, which front each pixel is, and its paint alone (tools/limewash/fronts.js).
    if (process.env.FRONTS) for (const [mode, as] of [[0, 'view'], [1, 'id'], [2, 'paint']]) {
      await page.evaluate((m) => window.LW(m), mode);
      await frame();
      await page.screenshot({ path: path.join(out, `${s.name}_${as}.png`), timeout: 240000 });
      if (mode === 2) await page.evaluate(() => window.LW(0));
    }
    const tot = Object.values(r.passes).reduce((x, p) => [x[0] + p.calls, x[1] + p.tris], [0, 0]);
    costs[s.name] = { calls: tot[0], tris: tot[1], passes: Object.fromEntries(Object.entries(r.passes).map(([p, q]) => [p, [q.calls, q.tris]])), programs: r.programs, ms };
    fs.writeFileSync(costFile, JSON.stringify(costs, null, 1));
    console.log(s.name, tot[0], (tot[1] / 1e6).toFixed(2) + 'M', `${ms} ms`, said.slice(0, 300));
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
