// End-to-end: accessibility, part 3 of 4: Files 3, 4 and 5, checked with axe-core, in one page load.
//
//  h. No serious or critical violation on File 3's briefing (full dossier open), its intercept and Form 7G with its
//     page, and on the briefings of Files 4 and 5 (full dossier open).
//  And File 3's end in order: the intercept is the OTLIV return, then the debrief and the review, which files it and
//  enters its citations on Form 7G.
//
// File 3 is built once; the operation is ended for the test (the missions suite flies it). File 6 is in
// a11ylast.e2e.cjs: with both files built in one page load this suite took up to 14 minutes on CI.
//
//   node tests/e2e/a11yfiles.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitScreen, waitFor, clickNow, drawn, scanner, sheet, sheetIs } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });
  const scan = scanner(page, check);
  const shown = (sel) => waitFor(page, (s) => !!document.querySelector(s), sel, 15000);
  await drawn(page, 2);

  // File 3's briefing, with its full dossier open (one scan for both).
  await page.evaluate(() => window.__gull.game.showBriefing('m3'));
  check('File 3: its briefing comes up', await waitScreen(page, 'briefing', 15000));
  check('File 3: the briefing is Low Tide, at low water', /Low Tide/.test(await page.textContent('body')) && /LOW WATER/.test(await page.textContent('body')));
  await clickNow(page, 'Read full dossier');
  await shown('.gb-brief-full');
  await scan('File 3 briefing, full dossier');

  // File 3's end: the tin home (the operation is finished for the test; the missions suite flies it), then the
  // intercept, the debrief and the review in order, and Form 7G with a page for File 3.
  await clickNow(page, 'Begin operation');
  await waitGate(page, 'ready');
  await clickNow(page, 'Keyboard only');
  await waitGate(page, 'flying');
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    const m = g.mission;
    m.skipTutorial();
    m.delivered = true;
    m.homeEarly = true;
    m.completeMission(0.2);
    for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  check('File 3: the end of the file comes up', await waitScreen(page, 'results', 15000));
  const order3 = [];
  for (const [kind, next] of [
    ['intercept', 'On to the debrief'],
    ['debrief', 'On to the review'],
    ['review', null],
  ]) {
    const ok = await sheetIs(page, kind);
    order3.push(ok ? (await sheet(page)).kind : `not ${kind}`);
    if (kind === 'intercept') {
      check('File 3: the intercept is the OTLIV return', /OTLIV/.test(await page.textContent('.gb-overlay')));
      await scan('File 3 intercept');
    }
    if (next) await clickNow(page, next);
  }
  check('File 3: intercept, debrief and review, in that order', order3.join(' > ') === 'intercept > debrief > review', order3.join(' > '));
  let rv = await sheet(page);
  check('File 3: the review files it and enters Under the Wall', rv.outcome === 'complete' && rv.done.includes('m3') && rv.entries.includes('m3.under_the_wall'), `${rv.done} | ${rv.entries.join(', ')}`);
  // (The debrief and review are the same screens File 1's scans cover, in a11yends.)
  await clickNow(page, 'Form 7G');
  check('File 3: Form 7G from its review', await sheetIs(page, 'form'));
  const page3 = await page.evaluate(() => !!document.querySelector('[data-file="m3"]'));
  rv = await sheet(page);
  check('File 3: Form 7G has a File 3 page with its citations', page3 && rv.entries.includes('m3.under_the_wall') && rv.entries.includes('m3.not_on_the_list'), rv.entries.join(', '));
  await scan('Form 7G, File 3 on file');

  // File 4's briefing, with its full dossier open.
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = false;
    g.toTitle();
    g.showBriefing('m4');
  });
  check('File 4: its briefing comes up', await waitScreen(page, 'briefing', 15000));
  check('File 4: the briefing is Das Boot, Das Gull, at Sandquay', /Das Boot, Das Gull/.test(await page.textContent('body')) && /SANDQUAY/.test(await page.textContent('body')));
  await clickNow(page, 'Read full dossier');
  await shown('.gb-brief-full');
  await scan('File 4 briefing, full dossier');

  // File 5's briefing, with its full dossier open.
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.toTitle();
    g.showBriefing('m5');
  });
  check('File 5: its briefing comes up', await waitScreen(page, 'briefing', 15000));
  check('File 5: the briefing is The Dachshund Exchange, at the Higher Ferry', /The Dachshund Exchange/.test(await page.textContent('body')) && /HIGHER FERRY/.test(await page.textContent('body')));
  // The dossier stays open from File 4's briefing: open it only if it is shut.
  if (!(await page.$('.gb-brief-full'))) await clickNow(page, 'Read full dossier');
  await shown('.gb-brief-full');
  await scan('File 5 briefing, full dossier');

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
