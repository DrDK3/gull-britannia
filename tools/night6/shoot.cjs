/* global g */
// File 6's nights side by side (agent skies, O-131 part 5c): the flight that record.ts wrote down, played again in the page
// a step at a time (the gull put where the pilot had it, the presses pressed), and at each stop of stops.json the same
// moment photographed from the chase camera under each night of src/gull/view/night6.ts.
//   node tools/night6/shoot.cjs <url> <outdir> <preset> <flight.json> <today,dusk,moon,dark> [stop pattern]
// A stop: { name, at: the step, look: [e, n, h] | 'boat' (where the player looks; else as the pilot did), hud: 1 }
// Writes <name>_<night>.png, <name>_hud_<night>.png, and for contrast.py <name>_none.png and <name>_mark.png (no gull; the gull
// as a flat green shape), with costs.json. MINUTES (10) is the longest it holds the browser; it says what is left. The town is as a player has it; the HUD is hidden but for the _hud frames.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset, flightFile, nights, want = '.'] = process.argv.slice(2);
if (!nights) throw new Error('usage: shoot.cjs <url> <outdir> <preset> <flight.json> <nights> [pattern]');
const root = path.join(__dirname, '..');
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 1, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const flight = JSON.parse(fs.readFileSync(flightFile, 'utf8'));
  const stops = JSON.parse(fs.readFileSync(path.join(__dirname, 'stops.json'), 'utf8')).filter((s) => new RegExp(want).test(s.name));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await page.addInitScript((p) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...p })), PRESETS[preset]);
  page.on('console', (m) => {
    if (/toNonIndexed|GPU stall|swiftshader/i.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 600));
  });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const t0 = Date.now();
  const secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
  await page.goto(url + '?play');
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  console.log('title', secs());
  const until = Date.now() + 60000 * +(process.env.MINUTES || 10);
  await page.evaluate(fs.readFileSync(path.join(root, 'review4/helper.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(root, 'budget/probe.js'), 'utf8'));
  await page.addStyleTag({ content: 'body.bare, body.bare * { visibility: hidden !important } body.bare canvas.held, body.bare .gb-lens { visibility: visible !important }' });
  await page.evaluate(async (f) => {
    window.g = window.__gull.game;
    g.flushBuilds?.();
    await g.groundsCame;
    window.__budget.hold();
    g.view.renderer.domElement.classList.add('held');
    document.body.classList.add('bare');
    window.S.open('m6');
    window.F = f;
    window.AT = 0;
    // The town's traffic and people stand while the flight is played on (they were nine tenths of a step's time).
    const mv = g.mission.world.movers;
    const go = mv.step.bind(mv);
    mv.step = () => {};
    window.townOn = () => go(1 / 60, { waterLevel: g.mission.world.waterLevel });
    // Play on to step `to`: each step's look first, then the presses, the step, and the gull set where the pilot had it.
    window.playTo = (to) => {
      const m = g.mission;
      const G = m.gull;
      for (; window.AT < to; window.AT++) {
        const s = window.F.steps[window.AT];
        for (const a of window.F.acts) if (a.at === window.AT) m[a.fn](a.arg);
        G.yaw = s[1];
        G.pitch = s[2];
        window.S.run(1);
        Object.assign(G.pos, { e: s[3], n: s[4], h: s[5] });
        Object.assign(G.vel, { e: s[6], n: s[7], h: s[8] });
        if (G.mode !== s[9]) G.mode = s[9];
        G.airSpeed = s[10];
        G.roll = s[11];
        G.perch = s[12] ? m.perches.find((p) => p.id === s[12]) : undefined;
      }
    };
  }, flight);
  const costFile = path.join(out, 'costs.json');
  const costs = fs.existsSync(costFile) ? JSON.parse(fs.readFileSync(costFile, 'utf8')) : {};
  const frame = () => page.evaluate(() => window.__budget.frame().then((r) => ({ passes: r.passes, programs: r.info?.programs })));
  const shot = (n) => page.screenshot({ path: path.join(out, n + '.png'), timeout: 240000 });
  for (const [k, s] of stops.entries()) {
    if (Date.now() > until) {
      console.log('time is up; left:', stops.slice(k).map((x) => x.name).join('|'));
      break;
    }
    for (let to = await page.evaluate(() => window.AT); to < s.at; ) {
      to = Math.min(s.at, to + 1500);
      await page.evaluate((n) => window.playTo(n), to);
    }
    console.log('flown to', s.at, secs());
    const said = await page.evaluate((s) => {
      const m = g.mission;
      const G = m.gull;
      const L = s.look === 'boat' ? m.lampPos() : s.look && { e: s.look[0], n: s.look[1], h: s.look[2] };
      if (L) {
        const eye = G.eye();
        G.yaw = Math.atan2(L.e - eye.e, L.n - eye.n);
        G.pitch = Math.atan2(L.h - eye.h, Math.hypot(L.e - eye.e, L.n - eye.n)) + (s.down ?? 0);
      }
      window.townOn();
      g.snapPrev();
      g.missionView?.snapshot();
      g.setCamera('chase');
      // A frozen page's camera does not ease (its frame's time is nothing): the last perch's turn is dropped, the boom
      // starts afresh behind the gull, and in to its place if she is down.
      const v = g.view;
      v.turn = undefined;
      v.faced = G.faced;
      v.rig.started = false;
      v.groundK = G.isAirborne() ? 0 : 1;
      const draw = v.renderer.render;
      v.renderer.render = () => {};
      for (let i = 0; i < 10; i++) g.renderFrame(0.1);
      v.renderer.render = draw;
      return `clock ${m.clock()} t ${m.elapsed.toFixed(0)} page ${g.time.toFixed(0)} given ${m.givenAt.toFixed(0)} wimbush ${m.wimbushState} chain ${m.chainAt.toFixed(0)} beam ${m.beamProp.data.on} beak ${m.beak?.id ?? ''} alert ${m.alert.name}`;
    }, s);
    console.log(s.name, secs(), said);
    {
      const how = await page.evaluate(() => {
        const v = g.view;
        const c = v.camera;
        const p = g.mission.gull.pos;
        const b = v.toScene(p.e, p.n, p.h);
        const r = v.rig;
        const m = g.model.root ?? {};
        return { d: c.position.distanceTo(b), eye: c.position.toArray(), gull: b.toArray(), mode: v.mode, st: g.st.camera, screen: g.st.screen, root: m.visible, off: r.off, rise: r.rise, round: r.round, pull: r.pull, scouting: g.mission.gull.scouting, dist: v.chaseDist, groundK: v.groundK, wasClose: v.wasClose, wasGate: v.wasGate, blend: !!v.blend, room: v.roomId, wide: v.wideK, solids: [...g.world.solids, ...g.world.sceneryNear(p.e, p.n, 42)].filter((s) => Math.hypot(s.e - p.e, s.n - p.n) < (s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hy)) + 1).map((s) => [s.tag, s.h0, s.h1]) };
      });
      console.log(JSON.stringify(how));
      if (how.d < 1.2) {
        console.log(s.name, 'the camera is on top of the gull: not photographed');
        continue;
      }
    }
    for (const n of nights.split(',')) {
      const el = await page.evaluate((n) => {
        g.night6 = n;
        const w = g.sceneWeather();
        g.view.setWeather(w);
        return w.sunElevationDeg.toFixed(1);
      }, n);
      await frame();
      await page.evaluate(() => { const wd = g.dart?.woodland; if (wd) for (let i = 0; i < 8; i++) wd.update(g.view.camera, 1e9); });
      const r = await frame();
      const tot = Object.values(r.passes).reduce((x, p) => [x[0] + p.calls, x[1] + p.tris], [0, 0]);
      costs[`${s.name}_${n}`] = { sun: +el, calls: tot[0], tris: tot[1], programs: r.programs };
      await shot(`${s.name}_${n}`);
      if (s.hud) {
        await page.evaluate(() => { document.body.classList.remove('bare'); g.publishHud(g.mission); });
        await page.waitForTimeout(400);
        await shot(`${s.name}_hud_${n}`);
        await page.evaluate(() => document.body.classList.add('bare'));
      }
    }
    await page.evaluate(() => { const b = g.model.batch.mesh; window.LAYERS = b.layers.mask; b.layers.mask = 0; });
    await frame();
    await shot(`${s.name}_none`);
    await page.evaluate(() => { const b = g.model.batch.mesh; b.layers.mask = window.LAYERS; for (const m of [b.material].flat()) { m.userData.was = [m.emissive.getHex(), m.emissiveIntensity]; m.emissive.setRGB(0, 1, 0); m.emissiveIntensity = 60; } });
    await frame();
    await shot(`${s.name}_mark`);
    await page.evaluate(() => { for (const m of [g.model.batch.mesh.material].flat()) { m.emissive.setHex(m.userData.was[0]); m.emissiveIntensity = m.userData.was[1]; } });
    fs.writeFileSync(costFile, JSON.stringify(costs, null, 1));
  }
  console.log('DONE', secs());
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
