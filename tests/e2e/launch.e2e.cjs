// End-to-end: the front door and the way out.
//
//  l1. On a phone (390×844, touch), the landing page comes up and nothing under geo/ is fetched until "Try anyway";
//      it passes axe; "Copy the link" puts the game's address on the clipboard; "Try anyway" then loads the town.
//
//   node tests/e2e/launch.e2e.cjs <url>
const { launch, tally, waitFor, scanner } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();

  // ------------------------------------------------------------------ l1. a phone
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const requests = [];
    page.on('request', (r) => requests.push(r.url()));
    const geo = () => requests.filter((u) => /\/geo\//.test(new URL(u).pathname));
    await page.goto(url);
    const shown = await waitFor(page, () => !!document.querySelector('[data-landing]'), null, 20000);
    check('l1. phone: the landing page comes up', shown);
    // Let the page settle: the three pictures load, and anything else it might ask for.
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => ({
      game: !!window.__gull,
      pics: [...document.querySelectorAll('.gb-landing-pics img')].map((i) => i.complete && i.naturalWidth > 0),
      h1: document.querySelector('h1')?.textContent,
      buttons: [...document.querySelectorAll('button, a.gb-landing-button')].map((b) => b.textContent.trim()),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      small: [...document.querySelectorAll('.gb-landing p, .gb-landing figcaption, .gb-landing button, .gb-landing a')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).length,
    }));
    check('l1. phone: nothing under geo/ is fetched before "Try anyway"', geo().length === 0 && !info.game, geo().slice(0, 3).join(', ') || `${requests.length} requests, none for the town`);
    check('l1. phone: the title, three pictures (loaded), copy, mail and Try anyway', info.h1 === 'Gull Britannia' && info.pics.length === 3 && info.pics.every(Boolean) && ['Copy the link', 'Email it to yourself', 'Try anyway'].every((b) => info.buttons.includes(b)), JSON.stringify(info));
    check('l1. phone: no sideways scrolling, and no text under 16 px', !info.overflowX && info.small === 0, `overflow ${info.overflowX}, small ${info.small}`);
    await scanner(page, check, 'l1.')('phone landing page');
    await page.click('text=Copy the link');
    const clip = await waitFor(page, () => /Copied/.test(document.querySelector('.gb-landing-status')?.textContent ?? '') && navigator.clipboard.readText(), null, 5000);
    check('l1. phone: "Copy the link" puts the address on the clipboard', /^https:\/\/.+gull-britannia\/$/.test(clip || ''), String(clip));
    const mail = await page.getAttribute('a.gb-landing-button', 'href');
    check('l1. phone: "Email it to yourself" is a mailto with the address', /^mailto:\?subject=.+&body=.+gull-britannia/.test(mail ?? ''), mail);
    await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/landing_390x844.png` : '/dev/null' }).catch(() => undefined);
    check('l1. phone: still nothing under geo/ after copying', geo().length === 0);
    await page.click('[data-try-anyway]');
    const loading = await waitFor(page, () => !!window.__gull, null, 20000);
    const fetched = await waitFor(page, () => performance.getEntriesByType('resource').some((r) => /\/geo\//.test(r.name)), null, 60000);
    check('l1. phone: "Try anyway" starts the game, and only then the town is fetched', loading && fetched && geo().length > 0, `${geo().length} geo requests`);
    check('l1. phone: no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
    await context.close();
  }

  await browser.close();
  process.exit(finish());
})();
