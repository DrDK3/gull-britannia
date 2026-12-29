// End-to-end: the field book (badges, O-114).
//
//  a. The title's "Field book" is reached with Tab alone and opened with Enter: a dialog with the focus in it, the
//     operative on its first page; its pages turn by keyboard, all seven of them, every species of the registry on one,
//     and the page of badges; the body takes the focus and scrolls by key and by wheel; no serious or critical axe
//     violation; Escape closes it and the focus goes back to the button.
//  b. In free flight a creature set before the gull is entered and its plate shown, at 1280×720 and at 960×540, with the
//     HUD as full as it may be beside it: every box wholly on the screen, no two meeting, on a solid plate, its text no
//     smaller than the rest; a rare one comes with its badge; it is said for a screen reader and kept in the browser. With
//     a jets' warning up there is no plate.
//  c. Paused by keyboard, the notebook's Field book page holds it, and its pages turn there too.
//  d. File 1 closed (through the game's hooks): the review says what was entered, with the badge; its button opens the
//     book by keyboard, and Escape comes back to the review.
//
// It builds free flight and one file, the picture drawn coarse: a few minutes.
//
//   node tests/e2e/book.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitFor, waitScreen, clickNow, drawn, scanner, sheetIs } = require('./lib.cjs');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

/** Set a creature of this species before the gull, held where it is, in a clear line; and look at it for `s` seconds. */
function sight([species, s]) {
  const g = window.__gull.game;
  const m = g.mission;
  const gull = m.gull;
  const c = m.wildlife.wild[0];
  const was = { species: c.species, size: c.size, seen: c.seen, state: c.state, pos: { ...c.pos } };
  const line = m.world.lineOfSight;
  m.world.lineOfSight = () => true;
  Object.assign(c, { species, size: 0.9, seen: true, state: 'standing' });
  for (let i = 0; i < s * 60; i++) {
    c.pos = { e: gull.pos.e + Math.sin(gull.yaw) * 12, n: gull.pos.n + Math.cos(gull.yaw) * 12, h: gull.pos.h + Math.tan(gull.pitch) * 12 };
    m.elapsed += 1 / 60;
    g.fieldWatch.step(1 / 60);
  }
  m.world.lineOfSight = line;
  Object.assign(c, was);
  return Object.keys(g.fieldWatch.book.seen);
}

