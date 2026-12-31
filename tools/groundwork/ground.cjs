/* global g */
// What the ground's own programs cost, and nothing else (agent groundwork): the terrain and the roads drawn alone, no shadow map or
// mirror drawn, two builds (or one with blocks of its shader cut: PARTS) turn about, many readings. A whole frame's
// readings (tools/proof/times.cjs) drown a tenth of the ground in the noise of 7 million vertices; this shows it.
//   [N=12 WANT=. PARTS=tools/groundwork/parts.js W=960 H=540] tools/cinema/quiet.sh node tools/groundwork/ground.cjs <preset> <frames.json> <label=url> …
// It prints, for each frame, the median over the frame with no ground in it (ms).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const [preset, framesFile, ...pairs] = process.argv.slice(2);
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 1, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const N = +(process.env.N || 12);
(async () => {
  const frames = JSON.parse(fs.readFileSync(framesFile, 'utf8')).filter((s) => s.file !== 'title' && new RegExp(process.env.WANT || '.').test(s.name));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const builds = [];
  for (const p of pairs) {
    const b = { label: p.slice(0, p.indexOf('=')), url: p.slice(p.indexOf('=') + 1) };
    builds.push(b);
    const page = (b.page = await (await browser.newContext({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 })).newPage());
    await page.addInitScript((q) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...q })), PRESETS[preset]);
    page.on('console', (m) => { if (/program not valid|shader error/i.test(m.text())) console.log('[console]', b.label, m.text().slice(0, 900)); });
    page.on('pageerror', (e) => console.log('[pageerror]', b.label, e.message));
    await page.goto(b.url + '?play');
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
    await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
    await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
    await page.evaluate(async () => {
      window.g = window.__gull.game;
      g.flushBuilds?.();
      await g.groundsCame;
      g.afterDraw = () => undefined;
      g.view.setDynamicScale(1);
      const draw = g.renderFrame.bind(g);
      g.renderFrame = () => undefined;
      window.DRAW = () => {
        const gl = g.view.renderer.getContext();
        const px = new Uint8Array(4);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const a = performance.now();
        draw(0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return performance.now() - a;
      };
      // Everything but what `keep` names out of every pass, the shadow maps as they stood, no mirror.
      window.ALONE = (keep) => {
        const held = [];
        g.view.scene.traverse((o) => {
          if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || keep.test(window.__budget.groupKey(o))) return;
          held.push([o, o.layers.mask]);
          o.layers.mask = 0;
        });
        const r = g.view.renderer;
        const mirror = g.view.reflection?.render;
        r.shadowMap.autoUpdate = false;
        if (mirror) g.view.reflection.render = () => true;
        return () => { for (const [o, m] of held) o.layers.mask = m; r.shadowMap.autoUpdate = true; if (mirror) delete g.view.reflection.render; };
      };
    });
    b.parts = process.env.PARTS ? (await page.evaluate(`${fs.readFileSync(process.env.PARTS, 'utf8')};Object.keys(window.PARTS)`)).filter((k) => k.startsWith('t.')) : [];
  }
  const sums = {};
  for (const s of frames) {
    for (const b of builds) await b.page.evaluate((o) => {
      const key = `${o.file} ${o.weather || ''}`;
      if (window.OPENED !== key) { if (g.mission) { g.frozen = false; g.toTitle(); } window.S.open(o.file, o.weather || (o.file === 'free' ? 'breeze' : undefined)); window.OPENED = key; }
      const W = g.mission.world;
      const up = ([e, n, dh]) => [e, n, W.groundAt(e, n) + dh];
      window.CAM = o.cam || (o.camG && [up(o.camG.slice(0, 3)), up(o.camG.slice(3))]);
      if (o.js) new Function(o.js)();
      const w0 = g.sceneWeather();
      delete g.mission.darkness;
      if (o.dark !== undefined) g.mission.darkness = () => o.dark;
      g.view.setWeather({ ...w0, ...(o.sun ? { sunElevationDeg: o.sun[0], sunAzimuthDeg: o.sun[1] } : {}), ...(o.evening !== undefined ? { evening: o.evening } : {}), ...(o.wet !== undefined ? { wet: o.wet } : {}) });
      if (window.CAM) g.view.freeCamera(window.CAM[0], window.CAM[1]);
      else g.setCamera('chase');
      window.DRAW();
      window.DRAW();
    }, s);
    const got = {};
    const runs = builds.flatMap((b) => [[b, 'none', /^$/], [b, 'terrain', /terrain/], [b, 'roads', /\/roads/], ...b.parts.map((p) => [b, p, /terrain/])]);
    for (let i = 0; i < N; i++) for (const [b, what, keep] of i % 2 ? [...runs].reverse() : runs) {
      const ms = await b.page.evaluate(([src, part]) => {
        if (part) window.PARTS[part].off();
        const back = window.ALONE(new RegExp(src));
        window.DRAW();
        const a = Math.min(window.DRAW(), window.DRAW());
        back();
        if (part) window.PARTS[part].on();
        return a;
      }, [keep.source, what.startsWith('t.') ? what : '']);
      (got[`${b.label} ${what}`] ??= []).push(ms);
    }
    const out = [];
    for (const b of builds) {
      const none = median(got[`${b.label} none`]);
      for (const w of ['terrain', 'roads', ...b.parts]) {
        const ms = median(got[`${b.label} ${w}`]) - none;
        out.push(`${b.label} ${w} ${ms.toFixed(1)}`);
        (sums[`${b.label} ${w}`] ??= []).push(ms);
      }
    }
    console.log(s.name.padEnd(24), out.join('  '));
  }
  console.log(preset, 'all:', Object.entries(sums).map(([k, v]) => `${k} ${v.reduce((x, y) => x + y, 0).toFixed(0)}`).join('  '));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
