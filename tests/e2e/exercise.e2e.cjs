// End-to-end: the exercise after File 2 (src/gull/game/exercise.ts), whole, by finger on the glass (844×390): the title
// does not have it for a stranger and has it with File 2 done, in view at the four sizes; the briefing; the run, flown by
// the literal player with two thumbs (thumbs.cjs); the ship's log, then the form; what is saved, and what is not; the
// title's best, the service record's line; and that it goes again.
//
//   node tests/e2e/exercise.e2e.cjs <url>        SHOTS=<dir> keeps a picture of every prompt and of the pages
const { launch, tally, scanner, watchShaders, waitFor, waitScreen, waitGate, drawn } = require('./lib.cjs');
const { openGlass, playFile, thumbs } = require('./thumbs.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { context, page } = await openGlass(browser, url);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  const t = await thumbs(context, page);
  const shot = async (name) => {
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.jpg`, type: 'jpeg', quality: 80, timeout: 300000 });
  };
  await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));

  check('a. a stranger is not offered it', !(await page.$('[data-exercise]')));
  await page.evaluate(() => {
    const g = window.__gull.game;
    const b = { total: 1000, grade: 'B' };
    g.publish({ saved: { done: ['m1', 'm2'], best: { m1: b, m2: b } } });
  });
  check('a. with File 2 done it is, and the files are as they were', !!(await waitFor(page, () => !!document.querySelector('[data-exercise]'), null, 20000)) && (await page.evaluate(() => document.querySelectorAll('.gb-menu-files > button').length)) === 6);
  for (const [w, h] of [[1280, 720], [960, 540], [667, 375], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h });
    await drawn(page, 1);
    const at = await page.evaluate(() => {
      const b = document.querySelector('[data-exercise]');
      const card = document.querySelector('.gb-card.gb-menu').getBoundingClientRect();
      const first = b.getBoundingClientRect();
      b.scrollIntoView({ block: 'nearest' });
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { seen: first.top >= card.top && first.bottom <= Math.min(card.bottom, innerHeight), w: Math.round(r.width), h: Math.round(r.height), hit: b.contains(top), wide: b.scrollWidth <= b.clientWidth + 1 && r.right <= innerWidth };
    });
    // (On a telephone's glass the folder scrolls; on a desk's screen everything is in view at once: fold.e2e.cjs.)
    check(`a. at ${w}×${h}: the row is whole, a thumb's size${w > 900 ? ', and in view' : ''}`, at.hit && at.wide && at.h >= 36 && (w < 900 || at.seen), JSON.stringify(at));
    await shot(`title-${w}x${h}`);
  }

  await t.tap('[data-exercise]');
  check('b. its briefing: a memorandum, signed, with nothing behind it', (await waitScreen(page, 'briefing', 60000)) && (await page.evaluate(() => /EXERCISE/.test(document.querySelector('.gb-dossier .gb-stamp').textContent) && !!document.querySelector('.gb-dossier .gb-signed') && !document.querySelector('.gb-more'))));
  await t.tap('Begin operation');
  await waitGate(page, 'ready', 90000);
  await page.evaluate(() => {
    window.__gull.game.frozen = true;
  });
  await t.tap('Tap to fly');
  check('b. flying', await waitGate(page, 'flying', 30000));
  await playFile({ page, t, check, scan: scanner(page, check, 'exercise:') }, 'q1', { width: 844, height: 390, cap: 200, started: true });

  // The end: her log, and then the form.
  await page.evaluate(() => {
    const g = window.__gull.game;
    for (let i = 0; i < 60 * 12 && g.state.screen === 'playing'; i++) g.step(1 / 60);
  });
  check('c. the end is a page of the ship’s', await waitScreen(page, 'results', 60000));
  const log = await waitFor(page, () => document.querySelector('[data-gunnery-log]')?.innerText, null, 20000);
  check('c. the gunnery log: what the gull did, by the clock, to the chair', /^09\.40\.\d\d /m.test(log ?? '') && /the chair/i.test(log ?? '') && /CHALK: expended/.test(log ?? ''), log);
  await shot('log');
  await t.tap('On to the form');
  const form = await waitFor(page, () => {
    const q = document.querySelector('[data-qualified]');
    return q && { grade: q.dataset.qualified, words: document.querySelector('.gb-form12').innerText };
  }, null, 20000);
  check('c. the form: a grade, a time, no best before it, one remark, and it is entered', !!form && ['clean', 'chalk', 'route'].includes(form.grade) && /0:\d\d\.\d|1:\d\d\.\d/.test(form.words) && /This is the first/.test(form.words) && /Entered on the service record/.test(form.words), form?.words);
  await shot('form');
  const kept = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('gull-britannia.progress'));
    const g = window.__gull.game;
    return { p, same: g.state.saved.qualified?.grade === p.qualified?.grade, prints: g.state.prints.filter((x) => x.file === 'q1').length, medals: g.state.runMedals ?? null };
  });
  check('d. saved: the grade and the time, and no file done by it; no medal, no print', kept.same && kept.p.qualified.grade === form.grade && kept.p.done.join() === 'm1,m2' && !kept.p.best.q1 && !kept.prints && !kept.medals, JSON.stringify(kept));

  // It goes again, and can be left.
  await t.tap('Fly it again');
  check('e. "Fly it again" flies it again', !!(await waitFor(page, () => window.__gull.game.state.screen === 'playing' && window.__gull.game.mission?.id === 'q1' && window.__gull.game.mission.elapsed < 60, null, 120000)));
  await page.evaluate(() => window.__gull.game.toTitle());
  await waitScreen(page, 'title', 60000);
  const row = await waitFor(page, () => document.querySelector('[data-exercise] .gb-best')?.textContent, null, 20000);
  check('e. the title has the best, in words and with its time', /Qualified.*\d:\d\d/.test(row ?? ''), row);
  await t.tap('Form 7G');
  check('e. the service record has its one line', !!(await waitFor(page, () => /Qualified: low flying, vessels/.test(document.querySelector('[data-service]')?.innerText ?? ''), null, 20000)));
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
