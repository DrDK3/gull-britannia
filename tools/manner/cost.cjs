/* global g, S */
// What the street costs a frame (agent manner): the step of StreetLife.update beside the South Embankment, and the frame's
// drawing. Two builds are to be read turn about in one sitting.
//   node tools/manner/cost.cjs <url> <performance|balanced|ultra>
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, preset = 'balanced'] = process.argv.slice(2);
if (!url) throw new Error('usage: cost.cjs <url> <preset>');
const root = path.join(__dirname, '..');
const P = { hullFoam: true, spray: true, atmosphere: true, resolutionScale: 1, maxPixelRatio: 1 };
const PRESETS = {
  performance: { ...P, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
const [W, H] = [+(process.env.W || 240), +(process.env.H || 300)];
(async () => {
  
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
  const said = await page.evaluate(async () => {
    S.open('free', 'breeze');
    S.at(-286, 300, 30, -236, 300, 0.05);
    const cam = [[-291, 318, 6.2], [-287, 300, 4.2]];
    g.view.freeCamera(cam[0], cam[1]);
    const life = g.dart.streetLife;
    const steps = [];
    for (let round = 0; round < 5; round++) {
      let ms = 0;
      for (let i = 0; i < 240; i++) {
        S.run(1);
        g.mission.gull.pos.h = 30;
        const t = performance.now();
        life.update(g.time, g.view.camera, g.world.waterLevel);
        ms += performance.now() - t;
      }
      if (round) steps.push(+(ms / 240).toFixed(3));
    }
    const frames = [];
    for (let i = 0; i < 5; i++) {
      const f = await window.__budget.frame();
      if (i) frames.push([f.cpu.frameMs, f.cpu.jsOutsideRenderMs]);
    }
    return { steps, frames, calls: g.view.renderer.info.render.calls, programs: g.view.renderer.info.programs.length };
  });
  console.log(preset, JSON.stringify(said));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
