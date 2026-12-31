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

  // (finder, Y-3) The title: at 1280×720 as at 960×540, every file and every button in view without scrolling (the licence lines
  // may scroll), on a fresh profile, with a file found, and with the campaign complete and a file found.
  await waitScreen(page, 'title', 60000);
  const ALL = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm9'];
  for (const [w, hgt] of [
    [1280, 720],
    [960, 540],
  ]) {
    await page.setViewportSize({ width: w, height: hgt });
    for (const [what, done, found] of [
      ['a fresh profile', [], []],
      ['a file found', [], ['m8']],
      ['File 2 done, and the exercise offered', ['m1', 'm2'], []], // handoff: (qualify)
      ['the campaign complete, graded, and a file found', ALL, ['m8']],
    ]) {
      await page.evaluate(([d, f]) => {
        const g = window.__gull.game;
        // (sitting2) Graded, in both sittings: a grade takes room.
        const graded = Object.fromEntries(d.map((id) => [id, { grade: 'A+', total: 1234 }]));
        g.publish({ saved: { ...g.state.saved, done: d, found: f, best: graded, second: graded, qualified: d.includes('m2') ? { grade: 'route', time: 83 } : undefined } }); // handoff: (qualify) and the exercise, with its longest grade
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
        // (sitting2) A file keeps its own row with its second sitting: Files 1, 2 and 3 once went on one line, a letter wide.
        const col = card.querySelector('.gb-menu-files');
        for (const b of col ? col.querySelectorAll(':scope > button') : []) {
          if (b.getBoundingClientRect().width < col.getBoundingClientRect().width / 2) out.push(`${b.textContent.trim().slice(0, 20)} squeezed`);
        }
        // Where every row lies, said only when something is out of view.
        const rows = out.length ? [...card.querySelectorAll('.gb-headrow, .gb-tag, .gb-menu-cols > *, .gb-menu-files > *')].map((b) => {
          const r = b.getBoundingClientRect();
          return `${b.className || b.textContent.slice(0, 7)} ${Math.round(r.top)}-${Math.round(r.bottom)} w${Math.round(r.width)}`;
        }) : undefined;
        return { out, rows, scrolls: card.scrollHeight > card.clientHeight + 4, sizes: `card ${Math.round(c.height)} of ${card.scrollHeight}` };
      });
      check(`${w}×${hgt}, the title with ${what}: every file and button in view`, seen.out.length === 0, JSON.stringify(seen));
    }
  }
  // (ninth, Z-18) At 960×540 with File 1 closed in both sittings and graded: the grade stands clear of the title, and the
  // rows clear of one another by the focus ring's width.
  await page.evaluate(() => {
    const g = window.__gull.game;
    const b = { grade: 'A+', total: 1234 };
    g.publish({ saved: { ...g.state.saved, done: ['m1'], found: [], best: { m1: b }, second: { m1: b } } });
  });
  await waitFor(page, () => !!document.querySelector('.gb-again'), null, 20000);
  await drawn(page, 1);
  const rows = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.gb-menu-files > button')];
    const rects = (el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      return [...r.getClientRects()].filter((x) => x.width > 2);
    };
    const best = btn[0].querySelector('.gb-best');
    const grade = best ? rects(best).filter((x) => x.height > 4) : [];
    const title = rects(btn[0].querySelector('b'));
    let near = 99;
    for (const a of grade) for (const t of title) if (a.top < t.bottom && a.bottom > t.top) near = Math.min(near, a.left - t.right);
    return { shown: grade.length, near: Math.round(near), gap: Math.round(btn[1].getBoundingClientRect().top - btn[0].getBoundingClientRect().bottom) };
  });
  check('960×540: a closed file’s grade stands clear of its title, and the next row clear of it', rows.shown > 0 && rows.near >= 5 && rows.gap >= 5, JSON.stringify(rows));
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.publish({ saved: { ...g.state.saved, done: [], found: [], best: {}, second: {} } });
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
    await printCheck(at);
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
        ['intercept', 'On to the results'],
        ['review', null],
      ]) {
        await sheetIs(page, kind);
        // The longest debrief there is (File 5's, about 560 characters) stands in for File 1's, which is short.
        if (kind === 'review' && how === 'won') {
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

  /**
   * (ninth, Z-12) A person's print, with the longest words any print has, never lies over the prompt or the radio: the
   * status plate at its fullest, a prompt of two rows and the longest radio line at the foot, all plates up. What shows of
   * it shows whole; on 540 lines the words are up too over a prompt alone.
   */
  async function printCheck(at) {
    for (const radio of [false, true]) {
      await page.evaluate((r) => {
        const g = window.__gull.game;
        g.frozen = true;
        const m = g.mission;
        m.skipTutorial();
        for (let i = 0; i < 30; i++) g.step(1 / 60);
        g.messages.clear();
        g.messages.hold = true;
        g.coach.prompt = () => ({ text: 'The warrant goes into Borovsky’s hand, on the ferry pontoon. Hold {land} at the marker.', kind: 'plan' });
        g.messages.setPrompt(g.coach.prompt());
        if (r) m.say('Mother', 'Private Borovsky. Creature of habit: post, tea, river, fort, and round again. Note when his back is turned. Note also: he loves his tea. Do.');
        g.step(1 / 60);
        g.printHold = true;
        g.publish({ hud: { ...g.state.hud, beak: 'Warrant', conspicuous: { level: 'very conspicuous', reason: 'carrying papers' } }, print: { id: 'm1:test', file: 'm1', kind: 'cast', caption: 'Subject: YEO, Third Officer, WRNS (retd). Known as Mother.', line: { speaker: 'Mother', text: 'The Committee has no preference, provided the result is the same. Neither, this evening, have I.' } } });
      }, radio);
      await waitFor(page, () => !!document.querySelector('.gb-print-play') && !!document.querySelector('[data-hud="prompt"]'), null, 30000);
      if (radio) await waitFor(page, () => !!document.querySelector('[data-hud="radio"]'), null, 30000);
      await waitFor(page, () => document.querySelector('.gb-print-play').getAnimations().every((a) => a.playState === 'finished'), null, 60000);
      const r = await page.evaluate(() => {
        const box = (s) => document.querySelector(s)?.getBoundingClientRect();
        const play = box('.gb-print-play');
        const foot = Math.min(...['[data-hud="prompt"]', '[data-hud="radio"]'].map((s) => box(s)?.top ?? innerHeight));
        const words = box('[data-hud="print-line"]');
        const shown = !!words && words.height > 0 && words.left < play.right - 4;
        const print = box('.gb-print-play .gb-print');
        const lap = (b) => !!b && b.bottom > foot && b.right > (box('[data-hud="prompt"]')?.left ?? 0);
        return { foot: Math.round(foot), play: Math.round(play.bottom), print: Math.round(print.bottom), words: shown ? Math.round(words.bottom) : 'away', whole: !shown || words.bottom <= play.bottom + 1, over: (getComputedStyle(document.querySelector('.gb-print-play')).overflow === 'clip' ? play.bottom > foot : lap(print) || (shown && lap(words))) };
      });
      const name = `${at}, a print over ${radio ? 'a prompt and a radio line' : 'a prompt'}`;
      check(`${name}: clear of both, and its words whole or away`, !r.over && r.whole, JSON.stringify(r));
      if (!radio) check(`${name}: its words are up`, r.words !== 'away' && r.print <= r.play + 1, JSON.stringify(r));
    }
    await page.evaluate(() => {
      const g = window.__gull.game;
      g.printHold = false;
      delete g.coach.prompt;
      g.messages.hold = false;
      g.messages.clear();
      g.publish({ print: undefined });
    });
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
