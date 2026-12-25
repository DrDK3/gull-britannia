// What a finger is shown, for docs/screenshots/thumbs/: the landing page at the four sizes of the review's telephone and
// tablet, then the title, the Ready card, the card that asks for a turn, and the glass in flight with its buttons; and,
// at a desk, the plate that offers the smooth picture.
//
//   node tools/thumbs/glass.cjs <url> <outdir> [phone phoneside tablet tabletside small desk trackpad]
const path = require('path');
const fs = require('fs');
const { launch, waitFor, waitGate, drawn } = require('../../tests/e2e/lib.cjs');
const [url, out, ...only] = process.argv.slice(2);
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
const WHO = {
  phone: { viewport: { width: 390, height: 844 }, ...touch },
  phoneside: { viewport: { width: 844, height: 390 }, ...touch },
  tablet: { viewport: { width: 820, height: 1180 }, ...touch },
  tabletside: { viewport: { width: 1180, height: 820 }, ...touch },
  small: { viewport: { width: 667, height: 375 }, ...touch },
  desk: { viewport: { width: 1280, height: 720 } },
  trackpad: { viewport: { width: 960, height: 540 } },
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await launch();
  for (const who of only.length ? only : Object.keys(WHO)) {
    const c = await b.newContext(WHO[who]);
    const p = await c.newPage();
    p.on('pageerror', (e) => console.log('pageerror', e.message));
    const shot = (what) => p.screenshot({ path: path.join(out, `${who}_${what}.jpg`), type: 'jpeg', quality: 72, timeout: 600000 }).then(() => console.log(who, what));
    await p.goto(url);
    const finger = !!WHO[who].hasTouch;
    if (finger) {
      await waitFor(p, () => !!document.querySelector('[data-landing]'), null, 20000);
      await p.waitForLoadState('networkidle').catch(() => undefined);
      await shot('1_landing');
      await p.evaluate(() => (document.querySelector('.gb-landing').scrollTop = innerHeight * 0.85));
      await shot('2_landing_down');
      await p.tap('[data-try-anyway]');
    }
    await waitFor(p, () => window.__gull?.game.state.screen === 'title', null, 360000, 300);
    await drawn(p, 2);
    if (finger) await shot('3_title');
    await p.evaluate(() => { const g = window.__gull.game; g.startOperation('m1'); });
    await waitGate(p, 'ready', 60000);
    await drawn(p, 3);
    await shot('4_ready');
    const tall = WHO[who].viewport.height > WHO[who].viewport.width;
    if (!tall) {
      await p.evaluate((mode) => {
        const g = window.__gull.game;
        g.begin(mode);
        g.frozen = true;
        for (let i = 0; i < 90; i++) g.step(1 / 60);
        g.publishHud(g.mission);
      }, finger ? 'touch' : who === 'trackpad' ? 'trackpad' : 'keys');
      await waitGate(p, 'flying');
      await drawn(p, 2);
      if (finger) await shot('5_first_lesson');
      if (who === 'trackpad') {
        await p.evaluate(() => { const g = window.__gull.game; const m = g.mission; m.gull.takeOff(); for (let i = 0; i < 60; i++) g.step(1 / 60); g.publishHud(m); });
        await drawn(p, 2);
        await shot('5_steer');
      } else {
        // Over the cove with the sentry below: the plates of an ordinary minute.
        await p.evaluate((desk) => {
          const g = window.__gull.game;
          const m = g.mission;
          m.skipTutorial();
          const at = m.perches.find((x) => x.id === 'gutter');
          m.gull.spawn({ e: at.pos.e, n: at.pos.n, h: at.pos.h + 0.3 }, Math.atan2(m.sentry.pos.e - at.pos.e, m.sentry.pos.n - at.pos.n), -0.3);
          m.gull.perch = at;
          for (let i = 0; i < 60 * 14; i++) g.step(1 / 60);
          if (desk) { g.slowPicture.frame = () => true; }
          g.publishHud(m);
        }, who === 'desk');
        await drawn(p, 4);
        if (finger) {
          const cdp = await c.newCDPSession(p);
          const h = WHO[who].viewport.height;
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 130, y: h - 130, id: 1 }] });
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 165, y: h - 145, id: 1 }] });
        }
        await shot(who === 'desk' ? '5_smooth_offer' : '6_glass');
      }
    }
    await c.close();
  }
  await b.close();
})();
