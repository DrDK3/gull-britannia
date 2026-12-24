// Screenshots of the running game (or any page it serves), with real input, in headless Chromium.
//
//   node tools/shoot.cjs <url> <outdir> <steps.json>
//
// The steps file is a JSON array; each step may have any of:
//   { "early": "name" }            a shot taken as soon as the page opens (the loading screen)
//   { "eval": "js" }               run in the page; a returned value is printed
//   { "click": "css or text=…" }   a real click
//   { "press": "Escape" }          a key press;  { "down": "KeyW" } / { "up": "KeyW" } to hold one
//   { "wait": 1500 }               milliseconds
//   { "shot": "name" }             writes <outdir>/<name>.png
// Steps run in order; within a step: eval, click, press, down, up, wait, shot.
//
// By default it waits for the game's title screen first; add NOWAIT=1 for pages that are not the game (a studio page).
// Size: W and H (default 1280×720). QUERY is appended to the URL ("?debug", "?quality=high").
// TITLE_MS is how long to wait for the title screen (default 360000).
// GFX stores a graphics preset before the page loads (balanced | ultra | performance). Without it the game chooses
// for itself, and on a software renderer it chooses Smooth (performance): a player with a graphics card gets Balanced,
// with the water's mirror and the higher scenery, so take a picture meant to show what they see with GFX=balanced.
// "?quality=high" alone is the higher scenery and its shadows, not the water's mirror.
//
// Under software rendering one frame of the full town takes about a second at 1280×720, so a shot can take a minute
// or two. Use W=640 H=360 while iterating. To pose a scene, step the game from "eval" with game.frozen = true
// (see tests/e2e/missions.e2e.cjs for the hooks on window.__gull).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [url, out, stepsFile] = process.argv.slice(2);
if (!url || !out || !stepsFile) {
  console.error('usage: node tools/shoot.cjs <url> <outdir> <steps.json>');
  process.exit(2);
}
const steps = JSON.parse(fs.readFileSync(path.resolve(stepsFile), 'utf8'));
fs.mkdirSync(out, { recursive: true });

(async () => {
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  let browser;
  try {
    browser = await chromium.launch({ args });
  } catch (e) {
    if (!exe) throw e;
    browser = await chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
  }
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: 1 });
  // The three presets as src/render/graphics.ts has them (as tools/promo/capture.cjs keeps them).
  const PRESETS = {
    performance: { resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
    balanced: { resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
    ultra: { resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
  };
  if (process.env.GFX) {
    const gfx = PRESETS[process.env.GFX];
    if (!gfx) {
      console.error('GFX must be one of: ' + Object.keys(PRESETS).join(', '));
      process.exit(2);
    }
    await page.addInitScript((g) => {
      try {
        localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', hullFoam: true, spray: true, atmosphere: true, cameraMotion: 0.5, ...g }));
      } catch {
        /* storage refused: the game chooses for itself */
      }
    }, gfx);
  }
  const t0 = Date.now();
  const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
  page.on('console', (m) => {
    const t = m.text();
    if (/toNonIndexed|GPU stall/.test(t)) return;
    if (m.type() === 'error' || m.type() === 'warning') log('[console]', m.type(), t.slice(0, 300));
  });
  page.on('pageerror', (e) => log('[pageerror]', e.message));
  await page.goto(url + (process.env.QUERY || ''));
  const early = steps.find((s) => s.early);
  if (early) {
    try {
      await page.screenshot({ path: path.join(out, `${early.early}.png`), timeout: 120000 });
      log('shot', early.early);
    } catch {
      log('early shot failed');
    }
  }
  if (!process.env.NOWAIT) {
    // TITLE_MS: how long to wait for the title screen (six minutes; more when the machine is shared).
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: +(process.env.TITLE_MS || 360000), polling: 250 });
    // What the game makes only after the title (src/render/later.ts): a picture wants it now.
    await page.evaluate(() => window.__gull.game.flushBuilds?.());
    log('ready:', await page.evaluate(() => window.__gull.game.state.screen));
  }
  let failed = 0;
  for (const s of steps) {
    try {
      if (s.eval) {
        const r = await page.evaluate(s.eval);
        if (r !== undefined) log('eval', JSON.stringify(r).slice(0, 3000));
      }
      if (s.click) {
        await page.click(s.click, { timeout: 15000 });
        log('click', s.click);
      }
      if (s.press) await page.keyboard.press(s.press);
      if (s.down) await page.keyboard.down(s.down);
      if (s.up) await page.keyboard.up(s.up);
      if (s.wait) await page.waitForTimeout(s.wait);
      if (s.shot) {
        await page.screenshot({ path: path.join(out, `${s.shot}.png`), timeout: 240000 });
        log('shot', s.shot);
      }
    } catch (e) {
      failed++;
      log('STEP FAILED', JSON.stringify(s).slice(0, 120), String(e.message).split('\n')[0]);
    }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
