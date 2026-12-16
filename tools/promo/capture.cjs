// Frames of the running game for a film, one at a time, on a clock of its own.
//
//   node tools/promo/capture.cjs <url> <shot.js> <outdir>
//
// A software renderer takes seconds over a frame, so a film cannot be recorded as it plays. This opens the game with
// the page's clock replaced (requestAnimationFrame and performance.now), sets a shot up, and then for every frame of
// the film: runs the shot's own code (the camera, a pilot's hand), moves the clock on by one frame's time, lets the
// game take its fixed steps and draw, and saves the picture. At 30 frames a second the game takes exactly two steps a
// frame, so what is saved is what a player with a fast card would see, to the frame.
//
// A shot is { name, seconds, pre(S), each(S, t, i) }; a shots file is one call, `(() => ...)();`, that gives a shot or an array of them
// (see tools/promo/shots/), and each shot's frames go to <outdir>/<name>/. ONLY=name,name takes some of them.
// `S` is the helper in tools/promo/page.js. `pre` runs once, with the game held still (it may step the game on by
// hand to the moment the shot begins); `each` runs before each frame, with t in seconds from the shot's start.
//
// Environment: W, H (1920×1080), FPS (30), QUERY ("?play&quality=high"), GFX (ultra | balanced | performance: the
// graphics preset put in the page's storage; ultra), FROM and TO (frames, to take a part again), EVERY (1: save every
// frame; 3 saves every third and moves the clock three frames at a time, for a quick look), JPEG (quality, 96).
// It never runs beside another browser: the caller waits for none (tools/promo/shoot.sh).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [url, shotFile, out] = process.argv.slice(2);
if (!url || !shotFile || !out) {
  console.error('usage: node tools/promo/capture.cjs <url> <shot.js> <outdir>');
  process.exit(2);
}
const W = +(process.env.W || 1920);
const H = +(process.env.H || 1080);
const FPS = +(process.env.FPS || 30);
const EVERY = +(process.env.EVERY || 1);
const QUALITY = +(process.env.JPEG || 96);
const GFX = process.env.GFX || 'ultra';
const QUERY = process.env.QUERY === undefined ? '?play&quality=high' : process.env.QUERY;

// The three presets as src/render/graphics.ts has them (kept here so that the page's storage can be set before it loads).
const PRESETS = {
  performance: { resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false },
  balanced: { resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false },
  ultra: { resolutionScale: 1, maxPixelRatio: 2, scenery: 'high', shadows: 'fine', water: 'high', reflections: 'high', ambientOcclusion: true },
};

/** Runs in the page before anything of the game's: the clock the film is taken on. */
function clockShim(gfx) {
  try {
    localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'custom', hullFoam: true, spray: true, atmosphere: true, cameraMotion: 0.5, ...gfx }));
  } catch {
    // No storage: the page's own default.
  }
  const realNow = performance.now.bind(performance);
  const realRaf = window.requestAnimationFrame.bind(window);
  const F = { on: false, now: 0, q: [], frames: 0 };
  window.__film = F;
  performance.now = () => (F.on ? F.now : realNow());
  window.requestAnimationFrame = (cb) => {
    if (F.on) {
      F.q.push(cb);
      return 0;
    }
    return realRaf((t) => {
      if (F.on) F.q.push(cb);
      else cb(t);
    });
  };
  /** From now on nothing is drawn but by tick(). */
  F.start = () => {
    F.now = realNow();
    F.on = true;
  };
  /** One frame: the clock on by `ms`, and everything that asked for a frame called once. */
  F.tick = (ms) => {
    F.now += ms;
    const q = F.q;
    F.q = [];
    for (const cb of q) cb(F.now);
    F.frames++;
    return F.q.length;
  };
}

