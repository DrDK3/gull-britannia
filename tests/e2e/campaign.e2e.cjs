// End-to-end: the campaign, from a fresh profile to the end, in one page load (and one reload).
//
//  a. A fresh profile offers File 1 only.
//  b. Each file in turn, entered from the button the player would press (the title's File 1, then each review's
//     "Proceed to File N"), through its briefing and the Ready gate, and ended for the test through the game's hooks
//     (the missions suite flies them): its intercept, then its results (in File 6 with the epilogue);
//     the review files it, offers the next file first, and Form 7G gains that file's page.
//  c. A Compromised end (each file that can be lost is lost once first) unlocks nothing: every sheet offers "Try again" first, nothing is filed, and
//     "Try again" starts the file over.
//  d. File 6 offers no next file, and the title screen then says the campaign is complete, with every file open.
//  f. The postscript (File 7) is listed once File 6 is done, is offered second on File 6's review, and ends as a file does;
//     its review offers the second postscript (File 9), whose briefing comes up.
//  g. File 7's walk-in: the sheet on which the gull's signal is read comes up when his chips are handed over, the
//     game is paused under it, and it is read by the keyboard alone: the wheel turned and set, each word chosen, and
//     "Go" puts it away and the file goes on. No serious or critical violation on either page of it.
//  e. Progress survives a reload. "Unlock all operations" (Settings, Assists) opens every file on a fresh profile.
//  h. File 8 is found, not issued (which "Unlock all operations" does not do): the Old Battery's passages, entered in
//     free flight, keep it with the progress and offer it; the title lists it under a heading of its own, where it
//     opens, and at 960×540 it and every other button of the title are in view, whatever else is listed.
//
//   node tests/e2e/campaign.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitScreen, waitFor, clickNow, drawn, scanner, sheet, sheetIs, reload } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();
const TITLES = ['A Chip Off the Old Block', 'The Inspection', 'Low Tide', 'Watch Your Steppe', 'The Dachshund Exchange', 'The Last Ferry'];
/** File 7, the postscript: listed once File 6 is done, and offered second on File 6's review. */
const POSTSCRIPT = 'Elevenses';
/** File 9, the second postscript: listed once File 7 is done, and offered second on File 7's review. */
const SECOND = 'A Gull On A Post';
// File 2 cannot be lost in play, so it is not lost here.
const LOSE_FIRST = new Set([1, 3, 4, 5, 6]);

/** The title screen's file buttons: which are open. */
const fileButtons = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((b) => /^File \d:/.test(b.textContent.trim()))
      .map((b) => ({ n: +b.textContent.trim().slice(5, 6), open: !b.disabled })),
  );

/** End the operation as a success, for the test: what each file counts as done, then step until the review comes. */
const win = (page, n) =>
  page.evaluate((file) => {
    const g = window.__gull.game;
    g.frozen = true;
    const m = g.mission;
    m.skipTutorial?.();
    m.delivered = true;
    if (file === 1) m.lunchDone = true;
    if (file === 3) m.homeEarly = true;
    if (file === 6) {
      m.warrantAt = 1;
      m.givenAt = 2;
      m.keyAt = 3;
      m.chainAt = 4;
      m.atCastle = true;
      m.ringAt = m.elapsed;
    }
    if (file !== 1) m.completeMission(0.2);
    for (let i = 0; i < 900 && g.state.screen !== 'results'; i++) g.step(1 / 60);
    return g.state.screen;
  }, n);

const lose = (page) =>
  page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    g.mission.compromise(0.2);
    for (let i = 0; i < 900 && g.state.screen !== 'results'; i++) g.step(1 / 60);
    return g.state.screen;
  });

/** Through the end of a file, one sheet at a time; returns the kinds seen, in order, and the review. */
async function throughTheEnd(page) {
  const steps = [
    ['intercept', 'On to the results'],
    ['review', null],
  ];
  const order = [];
  const firsts = [];
  for (const [kind, next] of steps) {
    const ok = await sheetIs(page, kind);
    const s = await sheet(page);
    order.push(ok ? s.kind : `not ${kind} (${s.kind})`);
    firsts.push(s.buttons[0] ?? '');
    if (next) await clickNow(page, next, 30000);
  }
  // Mother's debrief is on the results, and File 6's epilogue, and nobody else's.
  const has = await page.evaluate(() => ({ debrief: !!document.querySelector('[data-debrief] .gb-debrief'), epilogue: document.querySelector('[data-epilogue]')?.dataset.epilogue ?? '' }));
  return { order: order.join(' > '), firsts, has, review: await sheet(page) };
}

