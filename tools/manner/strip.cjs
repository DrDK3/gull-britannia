/* global g, S */
// Filmstrips of people moving (agent manner): a walk cannot be judged from a still. The game is stepped by hand between
// the frames of a strip, and the frames are laid side by side as one JPEG.
//   node tools/manner/strip.cjs <url> <outdir> <performance|balanced|ultra> [pattern] [strips.cjs]
//   W, H  a frame's size (240×300);  MINUTES the longest it may hold the browser (9): it says which strips are left
// A strip (tools/manner/strips.cjs): { name, file, frames, every (steps of a sixtieth between frames), run (steps first),
//   js: a function's body, run once: it leaves window.EYE = (i) => [[e, n, h], [e, n, h]], asked before every frame,
//   and may leave window.TICK, called after every step; what it returns is printed; fov }
// Run it through tools/cinema/quiet.sh: one browser at a time.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', want = '.', listFile = path.join(__dirname, 'strips.cjs')] = process.argv.slice(2);
if (!url || !out) throw new Error('usage: strip.cjs <url> <outdir> <preset> [pattern] [strips.cjs]');
const root = path.join(__dirname, '..');
const P = { hullFoam: true, spray: true, atmosphere: true, resolutionScale: 1, maxPixelRatio: 1 };
const PRESETS = {
  performance: { ...P, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
const [W, H] = [+(process.env.W || 240), +(process.env.H || 300)];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const list = require(path.resolve(listFile)).filter((s) => new RegExp(want).test(s.name));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.addInitScript((o) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...o })), PRESETS[preset]);
  page.on('console', (m) => {
    if (/toNonIndexed|GPU stall|swiftshader/i.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 1500));
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url + '?play');
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  const t1 = Date.now();
  await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
  await page.evaluate(async () => {
    window.g = window.__gull.game;
    g.flushBuilds?.();
    await g.groundsCame;
    window.__budget.hold();
    g.view.renderer.domElement.classList.add('held');
  });
  await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held { visibility: visible !important }' });
  let open = '';
  for (const [k, s] of list.entries()) {
    if ((Date.now() - t1) / 60000 > +(process.env.MINUTES || 9)) {
      console.log('time is up; left:', list.slice(k).map((x) => x.name).join('|'));
      break;
    }
    const file = s.file || 'free';
    if (file !== open) {
      await page.evaluate((id) => { if (g.mission) { g.frozen = false; g.toTitle(); } S.open(id, id === 'free' ? 'breeze' : undefined); }, file);
      open = file;
    }
    const said = await page.evaluate((o) => {
      window.TICK = undefined;
      window.EYE = undefined;
      if (o.run) S.run(o.run);
      // The street and the file's own people are stepped with the game, or a walk would be seen to jump from one frame of the strip to the next.
      window.STEP = (n) => { for (let i = 0; i < n; i++) { S.run(1); g.dart.streetLife.update(g.time, g.view.camera, g.world.waterLevel); g.missionView.sync(1 / 60, g.view.camera); window.TICK?.(); } };
      const v = new Function(o.js)();
      return String(v ?? '');
    }, s);
    const shots = [];
    for (let i = 0; i < s.frames; i++) {
      await page.evaluate(([i, every, fov]) => {
        if (i) window.STEP(every);
        const c = window.EYE(i);
        g.view.freeCamera(c[0], c[1]);
        if (fov) { g.view.camera.fov = fov; g.view.camera.updateProjectionMatrix(); }
        return window.__budget.frame().then(() => 0);
      }, [i, s.every, s.fov]);
      shots.push((await page.screenshot({ type: 'jpeg', quality: 92, timeout: 240000 })).toString('base64'));
    }
    const sheet = await browser.newPage();
    const cols = s.cols || s.frames;
    const data = await sheet.evaluate(async ([list, w, h, cols]) => {
      const c = document.createElement('canvas');
      c.width = cols * w + (cols - 1) * 2;
      c.height = Math.ceil(list.length / cols) * (h + 2) - 2;
      const x = c.getContext('2d');
      for (const [i, b] of list.entries()) {
        const im = new Image();
        im.src = 'data:image/jpeg;base64,' + b;
        await im.decode();
        x.drawImage(im, (i % cols) * (w + 2), Math.floor(i / cols) * (h + 2));
      }
      return c.toDataURL('image/jpeg', 0.84);
    }, [shots, W, H, cols]);
    await sheet.close();
    fs.writeFileSync(path.join(out, `${s.name}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
    console.log(s.name, `${((Date.now() - t1) / 1000).toFixed(0)} s`, said.slice(0, 400));
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
