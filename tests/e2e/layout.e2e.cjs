// End-to-end: the HUD's layout, at 1024×768, 1280×720 and 1920×1080.
//
//  g. In the busiest state that can be staged, on the full HUD (a radio line of full length, the newest of three toasts, an alert, a prompt, a change
//     of orders, the orders card, the gull's status, the stealth readouts, a tagged guard's label, the pointer to an
//     objective out of view, and one of the file's photographs with its caption and line) no two HUD boxes intersect and every one is wholly on screen. Text is on a solid plate and
//     at least 16 px on a 1080-line screen.
//  h. The same moment on the quiet HUD, which is the climax (the clock under a minute, the garrison searching): only
//     the clock and the alert, Mother, the banner, what can be done now and the noticers are up (review 3, T-2).
//  i. At the Ready gate the card does not cover the gull (backlog F-1), and on the nest the readout gives a height
//     that makes sense on a roof (F-2).
//  j. At 1280×720 and 960×540 the briefing and every kind of end sheet, lost and won, show their last line or a
//     "More below" plate, and scrolled to the end the last line (review 5, V-6).
//
//   node tests/e2e/layout.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitFor, waitScreen, clickNow, drawn, sheetIs } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();
const SIZES = [
  [1024, 768],
  [1280, 720],
  [1920, 1080],
];

/** Put the game into the busiest state there is. The mission's own calls are used, so the boxes are the real ones. */
function stage() {
  const g = window.__gull.game;
  g.frozen = true;
  g.messages.hold = true;
  const m = g.mission;
  m.skipTutorial();
  const gp = m.gutterPerch.pos;
  m.gull.spawn({ e: gp.e, n: gp.n, h: gp.h + 0.35 }, Math.PI / 2, -0.4);
  // Perched there, so that the coach has something to say (its "closer look" lesson).
  m.gull.perch = m.gutterPerch;
  m.sentry.tagged = true;
  // The garrison is searching, and the courier is due in under a minute.
  // Two separate incidents: one incident climbs one rung at most (alert.ts), so the first is closed by hand.
  m.raiseAlert('script', 20);
  m.alert.incident = undefined;
  m.raiseAlert('script', 35);
  m.deadline.at = m.elapsed + 50;
  for (let i = 0; i < 30; i++) g.step(1 / 60);
  m.toast('Snatched: The clerk’s chips', 'food');
  m.toast('+10 FOOD — Chip eaten', 'food');
  m.toast('Perched: Custom House gutter', 'info');
  m.banner('LINE OF SIGHT BROKEN', 'warn', 2);
  // The longest line the rules allow: 140 characters.
  m.say('Mother', 'Private Borovsky. Creature of habit: post, tea, river, fort, and round again. Note when his back is turned. Note also: he loves his tea. Do.');
  for (let i = 0; i < 3; i++) g.step(1 / 60);
  // Two men taking an interest, one of them sure, on the ring; and the sentry giving his tell, on his label.
  m.sentry.telling = 'Hm. The table.';
  m.noticers = [
    { id: 'borovsky', name: 'Pte. Borovsky', bearing: 0, relBearing: 0.5, distance: 14, strength: 1, sees: true, noticing: true, state: 'alert', civilian: false },
    { id: 'dunayev', name: 'Cpl. Dunayev', bearing: 0, relBearing: -2.5, distance: 30, strength: 0.5, sees: false, noticing: true, state: 'suspicious', civilian: false },
  ];
  // A gale with a gust on its way, so that the wind mark is at its tallest: the air is moved on (not the mission)
  // until the mark has a gust to announce.
  // (The gull is in the lee of the old town: a strong, very gusty wind, so that the gust is worth a cue even there.)
  g.world.setWind({ speed: 40, fromDeg: 225, gust: 0.45, seed: 7 });
  for (let i = 0; i < 6000; i++) {
    g.world.tick(1 / 60);
    if (i % 10) continue;
    g.publishHud(m);
    if (g.state.hud.wind?.gustIn !== undefined) break;
  }
  // One of the file's photographs, with its caption and its subject's line. In play it waits for a quiet moment and
  // gives way to an alert or a noticer; staged here with everything else (held up), the worst case for its box. The
  // picture as taken at the gate, if it was.
  const p = g.photographer.cast[0];
  const taken = g.state.prints.find((q) => q.id === p.id);
  g.printHold = true;
  g.publish({ print: { id: p.id, file: p.file, kind: p.kind, caption: p.caption, line: p.line, url: taken?.url } });
  return true;
}

