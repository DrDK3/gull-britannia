// The front door as each kind of visitor meets it: node tools/review11/visitor.cjs <url> <outdir> <visitor>…
// tools/shoot.cjs opens a desk's window only; this one emulates the device (viewport, pixel ratio, touch, pointer) and
// goes in as a visitor would: the first screen, the landing page if that is what they are shown, its two ways of
// carrying the link (the clipboard is read back; the mail link is read and never opened), "Try anyway", the title, File
// 1's briefing, its Ready card, and what a finger can do in flight. Pictures <outdir>/v_<visitor>_<nn>_<what>.png are at
// the device's own size in CSS pixels. Times are of a software renderer: only the ones before "Try anyway" say anything
// of a real telephone. The preset is the one the game chooses here (Smooth, for a software renderer).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [url, out, ...names] = process.argv.slice(2);
if (!url || !out || !names.length) {
  console.error('usage: node tools/review11/visitor.cjs <url> <outdir> <visitor>…');
  process.exit(2);
}
const touch = { hasTouch: true, isMobile: true };
const VISITORS = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, ...touch },
  phoneside: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, ...touch },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, ...touch },
  tabletside: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, ...touch },
  // A keyboard case with a trackpad: the browser then reports a fine pointer beside the finger. Chromium's emulation
  // has no such device, so the page's two media queries are answered here; everything else is the tablet's.
  tabletcase: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, ...touch, fine: true },
  laptop: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
  // The same laptop with the browser's own bars and the task bar taken off its screen.
  laptopbars: { viewport: { width: 1366, height: 641 }, deviceScaleFactor: 1 },
  desk: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
  narrow: { viewport: { width: 500, height: 900 }, deviceScaleFactor: 1 },
};

