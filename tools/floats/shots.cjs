// The courier seaplane (src/gull/game/seaplanes.ts) through a visit, in free flight, the game held still at each moment.
//   node tools/floats/shots.cjs <url> <outdir> <performance|balanced|ultra> [moments, by a pattern]
//   W, H   the picture's size (960×540);  SUN=eve|night  another sky;  HUD=1  the interface stays, from the chase camera
//   STILL=1  with the page asking for reduced motion;  SEED=n  another visit
// One browser: through tools/cinema/quiet.sh.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', want = '.'] = process.argv.slice(2);
if (!out) throw new Error('an output directory');
const root = path.join(__dirname, '..');
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
// Each: the moment (over the flight f and the driver s), the eye and what it looks at, in her own frame (x to starboard,
// up, z aft, m) or, with `at`, in the world (e, n, m over the water; `to` her).
const M = [
  ['1_approach', "f.phase==='in' && f.s-f.aim<420", { eye: [-26, 3, -34], to: [0, 1.5, 0] }],
  ['1b_from_cove', "f.phase==='in' && f.s-f.aim<300", { at: [-262, 38, 11] }],
  ['2_touch', "f.phase==='runoff' && f.t>0.5", { eye: [-15, 2.4, -15], to: [0, 1.6, 0] }],
  ['3_run_on', "f.phase==='runoff' && f.t>3.5", { eye: [15, 3.2, -14], to: [0, 1.6, 0] }],
  ['4_taxi', "f.phase==='taxi' && f.s>90", { eye: [-13, 3, -15], to: [0, 2.2, 0] }],
  ['4b_buoy', "f.phase==='moored' && f.t>2", { eye: [10.5, 2.4, -14], to: [0.6, 1.8, -5] }],
  ['5_moored', "f.phase==='moored' && f.t>30 && s.launchPhase==='out'", { eye: [-16, 4.2, -13], to: [0, 2, 0] }],
  ['6_alongside', "s.launchPhase==='alongside' && s.launchT>12", { eye: [-13, 4.6, 12], to: [-1.5, 1.7, 1.5] }],
  ['6b_near', "s.launchPhase==='alongside' && s.launchT>13", { eye: [-7.5, 2.6, -7.5], to: [0, 2.6, -3] }],
  ['6c_top', "s.launchPhase==='alongside' && s.launchT>14", { eye: [9, 14, 12], to: [0, 2, 0] }],
  ['6d_town', "s.launchPhase==='alongside' && s.launchT>15", { eye: [24, 6, 26], to: [0, 4, 0] }],
  ['7_run', "f.phase==='run' && f.v>17", { eye: [-17, 2.6, -17], to: [0, 1.6, 0] }],
  ['8_unstick', "f.phase==='climb' && f.t>1.6", { eye: [-16, 1.4, 12], to: [0, 2, 0] }],
  ['9_away', "f.phase==='climb' && f.t>9", { eye: [-20, -4, 22], to: [0, 3, -10] }],
];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, deviceScaleFactor: 1, reducedMotion: process.env.STILL ? 'reduce' : 'no-preference' });
  await page.addInitScript((g) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...g })), PRESETS[preset]);
  page.on('console', (m) => {
    if (/toNonIndexed|GPU stall|swiftshader|vite/i.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 1500));
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
  await page.evaluate(() => window.__budget.hold());
  if (!process.env.HUD) await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held { visibility: visible !important }' });
  await page.evaluate((seed) => {
    const g = window.__gull.game;
    g.view.renderer.domElement.classList.add('held');
    window.S.open('free', 'breeze');
    window.S.run(30);
    const s = (window.F = g.mission.world.movers.driver('floats'));
    if (seed) s.reset('free', seed, 13.3, g.mission.world.waterLevel);
    s.nextAt = s.clock;
    // Nothing else of the air comes to these pictures, and she goes round for nobody.
    for (const d of ['jets', 'helicopters', 'sam']) { const o = g.mission.world.movers.driver(d); if (o) { o.nextAt = 1e9; } }
  }, +(process.env.SEED || 0));
  const frames = (n) => page.evaluate((k) => (async () => { for (let i = 0; i < k; i++) await window.__budget.frame(); })(), n);
  for (const [name, when, cam] of M.filter((m) => new RegExp(want).test(m[0]))) {
    const got = await page.evaluate(([w, c, sun, hud]) => {
      const g = window.__gull.game;
      const s = window.F;
      const ok = new Function('f', 's', `return ${w}`);
      let i = 0;
      let view;
      for (; i < 60 * 1500 && !(s.flight && ok(s.flight, s)); i += 1) {
        window.S.run(1);
        // The spray is laid as the frames go by; here they go by undrawn.
        if (s.flight && i % 2 === 0) { view ||= g.floatsView; view.sync(1, (e, n, h, o) => g.view.toScene(e, n, h, o), g.mission.world.waterLevel, 0, g.mission.elapsed, false); }
        if (s.flight) s.flight.fussy = false;
        // The gull out of the way, unless the picture is the player's.
        if (i % 30 === 0 && !hud) { const q = g.mission.gull; q.pos = { e: -262, n: 60, h: 40 }; q.vel = { e: 0, n: 0, h: 0 }; }
      }
      const p = s.plane.pose;
      const wl = g.mission.world.waterLevel;
      const of = (v) => [p.e + v[0] * Math.cos(p.heading) - v[2] * Math.sin(p.heading), p.n - v[0] * Math.sin(p.heading) - v[2] * Math.cos(p.heading), Math.max(wl + 0.7, p.h + v[1])];
      if (hud) {
        // The player's own picture: the gull on the wing beside her, looking at her, for the last second of it.
        const [e, n, h] = of([-24, 9, 16]);
        window.S.at(e, n, h, p.e, p.n, -0.22);
        window.S.run(45);
      }
      const w0 = g.sceneWeather();
      if (sun) g.view.setWeather(sun === 'eve' ? { ...w0, sunElevationDeg: 7, sunAzimuthDeg: 300, evening: 1 } : { ...w0, sunElevationDeg: -9, sunAzimuthDeg: 325 });
      if (sun) g.mission.lightsUp = () => 1;
      if (!hud) g.view.freeCamera(c.at ? [c.at[0], c.at[1], wl + c.at[2]] : of(c.eye), c.at ? [p.e, p.n, p.h + 2] : of(c.to));
      return { steps: i, phase: s.flight?.phase, t: s.flight?.t, v: s.flight?.v, h: p.h - wl };
    }, [when, cam, process.env.SUN || '', !!process.env.HUD]);
    await frames(2);
    await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 84, timeout: 240000 });
    console.log(name, JSON.stringify(got));
    // What she costs a frame: the same one with her group drawn and not (draw calls and triangles over every pass).
    if (/^(6_|7_)/.test(name)) {
      const cost = await page.evaluate(async () => {
        const group = window.__gull.game.floatsView.group;
        const total = async () => {
          const r = await window.__budget.frame();
          const t = { calls: 0, triangles: 0 };
          for (const q of Object.values(r.passes)) { t.calls += q.calls; t.triangles += q.tris; }
          return { ...t, programs: r.info?.programs };
        };
        const drawn = await total();
        group.visible = false;
        const without = await total();
        group.visible = true;
        return { drawn, without };
      });
      console.log('  cost', JSON.stringify(cost));
    }
  }
  await browser.close();
})();
