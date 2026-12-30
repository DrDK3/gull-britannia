// (nearlens) The gull against what is behind her, on a kept flight (tests/gull/nearlensflight.test.ts, NEARLENS_TAPE): every
// EVERYth frame is drawn as a player has it, her own pixels known from the same scene with her one flat colour, and
// measured: the difference in lightness (L*) and in colour (Lab) between her and the ring round her, and the share of
// her outline that is within 10 of what lies beyond it. LOOKS=<file> measures other skins on the same frames.
//   node tools/nearlens/against.cjs <url> <outdir> <preset> <tape.json> [t1,t2,… of the pictures]
//   EVERY (60)  FROM, TO  W, H (640×360)  MINUTES (9)  LOOKS: {"name": {"grey": 0xRRGGBB as a number, "swap": [["words", "others"]]}}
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
    await page.evaluate(fs.readFileSync(path.join(__dirname, 'against.js'), 'utf8'));
    const looks = { asbuilt: {}, ...(process.env.LOOKS ? JSON.parse(fs.readFileSync(process.env.LOOKS, 'utf8')) : {}) };
    await page.evaluate((o) => window.N.open(o.tape, o.shots, o.every, o.from, o.to, o.count), {
      tape: { file: tape.file, weather: tape.weather, wind: tape.wind, steps: tape.steps },
      shots: shots ? shots.split(',').map(Number) : [],
      every: +(process.env.EVERY || 60),
      from: +(process.env.FROM || 0),
      to: +(process.env.TO || 1e9),
      count: !process.env.NOCOUNT,
    });
    const t1 = Date.now();
    const rows = [];
    for (;;) {
      const r = await page.evaluate((l) => window.N.nextAgainst(l), looks);
      if (r.shot !== undefined)
        for (const k of Object.keys(looks)) {
          await page.evaluate((s) => {
            window.N.wear(s);
            window.g.renderFrame(1e-6);
          }, looks[k]);
          await page.screenshot({ path: path.join(out, `${name}-${preset}-${r.shot.toFixed(1)}-${k}.jpg`), type: 'jpeg', quality: 90, timeout: 240000 });
          await page.evaluate(() => window.N.wear(undefined));
        }
      if (r.looks) {
        rows.push({ t: +r.t.toFixed(2), ...r.looks });
        fs.writeFileSync(path.join(out, `${name}-${preset}.json`), JSON.stringify(rows)); // (kept as it goes: a slow machine may stop it)
      }
      if (r.done || (Date.now() - t1) / 60000 > +(process.env.MINUTES || 9)) {
        console.log(r.done ? 'done' : `time is up at ${r.t}`, 'furthest from the tape (m):', r.off.toFixed(3));
        break;
      }
    }
    fs.writeFileSync(path.join(out, `${name}-${preset}.json`), JSON.stringify(rows));
    for (const k of Object.keys(looks)) {
      const q = rows.map((r) => r[k]).filter(Boolean);
      const mid = (f) => q.map(f).sort((x, y) => x - y)[q.length >> 1];
      console.log(`${name} ${preset} ${k}: ${q.length} frames; L* of bird ${mid((x) => x.bird)} and behind ${mid((x) => x.ring)}; colour apart, middle ${mid((x) => x.E)}, tenth part ${q.map((x) => x.E).sort((x, y) => x - y)[Math.floor(q.length / 10)]}; under 10 apart ${q.filter((x) => x.E < 10).length}; outline lost, middle ${mid((x) => x.lost)}, more than half ${q.filter((x) => x.lost > 0.5).length}`);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