/** In the page: what of a screen is too small to read, too small for a thumb, or off the glass. */
function audit() {
  const W = innerWidth, H = innerHeight;
  const seen = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0.05; };
  const say = (e) => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 46);
  const small = {}, thumbs = [], off = [];
  for (const e of document.querySelectorAll('body *')) {
    if (!seen(e)) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const px = parseFloat(getComputedStyle(e).fontSize);
    if (own && px < 16) (small[px.toFixed(1)] ||= []).push(say(e));
    if (e.matches('button, a, input, select')) {
      const r = e.getBoundingClientRect();
      if (r.width < 44 || r.height < 44) thumbs.push(`${say(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      if (r.right > W + 1 || r.left < -1) off.push('side: ' + say(e));
      else if (r.bottom > H + 1 || r.top < -1) off.push('fold: ' + say(e));
    }
  }
  return { page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight], window: [W, H], small, thumbs, off };
}
/** What came over the wire so far, by kind (transferSize; a preview server compresses nothing: see wire.cjs). */
const wire = () => {
  const r = performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation'));
  return { n: r.length, bytes: r.reduce((a, x) => a + (x.encodedBodySize || 0), 0), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null, names: r.map((x) => [new URL(x.name).pathname, x.encodedBodySize]) };
};

(async () => {
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--headless=new'], executablePath: exe });
  fs.mkdirSync(out, { recursive: true });
  for (const name of names) {
    const { fine, ...ctx } = VISITORS[name];
    const context = await browser.newContext(ctx);
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin }).catch(() => undefined);
    if (fine) await context.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/any-pointer: fine/.test(q) ? { ...mm('all'), matches: true, media: q, addEventListener() {}, removeEventListener() {} } : mm(q)); });
    const page = await context.newPage();
    const t0 = Date.now();
    const at = () => ((Date.now() - t0) / 1000).toFixed(1);
    const log = (k, x) => console.log(JSON.stringify({ visitor: name, t: +at(), k, x }));
    let n = 0;
    const shot = async (what) => { await page.screenshot({ path: path.join(out, `v_${name}_${String(++n).padStart(2, '0')}_${what}.png`), scale: 'css', timeout: 300000 }); log('shot', what); };
    page.on('pageerror', (e) => log('pageerror', e.message));
    const tap = async (sel) => { const l = page.locator(sel).first(); if (ctx.hasTouch) await l.tap({ timeout: 60000 }); else await l.click({ timeout: 60000 }); log('tap', sel); };
    const state = () => page.evaluate(() => { const g = window.__gull?.game; const m = g?.mission; return g ? { screen: g.state.screen, gate: g.state.gate, mode: g.state.inputMode, refused: g.state.captureRefused, preset: g.state.graphics?.preset, t: m?.elapsed, gull: m && [m.gull.pos.e, m.gull.pos.n, m.gull.pos.h, m.gull.mode, m.gull.yaw, m.gull.pitch].map((v) => +v.toFixed(2)), payload: m?.gull.payload, prompt: g.messages.view.prompt?.text, shown: document.querySelector('[data-hud="prompt"]')?.innerText } : 'no game'; });
    await page.goto(url);
    log('first', await page.evaluate(() => ({ door: document.querySelector('[data-landing]') ? 'landing' : 'game', coarse: matchMedia('(pointer: coarse)').matches, fine: matchMedia('(any-pointer: fine)').matches, touch: navigator.maxTouchPoints, paint: performance.getEntriesByType('paint').map((p) => [p.name, Math.round(p.startTime)]), title: document.title })));
    await page.waitForTimeout(600);
    if (await page.locator('[data-landing]').count()) {
      await page.waitForFunction(() => document.querySelector('.gb-landing-hero img')?.complete);
      await shot('landing');
      log('audit', await page.evaluate(audit));
      log('text', await page.evaluate(() => document.body.innerText));
      log('wire', await page.evaluate(wire));
      const H = ctx.viewport.height;
      const tall = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = H - 60, i = 2; y < tall - 60 && i < 6; y += H - 60, i++) { await page.evaluate((v) => (document.scrollingElement.scrollTop = v, document.querySelector('.gb-landing')?.scrollTo?.(0, v)), y); await page.waitForTimeout(400); await shot(`landing_down${i}`); }
      await tap('text=Copy the link');
      await page.waitForTimeout(400);
      log('copied', await page.evaluate(async () => [await navigator.clipboard.readText().catch((e) => String(e)), document.querySelector('.gb-landing-status')?.textContent]));
      log('mail', await page.getAttribute('a.gb-landing-button', 'href'));
      if (process.env.DOOR_ONLY) { await context.close(); continue; }
      await tap('[data-try-anyway]');
    }
    const t1 = Date.now();
    await page.waitForTimeout(1500);
    await shot('loading');
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 600000, polling: 250 });
    log('title', { afterSeconds: (Date.now() - t1) / 1000 });
    await page.waitForTimeout(4000);
    await shot('title');
    log('audit', await page.evaluate(audit));
    log('wire', await page.evaluate(wire));
    await tap('button:has-text("File 1")');
    await page.waitForTimeout(2500);
    await shot('briefing');
    log('audit', await page.evaluate(audit));
    await tap('text=Begin operation');
    await page.waitForFunction(() => window.__gull.game.state.gate === 'ready' && window.__gull.game.state.screen === 'playing', null, { timeout: 300000 });
    await page.waitForTimeout(6000);
    await shot('ready');
    log('audit', await page.evaluate(audit));
    await tap('.gb-go');
    await page.waitForTimeout(4000);
    log('after Click to fly', await state());
    await shot('click_to_fly');
    if ((await state()).gate === 'ready') { await tap('text=Trackpad'); await page.waitForTimeout(5000); }
    log('flying', await state());
    log('wire at the first frames', await page.evaluate(wire));
    log('audit', await page.evaluate(audit));
    await shot('flying');
    if (ctx.hasTouch) {
      // A finger on the picture: a tap in the middle, one at the right edge, then ten seconds of nothing.
      const { width: w, height: h } = ctx.viewport;
      for (const [what, x, y] of [['tap middle', 0.5, 0.6], ['tap right', 0.9, 0.55], ['tap top', 0.5, 0.3]]) {
        await page.touchscreen.tap(w * x, h * y);
        await page.waitForTimeout(5000);
        log(what, await state());
      }
      await shot('after_taps');
      log('any button in flight', await page.evaluate(() => [...document.querySelectorAll('button, a')].map((b) => b.innerText.trim()).filter(Boolean)));
    }
    // A minute of the mission's own clock from here, for the heap (stepped by hand: a software renderer draws too slowly).
    await page.evaluate(() => { const g = window.__gull.game; g.frozen = true; for (let i = 0; i < 3600; i++) g.step(1 / 60); g.frozen = false; });
    await page.waitForTimeout(8000);
    log('a minute in', { ...(await page.evaluate(wire)), names: undefined, state: await state() });
    await context.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
