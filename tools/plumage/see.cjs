/* global g */
// The player's gull at play size (agent plumage, O-118): poses held still in the page, the picture the chase camera's own, and she
// measured against what is behind her; the build's own look and, with NEW=1, the working tree's in the same instant (look.ts);
// NEW='{"a":{},"b":{"mantle":8162200,"swap":[["words","others"]]}}' several trials of it.
//   tools/cinema/quiet.sh node tools/plumage/see.cjs <url> <outdir> <performance|balanced|ultra> [pattern] [poses.json]
//   W, H (960×540)  MINUTES (10)  NEW=1  HUD=1  ONLYNEW=1  STRIP=<n>: n frames a twelfth of a second apart from each pose
// A pose: { name, file, weather, js, step (run before each step of a strip), sun, evening, dark, chase } as tools/cinema/frames.cjs has them, `js` with S (review4/helper.js),
// R (interiors/rooms.js), T (proof/third.js) and L (page.js). `flock`: [birds], the other gulls set about her and they
// measured, not she (flock.js). `pair: true`: also without her, for tools/cove/measure.py.
// Writes <name>_<own|new>.png, and rows to <outdir>/<preset>.json: n her pixels, box on the picture, L* hers and behind, dE, the
// share (%) of her outline within 10 of its ground, `dash`: the share of her pixels that are a light speck or stroke over 12 L*.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', want = '.', file = path.join(__dirname, 'poses.json')] = process.argv.slice(2);
if (!url || !out) throw new Error('usage: see.cjs <url> <outdir> <preset> [pattern] [poses.json]');
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 1, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
const tool = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const list = JSON.parse(fs.readFileSync(file, 'utf8')).filter((s) => new RegExp(want).test(s.name));
  let look = '';
  if (process.env.NEW) look = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'look.ts')], bundle: true, write: false, format: 'iife', logLevel: 'error' }).outputFiles[0].text;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  try {
    const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 });
    await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...g })), PRESETS[preset]);
    page.on('console', (m) => { if (!/toNonIndexed|GPU stall|swiftshader/i.test(m.text()) && /error|warning/.test(m.type())) console.log('[console]', m.text().slice(0, 1500)); });
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    const t0 = Date.now();
    await page.goto(url + '?play');
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
    console.log(`title ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    const t1 = Date.now();
    await page.evaluate(tool('review4/helper.js'));
    await page.evaluate(tool('budget/probe.js'));
    await page.evaluate(async () => {
      window.g = window.__gull.game;
      g.flushBuilds?.();
      await g.groundsCame;
      window.__budget.hold();
      g.view.renderer.domElement.classList.add('held');
    });
    if (!process.env.HUD) await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held, body .gb-lens { visibility: visible !important }' });
    for (const f of ['interiors/rooms.js', 'proof/third.js', 'nearlens/page.js', 'nearlens/against.js', 'plumage/page.js', 'plumage/flock.js']) await page.evaluate(tool(f));
    if (look) await page.evaluate(look);
    const rowsFile = path.join(out, `${preset}.json`);
    const rows = fs.existsSync(rowsFile) ? JSON.parse(fs.readFileSync(rowsFile, 'utf8')) : {};
    let open = '';
    for (const [k, s] of list.entries()) {
      if ((Date.now() - t1) / 60000 > +(process.env.MINUTES || 10)) { console.log('time is up; left:', list.slice(k).map((x) => x.name).join('|')); break; }
      const key = `${s.file} ${s.weather || ''}`;
      if (key !== open || s.fresh) {
        await page.evaluate(([id, w]) => { if (g.mission) { g.frozen = false; g.toTitle(); } window.S.open(id, w); }, [s.file, s.weather || (s.file === 'free' ? 'breeze' : undefined)]);
        open = key;
      }
      const specs = look ? (process.env.NEW[0] === '{' ? JSON.parse(process.env.NEW) : { new: {} }) : {};
      const looks = [...(process.env.ONLYNEW ? [] : ['own']), ...Object.keys(specs)];
      const ta = Date.now();
      const said = await page.evaluate((o) => {
        window.CAM = undefined;
        window.L.flockEnd();
        const v = o.js ? new Function(o.js)() : '';
        const w0 = g.sceneWeather();
        delete g.mission.darkness;
        if (o.dark !== undefined) g.mission.darkness = () => o.dark;
        g.view.setWeather({ ...w0, ...(o.sun ? { sunElevationDeg: o.sun[0], sunAzimuthDeg: o.sun[1] } : {}), ...(o.evening !== undefined ? { evening: o.evening } : {}) });
        if (window.CAM) g.view.freeCamera(window.CAM[0], window.CAM[1]);
        else g.setCamera('chase');
        for (let i = 0; i < 2; i++) window.L.draw();
        const wd = g.dart?.woodland;
        if (wd) for (let i = 0; i < 8; i++) wd.update(g.view.camera, 1e9);
        return String(v ?? '') + (o.flock ? ' birds at ' + window.L.flock(o.flock) : '');
      }, s);
      const tb = Date.now();
      for (let f = 0; f < +(process.env.STRIP || 1); f++) {
        // (a twelfth of a second of play, the camera following)
        if (f) await page.evaluate((js) => { const step = new Function(js || ''); const r = g.view.renderer, d = r.render; r.render = () => {}; try { for (let i = 0; i < 5; i++) { step(); window.S.run(1); } Object.getPrototypeOf(g).renderFrame.call(g, 1 / 12); window.L.flockRun(1 / 12); } finally { r.render = d; } }, s.step);
        for (const l of looks) {
          const row = await page.evaluate(([spec, fl]) => { window.wearNew?.(spec); if (fl) window.flockNew?.(!!spec); window.L.draw(); return window.L.measure(); }, [specs[l], !!s.flock]);
          const name = `${s.name}${process.env.STRIP ? `_${String(f).padStart(2, '0')}` : ''}_${l}`;
          rows[name] = row;
          await page.screenshot({ path: path.join(out, `${name}.png`), timeout: 240000 });
          if (s.pair && !f) {
            await page.screenshot({ path: path.join(out, l, `${s.name}_on.jpg`), type: 'jpeg', quality: 88, timeout: 240000 });
            await page.evaluate(() => { g.model.root.traverse((o) => o.layers.set(31)); window.L.draw(); });
            await page.screenshot({ path: path.join(out, l, `${s.name}_off.jpg`), type: 'jpeg', quality: 88, timeout: 240000 });
            await page.evaluate(() => g.model.root.traverse((o) => o.layers.set(0)));
          }
          console.log(name, JSON.stringify(row), f ? '' : said.slice(0, 120), `${((tb - ta) / 1000).toFixed(0)}+${((Date.now() - tb) / 1000).toFixed(0)} s`);
        }
        await page.evaluate(() => { window.wearNew?.(); window.flockNew?.(false); });
        fs.writeFileSync(rowsFile, JSON.stringify(rows, null, 1));
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
