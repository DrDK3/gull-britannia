// End-to-end: accessibility, part 3 of 5: the end of File 1, lost and then won, checked with axe-core, in one page load.
//
//  h. No serious or critical violation on the intercept and the results, lost and won, and on Form 7G with File 1
//     on file.
//  And the end of a file in order: a finished File 1 shows the intercept and the results, one at a time,
//  with "Try again" on each; a Compromised run is not filed; Form 7G then lists a citation, from the review and from
//  the title menu.
//
// File 1 is built once; the operation is ended for the test (its own flying is the missions suite's business).
//
//   node tests/e2e/a11yends.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitScreen, waitFor, clickNow, drawn, scanner, sheet, sheetIs } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });
  const scan = scanner(page, check);
  await drawn(page, 2);
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.startOperation('m1');
    g.begin('keys');
  });
  await waitGate(page, 'flying');

  // Lost, then, after "Try again", won. Each page in turn: intercept, results.
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    g.mission.compromise(0.2);
    for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  check('lost: the end of the file comes up', await waitScreen(page, 'results', 15000));
  check('lost: first the intercept', await sheetIs(page, 'intercept'));
  let rv = await sheet(page);
  check('lost: the intercept offers another go first, with the focus on it', rv.buttons[0] === 'Try again' && rv.focus === 'Try again', `${rv.buttons.join(' / ')}; focus ${rv.focus}`);
  await scan('intercept, compromised');
  await clickNow(page, 'On to the results');
  check('lost: then the results', await sheetIs(page, 'review'));
  check('lost: Mother’s debrief is on them', await page.evaluate(() => (document.querySelector('[data-debrief] .gb-debrief')?.textContent ?? '').length > 20));
  rv = await sheet(page);
  check('lost: the results say Compromised, and offers another go first', /compromised/i.test(rv.stamp) && rv.buttons[0] === 'Try again', `${rv.stamp}: ${rv.buttons.join(' / ')}`);
  rv = await sheet(page);
  check('compromised: the review says so, and offers another go first', rv.outcome === 'compromised' && rv.stamp === 'Compromised' && rv.buttons[0] === 'Try again' && rv.focus === 'Try again', `${rv.stamp}: ${rv.buttons.join(' / ')}`);
  check('compromised: it is not filed as done, is not a best run, and opens no further file', rv.done.length === 0 && rv.best.length === 0 && !rv.buttons.some((b) => /File 2/.test(b)) && !/m1/.test(rv.stored ?? ''), `done ${JSON.stringify(rv.done)}, stored ${rv.stored}`);
  const filedLost = await page.evaluate(() => localStorage.getItem('gull-britannia.personnel.v1') ?? '');
  check('compromised: nothing entered on Form 7G', rv.entries.length === 0 && !filedLost.includes('m1.'), filedLost);
  await scan('review, compromised');
  await clickNow(page, 'Try again');
  await waitGate(page, 'flying');
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    const m = g.mission;
    m.skipTutorial();
    // (beats, Y-18) Every order done: the last words' plate is up, on its own, before the sheet.
    for (const o of m.objectives) if (!o.optional) m.completeObjective(o.id);
    for (let i = 0; i < 30; i++) g.step(1 / 60);
  });
  const debrief = await waitFor(page, () => {
    const el = document.querySelector('[data-hud="debrief"]');
    return !!el && el.getAttribute('role') === 'status' && /Stand easy/.test(el.textContent ?? '') && getComputedStyle(el).visibility === 'visible';
  }, null, 15000);
  check('won: with every order done, the last words’ plate says to stand easy, as a status', debrief);
  await scan('the last words’ plate');
  await page.evaluate(() => {
    const g = window.__gull.game;
    const m = g.mission;
    m.delivered = true;
    m.lunchDone = true;
    for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  check('won: the end of the file comes up', await waitScreen(page, 'results', 15000));
  const order = [];
  for (const [kind, next] of [
    ['intercept', 'On to the results'],
    ['review', null],
  ]) {
    const ok = await sheetIs(page, kind);
    const s = await sheet(page);
    order.push(ok ? s.kind : `not ${kind}`);
    if (next) {
      check(`won: the ${kind} has Try again one action away`, s.buttons.includes('Try again'), s.buttons.join(' / '));
      await scan(kind);
      await clickNow(page, next);
    }
  }
  check('won: the intercept, then the results, and no more', order.join(' > ') === 'intercept > review', order.join(' > '));
  rv = await sheet(page);
  check('complete: the review names the approach, files the operation and offers File 2', rv.outcome === 'complete' && /Approach: Ghost/.test(rv.approach) && rv.done.includes('m1') && /Proceed to File 2/.test(rv.buttons[0] ?? ''), `${rv.approach} | ${rv.buttons.join(' / ')}`);
  check('complete: the review enters a citation on Form 7G', rv.entries.includes('m1.ghost'), rv.entries.join(', '));
  await scan('review');
  // (landfall, D666) The first time File 1 is done, the results say what the title has now.
  check('won: the results say what is added to the folder', await page.evaluate(() => /orders of the day, Form 7G, Form 27G, the medal case and the field book/.test(document.querySelector('[data-added-papers]')?.textContent ?? '')));
  await clickNow(page, 'Form 7G');
  check('Form 7G from the review', await sheetIs(page, 'form'));
  rv = await sheet(page);
  const page1 = await page.evaluate(() => !!document.querySelector('[data-file="m1"]'));
  check('Form 7G lists the citation, on File 1’s page', rv.entries.includes('m1.ghost') && page1, rv.entries.join(', '));
  await scan('Form 7G, File 1 on file');
  await clickNow(page, 'Close the file');
  check('back to the review', await sheetIs(page, 'review'));
  await clickNow(page, 'Title screen');
  await waitScreen(page, 'title');
  await clickNow(page, 'Form 7G');
  const kept = (await sheetIs(page, 'form')) && (await sheet(page)).entries.includes('m1.ghost');
  check('Form 7G from the title menu keeps the citation', kept);

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