(async () => {
  const t0 = Date.now();
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 640, height: 360 });
  await drawn(page, 1);

  // a. A fresh profile.
  let files = await fileButtons(page);
  check('a. a fresh profile lists the six files and opens only File 1', files.length === 6 && files.filter((f) => f.open).map((f) => f.n).join() === '1', JSON.stringify(files));
  check('a. nothing is on file, and the campaign is not complete', !(await page.$('[data-campaign-complete]')) && (await page.evaluate(() => window.__gull.game.state.saved.done.length)) === 0);

  // b, c. The six files in turn.
  await clickNow(page, `File 1: ${TITLES[0]}`);
  for (let n = 1; n <= 6; n++) {
    const id = `m${n}`;
    check(`b. File ${n}: its briefing comes up`, (await waitScreen(page, 'briefing', 30000)) && (await page.evaluate(() => window.__gull.game.state.operation)) === id);
    await clickNow(page, 'Begin operation');
    await waitGate(page, 'ready', 60000);
    await clickNow(page, 'Keyboard only');
    check(`b. File ${n}: flying`, await waitGate(page, 'flying', 30000));

    if (LOSE_FIRST.has(n)) {
      check(`c. File ${n}, Compromised: the end of the file comes up`, (await lose(page)) === 'results');
      const end = await throughTheEnd(page);
      const lostWant = 'intercept > review';
      check(`c. File ${n}, Compromised: ${lostWant.replace(/ > /g, ', ')}, in order`, end.order === lostWant, end.order);
      check(`c. File ${n}, Compromised: every sheet offers "Try again" first`, end.firsts.every((b) => b === 'Try again'), end.firsts.join(' | '));
      const rv = end.review;
      check(`c. File ${n}, Compromised: nothing filed, nothing unlocked, no next file offered`, rv.outcome === 'compromised' && !rv.done.includes(id) && !rv.buttons.some((b) => /Proceed/.test(b)) && rv.entries.length === 0, `done ${rv.done}; ${rv.buttons.join(' | ')}`);
      await clickNow(page, 'Try again');
      check(`c. File ${n}: "Try again" starts it over, flying`, await waitGate(page, 'flying', 60000));
    }

    check(`b. File ${n}: the end of the file comes up`, (await win(page, n)) === 'results');
    const end = await throughTheEnd(page);
    const want = 'intercept > review';
    check(`b. File ${n}: ${want.replace(/ > /g, ', ')}, in that order`, end.order === want, end.order);
    check(`b. File ${n}: the results have the debrief${n === 6 ? ', and the epilogue' : ''}`, end.has.debrief && end.has.epilogue === (n === 6 ? 'won' : ''), JSON.stringify(end.has));
    const rv = end.review;
    check(`b. File ${n}: the review files it`, rv.outcome === 'complete' && rv.done.includes(id) && JSON.parse(rv.stored ?? '{}').done?.includes(id), `done ${rv.done}`);
    if (n < 6) check(`b. File ${n}: the review offers File ${n + 1} first`, rv.buttons[0] === `Proceed to File ${n + 1}: ${TITLES[n]}` && rv.focus === rv.buttons[0], rv.buttons.join(' | '));
    else {
      check('d. File 6: the last file offers no next file', !rv.buttons.some((b) => /Proceed/.test(b)) && rv.buttons[0] === 'Back to the files', rv.buttons.join(' | '));
      check('d. File 6: the review offers the postscript, second', rv.buttons[1] === `Postscript: ${POSTSCRIPT}`, rv.buttons.join(' | '));
    }
    await clickNow(page, 'Form 7G');
    await sheetIs(page, 'form');
    const pages = await page.evaluate(() => [...document.querySelectorAll('[data-file]')].map((e) => e.getAttribute('data-file')));
    check(`b. File ${n}: Form 7G has a page a file, ${n} now`, pages.join() === Array.from({ length: n }, (_, i) => `m${i + 1}`).join(), pages.join());
    await clickNow(page, 'Close the file');
    await sheetIs(page, 'review');
    if (n < 6) await clickNow(page, `Proceed to File ${n + 1}`);
  }

  // d. The campaign complete.
  await page.evaluate(() => {
    window.__gull.game.frozen = false;
  });
  await clickNow(page, 'Back to the files');
  await waitScreen(page, 'title');
  files = await fileButtons(page);
  check('d. the title screen says the campaign is complete', !!(await page.$('[data-campaign-complete]')));
  check('d. every file is open, and the postscript is listed with them', files.length === 7 && files.every((f) => f.open), JSON.stringify(files));

  // f. The postscript, from the title screen: it ends as any file does, is filed, and offers the second.
  await clickNow(page, `File 7: ${POSTSCRIPT}`);
  check('f. File 7: its briefing comes up', (await waitScreen(page, 'briefing', 30000)) && (await page.evaluate(() => window.__gull.game.state.operation)) === 'm7');
  await clickNow(page, 'Begin operation');
  await waitGate(page, 'ready', 60000);
  await clickNow(page, 'Keyboard only');
  check('f. File 7: flying', await waitGate(page, 'flying', 30000));

  // g. The walk-in's sheet, by the keyboard alone. The chips are handed over for the test (tests/gull/m7walkin.test.ts
  // carries them there); everything after is key presses on what has the focus.
  const scan = scanner(page, check, 'g.');
  const dec = await page.evaluate(() => {
    const g = window.__gull.game;
    const m = g.mission;
    g.frozen = true;
    m.skipTutorial?.();
    m.chips.deliverTo(m.puntDrop.pos);
    m.onItemDelivered(m.chips, m.puntDrop);
    for (let i = 0; i < 5 && !g.state.decode; i++) g.step(1 / 60);
    return { up: !!g.state.decode, paused: g.state.paused, key: m.decoder.key };
  });
  const decodeAt = () =>
    page.evaluate(() => {
      const c = document.querySelector('.gb-decode');
      const a = document.activeElement;
      const d = window.__gull.game.state.decode;
      return { stage: d?.stage, setting: d?.setting, index: d?.index, total: d?.total, crib: d?.crib, focus: a?.textContent?.trim() ?? '', inside: !!(c && a && c.contains(a)), dialog: c?.getAttribute('role'), note: !!document.querySelector('[data-decode-note]'), remark: document.querySelector('[data-decode-remark]')?.textContent ?? '' };
    });
  const stageIs = (stage) => waitFor(page, (s) => window.__gull.game.state.decode?.stage === s, stage, 15000);
  check('g. his chips handed over: the sheet is up over a paused game', dec.up && dec.paused && (await waitFor(page, () => !!document.querySelector('.gb-decode'), undefined, 15000)), JSON.stringify(dec));
  let at = await decodeAt();
  check('g. the sheet is a dialog: Mother’s note first, the focus on "To the wheel"', at.dialog === 'dialog' && at.inside && at.note && at.focus === 'To the wheel' && at.stage === 'wheel' && at.setting === 0, JSON.stringify(at));
  await scan('the signal, her note');
  await page.keyboard.press('Enter');
  await waitFor(page, () => !document.querySelector('[data-decode-note]') && !!document.querySelector('.gb-wheel'), undefined, 15000);
  await drawn(page, 1);
  at = await decodeAt();
  check('g. on to the wheel: the focus is on "On one"', at.inside && !at.note && at.focus === 'On one', JSON.stringify(at));
  // The wheel, what it reads and what Mother says are in view with nothing to scroll at 960×540, the smallest size the
  // sheets are held to (the fold suite's); this suite's own window is smaller, for speed, and there the page scrolls.
  const size = page.viewportSize();
  await page.setViewportSize({ width: 960, height: 540 });
  await drawn(page, 2);
  const inView = await page.evaluate(() => {
    const body = document.querySelector('.gb-decode .gb-sheet-body').getBoundingClientRect();
    const r = (sel) => document.querySelector(sel)?.getBoundingClientRect();
    const w = r('.gb-wheel');
    const reads = r('[data-decode-reads]');
    const rem = r('[data-decode-remark]');
    return { body: [Math.round(body.top), Math.round(body.bottom)], wheel: w && [Math.round(w.top), Math.round(w.bottom)], reads: reads && [Math.round(reads.top), Math.round(reads.bottom)], remark: rem && [Math.round(rem.top), Math.round(rem.bottom)] };
  });
  check('g. the wheel, what it reads and what Mother says are all in view at 960×540', !!inView.wheel && !!inView.reads && !!inView.remark && [inView.wheel, inView.reads, inView.remark].every((x) => x[0] >= inView.body[0] - 1 && x[1] <= inView.body[1] + 1), JSON.stringify(inView));
  await page.setViewportSize(size);
  await drawn(page, 2);
  await scan('the signal, at the wheel');
  // "That is it" at the wrong setting: Mother says not yet, and the sheet stays where it is.
  const said = at.remark;
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await waitFor(page, (was) => (document.querySelector('[data-decode-remark]')?.textContent ?? was) !== was, said, 15000);
  at = await decodeAt();
  check('g. set at the wrong place: still the wheel, and Mother says so', at.stage === 'wheel' && at.focus === 'That is it' && /^Mother: /.test(at.remark) && at.remark !== said, JSON.stringify(at));
  await page.keyboard.press('Shift+Tab');
  for (let i = 0; i < dec.key; i++) await page.keyboard.press('Enter');
  await waitFor(page, (k) => window.__gull.game.state.decode?.setting === k, dec.key, 15000);
  at = await decodeAt();
  check('g. "On one" pressed to his setting: the signal begins with the crib, and it is ticked', at.crib && at.setting === dec.key && (await page.locator('[data-decode-reads].gb-decode-crib').count()) === 1, JSON.stringify(at));
  // In this suite's smaller window the page scrolls, and a move brings what it changed into view: what the wheel reads
  // (its last line at the least), with nothing for the player to scroll.
  const readsAt = await page.evaluate(() => {
    const body = document.querySelector('.gb-decode .gb-sheet-body').getBoundingClientRect();
    const r = document.querySelector('[data-decode-reads]').getBoundingClientRect();
    return { body: [Math.round(body.top), Math.round(body.bottom)], reads: [Math.round(r.top), Math.round(r.bottom)] };
  });
  check('g. in a short window, what the wheel reads is brought into view by the move', readsAt.reads[1] <= readsAt.body[1] + 1 && readsAt.reads[1] > readsAt.body[0] + 20, JSON.stringify(readsAt));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  check('g. "That is it": on to the dumb show', await stageIs('mime'));
  await waitFor(page, () => !!document.querySelector('[data-decode-note]') && document.activeElement?.hasAttribute('data-decode-work'), undefined, 15000);
  at = await decodeAt();
  check('g. the dumb show: Mother’s note first, the focus on its button', at.inside && at.note && at.focus === 'Read him the first word', JSON.stringify(at));
  await page.keyboard.press('Enter');
  await waitFor(page, () => !document.querySelector('[data-decode-note]') && document.activeElement?.hasAttribute('data-decode-option'), undefined, 15000);
  at = await decodeAt();
  check('g. the dumb show: the focus is on the first scrap', at.inside && !at.note && at.index === 0 && at.total >= 3 && (await page.evaluate(() => document.activeElement?.getAttribute('data-decode-option') === '0')), JSON.stringify(at));
  await scan('the signal, the dumb show');
  // Each word: Enter on the scrap that has the focus; a wrong one is struck out and the focus goes to the next.
  let presses = 0;
  let lost = 0;
  for (let i = 0; i < at.total * 4 && (await decodeAt()).stage === 'mime'; i++) {
    const before = await page.evaluate(() => JSON.stringify(window.__gull.game.state.decode));
    await page.keyboard.press('Enter');
    presses++;
    await waitFor(page, (b) => JSON.stringify(window.__gull.game.state.decode) !== b, before, 15000);
    await drawn(page, 1);
    const now = await decodeAt();
    if (!now.inside || (now.stage === 'mime' && !(await page.evaluate(() => document.activeElement?.hasAttribute('data-decode-option') && !document.activeElement.disabled)))) lost++;
  }
  check('g. every word chosen with Enter alone, the focus never lost', (await stageIs('done')) && lost === 0, `${presses} presses, focus lost ${lost} times`);
  at = await decodeAt();
  check('g. read: the focus is on "Go"', at.inside && at.focus === 'Go' && (await page.locator('[data-decode-reading]').count()) === 1, JSON.stringify(at));
  await page.keyboard.press('Enter');
  const after = await page.evaluate(() => {
    const g = window.__gull.game;
    const m = g.mission;
    for (let i = 0; i < 5; i++) g.step(1 / 60);
    return { up: !!g.state.decode, paused: g.state.paused, read: m.read, code: m.objectives.find((o) => o.id === 'code')?.state, sheet: !!document.querySelector('.gb-decode') };
  });
  check('g. "Go" puts it away: the game goes on, and the signal is read', !after.up && !after.paused && after.read === true && after.code === 'done', JSON.stringify(after));
  check('f. File 7: the end of the file comes up', (await win(page, 7)) === 'results');
  const post = await throughTheEnd(page);
  check('f. File 7: intercept, then the results', post.order === 'intercept > review', post.order);
  check('f. File 7: the review files it and offers the second postscript, second', post.review.outcome === 'complete' && post.review.done.includes('m7') && !post.review.buttons.some((b) => /Proceed/.test(b)) && post.review.buttons[0] === 'Back to the files' && post.review.buttons[1] === `Postscript: ${SECOND}`, `done ${post.review.done}; ${post.review.buttons.join(' | ')}`);
  await page.evaluate(() => {
    window.__gull.game.frozen = false;
  });
  await clickNow(page, `Postscript: ${SECOND}`);
  check('f. File 9: its briefing comes up', (await waitScreen(page, 'briefing', 30000)) && (await page.evaluate(() => window.__gull.game.state.operation)) === 'm9');
  await page.evaluate(() => window.__gull.game.toTitle());
  await waitScreen(page, 'title');

  // e. Progress survives a reload.
  await reload(page);
  await page.waitForFunction(() => window.__gull?.game.state.screen === 'title', null, { timeout: 360000, polling: 200 });
  files = await fileButtons(page);
  const kept = await page.evaluate(() => ({ done: window.__gull.game.state.saved.done, pages: Object.keys(JSON.parse(localStorage.getItem('gull-britannia.personnel.v1') ?? '{}').files ?? {}) }));
  check('e. after a reload: seven files done, File 9 listed with them, all open, the campaign complete', kept.done.length === 7 && files.length === 8 && files.every((f) => f.open) && !!(await page.$('[data-campaign-complete]')), JSON.stringify(kept));
  await clickNow(page, 'Form 7G');
  await sheetIs(page, 'form');
  const pages = await page.evaluate(() => document.querySelectorAll('[data-file]').length);
  check('e. after a reload: Form 7G still has seven pages', pages === 7, `${pages}`);
  await clickNow(page, 'Close the file');

  // e. "Unlock all operations", on a fresh profile.
  await page.evaluate(() => {
    localStorage.removeItem('gull-britannia.progress');
    localStorage.removeItem('gull-britannia.personnel.v1');
  });
  await reload(page);
  await page.waitForFunction(() => window.__gull?.game.state.screen === 'title', null, { timeout: 360000, polling: 200 });
  files = await fileButtons(page);
  check('e. progress cleared: six files listed, File 1 alone open again', files.length === 6 && files.filter((f) => f.open).map((f) => f.n).join() === '1', JSON.stringify(files));
  await clickNow(page, 'Settings');
  await clickNow(page, 'Assists');
  const box = page.locator('label:has-text("Unlock all operations") input');
  check('e. the setting "Unlock all operations" is there, and off', (await box.count()) === 1 && !(await box.isChecked()));
  await box.check();
  await clickNow(page, 'Back');
  files = await fileButtons(page);
  check('e. "Unlock all operations" opens every file and lists the postscripts, with nothing on file', files.length === 8 && files.every((f) => f.open) && (await page.evaluate(() => window.__gull.game.state.saved.done.length)) === 0, JSON.stringify(files));
  await clickNow(page, 'Settings');
  await page.locator('label:has-text("Unlock all operations") input').uncheck();
  await clickNow(page, 'Back');
  files = await fileButtons(page);
  check('e. and turned off again, File 1 alone', files.filter((f) => f.open).map((f) => f.n).join() === '1', JSON.stringify(files));

  // h. File 8 is found, not issued.
  await page.evaluate(() => window.__gull.game.startOperation('free', 'calm'));
  await waitGate(page, 'ready', 120000);
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying');
  const find = await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    const m = g.mission;
    const before = (g.state.saved.found ?? []).length;
    // The passage behind the casemates, on its floor (passages.ts: passageAt(5, 7.4); the floor is at 15.9 m).
    m.gull.setMode(0);
    Object.assign(m.gull.pos, { e: 544.7, n: -687.89, h: 15.95 });
    for (let i = 0; i < 20; i++) g.step(1 / 60);
    const kept = JSON.parse(localStorage.getItem('gull-britannia.progress') ?? '{}').found ?? [];
    return { before, found: g.state.saved.found ?? [], kept, offering: m.offering, prompt: m.prompt() };
  });
  check('h. File 8 is found in the Old Battery’s passages: kept with the progress, and offered on the prompt', find.before === 0 && find.found.join() === 'm8' && find.kept.join() === 'm8' && find.offering === true && /^File 8 found/.test(find.prompt), JSON.stringify(find));
  // Asked for on the spot ({signal} while it is offered), its briefing comes up over free flight.
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.mission.onSignal();
    g.step(1 / 60);
  });
  check('h. asked for there, File 8’s briefing comes up', (await waitScreen(page, 'briefing', 30000)) && (await page.evaluate(() => window.__gull.game.state.operation)) === 'm8');
  await page.evaluate(() => window.__gull.game.toTitle());
  await waitScreen(page, 'title');
  files = await fileButtons(page);
  const foundRow = () =>
    page.evaluate(() => {
      const b = document.querySelector('.gb-menu-found > button');
      return { heads: [...document.querySelectorAll('.gb-menu-found > h2')].map((h) => h.textContent), text: (b?.textContent ?? '').trim().slice(0, 23), open: !!b && !b.disabled };
    });
  let row = await foundRow();
  check('h. the title lists it under "Found in the field", open, the six files as they were and File 7 in its place, locked (Y-13)', files.length === 8 && files.filter((f) => f.open).map((f) => f.n).join() === '1,8' && files.map((f) => f.n).join() === '1,2,3,4,5,6,7,8' && row.heads.join() === 'Found in the field' && row.text === 'File 8: Casemate Closed' && row.open, JSON.stringify({ files, row }));
  // On a short wide screen it is at the head of the second column, and nothing of the title is under the fold: on a
  // fresh profile, with File 7 the next to play, and with all seven done (under seven files its row was cut off).
  const ALL = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm9'];
  // (finder, Y-3) And at 1280×720, where the card was one column and scrolled.
  for (const [what, done, w, h] of [
    ['a fresh profile', [], 960, 540],
    ['six files done', ALL.slice(0, 6), 960, 540],
    ['seven files done', ALL.slice(0, 7), 960, 540],
    ['eight files done', ALL, 960, 540],
    ['a fresh profile', [], 1280, 720],
    ['eight files done', ALL, 1280, 720],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((ids) => {
      const g = window.__gull.game;
      // The title drawn for this progress (the controller's own publish: nothing is saved).
      g.publish({ saved: { ...g.state.saved, done: ids } });
    }, done);
    await waitFor(page, (n) => document.querySelectorAll('.gb-menu-files > button').length === n, done.includes('m7') ? 8 : 7, 20000);
    const seen = await page.evaluate(() => {
      const card = document.querySelector('.gb-card.gb-menu').getBoundingClientRect();
      const out = [];
      for (const b of document.querySelectorAll('.gb-menu-cols button')) {
        const r = b.getBoundingClientRect();
        if (r.top < card.top || r.bottom > card.bottom || r.bottom > innerHeight) out.push(`${b.textContent.trim().slice(0, 20)} ${Math.round(r.top)}-${Math.round(r.bottom)}`);
      }
      const f = document.querySelector('.gb-menu-found > button').getBoundingClientRect();
      const o = document.querySelector('.gb-menu-files > button').getBoundingClientRect();
      return { out, foot: Math.round(card.bottom), found: [Math.round(f.left), Math.round(f.top)], first: [Math.round(o.right), Math.round(o.top)] };
    });
    check(`h. ${w}×${h}, ${what}: every button of the title is in view, File 8 at the head of the second column`, seen.out.length === 0 && seen.found[0] > seen.first[0] && Math.abs(seen.found[1] - seen.first[1]) <= 4, JSON.stringify(seen));
  }
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.publish({ saved: { ...g.state.saved, done: [] } });
  });
  await page.setViewportSize({ width: 960, height: 540 });
  await waitFor(page, () => document.querySelectorAll('.gb-menu-files > button').length === 7, null, 20000);
  await clickNow(page, 'File 8');
  check('h. and from the title, File 8’s briefing comes up', (await waitScreen(page, 'briefing', 30000)) && (await page.evaluate(() => window.__gull.game.state.operation)) === 'm8');

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  console.log(`     (the suite: ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.log(`FAIL the suite stopped: ${e.message}`);
  process.exit(1);
});
