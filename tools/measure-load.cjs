// Measures the time from opening the page to the title screen, in headless Chromium with software WebGL.
//
//   node tools/measure-load.cjs <url> [runs=3] [query]
//
// Prints each run's milestones (ms since navigation) and the medians. The page records the milestones itself
// (performance marks named "gb:<phase>"); the title time is also measured from outside, and "picture" is when the
// graphics side has drawn it. Then the steps of raising the
// town ("gb:scene:<step>", src/render/loadMarks.ts: each the time since the mark before it), dearest first, and what
// exists at the title: geometries and vertices in the scene, those on the graphics card, and shader programs.
//
// PROFILE=<file.cpuprofile> also writes a CPU profile of the first run (slower: do not read its times as a load's).
const { chromium } = require('playwright');
const fs = require('fs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const runs = +(process.argv[3] || 3);
const query = process.argv[4] || '';

const { countScene } = require('./count-scene.cjs');

(async () => {
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const all = [];
  const allSteps = [];
  const allCounts = [];
  for (let i = 0; i < runs; i++) {
    let browser;
    try {
      browser = await chromium.launch({ args });
    } catch (e) {
      if (!exe) throw e;
      browser = await chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
    }
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const cdp = i === 0 && process.env.PROFILE ? await page.context().newCDPSession(page) : undefined;
    if (cdp) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
      await cdp.send('Profiler.start');
    }
    const t0 = Date.now();
    await page.goto(url + query);
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 360000, polling: 100 });
    const title = Date.now() - t0;
    // When the graphics side has drawn what the page has asked of it so far: the first picture is on the screen by then.
    await page.evaluate(() => {
      const gl = window.__gull.game.view?.renderer.getContext();
      gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      performance.mark('gb:picture');
    });
    if (cdp) fs.writeFileSync(process.env.PROFILE, JSON.stringify((await cdp.send('Profiler.stop')).profile));
    const counts = await page.evaluate(countScene);
    const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('gb:')).map((m) => [m.name.slice(3), Math.round(m.startTime)])));
    const steps = {};
    let prev;
    for (const [k, t] of Object.entries(marks).sort((a, b) => a[1] - b[1])) {
      if (k.startsWith('scene:')) steps[k.slice(6)] = t - (prev ?? t);
      prev = t;
    }
    const miles = Object.fromEntries(Object.entries(marks).filter(([k]) => !k.startsWith('scene:')));
    all.push({ title, ...miles });
    allSteps.push(steps);
    allCounts.push(counts);
    console.log(`run ${i + 1}:`, JSON.stringify({ title, ...miles }));
    await browser.close();
  }
  const median = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const medians = (rows) => Object.fromEntries([...new Set(rows.flatMap((r) => Object.keys(r)))].map((k) => [k, median(rows.map((r) => r[k] ?? NaN))]));
  console.log('median:', JSON.stringify(medians(all)));
  const steps = Object.entries(medians(allSteps)).sort((a, b) => b[1] - a[1]);
  const sum = steps.reduce((t, [, ms]) => t + ms, 0) || 1;
  console.log(`steps of the scene (median ms, share of ${sum} ms):`);
  for (const [k, ms] of steps) console.log(`  ${k.padEnd(22)} ${String(ms).padStart(6)}  ${((100 * ms) / sum).toFixed(1).padStart(5)}%`);
  console.log('at the title:', JSON.stringify(medians(allCounts)));
})();
