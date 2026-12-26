// The scenery's own plan of the herds and the field hedgebanks, read out of the page, for the game's frozen copy.
//   node tools/fauna/plan-herds.cjs <url> <plan.json>
//   FAUNA_PLAN=<plan.json> npx vitest run tests/gull/wildlifeHerds.test.ts     writes src/gull/game/wildlifeHerds.ts
// One browser: wait for the machine to be free.
const fs = require('fs');
const { chromium } = require('playwright');
const [url, out] = process.argv.slice(2);
if (!out) throw new Error('usage: plan-herds.cjs <url> <plan.json>');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  console.log('browser up');
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url);
  console.log('page open');
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  const plan = await page.evaluate(() => {
    const green = window.__gull.game.dart.woodland.green;
    const herd = (name) => {
      const m = green.group.getObjectByName(name);
      const a = m.instanceMatrix.array;
      // An instance is turned about the upright, its length along x: the game's heading is clockwise from north.
      return Array.from({ length: m.count }, (_, i) => [a[i * 16 + 12], -a[i * 16 + 14], (Math.PI / 2 - Math.atan2(-a[i * 16 + 2], a[i * 16]) + Math.PI * 4) % (Math.PI * 2)]);
    };
    return { cattle: herd('herd-cattle'), sheep: herd('herd-sheep'), hedges: green.hedges };
  });
  fs.writeFileSync(out, JSON.stringify(plan));
  console.log(plan.cattle.length, 'cattle', plan.sheep.length, 'sheep', plan.hedges.length, 'lengths of hedge');
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
