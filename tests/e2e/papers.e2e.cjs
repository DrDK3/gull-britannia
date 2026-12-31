// End-to-end: fewer papers (O-130). What the title offers, by what the player has done, and that no saved record is lost.
//
//  a. Four saves as an earlier build left them (nothing; File 1 not done, but a station fixed, a creature entered and a
//     medal held; File 1 done; the campaign done): the title's buttons and their order, at 960×540.
//  b. With each, a visit to the title and then the two pages of a finished File 1 leave every record as it was, or only
//     added to.
//  c. The results page by the keyboard alone: Tab reaches every button of it, and each line of "New on file" opens its
//     paper and Escape comes back.
//  d. By thumb at 667×375: every button of the first visit's title and of both pages is on the glass, large enough, with
//     nothing over it.
//
// SHOTS=<dir> keeps pictures there.
//
//   node tests/e2e/papers.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitScreen, waitFor, clickNow, drawn, reload, sheetIs } = require('./lib.cjs');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

const K = 'gull-britannia.';
const SPECIES = { 'herring-gull': { first: 'self', n: 0 }, 'mute-swan': { first: 'free', n: 3, at: 'Bayard’s Cove' } };
const ALL = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
// A best so good that no run here beats it: what is kept is then what was there.
const best = (ids) => Object.fromEntries(ids.map((id) => [id, { total: 99999, grade: 'A+' }]));
const REST = ['Controls', 'Settings', 'Credits'];
const FULL = ['Free flight', 'Form 7G', 'Form 27G', 'Medal case', 'Field book', ...REST];
const SAVES = [
  { name: 'a first visit', records: {}, more: ['Free flight', ...REST], survey: false, orders: false, added: 'orders form7g survey medals book' },
  {
    name: 'File 1 not done, a station fixed, a creature entered, a medal held',
    records: {
      'survey.v1': { fixed: ['pontoon'], memos: [] },
      'fieldbook.v1': { version: 1, seen: SPECIES, sets: {} },
      'medals.v1': { version: 1, held: { crumb: { cls: 1, first: 'free' } } },
      'settings.v2': { invertY: true },
    },
    more: FULL,
    survey: true,
    orders: false,
    added: 'orders',
  },
  {
    name: 'File 1 done',
    records: {
      progress: { done: ['m1'], best: best(['m1']) },
      'personnel.v1': { version: 1, files: { m1: { awards: ['m1.ghost'], filed: 2 } } },
      'medals.v1': { version: 1, held: { 'file.m1': { cls: 1, first: 'm1' } } },
      'fieldbook.v1': { version: 1, seen: SPECIES, sets: {} },
    },
    more: FULL,
    survey: true,
    orders: true,
    added: '',
  },
  {
    name: 'the campaign done',
    records: {
      progress: { done: ALL, best: best(ALL), found: ['m8'], second: { m1: { total: 99999, grade: 'A+' } } },
      'personnel.v1': { version: 1, files: Object.fromEntries(ALL.map((id) => [id, { awards: [], filed: 1 }])) },
      'medals.v1': { version: 1, held: { campaign: { cls: 1, first: 'm6' }, 'file.m1': { cls: 1, first: 'm1' } } },
      'survey.v1': { fixed: ['pontoon', 'station', 'butterwalk', 'duke'], memos: [] },
      'fieldbook.v1': { version: 1, seen: SPECIES, sets: {} },
      'orders.v1': null, // (as the game wrote it at the last save: kept on from there)
    },
    // handoff: (qualify) and, File 2 being done, the exercise.
    more: [FULL[0], 'Exercise: Low Flying (Vessels)', ...FULL.slice(1)],
    survey: true,
    orders: true,
    added: '',
  },
];

