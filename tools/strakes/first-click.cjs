// The first opening of a file and its first whole picture, builds turn about, each in a fresh page (the title's programs only).
//   tools/cinema/quiet.sh node tools/strakes/first-click.cjs <preset> <n> <label=url> [<label=url> …]   (FILES=q1,m7)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [preset, n, ...pairs] = process.argv.slice(2);
if (!pairs.length) throw new Error('usage: first-click.cjs <preset> <n> <label=url> …');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const all = {};
  for (let k = 0; k < +n; k++) for (const file of (process.env.FILES || 'q1,m7').split(',')) for (const p of k % 2 ? [...pairs].reverse() : pairs) {
    const [label, url] = [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)];
    const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
    await page.addInitScript((q) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: q })), preset);
    page.on('pageerror', (e) => console.log('[pageerror]', label, e.message));
    await page.goto(url + '?play');
    await page.waitForFunction(() => window.__gull?.game.state.screen === 'title', null, { timeout: 600000, polling: 250 });
    await page.evaluate(fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8'));
    const r = await page.evaluate(async (id) => {
      const g = window.__gull.game;
      g.flushBuilds?.();
      await g.groundsCame;
      const gl = g.view.renderer.getContext();
      const px = new Uint8Array(4);
      const draw = g.renderFrame.bind(g);
      g.renderFrame = () => undefined;
      const p0 = g.view.renderer.info.programs.length;
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const a = performance.now();
      window.S.open(id);
      const b = performance.now();
      draw(0);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { open: b - a, draw: performance.now() - b, title: p0, programs: g.view.renderer.info.programs.length };
    }, file);
    (all[`${file} ${label}`] ??= []).push(r);
    await page.context().close();
  }
  await browser.close();
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  for (const [k, v] of Object.entries(all)) console.log(preset, k.padEnd(12), `open ${med(v.map((r) => r.open)).toFixed(0)} ms, first picture ${med(v.map((r) => r.draw)).toFixed(0)} ms, programs ${v[0].title} at the title, ${v[0].programs} after`);
})();
