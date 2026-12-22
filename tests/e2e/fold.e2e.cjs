// End-to-end: a long sheet says there is more (review 5, V-6).
//
// At 1280×720 and 960×540 the briefing and every kind of end sheet, lost and won, show their last line or a "More below"
// plate, and scrolled to the end the last line with the plate gone. (finder, Y-3) And the title, at both sizes, has every
// file and every button in view without scrolling.
//
// (the lead) This was part j of the `layout` suite until 12 December: the two together took 12 to 14 minutes on CI, at
// the limit a suite is split at, and this half is the one whose waits grow on a slow machine (a sheet's plate comes
// and goes on a frame, and frames are slow while the sheet's photographs develop under it).
//
//   node tests/e2e/fold.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitFor, waitScreen, clickNow, drawn, sheetIs } = require('./lib.cjs');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });
  // The picture is drawn coarse for this suite: it measures the sheets, and a full-size frame takes seconds to draw.
  await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));

  // (finder, Y-3) The title: at 1280×720 as at 960×540, every file and every button in view without scrolling, on a
  // fresh profile, with a file found, and with the campaign complete and a file found.
  await waitScreen(page, 'title', 60000);
  const ALL = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'];
  for (const [w, hgt] of [
    [1280, 720],
    [960, 540],
  ]) {
    await page.setViewportSize({ width: w, height: hgt });
    for (const [what, done, found] of [
      ['a fresh profile', [], []],
      ['a file found', [], ['m8']],
      ['the campaign complete and a file found', ALL, ['m8']],
    ]) {
      await page.evaluate(([d, f]) => {
        const g = window.__gull.game;
        g.publish({ saved: { ...g.state.saved, done: d, found: f } });
      }, [done, found]);
      await waitFor(page, (n) => document.querySelectorAll('.gb-menu-found > button').length === n, found.length, 20000);
      await drawn(page, 1);
      const seen = await page.evaluate(() => {
        const card = document.querySelector('.gb-card.gb-menu');
        const c = card.getBoundingClientRect();
        const out = [];
        for (const b of card.querySelectorAll('.gb-menu-cols button')) {
          const r = b.getBoundingClientRect();
          if (r.top < c.top || r.bottom > c.bottom || r.bottom > innerHeight || r.right > innerWidth) out.push(`${b.textContent.trim().slice(0, 20)} ${Math.round(r.top)}-${Math.round(r.bottom)}`);
        }
        return { out, scrolls: card.scrollHeight > card.clientHeight + 4, sizes: `card ${Math.round(c.height)} of ${card.scrollHeight}` };
      });
      check(`${w}×${hgt}, the title with ${what}: every file and button in view, nothing to scroll`, seen.out.length === 0 && !seen.scrolls, JSON.stringify(seen));
    }
  }
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.publish({ saved: { ...g.state.saved, done: [], found: [] } });
  });

  // The briefing and each kind of end sheet, lost and won, at 1280×720 and 960×540: the last line is in view, or the
  // "More below" plate is; scrolled to the end, the last line is in view and the plate has gone.
  for (const [w, hgt] of [
    [1280, 720],
    [960, 540],
  ]) {
    const at = `${w}×${hgt}`;
    await page.setViewportSize({ width: w, height: hgt });
    await page.evaluate(() => window.__gull.game.showBriefing('m1'));
    await waitFor(page, () => !!document.querySelector('.gb-sheet .gb-sheet-body'), null, 30000);
    await foldCheck(`${at}: the briefing`);
    await page.evaluate(() => {
      const g = window.__gull.game;
      g.frozen = false;
      g.startOperation('m1');
    });
    await waitGate(page, 'ready');
    await page.evaluate(() => window.__gull.game.begin('keys'));
    await waitGate(page, 'flying');
    for (const how of ['lost', 'won']) {
      await page.evaluate((h) => {
        const g = window.__gull.game;
        g.frozen = true;
        const m = g.mission;
        if (h === 'lost') m.compromise(0.2);
        else {
          m.skipTutorial();
          m.delivered = true;
          m.lunchDone = true;
        }
        for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
      }, how);
      await waitScreen(page, 'results', 15000);
      for (const [kind, next] of [
        ['intercept', 'On to the debrief'],
        ['debrief', 'On to the review'],
        ['review', null],
      ]) {
        await sheetIs(page, kind);
        // The longest debrief there is (File 5's, about 560 characters) stands in for File 1's, which is short.
        if (kind === 'debrief' && how === 'won') {
          await page.evaluate(() => {
            const g = window.__gull.game;
            const rec = g.state.record;
            if (rec) g.publish({ record: { ...rec, debrief: `${rec.debrief} ${'The Committee meets on Friday to dissolve Section G. '.repeat(12)}The end.` } });
          });
        }
        await foldCheck(`${at}: the ${how} ${kind}`);
        if (next) await clickNow(page, next);
      }
      await page.evaluate(() => (window.__gull.game.frozen = false));
      if (how === 'lost') {
        await clickNow(page, 'Try again');
        await waitGate(page, 'flying');
      }
    }
    await page.evaluate(() => window.__gull.game.toTitle());
  }

  /** The sheet up now: its last line in view or the "More below" plate; and at the end of a scroll, the last line. */
  async function foldCheck(name) {
    await drawn(page, 1);
    const read = () =>
      page.evaluate(() => {
        const body = document.querySelector('.gb-sheet .gb-sheet-body');
        if (!body) return { ok: false, why: 'no sheet' };
        const kids = [...body.children].filter((c) => !c.classList.contains('gb-more-below'));
        const last = kids[kids.length - 1];
        const b = body.getBoundingClientRect();
        const l = last.getBoundingClientRect();
        const sign = body.querySelector('.gb-more-below');
        const s = sign?.getBoundingClientRect();
        const card = body.closest('.gb-sheet').getBoundingClientRect();
        return {
          ok: true,
          lastIn: l.bottom <= b.bottom + 1 && l.bottom <= window.innerHeight,
          signIn: !!s && s.height > 0 && s.top >= b.top - 1 && s.bottom <= b.bottom + 1 && s.bottom <= window.innerHeight,
          // (seventh, X-14) The plate stands on a pad the body's width: the text goes under it, never under the plate alone.
          // and down to the body's foot, so that no text shows between the pad and the buttons.
          strip: !s || (s.left <= b.left + 1 && s.right >= b.right - 1 - (body.offsetWidth - body.clientWidth) && s.bottom >= b.bottom - 2),
          scrolls: body.scrollHeight > body.clientHeight + 4,
          cardIn: card.top >= -1 && card.bottom <= window.innerHeight + 1,
          sizes: `body ${Math.round(b.height)} of ${body.scrollHeight}; last at ${Math.round(l.bottom)}`,
        };
      });
    // (the lead) The plate comes when the page has measured the sheet as it settles (a photograph developing under it
    // makes it longer, and that is measured on a frame): on CI's software renderer one sheet in fourteen was read
    // before its plate was up (body 611 of 797, no plate). Wait for the settled sheet: short, or with its plate.
    await waitFor(page, () => {
      const body = document.querySelector('.gb-sheet .gb-sheet-body');
      return !!body && (body.scrollHeight <= body.clientHeight + 4 || !!body.querySelector('.gb-more-below'));
    }, null, 60000);
    const r = await read();
    check(`${name}: the last line is in view or "More below" is`, r.ok && r.cardIn && (r.lastIn || r.signIn) && (!r.scrolls || r.signIn), r.sizes ?? r.why);
    check(`${name}: "More below" stands on a pad across the body`, r.ok && r.strip, r.sizes ?? r.why);
    if (!r.ok || !r.scrolls) return;
    await page.evaluate(() => {
      const body = document.querySelector('.gb-sheet .gb-sheet-body');
      body.scrollTop = body.scrollHeight;
    });
    // (the lead) The plate goes when the page next handles its scroll event, which waits for a frame: on CI's software
    // renderer, with the sheet's photographs developing under it, that was more than five seconds in four sheets of
    // seven (the sizes showed the scroll at its end and the plate still up). A minute, as this suite's other waits have.
    const t0 = Date.now();
    await waitFor(page, () => !document.querySelector('.gb-more-below'), null, 60000);
    const e = await read();
    check(`${name}: scrolled to the end, the last line is in view and the plate has gone`, e.lastIn && !e.signIn, `${e.sizes}; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
