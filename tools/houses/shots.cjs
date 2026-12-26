// The town's houses from fixed eyes (tools/houses/views.cjs), the game held still, on one preset.
//   node tools/houses/shots.cjs <url> <outdir> <performance|balanced|ultra> [views, by a pattern]
//   W, H           the picture's size (960×540)
//   SWAP=<js>      a facade material bundled by tools/houses/swap.cjs, put on the built town before the pictures
//   OLD=<js> TIME=n   time n frames a view of the town as it stands and n with OLD's material, turn about, and print the
//                  means (ms), each frame waited for by reading a pixel back; NOSHOT=1 to take no pictures
//   KEEP=1         with OLD, the small real things stay: the material alone is compared
//   BOTH=1         with OLD, a second picture of each view with that material, <view>_old.jpg
//   SHIMMER=1      six frames a view, the eye 0.1 m further along each time: the mean change of a pixel (0 to 255) and
//                  the share of pixels that change by more than 24, for the town as it stands (and with OLD)
//   AGAIN=1        a second picture a second of play later, <view>_1s.jpg; STILL=1 with the page asking for reduced motion
//   VIEW='{"name":{...}}'  more eyes, as views.cjs has them
// One browser: through tools/houses/run.sh.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', want = '.'] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const V = { ...require('./views.cjs').V, ...JSON.parse(process.env.VIEW || '{}') };
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
if (!out) throw new Error('an output directory');
(async () => {
  fs.mkdirSync(out, { recursive: true });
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
  await page.evaluate((KEEP) => {
    const g = window.__gull.game;
    g.view.renderer.domElement.classList.add('held');
    window.S.open('free', 'breeze');
    window.S.run(90);
    const H = (window.H = { meshes: [], mats: {}, keep: KEEP });
    g.view.scene.traverse((o) => { if (o.isMesh && (o.name === 'buildings' || o.parent?.name === 'buildings')) H.meshes.push(o); });
    H.mats.built = H.meshes[0].material;
    H.add = (name) => {
      const m = window.__facade(g.view.dart.buildingUniforms, !!H.mats.built.defines && 'FAB_LOW' in H.mats.built.defines);
      H.mats[name] = m;
      H.use(name);
      g.view.sun.prepareNow(g.view.scene);
    };
    // With OLD's material the small real things (nearThings.ts) are away too: the town as it was.
    H.near = []; g.view.scene.traverse((o) => { if (o.name === 'near-things' && o.parent?.name !== 'near-things') H.near.push(o); });
    H.use = (name) => { for (const o of H.meshes) o.material = H.mats[name]; for (const o of H.near) o.visible = H.keep || name !== 'old'; };
    H.frame = () => {
      const gl = g.view.renderer.getContext();
      const t0 = performance.now();
      g.renderFrame(0);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - t0;
    };
  }, !!process.env.KEEP);
  for (const [env, name] of [['SWAP', 'swap'], ['OLD', 'old']]) {
    if (!process.env[env]) continue;
    await page.evaluate(fs.readFileSync(process.env[env], 'utf8'));
    await page.evaluate((n) => window.H.add(n), name);
  }
  const now = process.env.SWAP ? 'swap' : 'built';
  await page.evaluate((n) => window.H.use(n), now);
  console.log('buildings meshes', await page.evaluate(() => window.H.meshes.length));
  for (const name of Object.keys(V).filter((k) => new RegExp(want).test(k))) {
    await page.evaluate((o) => {
      const g = window.__gull.game;
      const w = g.mission.world;
      const ft = (p) => w.footAt(p[0], p[1]);
      const w0 = g.sceneWeather();
      g.view.setWeather(o.sun === 'eve' ? { ...w0, sunElevationDeg: 8, sunAzimuthDeg: 300, evening: 1 } : o.sun === 'night' ? { ...w0, sunElevationDeg: -9, sunAzimuthDeg: 325 } : Array.isArray(o.sun) ? { ...w0, sunElevationDeg: o.sun[0], sunAzimuthDeg: o.sun[1] } : w0);
      const c = o.road ? [[...o.road[0], ft(o.road[0]) + 1.8], [...o.road[1], ft(o.road[1]) + 1]] : o.air ? [[...o.air[0], ft(o.air[0]) + 25], [...o.air[1], ft(o.air[1])]] : o.cam;
      window.H.eye = c;
      g.view.freeCamera(c[0], c[1]);
    }, V[name]);
    const frames = (n) => page.evaluate((k) => (async () => { for (let i = 0; i < k; i++) await window.__budget.frame(); })(), n);
    await frames(1);
    await page.evaluate(() => { const g = window.__gull.game; const wd = g.dart?.woodland; if (wd) for (let i = 0; i < 8; i++) wd.update(g.view.camera, 1e9); });
    await frames(1);
    if (!process.env.NOSHOT) await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 84, timeout: 240000 });
    if (process.env.AGAIN) {
      // The same eye a second of play later (washing in the wind); STILL=1 asks the page for reduced motion.
      await page.evaluate(() => { window.S.run(60); const c = window.H.eye; window.__gull.game.view.freeCamera(c[0], c[1]); });
      await frames(1);
      await page.screenshot({ path: path.join(out, `${name}_1s.jpg`), type: 'jpeg', quality: 84, timeout: 240000 });
    }
    if (process.env.BOTH && process.env.OLD) {
      await page.evaluate(() => window.H.use('old'));
      await frames(1);
      await page.screenshot({ path: path.join(out, `${name}_old.jpg`), type: 'jpeg', quality: 84, timeout: 240000 });
      await page.evaluate((n) => window.H.use(n), now);
    }
    let line = name.padEnd(20);
    if (process.env.TIME) {
      const t = await page.evaluate(([k, cur, old]) => {
        const H = window.H;
        const r = { now: [], old: [] };
        for (let i = 0; i < k; i++) for (const m of old ? (i % 2 ? ['old', 'now'] : ['now', 'old']) : ['now']) {
          H.use(m === 'now' ? cur : 'old');
          if (i === 0) H.frame();
          r[m].push(H.frame());
        }
        H.use(cur);
        return r;
      }, [+process.env.TIME, now, !!process.env.OLD]);
      const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
      const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
      const least = (a) => Math.min(...a);
      line += ` now ${mean(t.now).toFixed(0)} ms (median ${med(t.now).toFixed(0)}, least ${least(t.now).toFixed(0)})`;
      if (t.old.length) line += `, old ${mean(t.old).toFixed(0)} (${med(t.old).toFixed(0)}, ${least(t.old).toFixed(0)}): ×${(mean(t.now) / mean(t.old)).toFixed(3)}, by medians ×${(med(t.now) / med(t.old)).toFixed(3)}`;
    }
    if (process.env.SHIMMER) {
      const s = await page.evaluate(([names]) => {
        const g = window.__gull.game;
        const H = window.H;
        const gl = g.view.renderer.getContext();
        const [p, q] = H.eye;
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const d = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L];
        const W = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        return names.map((m) => {
          H.use(m);
          let last, sum = 0, big = 0, n = 0;
          for (let i = 0; i < 6; i++) {
            const at = [p[0] + d[0] * 0.1 * i, p[1] + d[1] * 0.1 * i, p[2]];
            const to = [q[0] + d[0] * 0.1 * i, q[1] + d[1] * 0.1 * i, q[2]];
            g.view.freeCamera(at, to);
            g.renderFrame(0);
            const px = new Uint8Array(W * h * 4);
            gl.readPixels(0, 0, W, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (last) for (let k = 0; k < px.length; k += 4) {
              const c = Math.abs(px[k] + px[k + 1] + px[k + 2] - last[k] - last[k + 1] - last[k + 2]) / 3;
              sum += c; n++; if (c > 24) big++;
            }
            last = px;
          }
          return [m, +(sum / n).toFixed(3), +((100 * big) / n).toFixed(3)];
        });
      }, [process.env.OLD ? [now, 'old'] : [now]]);
      line += ' shimmer ' + s.map((x) => `${x[0]}: mean ${x[1]}, over 24 ${x[2]}%`).join('; ');
      await page.evaluate((n) => window.H.use(n), now);
    }
    line += ' near ' + await page.evaluate(() => JSON.stringify(window.__gull.game.view.dart.nearThings?.drawn ?? null));
    console.log(line);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
