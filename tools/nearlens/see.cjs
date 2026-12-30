// (nearlens) The walk's frames in the browser: the player's inputs that a unit test kept (NEARLENS_TAPE, tests/gull/
// nearlens1.test.ts) are played again in the game, the camera placed at every step by the game's own code, and in every
// EVERYth frame of the walk the gull is counted: her pixels in the scene (whatever stands or fades before her) over her
// pixels alone, from the same camera, at 320 by 180. Pictures at the times asked for.
//   node tools/nearlens/see.cjs <url> <outdir> <preset> <tape.json> [t1,t2,… of the pictures]
//   EVERY (6)  FROM, TO (s of the file's clock)  W, H (640×360)  MINUTES (9)  MOTION=reduced  NOCOUNT=1
// One browser: tools/cinema/quiet.sh waits for it.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, preset = 'balanced', tapeFile, shots = ''] = process.argv.slice(2);
if (!url || !out || !tapeFile) throw new Error('usage: see.cjs <url> <outdir> <preset> <tape.json> [times]');
const P = { hullFoam: true, spray: true, atmosphere: true };
const PRESETS = {
  performance: { ...P, resolutionScale: 1, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { ...P, resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { ...P, resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const tape = JSON.parse(fs.readFileSync(tapeFile, 'utf8'));
  const name = path.basename(tapeFile, '.json');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  try {
    const page = await browser.newPage({ viewport: { width: +(process.env.W || 640), height: +(process.env.H || 360) }, deviceScaleFactor: 1, reducedMotion: process.env.MOTION === 'reduced' ? 'reduce' : 'no-preference' });
    await page.addInitScript((p) => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', cameraMotion: 0.5, ...p })), PRESETS[preset]);
    page.on('console', (m) => {
      if (/toNonIndexed|GPU stall|swiftshader/i.test(m.text())) return;
      if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 1500));
    });
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    const t0 = Date.now();
    await page.goto(url + '?play');
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
    console.log(`title ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await page.addStyleTag({ content: 'body, body * { visibility: hidden !important } body canvas.held, body .gb-lens { visibility: visible !important }' });
    await page.evaluate(fs.readFileSync(path.join(__dirname, 'page.js'), 'utf8'));
    await page.evaluate((o) => window.N.open(o.tape, o.shots, o.every, o.from, o.to, o.count), {
      tape: { file: tape.file, weather: tape.weather, wind: tape.wind, steps: tape.steps },
      shots: shots ? shots.split(',').map(Number) : [],
      every: +(process.env.EVERY || 6),
      from: +(process.env.FROM || 0),
      to: +(process.env.TO || 1e9),
      count: !process.env.NOCOUNT,
    });
    const t1 = Date.now();
    const rows = [];
    for (;;) {
      const r = await page.evaluate(() => window.N.next());
      if (r.shot !== undefined) await page.screenshot({ path: path.join(out, `${name}-${preset}-${r.shot.toFixed(1)}.jpg`), type: 'jpeg', quality: 88, timeout: 240000 });
      if (r.row) rows.push(r.row);
      if (r.done || (Date.now() - t1) / 60000 > +(process.env.MINUTES || 9)) {
        console.log(r.done ? 'done' : `time is up at ${r.t}`, 'furthest from the tape (m):', r.off.toFixed(3));
        break;
      }
    }
    if (rows.length) {
      // [t, her pixels in the scene, her pixels alone]
      fs.writeFileSync(path.join(out, `${name}-${preset}.json`), JSON.stringify(rows));
      const every = +(process.env.EVERY || 6);
      let run = 0, worst = 0, none = 0;
      for (const [, a, b] of rows) {
        if (b > 0 && a / b >= 0.01) run = 0;
        else { none++; run += every / 60; worst = Math.max(worst, run); }
      }
      const share = rows.filter((r) => r[2]).map((r) => r[1] / r[2]).sort((a, b) => a - b);
      console.log(`${name} ${preset}: ${rows.length} frames counted, wholly hidden in ${none}, longest ${worst.toFixed(2)} s, seen: tenth part ${share[Math.floor(share.length / 10)]?.toFixed(2)}, middle ${share[share.length >> 1]?.toFixed(2)}`);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
