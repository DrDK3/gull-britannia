// End-to-end: the front door and the way out.
//
//  l1. On a phone (390×844, touch), the landing page comes up and nothing under geo/ is fetched until "Try anyway";
//      it passes axe; "Copy the link" puts the game's address on the clipboard; "Try anyway" then loads the town.
//  l2. The review, lost and won, copies a line of text and saves a 1200×630 PNG card with the right words on it;
//      Form 7G saves the whole file; both pass axe with the share row on them.
//  l3. With no GoatCounter code and no feedback address set (the default), nothing leaves the page: every request in
//      l1 and l2 went to the game's own address; no feedback link is shown; the privacy note says nothing is counted.
//  l4. The press page works with script off, at 1280 and 390 wide: eight screenshots and the og image load, every path
//      is relative, no text under 16 px, and it passes axe.
//  l5. In a 960×600 iframe on another site (as itch.io embeds a game): the game loads, storage works, "Click to fly"
//      captures the mouse, and full screen works when the frame allows it.
//
// SHOTS=<dir> keeps the landing page's first screen and the saved cards there.
//
//   node tests/e2e/launch.e2e.cjs <url>
const fs = require('fs');
const { launch, tally, waitFor, waitGate, waitScreen, clickNow, drawn, still, scanner, sheetIs } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();
let saved = 0;
/** Every request any page made, for l3. */
const everything = [];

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
    page.on('request', (r) => {
      requests.push(r.url());
      everything.push(r.url());
    });
    const geo = () => requests.filter((u) => /\/geo\//.test(new URL(u).pathname));
    await page.goto(url);
    const shown = await waitFor(page, () => !!document.querySelector('[data-landing]'), null, 20000);
    check('l1. phone: the landing page comes up', shown);
    // Let the page settle: the three pictures load, and anything else it might ask for.
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => ({
      game: !!window.__gull,
      // The first picture stands under the title (review 1210, S-15); the other two further down.
      pics: [...document.querySelectorAll('.gb-landing-hero img, .gb-landing-pics img')].map((i) => i.complete && i.naturalWidth > 0),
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
    check('l1. phone: "Copy the link" puts the address on the clipboard', /^https:\/\/.*gull-britannia\.pages\.dev\/$/.test(clip || ''), String(clip));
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

  // ------------------------------------------------------------------ l2. sharing a result
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    context.on('request', (r) => everything.push(r.url()));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await waitFor(page, () => ['title', 'error'].includes(window.__gull?.game.state.screen), null, 360000, 250);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin });
    const scan = scanner(page, check, 'l2.');
    await drawn(page, 2);
    /** Save a card with the button, and read what was downloaded: its size, from the PNG's header, and its texts. */
    // The picture is held still meanwhile: on CI a frame of the town holds the page's main thread for seconds, and the
    // card is drawn on that thread.
    const save = (label) => still(page, () => saveNow(label));
    // If no download comes the click is made again (twice at most), and the log says what the page showed.
    const saveNow = async (label) => {
      let dl = null;
      for (let attempt = 1; !dl; attempt++) {
        const coming = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
        await clickNow(page, label);
        dl = await coming;
        if (dl) break;
        const seen = await page
          .evaluate(() => ({ said: document.querySelector('.gb-share-said')?.textContent ?? '', busy: !!document.querySelector('[data-save-card]')?.disabled, last: window.__gull.lastCard?.name ?? '', visible: document.visibilityState, focus: document.hasFocus() }))
          .catch(() => 'the page did not answer');
        console.log(`note: no download ${attempt} after "${label}": ${JSON.stringify(seen)}`);
        if (attempt >= 3) throw new Error(`"${label}" downloaded nothing in three tries`);
      }
      const file = await dl.path();
      const png = fs.readFileSync(file);
      if (process.env.SHOTS) fs.copyFileSync(file, `${process.env.SHOTS}/card_${++saved}_${dl.suggestedFilename()}`);
      const card = await waitFor(page, () => window.__gull.lastCard, null, 10000);
      return { name: dl.suggestedFilename(), png: png.slice(1, 4).toString() === 'PNG', w: png.readUInt32BE(16), h: png.readUInt32BE(20), bytes: png.length, texts: card ? card.texts.join(' | ') : '' };
    };
    const end = async (won) => {
      await page.evaluate((w) => {
        const g = window.__gull.game;
        g.frozen = true;
        const m = g.mission;
        if (w) {
          m.skipTutorial();
          m.delivered = true;
          m.lunchDone = true;
        } else m.compromise(0.2);
        for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
      }, won);
      await waitScreen(page, 'results', 15000);
      await clickNow(page, 'On to the results');
      await sheetIs(page, 'review');
    };

    await page.evaluate(() => {
      const g = window.__gull.game;
      g.startOperation('m1');
      g.begin('keys');
    });
    await waitGate(page, 'flying');
    await end(false);
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await clickNow(page, 'Copy result');
    let clip = await waitFor(page, () => navigator.clipboard.readText(), null, 5000);
    check('l2. compromised: "Copy result" puts a dry line on the clipboard', /^Form G\/17b\. File 1: .+\. Compromised at \d+:\d\d\. The operative was not\. Nothing filed\. https:\/\/\S+$/.test(clip || ''), clip);
    let card = await save('Save card');
    check('l2. compromised: "Save card" downloads a 1200×630 PNG saying NOT FILED', card.png && card.w === 1200 && card.h === 630 && /NOT FILED/.test(card.texts) && /Compromised/.test(card.texts), `${card.name} ${card.w}×${card.h} ${card.bytes} B: ${card.texts.slice(0, 160)}`);
    await clickNow(page, 'Try again');
    await waitGate(page, 'flying');
    await end(true);
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await clickNow(page, 'Copy result');
    clip = await waitFor(page, () => navigator.clipboard.readText(), null, 5000);
    check('l2. complete: "Copy result" gives the file, approach and grade, time, best citation and link', /^Form G\/17b\. File 1: [^.]+\. Ghost, [A-D]\+?, in \d+:\d\d\. Cited: [^.]+\. https:\/\/\S*gull-britannia\.pages\.dev\/$/.test(clip || '') && !/[!\u{1F300}-\u{1FAFF}]/u.test(clip), clip);
    const said = await page.textContent('.gb-share-said');
    check('l2. the copy is confirmed in words', /Copied/.test(said ?? ''), said);
    card = await save('Save card');
    check('l2. complete: "Save card" downloads a 1200×630 PNG with the file, grade, approach, a citation and Mother’s note', card.png && card.w === 1200 && card.h === 630 && card.bytes > 20000 && /File 1/.test(card.texts) && /Approach: Ghost/.test(card.texts) && /CITATION/.test(card.texts) && /gull-britannia\.pages\.dev/.test(card.texts) && card.name === 'gull-britannia-file-1-' + card.name.slice(22), `${card.name} ${card.w}×${card.h} ${card.bytes} B: ${card.texts.slice(0, 200)}`);
    await scan('review with the share row');
    await clickNow(page, 'Form 7G');
    await sheetIs(page, 'form');
    card = await save('Save the whole file');
    check('l2. Form 7G: "Save the whole file" downloads a 1200×630 PNG of the campaign', card.png && card.w === 1200 && card.h === 630 && /Operative SCRUMPY/.test(card.texts) && /File 1: /.test(card.texts) && /File 6: /.test(card.texts), `${card.name} ${card.w}×${card.h}: ${card.texts.slice(0, 200)}`);
    await scan('Form 7G with the share row');
    check('l2. no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));

    // ---------------------------------------------------------------- l3. nothing sent
    await clickNow(page, 'Close the file');
    await clickNow(page, 'Title screen');
    await waitScreen(page, 'title');
    const feedback = await page.evaluate(() => document.querySelectorAll('[data-feedback]').length);
    await clickNow(page, 'Credits, licences and privacy');
    const privacy = await waitFor(page, () => document.querySelector('[data-privacy]')?.getAttribute('data-privacy'), null, 10000);
    check('l3. no feedback link is shown, and the privacy note says nothing is counted', feedback === 0 && privacy === 'none', `feedback links ${feedback}, privacy ${privacy}`);
    // (the lead, O-81) The credits say whose the game is, and the licence that goes out beside the page is in that name.
    const owner = await page.evaluate(async () => {
      const s = document.querySelector('[data-owner]');
      const links = [...(s?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href') ?? '');
      const got = async (re) => {
        const href = links.find((h) => re.test(h));
        if (!href) return { status: 0, text: '' };
        const r = await fetch(href);
        return { status: r.status, text: await r.text() };
      };
      const licence = await got(/LICENSE\.txt$/);
      const notices = await got(/THIRD-PARTY-NOTICES\.txt$/);
      return { name: s?.getAttribute('data-owner'), said: s?.textContent ?? '', links, line: licence.text.split('\n')[2], notices: notices.status, three: /three\.js authors/.test(notices.text) };
    });
    check(
      'l3. the credits name the designer and owner with the address, and the licence beside the page is in that name',
      owner.name === 'David Griffiths' && /designed by David Griffiths, who owns it/.test(owner.said) && /MIT licence/.test(owner.said) && owner.links.includes('mailto:david@k3cubed.com') && owner.line === 'Copyright (c) 2026 David Griffiths <david@k3cubed.com>' && owner.notices === 200 && owner.three,
      JSON.stringify(owner).slice(0, 400),
    );
    await scanner(page, check, 'l3.')('credits and privacy');
    await page.context().close();
  }

  const origin = new URL(url).origin;
  const away = everything.filter((u) => !u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check('l3. with no code set, nothing leaves the page: every request went to the game’s own address', away.length === 0 && everything.length > 20, away.slice(0, 5).join(', ') || `${everything.length} requests, all to ${origin}`);
  check('l3. nothing went to GoatCounter', !everything.some((u) => /goatcounter/i.test(u)));

  // ------------------------------------------------------------------ l4. the press page
  for (const width of [1280, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, javaScriptEnabled: false });
    const page = await context.newPage();
    const bad = [];
    page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    const res = await page.goto(new URL('press/', url).href);
    await page.waitForLoadState('networkidle').catch(() => undefined);
    // Lazy pictures below the fold: scroll them in.
    await page.evaluate(() => document.querySelectorAll('img').forEach((i) => i.setAttribute('loading', 'eager')));
    await page.waitForLoadState('networkidle').catch(() => undefined);
    const info = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector('h1')?.textContent,
      scripts: document.scripts.length,
      shots: [...document.querySelectorAll('.shots img')].map((i) => i.complete && i.naturalWidth > 0),
      og: !!document.querySelector('img.hero')?.naturalWidth,
      absolute: [...document.querySelectorAll('img[src], link[href]:not([rel=canonical])')].map((e) => e.getAttribute('src') ?? e.getAttribute('href')).filter((s) => /^(\/|https?:)/.test(s)),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      small: [...document.querySelectorAll('p, li, dd, dt, td, th, figcaption, a')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).length,
    }));
    check(`l4. press page at ${width}: loads with no script, the pitch, eight screenshots and the og image, all relative`, res?.ok() && info.h1 === 'Gull Britannia' && info.scripts === 0 && info.shots.length === 8 && info.shots.every(Boolean) && info.og && info.absolute.length === 0 && bad.length === 0, JSON.stringify({ ...info, bad }).slice(0, 400));
    check(`l4. press page at ${width}: no sideways scrolling, no text under 16 px`, !info.overflowX && info.small === 0, `overflow ${info.overflowX}, small ${info.small}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/press_${width}.png`, fullPage: true });
    await context.close();
  }
  {
    // axe needs script: the same page with it on.
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(new URL('press/', url).href);
    await scanner(page, check, 'l4.')('press page');
    await context.close();
  }

  // ------------------------------------------------------------------ l5. inside an iframe (as itch.io embeds a game)
  {
    const context = await browser.newContext({ viewport: { width: 1100, height: 760 } });
    // The host is a real page of this server at another origin (localhost against 127.0.0.1, or the reverse) with the
    // frame put into it. (A page fulfilled by the test, or a public origin, cannot frame a local server: Chromium blocks
    // it as local network access.)
    const u = new URL(url);
    const host = `${u.protocol}//${u.hostname === 'localhost' ? '127.0.0.1' : 'localhost'}:${u.port || 80}/press/`;
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(host);
    await page.evaluate((src) => {
      document.body.innerHTML = '';
      const f = document.createElement('iframe');
      f.id = 'g';
      f.width = '960';
      f.height = '600';
      f.allow = 'autoplay; fullscreen *; gamepad';
      f.allowFullscreen = true;
      f.style.border = '0';
      f.src = src;
      document.body.append(f);
    }, url);
    const frame = await (await page.waitForSelector('#g')).contentFrame();
    const ready = await waitFor(frame, () => ['title', 'error'].includes(window.__gull?.game.state.screen) && window.__gull.game.state.screen, null, 360000, 250);
    check('l5. iframe 960×600 on another origin: the game loads to the title (not the phone page)', ready === 'title', String(ready));
    const stored = await frame.evaluate(() => {
      try {
        localStorage.setItem('gull-britannia.iframe-probe', '1');
        return localStorage.getItem('gull-britannia.iframe-probe') === '1';
      } catch {
        return false;
      }
    });
    check('l5. iframe: the browser’s storage works there (progress is kept, per embedding site)', stored);
    await frame.evaluate(() => {
      const g = window.__gull.game;
      g.startOperation('m1');
    });
    await waitFor(frame, () => window.__gull.game.state.gate === 'ready', null, 30000);
    const at = await frame.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /Click/.test(x.textContent));
      const r = b.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.click(at.x, at.y);
    const locked = await waitFor(frame, () => (document.pointerLockElement ? 'locked' : window.__gull.game.state.captureRefused > 0 ? 'refused' : ''), null, 20000);
    const flying = await waitFor(frame, () => window.__gull.game.state.gate === 'flying', null, 10000);
    check('l5. iframe: "Click to fly" captures the mouse and flies', locked === 'locked' && flying, `pointer lock: ${locked || 'no answer'}`);
    await page.keyboard.press('Escape');
    await waitFor(frame, () => window.__gull.game.state.gate === 'paused', null, 10000);
    const full = await frame.evaluate(async () => {
      await window.__gull.game.toggleFullscreen();
      await new Promise((r) => setTimeout(r, 500));
      const on = !!document.fullscreenElement;
      if (on) await document.exitFullscreen().catch(() => undefined);
      return on;
    });
    check('l5. iframe with allowfullscreen: full screen works', full);
    check('l5. iframe: no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
    await context.close();
  }

  await browser.close();
  process.exit(finish());
})();
