// End-to-end: accessibility, part 4 of 4: File 6 and the end of the campaign, checked with axe-core, in one page load.
//
//  i. No serious or critical violation on File 6's briefing (full dossier open) and on the results, with the epilogue.
//  And File 6's end in order: the intercept is the Adjutant's last memorandum, then the results: the
//  epilogue, Mother's debrief in her own initials, the credits over the river; they file it and offer no next
//  file; the title screen then says the campaign is complete.
//
// File 6 is built once; the operation is ended for the test (the missions suite flies it).
//
//   node tests/e2e/a11ylast.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitScreen, waitFor, clickNow, drawn, scanner, sheet, sheetIs } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });
  const scan = scanner(page, check);
  const shown = (sel) => waitFor(page, (s) => !!document.querySelector(s), sel, 15000);
  await drawn(page, 2);

  // File 6's briefing, with its full dossier open.
  await page.evaluate(() => window.__gull.game.showBriefing('m6'));
  check('File 6: its briefing comes up', await waitScreen(page, 'briefing', 15000));
  check('File 6: the briefing is The Last Ferry, at 22.05', /The Last Ferry/.test(await page.textContent('body')) && /22\.05 HRS/.test(await page.textContent('body')));
  await clickNow(page, 'Read full dossier');
  await shown('.gb-brief-full');
  await scan('File 6 briefing, full dossier');

  // File 6's end (finished for the test; the missions suite flies it): the intercept, then the results with the
  // epilogue at their head and the credits at their foot; and the title screen says the campaign is complete.
  await clickNow(page, 'Begin operation');
  await waitGate(page, 'ready');
  await clickNow(page, 'Keyboard only');
  await waitGate(page, 'flying');
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    const m = g.mission;
    m.warrantAt = 1;
    m.givenAt = 2;
    m.keyAt = 3;
    m.chainAt = 4;
    m.atCastle = true;
    m.ringAt = m.elapsed;
    m.completeObjective('fasting');
    m.completeMission(0.2);
    for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  check('File 6: the end of the file comes up', await waitScreen(page, 'results', 15000));
  const order6 = [];
  for (const [kind, next] of [
    ['intercept', 'On to the results'],
    ['review', null],
  ]) {
    const ok = await sheetIs(page, kind);
    order6.push(ok ? (await sheet(page)).kind : `not ${kind}`);
    if (kind === 'intercept') check('File 6: the intercept is the Adjutant’s last memorandum', /The Gull Question/.test(await page.textContent('.gb-overlay')));
    if (kind === 'review') check('File 6: Mother signs in her own initials', /D\.M\.Y\./.test(await page.textContent('.gb-overlay')));
    if (kind === 'review') {
      check('File 6: the epilogue, and the credits over the river', (await page.locator('[data-epilogue-line]').count()) >= 4 && /Credits and licences/.test(await page.textContent('.gb-overlay')));
      // (landfall, D667) The story before the reckoning: the epilogue stands above the debrief, and that above the figures.
      check('File 6: the epilogue comes before the debrief and the figures', await page.evaluate(() => {
        const [e, d, f] = ['[data-epilogue-line]', '[data-debrief]', '[data-figures]'].map((q) => document.querySelector(q));
        return !!e && !!d && !!f && !!(e.compareDocumentPosition(d) & 4) && !!(d.compareDocumentPosition(f) & 4);
      }));
      await scan('File 6 results, with the epilogue');
    }
    if (next) await clickNow(page, next);
  }
  check('File 6: the intercept, then the results, and no more', order6.join(' > ') === 'intercept > review', order6.join(' > '));
  const rv = await sheet(page);
  check('File 6: the review files it', rv.outcome === 'complete' && rv.done.includes('m6'), `${rv.done}`);
  check('File 6: the last file offers no next file', !rv.buttons.some((b) => /Proceed/.test(b)), rv.buttons.join(' | '));
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = false;
    g.toTitle();
  });
  check('the title screen says the campaign is complete', await shown('[data-campaign-complete]'));

  // (review 11, C-8) The last carbon: the one sheet that gathers the whole, opened from that line. It lists the work,
  // says a file is still to be found, passes the scan, and closes back to the title with the focus on its button.
  await clickNow(page, 'The last carbon');
  check('the last carbon opens from the title', await shown('[data-last-carbon]'));
  const carbon = await page.evaluate(() => {
    const el = document.querySelector('[data-last-carbon]');
    return {
      files: [...el.querySelectorAll('[data-carbon="work"] [data-file]')].map((d) => d.getAttribute('data-file')),
      people: el.querySelectorAll('[data-carbon="persons"] dt').length,
      drawer: [...el.querySelectorAll('[data-carbon="drawer"] li')].map((li) => li.textContent),
      focus: document.activeElement?.textContent ?? '',
    };
  });
  check('the last carbon lists File 6 among the work done', carbon.files.includes('m6') && carbon.files.length >= 6, carbon.files.join(' '));
  check('the last carbon names the people the last file leaves', carbon.people >= 6, `${carbon.people}`);
  check('the last carbon says a file was never issued, and where it is kept', carbon.drawer.some((l) => /never issued/.test(l) && /castle/.test(l)), carbon.drawer.join(' | ').slice(0, 300));
  check('the last carbon puts the focus on its way out', /Put it back/.test(carbon.focus), carbon.focus);
  await scan('the last carbon');
  await clickNow(page, 'Put it back in the drawer');
  check('closing the last carbon is the title again', await shown('[data-campaign-complete]'));
  check('and the focus is back on the button that opened it', await waitFor(page, () => /The last carbon/.test(document.activeElement?.textContent ?? ''), null, 15000));

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
