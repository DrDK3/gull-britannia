/*
 * A hand on a small laptop's trackpad, through File 1's lessons: node tools/review11/trackpad.cjs <url> <outdir>
 *
 * The page's own events are real (the pointer moved on the picture, keys down and up); the game is stepped a quarter of a
 * second at a time between them, because a software renderer draws too slowly for a hand. The hand does what is on the
 * screen: the pointer goes toward the marker, as far from the middle as the marker is off the nose, and holds the key the
 * prompt names. Prints each prompt as shown, when it came and how long it stood.
 */
const { chromium } = require('playwright');
const path = require('path');
const [url, out] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: '/opt/pw-browsers/chromium' });
  const [W, H] = [1366, 768];
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  const shot = (n) => page.screenshot({ path: path.join(out, `tp_${n}.png`), timeout: 300000 });
  await page.goto(url + '?play');
  await page.waitForFunction(() => window.__gull?.game.state.screen === 'title', undefined, { timeout: 900000 });
  await page.waitForTimeout(3000);
  await page.locator('button:has-text("File 1")').first().click({ timeout: 60000 });
  await page.locator('text=Begin operation').click({ timeout: 60000 });
  await page.waitForFunction(() => window.__gull.game.state.gate === 'ready', undefined, { timeout: 60000 });
  await page.locator('button:has-text("Trackpad")').click({ timeout: 60000 });
  await page.waitForFunction(() => window.__gull.game.state.gate === 'flying', undefined, { timeout: 60000 });
  await page.evaluate(() => { window.__gull.game.frozen = true; });
  const held = new Set();
  const hold = async (keys) => {
    for (const k of [...held]) if (!keys.includes(k)) { await page.keyboard.up(k); held.delete(k); }
    for (const k of keys) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
  };
  const KEY = { flap: 'Space', land: 'KeyR', scout: 'KeyT', interact: 'KeyE', forward: 'KeyW', eat: 'KeyF' };
  let was = '', n = 0;
  for (let i = 0; i < 400; i++) {
    const s = await page.evaluate(() => {
      const g = window.__gull.game, m = g.mission, u = m.gull;
      for (let k = 0; k < 15; k++) g.step(1 / 60);
      const t = m.currentTarget();
      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      return { t: +m.elapsed.toFixed(1), raw: g.messages.view.prompt?.text ?? '', shown: document.querySelector('[data-hud="prompt"]')?.innerText ?? '', yaw: t ? wrap(Math.atan2(t.e - u.pos.e, t.n - u.pos.n) - u.yaw) : 0, pitch: t ? Math.atan2(t.h - u.pos.h, Math.hypot(t.e - u.pos.e, t.n - u.pos.n)) - u.pitch : 0, target: !!t, pos: [u.pos.e, u.pos.n, u.pos.h].map((v) => +v.toFixed(1)), mode: u.mode, beak: m.beak?.kind, lessons: m.inLessons(), spotted: m.stats.spotted, payload: u.payload };
    });
    if (s.raw !== was) { console.log(JSON.stringify({ n, ...s })); if (n < 9) await shot(`${String(++n).padStart(2, '0')}`); was = s.raw; }
    const id = [...s.raw.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).filter((x) => KEY[x]);
    const off = (v) => Math.max(-0.9, Math.min(0.9, (v / 0.8) + Math.sign(v) * (Math.abs(v) > 0.03 ? 0.12 : 0)));
    await page.mouse.move(W / 2 * (1 + off(s.yaw)), H / 2 * (1 - off(s.pitch)));
    await hold(id.slice(0, 1).map((x) => KEY[x]));
    if (!s.lessons && (s.beak || n > 4)) break; // the lessons are over: nothing more is said of the pointer
    if (s.t > 100) break;
  }
  await shot('end');
  console.log('done', JSON.stringify(await page.evaluate(() => { const m = window.__gull.game.mission; return { t: m.elapsed, objectives: m.objectives.map((o) => `${o.id}:${o.state}`), payload: m.gull.payload }; })));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