(async () => {
  const shotText = fs.readFileSync(path.resolve(shotFile), 'utf8');
  const helper = fs.readFileSync(path.join(__dirname, 'page.js'), 'utf8');
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  let browser;
  try {
    browser = await chromium.launch({ args });
  } catch (e) {
    if (!exe) throw e;
    browser = await chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
  }
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', (m) => {
    const t = m.text();
    if (/toNonIndexed|GPU stall/.test(t)) return;
    if (m.type() === 'error' || m.type() === 'warning') log('[console]', m.type(), t.slice(0, 300));
  });
  page.on('pageerror', (e) => log('[pageerror]', e.message));
  await page.addInitScript(clockShim, PRESETS[GFX] || PRESETS.ultra);
  await page.goto(url + QUERY);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: +(process.env.TITLE_MS || 900000), polling: 250 });
  log('ready:', await page.evaluate(() => window.__gull.game.state.screen));
  await page.evaluate(helper);
  const count = await page.evaluate((text) => {
    const v = (0, eval)(text);
    window.__shots = Array.isArray(v) ? v : [v];
    return window.__shots.map((x) => x.name);
  }, shotText);
  const only = process.env.ONLY ? process.env.ONLY.split(',') : undefined;
  const step = 1000 / FPS;
  let took = 0;
  let rolling = false;
  for (let k = 0; k < count.length; k++) {
    if (only && !only.includes(count[k])) continue;
    const t1 = Date.now();
    // The shot is set up with the game held still (its `pre` may step the game on by hand to where the shot begins).
    const info = await page.evaluate((k) => {
      const shot = window.__shots[k];
      window.S.g.frozen = true;
      const r = shot.pre ? shot.pre(window.S) : undefined;
      return { name: shot.name, seconds: shot.seconds, from: shot.from || 0, pre: r };
    }, k);
    log('shot', JSON.stringify(info).slice(0, 3000));
    if (info.pre !== undefined) fs.writeFileSync(path.join(out, info.name + '_pre.json'), JSON.stringify(info.pre, null, 1));
    const dir = count.length > 1 || only ? path.join(out, info.name) : out;
    fs.mkdirSync(dir, { recursive: true });
    // A shot may begin part of the way into what it sets up (`from`, seconds; FROM_S and SECONDS say otherwise for a
    // trial): the game is stepped there without a picture, the shot's `each` called as it would have been.
    const fromS = process.env.FROM_S !== undefined ? +process.env.FROM_S : info.from;
    const secs = process.env.SECONDS !== undefined ? +process.env.SECONDS : info.seconds;
    const skip = Math.round(fromS * FPS);
    if (skip > 0) {
      await page.evaluate(
        ([k, n, fps]) => {
          const shot = window.__shots[k];
          for (let i = 0; i < n; i++) {
            if (shot.each) shot.each(window.S, i / fps, i);
            window.S.run(Math.round(60 / fps));
          }
        },
        [k, skip, FPS],
      );
      log('stepped on', fromS, 's');
    }
    const frames = Math.round(secs * FPS);
    const from = +(process.env.FROM || 0);
    const to = Math.min(frames, +(process.env.TO || frames));
    // The film's clock from here: the game is let go, and waits for the first tick.
    await page.evaluate(() => {
      window.S.roll();
      if (!window.__film.on) window.__film.start();
    });
    if (!rolling) await page.waitForFunction(() => window.__film.q.length > 0, null, { timeout: 120000, polling: 100 });
    rolling = true;
    let n = 0;
    for (let i = 0; i < to; i += EVERY) {
      const r = await page.evaluate(
        ([k, i, t, ms]) => {
          const shot = window.__shots[k];
          const a = shot.each ? shot.each(window.S, t, i) : undefined;
          window.__film.tick(ms);
          return a;
        },
        [k, i + skip, (i + skip) / FPS, step * EVERY],
      );
      if (i < from) continue;
      const f = path.join(dir, 'f_' + String(i / EVERY).padStart(5, '0') + '.jpg');
      await page.screenshot({ path: f, type: 'jpeg', quality: QUALITY, timeout: 240000 });
      took++;
      n++;
      if (n <= 2 || n % 15 === 0 || r !== undefined) log('frame', i, 'of', to, r === undefined ? '' : JSON.stringify(r).slice(0, 400));
    }
    log('shot done', info.name, n, 'frames in', ((Date.now() - t1) / 1000).toFixed(0), 's');
  }
  log('done', took, 'frames;', ((Date.now() - t0) / 1000 / Math.max(1, took)).toFixed(2), 's a frame over all');
  await browser.close();
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
