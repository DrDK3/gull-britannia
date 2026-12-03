// End-to-end: accessibility, part 4 of 4: File 6 and the end of the campaign, checked with axe-core, in one page load.
//
//  i. No serious or critical violation on File 6's briefing (full dossier open) and on the epilogue.
//  And File 6's end in order: the intercept is the Adjutant's last memorandum, the debrief is signed in Mother's own
//  initials, then the epilogue with the credits over the river and the review, which files it and offers no next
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

  // File 6's end (finished for the test; the missions suite flies it): intercept, debrief, the epilogue with the
  // credits over the river, the review; and the title screen says the campaign is complete.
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
    ['intercept', 'On to the debrief'],
    ['debrief', 'Afterwards'],
    ['epilogue', 'On to the review'],
    ['review', null],
  ]) {
    const ok = await sheetIs(page, kind);
    order6.push(ok ? (await sheet(page)).kind : `not ${kind}`);
    if (kind === 'intercept') check('File 6: the intercept is the Adjutant’s last memorandum', /The Gull Question/.test(await page.textContent('.gb-overlay')));
    if (kind === 'debrief') check('File 6: Mother signs in her own initials', /D\.M\.Y\./.test(await page.textContent('.gb-overlay')));
    if (kind === 'epilogue') {
      check('File 6: the epilogue, and the credits over the river', (await page.locator('[data-epilogue-line]').count()) >= 4 && /Credits and licences/.test(await page.textContent('.gb-overlay')));
      await scan('File 6 epilogue');
    }
    if (next) await clickNow(page, next);
  }
  check('File 6: intercept, debrief, afterwards and review, in that order', order6.join(' > ') === 'intercept > debrief > epilogue > review', order6.join(' > '));
  const rv = await sheet(page);
  check('File 6: the review files it', rv.outcome === 'complete' && rv.done.includes('m6'), `${rv.done}`);
  check('File 6: the last file offers no next file', !rv.buttons.some((b) => /Proceed/.test(b)), rv.buttons.join(' | '));
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = false;
    g.toTitle();
  });
  check('the title screen says the campaign is complete', await shown('[data-campaign-complete]'));

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
