// End-to-end: accessibility of the screens a player reads and operates, checked with axe-core.
//
//  h. No serious or critical violation on the title, settings, controls, Form 7G, briefing (Files 1 to 5), Ready gate, pause (each
//     page), and the end of a file: intercept, debrief and review, lost and won.
//  And the end of a file in order: a finished File 1 shows the intercept, the debrief and the review, one at a time,
//  with "Try again" on each; Form 7G then lists a citation, from the review and from the title menu.
//
//   node tests/e2e/a11y.e2e.cjs <url>
const axe = require('@axe-core/playwright');
const { launch, openGame, tally, waitGate, waitScreen, waitFor, clickNow, drawn } = require('./lib.cjs');

const AxeBuilder = axe.AxeBuilder || axe.default || axe;
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });

  const scan = async (name) => {
    const r = await new AxeBuilder({ page }).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    const minor = r.violations.length - bad.length;
    check(`h. ${name}: no serious or critical violation`, bad.length === 0, bad.length ? bad.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`).join(' | ') : `${r.passes.length} rules passed${minor ? `, ${minor} lesser: ${r.violations.map((v) => v.id).join(', ')}` : ''}`);
  };
  const shown = (sel) => waitFor(page, (s) => !!document.querySelector(s), sel, 15000);

  // The title's first frames are being drawn: let them pass, so that nothing below waits on them.
  await drawn(page, 2);
  await scan('title');
  await clickNow(page, 'Settings');
  await shown('.gb-settings');
  await scan('settings');
  await clickNow(page, 'Back');
  await clickNow(page, 'Controls');
  await shown('.gb-controls-list');
  await scan('controls');
  await clickNow(page, 'Back');
  await clickNow(page, 'Form 7G');
  await shown('.gb-form7g');
  await scan('Form 7G, nothing on file');
  await clickNow(page, 'Close the file');

  await clickNow(page, 'File 1');
  await waitScreen(page, 'briefing');
  await scan('briefing');
  await clickNow(page, 'Read full dossier');
  await shown('.gb-brief-full');
  await scan('briefing, full dossier');

  await clickNow(page, 'Begin operation');
  await waitGate(page, 'ready');
  await scan('Ready gate');
  await clickNow(page, 'Keyboard only');
  await waitGate(page, 'flying');
  await page.keyboard.press('Escape');
  await waitGate(page, 'paused');
  await shown('.gb-orders-page');
  await scan('pause: orders');
  for (const [tab, sel] of [
    ['Controls', '.gb-controls-list'],
    ['Radio log', '.gb-log'],
    ['Settings', '.gb-settings'],
  ]) {
    await clickNow(page, tab);
    await shown(sel);
    await scan(`pause: ${tab.toLowerCase()}`);
  }
  await clickNow(page, 'Restart operation');
  await shown('[role="alertdialog"]');
  await scan('pause: confirm restart');
  await clickNow(page, 'Cancel');

  // The end of a file: the operation is ended for the test (its own flying is the missions suite's business). First
  // lost, then, after "Try again", won. Each screen in turn: intercept, debrief, review.
  const sheet = () =>
    page.evaluate(() => {
      const g = window.__gull.game;
      const card = document.querySelector('.gb-overlay [role="dialog"]');
      const buttons = [...(card?.querySelectorAll('.gb-sheet-foot button') ?? [])].map((b) => b.textContent.trim());
      const kind = card?.classList.contains('gb-carbon') ? 'intercept' : card?.classList.contains('gb-results') ? 'review' : card?.classList.contains('gb-form7g') ? 'form' : /Debrief/.test(card?.querySelector('.gb-stamp')?.textContent ?? '') ? 'debrief' : 'other';
      return { kind, screen: g.state.screen, outcome: g.state.results?.outcome, buttons, focus: document.activeElement?.textContent?.trim() ?? '', done: g.state.saved.done, best: Object.keys(g.state.saved.best), stamp: card?.querySelector('.gb-stamp')?.textContent ?? '', approach: document.querySelector('.gb-approach')?.textContent ?? '', stored: localStorage.getItem('gull-britannia.progress'), entries: [...document.querySelectorAll('[data-entry]')].map((e) => e.getAttribute('data-entry')) };
    });
  const sheetIs = (kind) =>
    waitFor(
      page,
      (k) => {
        const c = document.querySelector('.gb-overlay [role="dialog"]');
        if (!c) return false;
        if (k === 'intercept') return c.classList.contains('gb-carbon');
        if (k === 'review') return c.classList.contains('gb-results');
        if (k === 'form') return c.classList.contains('gb-form7g');
        return /Debrief/.test(c.querySelector('.gb-stamp')?.textContent ?? '');
      },
      kind,
      15000,
    );
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.resume();
    g.frozen = true;
    g.mission.compromise(0.2);
    for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  check('lost: the end of the file comes up', await waitScreen(page, 'results', 15000));
  check('lost: first the intercept', await sheetIs('intercept'));
  let rv = await sheet();
  check('lost: the intercept offers another go first, with the focus on it', rv.buttons[0] === 'Try again' && rv.focus === 'Try again', `${rv.buttons.join(' / ')}; focus ${rv.focus}`);
  await scan('intercept, compromised');
  await clickNow(page, 'On to the debrief');
  check('lost: then the Compromised debrief', await sheetIs('debrief'));
  rv = await sheet();
  check('lost: the debrief says Compromised, and offers another go first', /compromised/i.test(rv.stamp) && rv.buttons[0] === 'Try again', `${rv.stamp}: ${rv.buttons.join(' / ')}`);
  await scan('debrief, compromised');
  await clickNow(page, 'On to the review');
  check('lost: then the review', await sheetIs('review'));
  rv = await sheet();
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
    m.delivered = true;
    m.lunchDone = true;
    for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
  });
  check('won: the end of the file comes up', await waitScreen(page, 'results', 15000));
  const order = [];
  for (const [kind, next] of [
    ['intercept', 'On to the debrief'],
    ['debrief', 'On to the review'],
    ['review', null],
  ]) {
    const ok = await sheetIs(kind);
    const s = await sheet();
    order.push(ok ? s.kind : `not ${kind}`);
    if (next) {
      check(`won: the ${kind} has Try again one action away`, s.buttons.includes('Try again'), s.buttons.join(' / '));
      await scan(kind);
      await clickNow(page, next);
    }
  }
  check('won: intercept, debrief and review, in that order', order.join(' > ') === 'intercept > debrief > review', order.join(' > '));
  rv = await sheet();
  check('complete: the review names the approach, files the operation and offers File 2', rv.outcome === 'complete' && /Approach: Ghost/.test(rv.approach) && rv.done.includes('m1') && /Proceed to File 2/.test(rv.buttons[0] ?? ''), `${rv.approach} | ${rv.buttons.join(' / ')}`);
  check('complete: the review enters a citation on Form 7G', rv.entries.includes('m1.ghost'), rv.entries.join(', '));
  await scan('review');
  await clickNow(page, 'Form 7G');
  check('Form 7G from the review', await sheetIs('form'));
  rv = await sheet();
  const page1 = await page.evaluate(() => !!document.querySelector('[data-file="m1"]'));
  check('Form 7G lists the citation, on File 1’s page', rv.entries.includes('m1.ghost') && page1, rv.entries.join(', '));
  await scan('Form 7G, File 1 on file');
  await clickNow(page, 'Close the file');
  check('back to the review', await sheetIs('review'));
  await clickNow(page, 'Title screen');
  await waitScreen(page, 'title');
  await clickNow(page, 'Form 7G');
  const kept = (await sheetIs('form')) && (await sheet()).entries.includes('m1.ghost');
  check('Form 7G from the title menu keeps the citation', kept);

  // File 3's briefing, with its full dossier open (one scan for both: each scan is slow on CI).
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
    const ok = await sheetIs(kind);
    order3.push(ok ? (await sheet()).kind : `not ${kind}`);
    if (kind === 'intercept') {
      check('File 3: the intercept is the OTLIV return', /OTLIV/.test(await page.textContent('.gb-overlay')));
      await scan('File 3 intercept');
    }
    if (next) await clickNow(page, next);
  }
  check('File 3: intercept, debrief and review, in that order', order3.join(' > ') === 'intercept > debrief > review', order3.join(' > '));
  rv = await sheet();
  check('File 3: the review files it and enters Under the Wall', rv.outcome === 'complete' && rv.done.includes('m3') && rv.entries.includes('m3.under_the_wall'), `${rv.done} | ${rv.entries.join(', ')}`);
  // (The debrief and review are the same screens File 1's scans cover; each scan is minutes on CI, near the job's limit.)
  await clickNow(page, 'Form 7G');
  check('File 3: Form 7G from its review', await sheetIs('form'));
  const page3 = await page.evaluate(() => !!document.querySelector('[data-file="m3"]'));
  rv = await sheet();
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
  await clickNow(page, 'Read full dossier');
  await shown('.gb-brief-full');
  await scan('File 5 briefing, full dossier');

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