/** Every HUD box on the screen, as the layout suite measures them. */
function measure() {
  const boxes = [];
  for (const el of document.querySelectorAll('[data-hud], [data-label]')) {
    const r = el.getBoundingClientRect();
    if (getComputedStyle(el).visibility === 'hidden' || !r.width || !r.height) continue;
    let smallest = Infinity;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.textContent.trim()) smallest = Math.min(smallest, parseFloat(getComputedStyle(n.parentElement).fontSize));
    boxes.push({ name: el.dataset.hud ?? `label:${el.dataset.label}`, x: r.left, y: r.top, w: r.width, h: r.height, smallest, bg: getComputedStyle(el).backgroundColor });
  }
  return { boxes, width: innerWidth, height: innerHeight };
}

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 960, height: 540 });
  await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));
  const scan = scanner(page, check, 'e.');
  const focusIs = (sel) => page.evaluate((s) => !!document.activeElement?.matches(s), sel);
  async function tabTo(sel, n = 40) {
    for (let i = 0; i < n; i++) {
      if (await focusIs(sel)) return true;
      await page.keyboard.press('Tab');
    }
    return focusIs(sel);
  }
  const BOOK = '[role="dialog"][aria-label="The field book"]';
  const book = () =>
    page.evaluate((sel) => {
      const d = document.querySelector(sel);
      const b = document.querySelector('.gb-book');
      return { open: !!d, focusIn: !!d && d.contains(document.activeElement), leaf: b?.dataset.bookPage, entered: b ? +b.dataset.entered : -1, species: [...(b?.querySelectorAll('[data-species]') ?? [])].map((x) => `${x.dataset.species}:${x.dataset.seen}`), badges: [...(b?.querySelectorAll('[data-badge]') ?? [])].map((x) => `${x.dataset.badge}:${x.dataset.held}`) };
    }, BOOK);
  const open = () => waitFor(page, (s) => !!document.querySelector(s), BOOK, 20000);
  const shut = () => waitFor(page, (s) => !document.querySelector(s), BOOK, 20000);

  // a. From the title, by keyboard alone.
  await drawn(page, 1);
  // (landfall, O-130) A stranger's title has no field book yet; with File 1 done it has.
  check('a. before File 1 is done the title does not offer it', !(await page.$('[data-book]')));
  await page.evaluate(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: ['m1'] } }); });
  await waitFor(page, () => !!document.querySelector('[data-book]'), null, 20000);
  const cut = await page.evaluate(() => [...document.querySelectorAll('.gb-menu-more button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
  check('a. the title’s buttons hold their words at 960×540', cut.length === 0, cut.join(' | '));
  check('a. the title offers the field book', await tabTo('[data-book]'));
  await page.keyboard.press('Enter');
  await open();
  let b = await book();
  check('a. Enter opens it, the focus in it, the operative on its first page and nobody else', b.open && b.focusIn && b.leaf === 'gulls' && b.entered === 1 && b.species[0] === 'herring-gull:yes', JSON.stringify(b));
  await scan('the field book, its first page');
  const all = new Set();
  const leaves = [];
  let badges = 0;
  for (let i = 0; i < 7; i++) {
    b = await book();
    leaves.push(b.leaf);
    for (const s of b.species) all.add(s);
    if (b.leaf === 'badges') {
      badges = b.badges.length;
      // Its axe scan is made in the pause sheet (c), with some badges held and some not.
    }
    await tabTo('[data-page-on]', 8);
    await page.keyboard.press('Enter');
    await waitFor(page, (was) => document.querySelector('.gb-book')?.dataset.bookPage !== was, b.leaf, 10000);
  }
  b = await book();
  check('a. its pages turn by keyboard and come round again', new Set(leaves).size === 7 && b.leaf === leaves[0], leaves.join(' '));
  check('a. every species is on a page, and the rare ones and the lists have badges to earn', all.size >= 50 && badges >= 20, `${all.size} species, ${badges} badges`);
  // The body scrolls by key and by wheel (a trackpad's two fingers are a wheel).
  await page.evaluate(() => document.querySelector('[data-page-on]').click());
  await waitFor(page, () => document.querySelector('.gb-book')?.dataset.bookPage === 'town', null, 10000);
  await tabTo('.gb-sheet-body', 8);
  const top = () => page.evaluate(() => document.querySelector('.gb-sheet-body')?.scrollTop ?? -1);
  await page.keyboard.press('PageDown');
  const byKey = await waitFor(page, () => document.querySelector('.gb-sheet-body').scrollTop > 40, null, 45000); // (a scroll is drawn frame by frame: on CI it once took over ten seconds)
  const t0 = await top();
  await page.mouse.move(480, 200);
  // (Back up: the key may have gone to the page's end.)
  await page.mouse.wheel(0, -240);
  const byWheel = await waitFor(page, (t) => document.querySelector('.gb-sheet-body').scrollTop < t - 40, t0, 45000);
  check('a. the page scrolls by key and by wheel', byKey && byWheel, `${t0} then ${await top()}`);
  await page.evaluate(() => document.querySelector('[data-page-on]').click());
  await waitFor(page, () => document.querySelector('.gb-book')?.dataset.bookPage === 'river', null, 10000);
  check('a. a page turned is read from its top', (await top()) === 0);
  await page.keyboard.press('Escape');
  await shut();
  check('a. Escape closes it, and the focus is back on its button', await focusIs('[data-book]'));
  await page.evaluate(() => { const g = window.__gull.game; g.publish({ saved: { ...g.state.saved, done: [] } }); });

  // b. Free flight: the plate in play, beside as much else as may be up with it.
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.updateSettings({ fullHud: true });
    g.startOperation('free', 'calm');
  });
  await waitGate(page, 'ready', 120000);
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying');
  const plateUp = (id) => waitFor(page, (id) => !!document.querySelector(`[data-hud="sighting"][data-found~="${id}"]`), id, 120000);
  for (const [w, hgt, common, rare] of [[1280, 720, 'grey-heron', 'kingfisher'], [960, 540, 'cormorant', 'greater-horseshoe-bat']]) {
    const at = `${w}×${hgt}`;
    await page.setViewportSize({ width: w, height: hgt });
    for (const [id, isRare] of [[common, false], [rare, true]]) {
      await page.evaluate(() => {
        const g = window.__gull.game;
        g.frozen = true;
        g.sightingGap = 0;
        g.sightingQueue = [];
        g.publish({ sighting: undefined });
      });
      const seen = await page.evaluate(sight, [id, 2]);
      await page.evaluate(() => {
        const g = window.__gull.game;
        const m = g.mission;
        m.toast('Perched: Custom House gutter', 'info');
        m.say('Mother', 'Private Borovsky. Creature of habit: post, tea, river, fort, and round again. Note when his back is turned. Note also: he loves his tea. Do.');
        g.step(1 / 60);
      });
      const up = await plateUp(id);
      const m = await page.evaluate(measure);
      const said = await page.evaluate(() => document.querySelector('[data-sighting-said]')?.textContent ?? '');
      const text = await page.evaluate(() => {
        const el = document.querySelector('[data-hud="sighting"]');
        return { t: el?.textContent ?? '', badge: !!el?.querySelector('[data-badge-art="held"]') };
      });
      const p = m.boxes.find((x) => x.name === 'sighting');
      check(`b. ${at}: ${id} is entered, and its plate says so`, seen.includes(id) && up && /Entered: /.test(text.t) && (isRare ? /Rare find/ : /First sighting/).test(text.t) && text.badge === isRare, JSON.stringify(text));
      check(`b. ${at}: and it is said for a screen reader`, /Entered: /.test(said) && /badge/.test(said) === isRare, said);
      const off = m.boxes.filter((x) => x.x < -0.5 || x.y < -0.5 || x.x + x.w > m.width + 0.5 || x.y + x.h > m.height + 0.5);
      const meet = [];
      m.boxes.forEach((x, i) => m.boxes.slice(i + 1).forEach((y) => x.x < y.x + y.w - 0.5 && y.x < x.x + x.w - 0.5 && x.y < y.y + y.h - 0.5 && y.y < x.y + x.h - 0.5 && meet.push(`${x.name} × ${y.name}`)));
      check(`b. ${at}: every box is on the screen, and no two meet`, !!p && off.length === 0 && meet.length === 0, `${m.boxes.map((x) => x.name).join(' ')} | off: ${off.map((x) => x.name).join(' ')} | meet: ${meet.join('; ')}`);
      check(`b. ${at}: on a solid plate, its text 14 px or more`, !!p && /rgb\(|rgba\(.*, (0\.[89]\d*|1)\)/.test(p.bg) && p.smallest >= 13.99, p && `${p.bg} ${p.smallest}`);
      // How long it stays, on its own clock: put up afresh and stepped by hand, all between two frames. The clock on the
      // wall says nothing here (a frame counts for a quarter of a second at most, and may take four).
      const stay = await page.evaluate(() => {
        const g = window.__gull.game;
        const f = g.state.sighting?.[0];
        if (!f) return -1;
        g.publish({ sighting: undefined });
        g.sightingGap = 0;
        g.sightingQueue = [{ f, at: g.mission.elapsed }];
        g.stepSightings(0.05);
        if (!g.state.sighting) return -2;
        let n = 0;
        while (g.state.sighting && n < 400) {
          g.stepSightings(0.05);
          n++;
        }
        g.sightingQueue = [];
        return n * 0.05;
      });
      const gone = await waitFor(page, () => !document.querySelector('[data-hud="sighting"]'), null, 20000);
      check(`b. ${at}: it stays four seconds and goes`, Math.abs(stay - 4) <= 0.11 && !!gone, `${stay.toFixed(2)} s`);
      await page.evaluate(() => (window.__gull.game.frozen = false));
    }
  }
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('gull-britannia.fieldbook.v1') ?? '{}').seen ?? {});
  check('b. they are kept in the browser, with the file and the place', kept.kingfisher?.first === 'free' && (kept.kingfisher?.at ?? '').length > 3 && !!kept['grey-heron'], JSON.stringify(kept.kingfisher));
  // Under the jets' warning, nothing.
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    g.jetsCueWas = g.mission.jets.cue;
    g.mission.jets.cue = () => ({ text: 'Jets', s: 9 });
    g.sightingGap = 0;
  });
  await page.evaluate(sight, ['otter', 2]);
  const f0 = await page.evaluate(() => window.__gull.game.sightingQueue.length);
  await drawn(page, 6);
  const under = await page.evaluate(() => ({ up: !!document.querySelector('[data-hud="sighting"]'), q: window.__gull.game.sightingQueue.length }));
  check('b. under the jets’ warning the plate waits', !under.up && under.q >= 1, `${f0} ${JSON.stringify(under)}`);
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.mission.jets.cue = g.jetsCueWas;
    g.frozen = false;
    g.updateSettings({ fullHud: false });
  });

  // c. Paused by keyboard: the notebook's page.
  await page.keyboard.press('Escape');
  check('c. Escape pauses', await waitGate(page, 'paused', 10000));
  const toTab = await tabTo('#gb-tab-book', 30);
  await page.keyboard.press('Enter');
  await waitFor(page, () => !!document.querySelector('.gb-tabpanel .gb-book'), null, 15000);
  b = await book();
  check('c. the pause sheet’s Field book page holds what was entered', toTab && b.entered >= 5, JSON.stringify(b));
  await tabTo('.gb-tabpanel [data-page-back]', 12);
  await page.keyboard.press('Enter');
  await waitFor(page, () => document.querySelector('.gb-book')?.dataset.bookPage === 'badges', null, 10000);
  b = await book();
  check('c. its pages turn there too: the badges, the kingfisher’s held', b.badges.includes('kingfisher:yes') && b.badges.some((x) => x.endsWith(':no')), b.badges.join(' '));
  await scan('the field book, in the pause sheet');
  await page.evaluate(() => {
    window.__gull.game.setPauseTab('orders');
    window.__gull.game.toTitle();
  });

  // d. File 1, closed: the review's line, and the book from it.
  await page.evaluate(() => window.__gull.game.startOperation('m1'));
  await waitGate(page, 'ready', 120000);
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying');
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    g.mission.skipTutorial();
    g.mission.elapsed += 30;
  });
  await page.evaluate(sight, ['fox', 2]);
  await page.evaluate(sight, ['mute-swan', 2]);
  await page.evaluate(() => {
    const g = window.__gull.game;
    const m = g.mission;
    m.delivered = true;
    m.lunchDone = true;
    for (let i = 0; i < 900 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  await waitScreen(page, 'results', 30000);
  await sheetIs(page, 'intercept');
  await clickNow(page, 'On to the results');
  await sheetIs(page, 'review');
  const said = await page.evaluate(() => ({ t: document.querySelector('[data-run-book]')?.textContent ?? '', art: document.querySelectorAll('[data-run-book] [data-badge-art="held"]').length }));
  check('d. the review says what the file entered, with the badge', /Field book: .*Fox/.test(said.t) && /Mute Swan/.test(said.t) && /Badge earned: Fox/.test(said.t) && said.art >= 1, JSON.stringify(said));
  await page.evaluate(() => document.querySelector('[data-open-book]')?.focus());
  await page.keyboard.press('Enter');
  await open();
  b = await book();
  check('d. its button opens the book', b.open && b.focusIn && b.entered >= 7, JSON.stringify(b));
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
