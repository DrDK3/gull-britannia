// The pictures anyone sees before the game (review 11, C-2): the press page's eight, the landing page's three (of the
// same eight) and the ground of the link's preview, from the built game on Balanced.
//
//   node tools/thumbs/press.cjs <url> <outdir> [name…]      SCALE=0.5 for a quick look
//
// Writes <outdir>/<name>.png; then tools/make-og.cjs lays the title over og_base.png, and the rest are saved as JPEG in
// public/shots/. Each is the chase camera's own view, or the free camera's where the moment is seen from beside the gull;
// `hud` says whether the game's plates stay up. The game's clock is stepped by the script; nothing is placed but the gull.
const fs = require('fs');
const path = require('path');
const { launch } = require('../../tests/e2e/lib.cjs');
// POSES=<file> tries other moments than the ones kept.
const POSES = require(process.env.POSES || './poses.cjs');

const [url, out, ...only] = process.argv.slice(2);
const k = +(process.env.SCALE || 1);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await launch();
  const names = Object.keys(POSES).filter((n) => !only.length || only.includes(n));
  let page;
  let file;
  for (const name of names) {
    const s = POSES[name];
    if (!page || file !== s.file || s.fresh) {
      await page?.context().close();
      const c = await browser.newContext({ viewport: { width: 960, height: 540 } });
      page = await c.newPage();
      page.on('pageerror', (e) => console.log('pageerror', e.message));
      // Balanced's options (src/render/graphics.ts), stored before the page loads: the scenery and shadows are read then.
      await page.addInitScript(() => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false, hullFoam: true, spray: true, atmosphere: true, cameraMotion: 0.5 })));
      await page.goto(url);
      await page.waitForFunction(() => window.__gull?.game.state.screen === 'title', null, { timeout: 360000, polling: 300 });
      const preset = await page.evaluate((f) => {
        const g = window.__gull.game;
        g.startOperation(f, f === 'free' ? 'breeze' : undefined);
        g.begin('keys');
        g.frozen = true;
        cancelAnimationFrame(g.raf);
        const S = (window.S = { g, m: g.mission });
        S.run = (n) => { for (let i = 0; i < n * 60; i++) g.step(1 / 60); };
        S.sky = () => g.view.setWeather(g.sceneWeather());
        S.toward = (id, p) => { const q = S.m.perches.find((x) => x.id === id).pos; return Math.atan2(p.e - q.e, p.n - q.n); };
        S.perch = (id, yaw, pitch = -0.12) => { g.setCamera('chase'); const pp = S.m.perches.find((x) => x.id === id); S.m.gull.spawn({ e: pp.pos.e, n: pp.pos.n, h: pp.pos.h + 0.3 }, yaw, pitch); S.m.gull.perch = pp; S.run(0.7); };
        S.air = (e, n, h, yaw, pitch = -0.1, t = 0.7) => { g.setCamera('chase'); S.m.gull.spawn({ e, n, h }, yaw, pitch); S.m.gull.takeOff(); S.run(t); };
        S.cam = (p, t) => g.view.freeCamera(p, t);
        const st = document.createElement('style');
        st.id = 'bare';
        document.head.appendChild(st);
        return g.state.graphics;
      }, s.file);
      console.log(s.file, preset);
      file = s.file;
    }
    await page.setViewportSize({ width: Math.round((s.w ?? 960) * k), height: Math.round((s.h ?? 540) * k) });
    const said = await page.evaluate((x) => {
      document.getElementById('bare').textContent = x.hud ? '' : 'main > :not(.gb-canvas){display:none !important}';
      const r = (0, eval)(x.do);
      window.S.sky();
      window.S.g.publishHud?.(window.S.m);
      return r;
    }, s);
    // Three frames: the shadow maps and what is held back come with the first.
    await page.evaluate(() => new Promise((done) => { const g = window.__gull.game; let n = 0; const f = () => { g.lastFrame = performance.now() - 16; g.frame(performance.now()); cancelAnimationFrame(g.raf); if (++n >= 4) done(1); else setTimeout(f, 30); }; f(); }));
    await page.screenshot({ path: path.join(out, `${name}.png`), timeout: 600000 });
    console.log(name, said ?? '');
  }
  await browser.close();
})();
