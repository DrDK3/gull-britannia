// Screenshots of the pages around the game, for docs/screenshots/launch/: the phone landing page (each screenful at
// 390×844) and the press page (1280 wide, whole page).
//
//   node tools/launchshots.cjs <url> [outdir=docs/screenshots/launch]
//
// The result cards are drawn by the game itself; tests/e2e/launch.e2e.cjs saves those (SHOTS=<dir>).
const path = require('path');
const { launch } = require('../tests/e2e/lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const out = path.resolve(process.argv[3] || path.join(__dirname, '../docs/screenshots/launch'));

(async () => {
  const b = await launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await c.newPage();
  await p.goto(url);
  await p.waitForSelector('[data-landing]');
  await p.waitForLoadState('networkidle');
  await p.screenshot({ path: path.join(out, 'landing_390x844_1.png') });
  // The landing page scrolls inside itself: one shot a screenful.
  const h = await p.evaluate(() => document.querySelector('.gb-landing').scrollHeight);
  let i = 1;
  for (let y = 800; y < h; y += 800) {
    await p.evaluate((top) => (document.querySelector('.gb-landing').scrollTop = top), y);
    await p.screenshot({ path: path.join(out, `landing_390x844_${++i}.png`) });
  }
  console.log(`landing: ${h} px tall, ${i} shots`);
  await c.close();

  const press = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const res = await press.goto(new URL('press/', url).href).catch(() => null);
  if (res && res.ok()) {
    await press.waitForLoadState('networkidle');
    // The screenshots on the page load lazily, and a whole-page shot does not wait for them: ask for each one and
    // wait until it is decoded, or the picture shows empty frames.
    await press.evaluate(async () => {
      const imgs = [...document.images];
      for (const img of imgs) img.loading = 'eager';
      await Promise.all(imgs.map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
      await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
    });
    await press.screenshot({ path: path.join(out, 'press_1280.png'), fullPage: true });
    await press.setViewportSize({ width: 390, height: 844 });
    await press.screenshot({ path: path.join(out, 'press_390.png'), fullPage: true });
    console.log('press: shot');
  }
  await b.close();
})();
