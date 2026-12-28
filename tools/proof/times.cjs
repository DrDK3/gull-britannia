/* global g */
// What a frame costs, two builds (or one build with parts of it off) turn about in one sitting (agent proof). A busy
// machine's readings drift by a third within the hour, so nothing here is compared with a reading of another sitting:
// each frame is drawn by every build in turn, there and back, and only then the next frame.
//   tools/cinema/quiet.sh node tools/proof/times.cjs <preset> <out.json> <label=url> [<label=url> …]
//   PARTS=<file.js>   one build: the script (run in the page) sets window.PARTS = { name: { off(), on() } }, each drawn in turn
//   SWAP_<label>=<file.js>  a script run in that build's page once the title is up (a trial, for a build against itself)
//   N=4  readings of each build a frame    FRAMES=<frames.json> (tools/cinema)    WANT=<pattern> ('^\\d': the twenty)
//   W, H (960×540)    MINUTES=10  the longest it may hold the browser: it stops there and names what is left
// Readings are added to <out.json> by frame, so a sitting may be taken in halves. It prints each frame's medians, the
// median of all, and the ratio to the first label (the middle and the spread of the frames'), and how quiet the machine
// was: the share of its processors that went to anything but this browser while a frame was being drawn.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const [preset, out, ...pairs] = process.argv.slice(2);
if (!preset || !out || !pairs.length) throw new Error('usage: times.cjs <preset> <out.json> <label=url> [<label=url> …]');
const builds = pairs.map((p) => ({ label: p.slice(0, p.indexOf('=')), url: p.slice(p.indexOf('=') + 1) }));
const N = +(process.env.N || 4);
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 1, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** Processor time so far (s): the whole machine's, and this script's browser's (every process below this one). */
function cpu() {
  const f = fs.readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
  const busy = f[0] + f[1] + f[2] + f[5] + f[6];
  const parent = new Map();
  const used = new Map();
  for (const d of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue;
    try {
      const s = fs.readFileSync(`/proc/${d}/stat`, 'utf8');
      const q = s.slice(s.lastIndexOf(')') + 2).split(' ');
      parent.set(+d, +q[1]);
      used.set(+d, +q[11] + +q[12]);
    } catch { /* gone */ }
  }
  let mine = 0;
  for (const p of used.keys()) for (let a = p, k = 0; a && k < 20; a = parent.get(a), k++) if (a === process.pid) { mine += used.get(p); break; }
  return { t: Date.now(), busy: busy / 100, mine: mine / 100 };
}
(async () => {
  const t0 = Date.now();
  const all = JSON.parse(fs.readFileSync(process.env.FRAMES || path.join(root, 'cinema/frames.json'), 'utf8')).filter((s) => new RegExp(process.env.WANT || '^\\d').test(s.name));
  const data = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : { preset, frames: {}, outside: [] };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  for (const b of builds) {
    const page = (b.page = await (await browser.newContext({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1 })).newPage());
    await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...g })), PRESETS[preset]);
    page.on('pageerror', (e) => console.log('[pageerror]', b.label, e.message));
    page.on('console', (m) => { if (/program not valid|shader error/i.test(m.text())) console.log('[console]', b.label, m.text().slice(0, 900)); });
    await page.goto(b.url + '?play');
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
    await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
    await page.evaluate(async () => {
      const g = (window.g = window.__gull.game);
      g.flushBuilds?.();
      await g.groundsCame;
      g.afterDraw = () => undefined;
      g.view.setDynamicScale(1);
      // The page draws only when it is asked to, and says how long the picture took to be whole (a pixel read back).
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
    });
    const swap = process.env[`SWAP_${b.label}`];
    if (swap) await page.evaluate(fs.readFileSync(swap, 'utf8'));
    if (process.env.PARTS) await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
    if (process.env.PARTS) b.parts = await page.evaluate(`${fs.readFileSync(process.env.PARTS, 'utf8')};Object.keys(window.PARTS)`);
    if (process.env.PARTS) console.log(JSON.stringify(await page.evaluate('KEYS()')));
    console.log(`${b.label}: title after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  const t1 = Date.now();
  const runs = builds.flatMap((b) => [{ b, label: b.label }, ...(b.parts ?? []).map((p) => ({ b, label: '-' + p, part: p }))]);
  for (const [k, s] of all.entries()) {
    if ((Date.now() - t1) / 60000 > +(process.env.MINUTES || 10)) {
      console.log('time is up; left:', all.slice(k).map((x) => x.name).join('|'));
      break;
    }
    for (const b of builds) {
      const key = `${s.file} ${s.weather || ''}`;
      if (s.file !== 'title' && key !== b.open) {
        await b.page.evaluate(([id, w]) => { if (g.mission) { g.frozen = false; g.toTitle(); } window.S.open(id, w); }, [s.file, s.weather || (s.file === 'free' ? 'breeze' : undefined)]);
        b.open = key;
      }
      await b.page.evaluate((o) => {
        if (o.file !== 'title') {
          if (o.run) window.S.run(o.run);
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
        }
        window.DRAW();
        for (let i = 0; i < 8; i++) g.dart?.woodland?.update(g.view.camera, 1e9);
        window.DRAW();
      }, s);
    }
    const got = Object.fromEntries(runs.map((r) => [r.label, []]));
    const a = cpu();
    for (let i = 0; i < N; i++) for (const r of i % 2 ? [...runs].reverse() : runs) got[r.label].push(+(await r.b.page.evaluate((p) => {
      if (!p) return window.DRAW();
      window.PARTS[p].off();
      const ms = window.DRAW();
      window.PARTS[p].on();
      return ms;
    }, r.part)).toFixed(0));
    const z = cpu();
    const outside = Math.max(0, z.busy - a.busy - (z.mine - a.mine)) / ((z.t - a.t) / 1000) / os.cpus().length;
    data.frames[s.name] = got;
    data.outside.push(+outside.toFixed(3));
    fs.writeFileSync(out, JSON.stringify(data));
    console.log(s.name.padEnd(24), runs.map((r) => `${r.label} ${median(got[r.label]).toFixed(0)}`).join('  '), ` others ${(outside * 100).toFixed(0)}%`);
  }
  await browser.close();
  const names = Object.keys(data.frames);
  const labels = Object.keys(data.frames[names[0]]);
  console.log(`\n${preset}, ${names.length} frames, the median of ${N} (ms)`);
  const base = labels[0];
  for (const l of labels) {
    const m = names.map((n) => median(data.frames[n][l]));
    const r = names.map((n) => median(data.frames[n][l].map((x, i) => x / data.frames[n][base][i])));
    const s = [...r].sort((x, y) => x - y);
    console.log(l.padEnd(20), `median frame ${median(m).toFixed(0)}`, ` all ${m.reduce((x, y) => x + y, 0).toFixed(0)}`, l === base ? '' : ` ratio ${median(r).toFixed(3)} (least ${s[0].toFixed(2)}, most ${s.at(-1).toFixed(2)})`);
  }
  const o = data.outside;
  console.log(`others had ${(median(o) * 100).toFixed(0)}% of the processors (most ${(Math.max(...o) * 100).toFixed(0)}%): ${median(o) < 0.05 ? 'quiet' : median(o) < 0.25 ? 'fair: trust a ratio to a twentieth' : 'busy: trust a ratio only where every frame agrees'}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