/** Every HUD box on screen: the fixed ones and the labels pinned to the world. */
function measure() {
  const visible = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.visibility !== 'hidden' && cs.display !== 'none' && r.width > 0 && r.height > 0;
  };
  const alpha = (colour) => {
    const m = /rgba?\(([^)]+)\)/.exec(colour);
    if (!m) return 1;
    const parts = m[1].split(/[,/]/).map((x) => parseFloat(x));
    return parts.length > 3 ? parts[3] : 1;
  };
  const boxes = [];
  for (const el of document.querySelectorAll('[data-hud], [data-label]')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    let smallest = Infinity;
    let hasText = false;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      hasText = true;
      smallest = Math.min(smallest, parseFloat(getComputedStyle(n.parentElement).fontSize));
    }
    // The plate behind the text: the box itself, or for a label its parts.
    const plates = el.dataset.hud ? [el] : [...el.children];
    boxes.push({
      name: el.dataset.hud ? el.dataset.hud : `label:${el.dataset.label}`,
      x: r.left,
      y: r.top,
      w: r.width,
      h: r.height,
      text: el.textContent.slice(0, 40),
      smallest: hasText ? smallest : null,
      plate: hasText ? Math.min(...plates.map((p) => alpha(getComputedStyle(p).backgroundColor))) : null,
    });
  }
  return { boxes, width: window.innerWidth, height: window.innerHeight };
}

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1024, height: 768 });
  // The picture is drawn coarse for this suite: it measures the HUD, and a full-size frame takes seconds to draw.
  await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));

  for (const [w, hgt] of SIZES) {
    const at = `${w}×${hgt}`;
    await page.setViewportSize({ width: w, height: hgt });
    await page.evaluate(() => {
      const g = window.__gull.game;
      g.frozen = false;
      g.messages.hold = false;
      g.startOperation('m1');
    });
    await waitGate(page, 'ready');
    await drawn(page, 3);

    // ---------------------------------------------------------------- i. the Ready card and the gull
    const gate = await page.evaluate(() => {
      const g = window.__gull.game;
      const gull = g.mission.gull;
      const s = g.view.screenOf(gull.pos.e, gull.pos.n, gull.pos.h);
      const c = document.querySelector('.gb-ready-card').getBoundingClientRect();
      const go = [...document.querySelectorAll('.gb-ready-card button')].find((b) => b.textContent.includes('Click to fly')).getBoundingClientRect();
      return { x: (s.x * 0.5 + 0.5) * window.innerWidth, y: (0.5 - s.y * 0.5) * window.innerHeight, behind: s.behind, card: { x: c.left, y: c.top, w: c.width, h: c.height }, goInView: go.top >= 0 && go.bottom <= window.innerHeight, width: window.innerWidth, height: window.innerHeight };
    });
    // The gull with room about it: a twelfth of the screen's height each way.
    const pad = gate.height / 12;
    const clear = gate.x + pad < gate.card.x || gate.x - pad > gate.card.x + gate.card.w || gate.y + pad < gate.card.y || gate.y - pad > gate.card.y + gate.card.h;
    const onScreen = !gate.behind && gate.x > 0 && gate.x < gate.width && gate.y > 0 && gate.y < gate.height;
    check(`i. ${at}: at the Ready gate the gull is on screen and the card is clear of it`, onScreen && clear && gate.goInView, `gull at ${Math.round(gate.x)},${Math.round(gate.y)}; card ${Math.round(gate.card.x)},${Math.round(gate.card.y)} ${Math.round(gate.card.w)}×${Math.round(gate.card.h)}`);
    // The card names the town and the year, over the town itself.
    const dateline = await page.evaluate(() => document.querySelector('.gb-ready-dateline')?.textContent ?? '');
    check(`i. ${at}: the Ready card says where and when`, /DARTMOUTH/.test(dateline) && /1967/.test(dateline), dateline);

    await page.evaluate(() => window.__gull.game.begin('keys'));
    await waitGate(page, 'flying');
    // File 1's lessons keep the gull's status off the screen (a quiet first minute); past them, it is there.
    const quiet = await page.evaluate(() => !document.querySelector('[data-hud="status"]'));
    check(`i. ${at}: in File 1's lessons the gull's status is not yet shown`, quiet);
    await page.evaluate(() => window.__gull.game.mission.skipTutorial());
    await waitFor(page, () => !!document.querySelector('.gb-readout'), null, 60000);
    const readout = await page.evaluate(() => document.querySelector('.gb-readout')?.textContent ?? '');
    const height = +(/Height\s*(\d+)\s*m/.exec(readout)?.[1] ?? -1);
    check(`i. ${at}: on the nest the readout gives the roof's height, not zero`, height >= 10 && height <= 25, readout);
    const place = await page.evaluate(() => document.querySelector('.gb-place')?.textContent ?? '');
    check(`i. ${at}: the HUD names where the gull is, and the town`, /Dartmouth/.test(place) && !/[{}]/.test(place), place);

    // ---------------------------------------------------------------- g. the busiest state
    // The full HUD: the quiet one puts most of this away at such a moment (h, below).
    await page.evaluate(() => window.__gull.game.updateSettings({ fullHud: true }));
    await page.evaluate(stage);
    const placed = await waitFor(page, () => getComputedStyle(document.querySelector('[data-label="borovsky"]') ?? document.body).visibility === 'visible' && !!document.querySelector('[data-label="borovsky"]') && document.querySelectorAll('[data-hud="noticer"]').length === 2, null, 180000);
    await drawn(page, 2);
    // The print slides in from the edge: measure it where it comes to rest.
    await waitFor(page, () => [...document.querySelectorAll('.gb-print-play')].every((el) => el.getAnimations().every((a) => a.playState === 'finished')), null, 60000);
    const m = await page.evaluate(measure);
    const names = m.boxes.map((b) => b.name);
    const want = ['status', 'wind', 'watch', 'orders', 'stamp', 'prompt', 'radio', 'label:borovsky', 'print', 'print-line'];
    const missing = want.filter((n) => !names.includes(n));
    const toasts = names.filter((n) => n === 'toast').length;
    const noticers = names.filter((n) => n === 'noticer').length;
    check(`g. ${at}: the busiest state is on screen`, placed && missing.length === 0 && toasts === 1 && noticers === 2, `${names.join(' ')}${missing.length ? ` — missing ${missing.join(' ')}` : ''}`);
    const seen = await page.evaluate(() => ({
      watch: document.querySelector('[data-hud="watch"]')?.textContent ?? '',
      urgent: !!document.querySelector('.gb-clock.gb-urgent'),
      chip: document.querySelector('.gb-chip')?.textContent ?? '',
      label: document.querySelector('[data-label="borovsky"]')?.textContent ?? '',
      wind: document.querySelector('[data-hud="wind"]')?.textContent ?? '',
    }));
    check(`g. ${at}: the wind mark gives the wind in knots and words, and a gust on its way`, /Wind \d+ kn · \w/.test(seen.wind) && /Gust in \d s/i.test(seen.wind), seen.wind);
    check(`g. ${at}: the clock, the ladder, the chip and the tell are the ones staged`, /Courier back.* 13\.30 · 0:\d\d/.test(seen.watch) && seen.urgent && /Alert: searching/i.test(seen.watch) && seen.chip.trim().length > 4 && /About to turn/.test(seen.label), `${seen.watch} | ${seen.chip} | ${seen.label}`);
    const off = m.boxes.filter((b) => b.x < -0.5 || b.y < -0.5 || b.x + b.w > m.width + 0.5 || b.y + b.h > m.height + 0.5);
    check(`g. ${at}: every HUD box is wholly on screen`, off.length === 0, off.map((b) => `${b.name} at ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w)}×${Math.round(b.h)}`).join('; '));
    const clashes = [];
    for (let i = 0; i < m.boxes.length; i++) {
      for (let j = i + 1; j < m.boxes.length; j++) {
        const a = m.boxes[i];
        const b = m.boxes[j];
        if (a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5) clashes.push(`${a.name} × ${b.name}`);
      }
    }
    check(`g. ${at}: no two HUD boxes intersect`, clashes.length === 0, clashes.length ? clashes.join('; ') : `${m.boxes.length} boxes`);
    const floor = hgt >= 1080 ? 16 : 14;
    const small = m.boxes.filter((b) => b.smallest !== null && b.smallest < floor - 0.01);
    check(`g. ${at}: HUD text is at least ${floor} px`, small.length === 0, small.length ? small.map((b) => `${b.name} ${b.smallest}px`).join('; ') : `smallest ${Math.min(...m.boxes.filter((b) => b.smallest !== null).map((b) => b.smallest)).toFixed(1)} px`);
    const thin = m.boxes.filter((b) => b.plate !== null && b.plate < 0.85);
    check(`g. ${at}: HUD text sits on a solid plate`, thin.length === 0, thin.map((b) => `${b.name} ${b.plate}`).join('; '));

    // ---------------------------------------------------------------- h. the same moment on the quiet HUD: the climax
    // (The bill a change of orders brings up has had its seconds: the staging skipped the lessons a moment ago.)
    await page.evaluate(() => { const g = window.__gull.game; g.updateSettings({ fullHud: false }); g.billUntil = -1; g.publishHud(g.mission); });
    await waitFor(page, () => !document.querySelector('[data-hud="orders"]'), null, 60000);
    await drawn(page, 2);
    const q = await page.evaluate(measure);
    const qNames = q.boxes.map((b) => b.name).filter((n) => n !== 'noticer' && !n.startsWith('label:'));
    const away = qNames.filter((n) => ['status', 'wind', 'orders', 'toast', 'print', 'print-line'].includes(n));
    check(`h. ${at}: at the climax the quiet HUD shows the clock, the alert and Mother, and at most five plates`, away.length === 0 && qNames.includes('watch') && qNames.includes('radio') && qNames.length <= 5, qNames.join(' '));

    await page.evaluate(() => {
      const g = window.__gull.game;
      g.frozen = false;
      g.messages.hold = false;
      g.printHold = false;
      g.publish({ print: undefined });
      g.toTitle();
    });
  }

  // ---------------------------------------------------------------- j. long texts are not lost under the fold (V-6)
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
    await foldCheck(`j. ${at}: the briefing`);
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
        await foldCheck(`j. ${at}: the ${how} ${kind}`);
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
