// The landmarks from fixed eyes, the game held still, on one preset (agent fronts).
//   node tools/fronts/shots.cjs <url> <outdir> <performance|balanced|ultra> <eyes.json> [names, by a pattern] [near,up,wide]
//   W, H      the picture's size (960×540)
//   SUN=eve|night|day   the sky (free flight's opening by day)
//   TIME=n    time n frames an eye as the game stands and n with the near level away and the old surfaces, turn about,
//             each frame waited for by reading a pixel back; NOSHOT=1 to take no pictures
//             PART=near|surface: only that one goes away
//   SKIP=1    leave out what is in <outdir> already; MAX=n stop after n seconds of pictures (exit 3), to give way
//   SHIMMER=1 six frames an eye, 0.1 m along each time: the share of pixels that change by more than 24
// An eye is [east, north, over what is drawn there]; with `abs` in its name's place, metres above datum.
// One browser: through tools/houses/run.sh (PORT=4373).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', eyesFile, want = '.', kinds = 'near,up,wide'] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const V = JSON.parse(fs.readFileSync(eyesFile, 'utf8'));
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 });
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
  await page.evaluate(([sun, part]) => {
    const g = window.__gull.game;
    g.view.renderer.domElement.classList.add('held');
    window.S.open('free', 'breeze');
    window.S.run(90);
    const w0 = g.sceneWeather();
    g.view.setWeather(sun === 'eve' ? { ...w0, sunElevationDeg: 6, sunAzimuthDeg: 300, evening: 1 } : sun === 'night' ? { ...w0, sunElevationDeg: -9, sunAzimuthDeg: 325 } : w0);
    const H = (window.H = {});
    // `old`: the near level away and the kits' surfaces plain.
    // The surfaces' other side is a plain material on every kit's mesh: a little less than the kits had before, so the
    // difference is never flattered.
    H.kits = [];
    g.view.scene.traverse((o) => { if (o.isMesh && !Array.isArray(o.material) && /^kit-faces/.test(String(o.material.customProgramCacheKey?.() ?? ''))) H.kits.push([o, o.material]); });
    const plain = new Map();
    H.plain = (m) => {
      if (!plain.has(m)) {
        const p = new m.constructor({ vertexColors: true, roughness: m.roughness, metalness: m.metalness, side: m.side });
        plain.set(m, p);
      }
      return plain.get(m);
    };
    H.use = (old) => { if (part !== 'near') { for (const [o, m] of H.kits) o.material = old ? H.plain(m) : m; g.view.sun.prepareNow(g.view.scene); } if (part !== 'surface') g.view.dart.frontsAway?.(old); };
    H.frame = () => {
      const gl = g.view.renderer.getContext();
      const t0 = performance.now();
      g.renderFrame(0);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - t0;
    };
  }, [process.env.SUN || 'day', process.env.PART || '']);
  const began = Date.now();
  const sums = {};
  for (const name of Object.keys(V).filter((k) => new RegExp(want).test(k))) for (const kind of kinds.split(',')) {
    if (!V[name][kind]) continue;
    const file = path.join(out, `${name}_${kind}.jpg`);
    if (process.env.SKIP && fs.existsSync(file)) continue;
    if (process.env.MAX && Date.now() - began > 1000 * process.env.MAX) { console.log('more to do from', name, kind); await browser.close(); process.exit(3); }
    await page.evaluate(([[a, b], kindOf]) => {
      const g = window.__gull.game;
      const w = g.mission.world;
      const ft = (p) => Math.max(w.footAt(p[0], p[1]), 0);
      let y = ft(a) + a[2];
      if (kindOf !== 'near' && kindOf !== 'abs') y = Math.max(y, w.cellTop(a[0], a[1]) + 1.5);
      const c = kindOf === 'abs' ? [a, b] : [[a[0], a[1], y], [b[0], b[1], Math.min(ft([b[0] + (a[0] - b[0]) * 0.02, b[1] + (a[1] - b[1]) * 0.02]), ft(a) + 6) + b[2]]];
      if (kindOf === 'near') { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); c[1][2] = Math.min(c[1][2], y + d * 0.42); }
      window.H.eye = c;
      g.view.freeCamera(c[0], c[1]);
    }, [V[name][kind], kind]);
    // One frame for what follows the camera, and one to be kept, read from the canvas at once.
    const jpg = await page.evaluate((keep) => {
      const g = window.__gull.game;
      g.renderFrame(0);
      const wd = g.dart?.woodland;
      if (wd) for (let i = 0; i < 4; i++) wd.update(g.view.camera, 1e9);
      if (!keep) return '';
      g.renderFrame(0);
      return g.view.renderer.domElement.toDataURL('image/jpeg', 0.84);
    }, !process.env.NOSHOT);
    if (jpg) fs.writeFileSync(file, Buffer.from(jpg.split(',')[1], 'base64'));
    let line = `${name}_${kind}`.padEnd(34);
    if (process.env.TIME) {
      const t = await page.evaluate((k) => {
        const H = window.H;
        const r = { now: [], old: [] };
        for (let i = 0; i < k; i++) for (const m of i % 2 ? ['old', 'now'] : ['now', 'old']) { H.use(m === 'old'); if (i === 0) H.frame(); r[m].push(H.frame()); }
        H.use(false);
        return r;
      }, +process.env.TIME);
      const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
      const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
      line += ` now ${mean(t.now).toFixed(0)} (${med(t.now).toFixed(0)}), old ${mean(t.old).toFixed(0)} (${med(t.old).toFixed(0)}): ×${(mean(t.now) / mean(t.old)).toFixed(3)}, medians ×${(med(t.now) / med(t.old)).toFixed(3)}, least ×${(Math.min(...t.now) / Math.min(...t.old)).toFixed(3)}`;
      sums.now = (sums.now || 0) + mean(t.now); sums.old = (sums.old || 0) + mean(t.old);
    }
    if (process.env.SHIMMER) {
      const s = await page.evaluate(() => {
        const g = window.__gull.game, H = window.H, gl = g.view.renderer.getContext();
        const [p, q] = H.eye;
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const d = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L];
        const W = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        return [false, true].map((old) => {
          H.use(old);
          let last, big = 0, n = 0;
          for (let i = 0; i < 5; i++) {
            g.view.freeCamera([p[0] + d[0] * 0.1 * i, p[1] + d[1] * 0.1 * i, p[2]], [q[0] + d[0] * 0.1 * i, q[1] + d[1] * 0.1 * i, q[2]]);
            g.renderFrame(0);
            const px = new Uint8Array(W * h * 4);
            gl.readPixels(0, 0, W, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (last) for (let k = 0; k < px.length; k += 4) { n++; if (Math.abs(px[k] + px[k + 1] + px[k + 2] - last[k] - last[k + 1] - last[k + 2]) / 3 > 24) big++; }
            last = px;
          }
          H.use(false);
          return +((100 * big) / n).toFixed(2);
        });
      });
      line += ` shimmer now ${s[0]} %, old ${s[1]} %`;
    }
    line += ' near ' + await page.evaluate(() => JSON.stringify(window.__gull.game.view.dart.frontsNear?.drawn ?? null));
    if (process.env.TIME || process.env.SHIMMER || process.env.SAY) console.log(line);
  }
  if (process.env.TIME) console.log('kit meshes', await page.evaluate(() => `${window.H.kits.length}, defines on the plain side: ${JSON.stringify(window.H.plain(window.H.kits[0][1]).defines ?? null)}`));
  if (sums.old) console.log(`mean ×${(sums.now / sums.old).toFixed(3)}`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