/** Is `now` what `was` was, or that with something added? Counts may rise; nothing named may go or change. */
function kept(was, now, at = '') {
  if (was === null || typeof was !== 'object') {
    if (typeof was === 'number' && typeof now === 'number') return now >= was ? [] : [`${at}: ${was} is ${now}`];
    return was === now ? [] : [`${at}: ${JSON.stringify(was)} is ${JSON.stringify(now)}`];
  }
  if (now === null || typeof now !== 'object') return [`${at}: gone`];
  if (Array.isArray(was)) return was.filter((x) => !now.some((y) => JSON.stringify(x) === JSON.stringify(y))).map((x) => `${at}: lost ${JSON.stringify(x)}`);
  return Object.keys(was).flatMap((k) => (k in now ? kept(was[k], now[k], `${at}.${k}`) : [`${at}.${k}: gone`]));
}

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 960, height: 540 });
  const shot = async (name) => {
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.jpg`, type: 'jpeg', quality: 82, timeout: 240000 });
  };
  const stored = () => page.evaluate((k) => Object.fromEntries(Object.keys(localStorage).filter((x) => x.startsWith(k)).map((x) => [x.slice(k.length), localStorage.getItem(x)])), K);
  const lost = (was, now) => Object.entries(was).flatMap(([k, v]) => (now[k] === undefined ? [`${k}: gone`] : now[k] === v ? [] : kept(JSON.parse(v), JSON.parse(now[k]), k)));
  const title = () =>
    page.evaluate(() => ({
      more: [...document.querySelectorAll('.gb-menu-more > button')].map((b) => (b.querySelector('b')?.textContent ?? b.firstChild.textContent).trim()),
      files: [...document.querySelectorAll('.gb-menu-files > button')].map((b) => b.querySelector('b').textContent.trim().slice(0, 6)),
      free: document.querySelector('.gb-menu-more > button').textContent,
      orders: !!document.querySelector('.gb-orders-paper'),
    }));
  /** Every button of the card (or of `sel`) as a thumb finds it: scrolled into view, its size, and what is on top at its middle. */
  const thumbs = (sel) =>
    page.evaluate((q) => {
      const out = [];
      const all = [...document.querySelectorAll(q)].filter((b) => !b.disabled && b.offsetParent);
      for (const b of all) {
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        // (The sound's switch in the card's corner is smaller than the rest: 24 px is the least a target may be, WCAG 2.5.8.)
        if (r.height < (b.classList.contains('gb-mute') ? 24 : 36) || r.left < 0 || r.right > innerWidth + 0.5 || r.top < 0 || r.bottom > innerHeight + 0.5 || !(top === b || b.contains(top))) out.push(`${b.textContent.trim().slice(0, 24)} ${Math.round(r.width)}×${Math.round(r.height)} at ${Math.round(r.top)}, under ${top?.className || top?.tagName}`);
      }
      return { n: all.length, out };
    }, sel);

  for (const [i, s] of SAVES.entries()) {
    if (i > 0) {
      await page.evaluate(
        ([k, r]) => {
          for (const x of Object.keys(localStorage)) if (x.startsWith(k) && r[x.slice(k.length)] !== null) localStorage.removeItem(x);
          for (const [x, v] of Object.entries(r)) if (v !== null) localStorage.setItem(k + x, JSON.stringify(v));
        },
        [K, s.records],
      );
    }
    const was = await stored();
    if (i > 0) {
      await reload(page);
      await page.waitForFunction(() => window.__gull?.game.state.screen === 'title', null, { timeout: 360000, polling: 200 });
    }
    await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));
    await waitFor(page, () => !!document.querySelector('.gb-menu-more > button'), null, 20000);
    const t = await title();
    check(`a. ${s.name}: the papers offered, in their places`, t.more.join() === s.more.join(), t.more.join(' / '));
    check(`a. ${s.name}: the six files, and the orders of the day ${s.orders ? 'beside them' : 'not yet'}`, t.files.slice(0, 6).join() === 'File 1,File 2,File 3,File 4,File 5,File 6' && t.orders === s.orders, `${t.files} ${t.orders}`);
    check(`a. ${s.name}: Free flight ${s.survey ? 'offers' : 'does not speak of'} a survey`, /survey/.test(t.free) === s.survey, t.free);
    const atTitle = await stored();
    check(`b. ${s.name}: the title takes nothing from any record`, lost(was, atTitle).length === 0, lost(was, atTitle).join('; ') || Object.keys(was).join(' '));
    if (i < 2) await shot(`title-${i}`);
    if (i === 0) {
      await page.setViewportSize({ width: 667, height: 375 });
      await drawn(page, 1);
      const g = await thumbs('.gb-menu button');
      check('d. a first visit at 667×375: every button of the title is there for a thumb', g.out.length === 0 && g.n >= 5, `${g.n}: ${g.out.join('; ')}`);
      await page.setViewportSize({ width: 960, height: 540 });
    }

    // File 1, finished for the test (the missions suite flies it).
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
      for (let k = 0; k < 900 && g.state.screen !== 'results'; k++) g.step(1 / 60);
    });
    await waitScreen(page, 'results', 30000);
    check(`b. ${s.name}: first the intercepted report`, await sheetIs(page, 'intercept'));
    if (i === 0) {
      await page.setViewportSize({ width: 667, height: 375 });
      await drawn(page, 1);
      const g = await thumbs('.gb-sheet-foot button');
      check('d. the intercepted report at 667×375: its buttons are there for a thumb', g.out.length === 0 && g.n === 2, `${g.n}: ${g.out.join('; ')}`);
    }
    await clickNow(page, 'On to the results');
    check(`b. ${s.name}: then the results`, await sheetIs(page, 'review'));
    if (i === 0) {
      const g = await thumbs('.gb-sheet button');
      check('d. the results at 667×375: every button is there for a thumb', g.out.length === 0 && g.n >= 6, `${g.n}: ${g.out.join('; ')}`);
      await page.setViewportSize({ width: 960, height: 540 });
      await drawn(page, 1);
      await page.evaluate(() => (document.querySelector('.gb-sheet-body').scrollTop = 0));
      const top = await page.evaluate(() => {
        const body = document.querySelector('.gb-sheet-body').getBoundingClientRect();
        const r = (q) => document.querySelector(q).getBoundingClientRect();
        return { body: Math.round(body.bottom), grade: Math.round(r('.gb-grade').bottom), debrief: Math.round(r('[data-debrief] .gb-debrief').top + 40), primary: Math.round(r('.gb-sheet-foot .gb-primary').bottom), h: innerHeight };
      });
      check('c. the first screenful at 960×540 has the ending, the debrief’s first lines and the way on', top.grade <= top.body && top.debrief <= top.body && top.primary <= top.h, JSON.stringify(top));
      // Tab, all the way round.
      const want = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.gb-sheet button')].filter((b) => !b.disabled && b.offsetParent);
        all.forEach((b, k) => (b.dataset.nth = k));
        return all.length;
      });
      const got = new Set();
      for (let k = 0; k < want + 8; k++) {
        const nth = await page.evaluate(() => document.activeElement?.dataset?.nth);
        if (nth !== undefined) got.add(nth);
        await page.keyboard.press('Tab');
      }
      check('c. Tab reaches every button of the results', got.size === want, `${got.size} of ${want}`);
      for (const [sel, label] of [
        ['[data-open-medals]', 'The medal case'],
        ['[data-open-form]', 'Form 7G: personnel file'],
      ]) {
        await page.evaluate((q) => document.querySelector(q)?.focus(), sel);
        await page.keyboard.press('Enter');
        const up = await waitFor(page, (l) => !!document.querySelector(`[role="dialog"][aria-label="${l}"]`), label, 20000);
        await page.keyboard.press('Escape');
        check(`c. its line on the results opens "${label}", and Escape comes back`, up && (await sheetIs(page, 'review')));
      }
    }
    const added = await page.evaluate(() => document.querySelector('[data-added-papers]')?.dataset.addedPapers ?? '');
    check(`a. ${s.name}: the results say what is added to the folder${s.added ? '' : ': nothing'}`, added === s.added, added);
    const after = await stored();
    check(`b. ${s.name}: the two pages take nothing from any record`, lost(was, after).length === 0 && lost(atTitle, after).length === 0, [...lost(was, after), ...lost(atTitle, after)].join('; ') || Object.keys(after).join(' '));
    await page.evaluate(() => {
      window.__gull.game.frozen = false;
      window.__gull.game.toTitle();
    });
    await waitScreen(page, 'title');
    await waitFor(page, () => !!document.querySelector('[data-book]'), null, 20000);
    const then = await title();
    // handoff: (qualify) (and the exercise still, where File 2 was done)
    const full = s.more.length > FULL.length ? s.more : FULL;
    check(`a. ${s.name}: with File 1 done every paper is on the title`, then.more.join() === full.join() && then.orders, then.more.join(' / '));
  }

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
