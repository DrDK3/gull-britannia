// End-to-end: honours and awards (medals, O-64).
//
//  a. The title's "Medal case" is reached with Tab alone and opened with Enter: the case is a dialog with the focus in
//     it, every medal listed (held, open or "Classified"), with its count; no serious or critical axe violation;
//     Escape closes it and the focus goes back to the button.
//  b. In free flight, something earned (a townsperson's food, as the town counts it) is shown as an award on its plate
//     for at least four seconds, said for a screen reader, and kept in the case and in the browser.
//  c. Paused by keyboard, the notebook's Medals page is reached with Tab and Enter, and holds the case with the award
//     in it; no serious or critical violation.
//  d. File 1 closed (through the game's hooks): the review has "Honours and awards" with the Bayard's Cove Medal
//     marked new; its button opens the case by keyboard, and Escape comes back to the review.
//
// It builds one file (File 1) and free flight, at 960×540, the picture drawn coarse: a few minutes.
//
//   node tests/e2e/medals.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitFor, waitScreen, clickNow, drawn, scanner, sheetIs } = require('./lib.cjs');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 960, height: 540 });
  await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));
  const scan = scanner(page, check, 'e.');
  const focusIs = (sel) => page.evaluate((s) => !!document.activeElement?.matches(s), sel);
  /** Tab (at most n times) until the focus is on `sel`. */
  async function tabTo(sel, n = 40) {
    for (let i = 0; i < n; i++) {
      if (await focusIs(sel)) return true;
      await page.keyboard.press('Tab');
    }
    return focusIs(sel);
  }
  const caseOpen = () =>
    page.evaluate(() => {
      const d = document.querySelector('[role="dialog"][aria-label="The medal case"]');
      const body = d?.querySelector('.gb-medal-case');
      return {
        open: !!d,
        focusIn: !!d && d.contains(document.activeElement),
        items: body?.querySelectorAll('[data-medal]').length ?? 0,
        held: body ? +body.getAttribute('data-medal-count') : -1,
        classified: [...(body?.querySelectorAll('.gb-medal-secret') ?? [])].length,
      };
    });

  // a. From the title, by keyboard alone.
  await drawn(page, 1);
  // (landfall, O-130) A stranger's title has no medal case yet; with File 1 done it has.
  check('a. before File 1 is done the title does not offer it', !(await page.$('[data-medals]')));
  await page.evaluate(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: ['m1'] } }); });
  await waitFor(page, () => !!document.querySelector('[data-medals]'), null, 20000);
  check('a. the title offers the medal case', await tabTo('[data-medals]'));
  await page.keyboard.press('Enter');
  await waitFor(page, () => !!document.querySelector('[role="dialog"][aria-label="The medal case"]'), null, 20000);
  let c = await caseOpen();
  check('a. Enter opens the case, with the focus in it, every medal listed, some classified', c.open && c.focusIn && c.items >= 24 && c.classified >= 3, JSON.stringify(c));
  await scan('the medal case, from the title');
  await page.keyboard.press('Escape');
  await waitFor(page, () => !document.querySelector('[aria-label="The medal case"]'), null, 20000);
  check('a. Escape closes it, and the focus is back on its button', await focusIs('[data-medals]'));
  await page.evaluate(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: [] } }); });

  // b. Free flight: an award in play.
  await page.evaluate(() => window.__gull.game.startOperation('free', 'calm'));
  await waitGate(page, 'ready', 120000);
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying');
  await page.evaluate(() => {
    window.__gull.game.mission.people.stats.fed = 1;
  });
  const shown = await waitFor(page, () => !!document.querySelector('.gb-medal-toast[data-medal="crumb"]'), null, 90000);
  const t0 = Date.now();
  const said = await page.evaluate(() => document.querySelector('[data-medal-said]')?.textContent ?? '');
  const plate = await page.evaluate(() => {
    const el = document.querySelector('.gb-medal-toast');
    if (!el) return {};
    const s = getComputedStyle(el);
    return { text: el.textContent, bg: s.backgroundColor, fs: parseFloat(getComputedStyle(el.querySelector('b')).fontSize) };
  });
  check('b. the award is shown in free flight, on its plate, with its name', shown && /Awarded/.test(plate.text ?? '') && /Charitable Crumb/.test(plate.text ?? '') && /rgba?\(29, 28, 25/.test(plate.bg ?? ''), JSON.stringify(plate));
  check('b. and said for a screen reader', /Awarded: The Charitable Crumb/.test(said), said);
  await waitFor(page, () => !document.querySelector('.gb-medal-toast'), null, 60000);
  const held = Date.now() - t0;
  check('b. it stays at least four seconds', held >= 3900, `${held} ms`);
  const kept = await page.evaluate(() => ({ state: window.__gull.game.state.medals.held.crumb, stored: JSON.parse(localStorage.getItem('gull-britannia.medals.v1') ?? '{}').held?.crumb }));
  check('b. it is in the case, and kept in the browser', kept.state?.first === 'free' && kept.stored?.cls === 1, JSON.stringify(kept));

  // c. Paused by keyboard: the notebook's Medals page.
  await page.keyboard.press('Escape');
  check('c. Escape pauses', await waitGate(page, 'paused', 10000));
  const toTab = await tabTo('#gb-tab-medals', 30);
  await page.keyboard.press('Enter');
  await waitFor(page, () => !!document.querySelector('.gb-tabpanel .gb-medal-case'), null, 15000);
  c = await page.evaluate(() => ({ crumb: document.querySelector('.gb-tabpanel [data-medal="crumb"]')?.getAttribute('data-held'), items: document.querySelectorAll('.gb-tabpanel [data-medal]').length }));
  check('c. the pause sheet’s Medals page holds the case, the award in it', toTab && c.crumb === '1' && c.items >= 24, JSON.stringify(c));
  await scan('the medal case, in the pause sheet');
  await page.evaluate(() => window.__gull.game.setPauseTab('orders'));
  await page.evaluate(() => window.__gull.game.toTitle());

  // d. File 1, closed: the review's honours, and the case from it.
  await page.evaluate(() => window.__gull.game.startOperation('m1'));
  await waitGate(page, 'ready', 120000);
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying');
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    const m = g.mission;
    m.skipTutorial();
    m.delivered = true;
    m.lunchDone = true;
    for (let i = 0; i < 900 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  await waitScreen(page, 'results', 30000);
  await sheetIs(page, 'intercept');
  await clickNow(page, 'On to the results');
  await sheetIs(page, 'review');
  const h = await page.evaluate(() => [...document.querySelectorAll('[data-new] [data-honours] [data-medal]')].map((e) => `${e.getAttribute('data-medal')}:${e.getAttribute('data-fresh')}`));
  check('d. the results have what is new on file, the file’s medal marked new', h.includes('file.m1:true'), h.join(' '));
  await page.evaluate(() => document.querySelector('[data-open-medals]')?.focus());
  await page.keyboard.press('Enter');
  await waitFor(page, () => !!document.querySelector('[role="dialog"][aria-label="The medal case"]'), null, 20000);
  c = await caseOpen();
  check('d. its button opens the case, the medal held', c.open && c.focusIn && c.held >= 2, JSON.stringify(c));
  await page.keyboard.press('Escape');
  check('d. Escape comes back to the review', await sheetIs(page, 'review'));
  await page.evaluate(() => (window.__gull.game.frozen = false));

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
