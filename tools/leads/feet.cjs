// Whether the plates at the foot of the picture stand over the gull's feet (B-30), at the four sizes the game is laid out for.
//   tools/cinema/quiet.sh node tools/leads/feet.cjs <url> <outdir>
// Each file is opened and played for two seconds with the page left to draw its plates in between (frames.cjs plays them in
// one go, so its plates are a picture behind), then the feet and the highest plate across the middle are measured in pixels.
/* global g, L */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const LOW = { preset: 'custom', cameraMotion: 0.5, resolutionScale: 1, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false };
const FILES = (process.env.FILES || 'm1 m2 m3 m4 m6 m9').split(' ');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  for (const [touch, sizes] of [[false, [[960, 540], [1280, 720]]], [true, [[667, 375], [844, 390]]]]) {
    const context = await browser.newContext({ viewport: { width: sizes[0][0], height: sizes[0][1] }, ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : {}) });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    page.on('console', (m) => { if (/not valid|ERROR:/.test(m.text())) console.log('[console]', m.text().slice(0, 600)); });
    await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify(g)), LOW);
    await page.goto(url + '?play');
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
    await page.evaluate(read('review4/helper.js'));
    await page.evaluate(async () => { window.g = window.__gull.game; g.flushBuilds?.(); await g.groundsCame; });
    await page.evaluate(read('leads/helper.js'));
    for (const [w, h] of sizes) {
      await page.setViewportSize({ width: w, height: h });
      for (const id of FILES) {
        await page.evaluate((f) => { L.gate(f); g.begin(matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'); g.frozen = true; }, id);
        for (let i = 0; i < 8; i++) {
          await page.evaluate(() => { L.play(16); });
          await page.waitForTimeout(260);
        }
        const r = await page.evaluate(() => {
          L.play(2);
          const p = g.mission.gull.pos;
          const v = g.view;
          const c = v.renderer.domElement;
          const s = v.screenOf(p.e, p.n, p.h - 0.36);
          const x = (s.x * 0.5 + 0.5) * c.clientWidth;
          const over = g.measureHud().filter((b) => b.y > c.clientHeight * 0.4 && b.x < x + 12 && b.x + b.w > x - 12);
          return { mode: g.mission.gull.mode, feet: Math.round((0.5 - s.y * 0.5) * c.clientHeight), plate: Math.round(Math.min(c.clientHeight, ...over.map((b) => b.y))) };
        });
        await page.evaluate(() => Object.getPrototypeOf(g).renderFrame.call(g, 0.001));
        await page.screenshot({ path: path.join(out, `${id}_${w}.jpg`), type: 'jpeg', quality: 82, timeout: 240000 });
        console.log(`${id} ${w}x${h} feet ${r.feet} plate ${r.plate} ${r.feet <= r.plate ? 'clear by ' : 'HIDDEN by '}${Math.abs(r.plate - r.feet)} (mode ${r.mode})`);
      }
    }
    await context.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
