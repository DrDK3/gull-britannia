// End-to-end: the whole game with a gamepad alone. A fake pad in the standard mapping (navigator.getGamepads is
// replaced in the page, and gamepadconnected is dispatched) drives every step; the suite sends no key and no mouse
// event, and checks that none reached the page (a listener counts trusted keyboard, mouse and pointer events).
//
//  p1. No pad, no cost: before gamepadconnected nothing asks for a gamepad.
//  p2. Title: the focus is on File 1 with a visible ring (3:1 or better against the card) and the pad's prompt line;
//      the D-pad moves it, the credits open with A, scroll with the right stick and close with B; so does the survey's
//      logbook (Form 27G).
//  p3. File 1's briefing: A opens the full dossier, the right stick scrolls it, A on Begin goes to the Ready gate.
//  p4. Ready gate: B does nothing there (as Escape); A takes control with the pad.
//  p5. Pause (Menu) → the Settings page → a slider and a choice changed with left and right → B to the Ready gate
//      → A flies again; Menu pauses and Menu resumes.
//  p6. The end of File 1 (finished for the test, as a11yends does): intercept → results, each with A; the
//      share card saved with A; Form 7G opened with A and closed with B; B on the review goes to the title, where
//      File 2 is now open and the D-pad reaches it.
//  At the title, before and after File 1, and on both pages of its end, the D-pad reaches every button (O-130).
//  p7. The remapping screen: A on a pad binding waits (that A is not taken); a tap of B leaves it as it was; another
//      button binds; holding B binds B.
//  p8. A real key press hands the prompts back to the keyboard (sent last, after every no-key check).
//
// At every step: an element has the focus, it is inside the card on top, it has a ring, and no key or mouse event
// has been sent. Only File 1 is built.
//
//   node tests/e2e/padmenus.e2e.cjs <url>
const { launch, watchShaders, tally, waitFor, waitScreen, waitGate, sheetIs, drawn } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

const A = 0;
const B = 1;
const X = 2;
const MENU = 9;
const UP = 12;
const DOWN = 13;
const LEFT = 14;
const RIGHT = 15;

(async () => {
  const t0 = Date.now();
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 800, height: 450 } });
  // The fake pad and the input counter, before the game's own scripts run.
  await context.addInitScript(() => {
    const pad = { id: 'Test pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    window.__pad = pad;
    window.__padAsked = 0;
    navigator.getGamepads = () => {
      window.__padAsked++;
      // (the lead, B-39) A tapped button is down for one read and up at the next: see `tap`.
      for (const b of pad.buttons) {
        if (b.tap === 2) {
          b.pressed = false;
          b.value = 0;
          b.tap = 0;
          pad.timestamp++;
        } else if (b.tap === 1) b.tap = 2;
      }
      return [pad, null, null, null];
    };
    window.__inputs = { keys: 0, mouse: 0, what: [] };
    const count = (kind) => (e) => {
      if (!e.isTrusted) return;
      window.__inputs[kind]++;
      window.__inputs.what.push(e.type);
    };
    for (const t of ['keydown', 'keyup', 'keypress']) window.addEventListener(t, count('keys'), true);
    for (const t of ['mousedown', 'mouseup', 'click', 'pointerdown', 'pointerup', 'wheel', 'contextmenu']) window.addEventListener(t, count('mouse'), true);
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  await page.goto(url);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 360000, polling: 100 });
  await drawn(page, 2);

  // ------------------------------------------------------------------ helpers
  const setButton = (i, on) =>
    page.evaluate(
      ([i, on]) => {
        const b = window.__pad.buttons[i];
        b.pressed = on;
        b.value = on ? 1 : 0;
        window.__pad.timestamp++;
      },
      [i, on],
    );
  const setAxis = (i, v) => page.evaluate(([i, v]) => (window.__pad.axes[i] = v), [i, v]);
  /** Until the game has polled the pad once after now (the poll handles what it read before it returns). */
  const polled = async () => {
    const t = await page.evaluate(() => performance.now());
    return waitFor(page, (at) => window.__gull.game.padPolledAt > at, t, 60000, 15);
  };
  /**
   * A tap: down for one of the game's reads of the pad and up at the next, whatever the frames take. (the lead, B-39)
   * Pressed and let go from here, with the page asked in between whether it had polled, a tap lasted as long as the
   * page took to answer: where frames took a second the game read the D-pad as held past its repeat delay (0.4 s) and
   * moved the focus twice (`main` de1675b's first attempt, 30 December 2026: from Controls past Settings to the day's
   * orders, where A began a flight; on the lead's machine 32 of 105 checks failed so). Letting go from a timer in the
   * page was not enough either: two long frames can come before the timer does. So the stand-in pad lets go itself.
   * A button held on purpose (the binding by a held B, the sweeps) still uses `setButton`.
   */
  const tap = (i) =>
    page.evaluate(async (i) => {
      const b = window.__pad.buttons[i];
      b.pressed = true;
      b.value = 1;
      b.tap = 1;
      window.__pad.timestamp++;
      for (let k = 0; k < 12000 && b.tap; k++) await new Promise((ok) => setTimeout(ok, 5));
      return !b.tap;
    }, i);
  /** What has the focus, whether it is on the card on top with a ring, and what input has reached the page. */
  const focus = () =>
    page.evaluate(() => {
      const shown = (el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const top = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-pad-layer]')].filter(shown).pop();
      const a = document.activeElement;
      const cs = a ? getComputedStyle(a) : undefined;
      const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const lum = ([r, g, b]) => {
        const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      // What the ring is seen against: the nearest background behind the control's parent that is not see-through.
      let bg = [255, 255, 255];
      for (let e = a?.parentElement; e; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor;
        const alpha = (c.match(/[\d.]+/g) || [])[3];
        if (c !== 'transparent' && !(alpha !== undefined && +alpha < 0.5)) {
          bg = rgb(c);
          break;
        }
      }
      const ringContrast = cs ? (Math.max(lum(rgb(cs.outlineColor)), lum(bg)) + 0.05) / (Math.min(lum(rgb(cs.outlineColor)), lum(bg)) + 0.05) : 0;
      const name = a ? a.getAttribute('data-remap') || a.getAttribute('aria-label') || a.closest('label')?.textContent?.trim() || a.textContent.trim() : '';
      const g = window.__gull.game;
      return {
        name: name.replace(/\s+/g, ' ').slice(0, 80),
        inTop: !!top && !!a && a !== top && a !== document.body && top.contains(a),
        ring: !!cs && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 3,
        ringContrast: +ringContrast.toFixed(2),
        hints: !!top?.querySelector('[data-pad-hints]'),
        hintText: top?.querySelector('[data-pad-hints]')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
        keys: window.__inputs.keys,
        mouse: window.__inputs.mouse,
        screen: g.state.screen,
        gate: g.state.gate,
        device: g.state.device,
      };
    });
  /** The check made at every step: focus on the top card, visible, and nothing from the keyboard or mouse. */
  const ok = async (step) => {
    const f = await focus();
    check(`${step}: the focus is on the card on top, with a ring, and no key or mouse event was sent`, f.inTop && f.ring && f.keys === 0 && f.mouse === 0, `${f.name} | inTop ${f.inTop} ring ${f.ring} (${f.ringContrast}:1) keys ${f.keys} mouse ${f.mouse}`);
    return f;
  };
  /** Press a direction until the focus is on something whose name matches. */
  const focusTo = async (re, dir, max = 14) => {
    const trail = [];
    for (let i = 0; i <= max; i++) {
      const f = await focus();
      trail.push(f.name.slice(0, 30));
      if (re.test(f.name)) return f;
      if (i < max) await tap(dir);
    }
    // Where the focus went instead, so that a failure on CI says something.
    console.log(`  (looking for ${re} with button ${dir}, the focus went: ${trail.join(' > ')})`);
    return false;
  };
  /**
   * (landfall, O-130) Every button of the card on top, each reached with the D-pad alone: towards it, the long way of
   * the two first, and the other way where that does not move the focus. The names of those not reached.
   */
  const sweep = async () => {
    const n = await page.evaluate(() => {
      const top = [...document.querySelectorAll('[role="dialog"]')].filter((c) => c.getClientRects().length).pop();
      window.__sweep = [...top.querySelectorAll('button')].filter((b) => !b.disabled && b.getClientRects().length);
      return window.__sweep.length;
    });
    const missed = [];
    const trail = [];
    const got = new Set();
    const here = (k) =>
      page.evaluate((k) => {
        const r = (e) => e.getBoundingClientRect();
        const a = r(document.activeElement);
        const b = r(window.__sweep[k]);
        return { at: window.__sweep.indexOf(document.activeElement), dx: b.left + b.width / 2 - a.left - a.width / 2, dy: b.top + b.height / 2 - a.top - a.height / 2, name: window.__sweep[k].textContent.trim().slice(0, 24) };
      }, k);
    for (let k = 0; k < n; k++) {
      let h = await here(k);
      for (let i = 0; i < 24 && h.at !== k && !got.has(k); i++) {
        const down = h.dy > 0 ? DOWN : UP;
        const side = h.dx > 0 ? RIGHT : LEFT;
        const was = h.at;
        // Rows first; the last few tries go along the row first.
        const ways = Math.abs(h.dy) > 12 && i % 6 < 4 ? [down, side] : [side, down];
        for (const w of ways) {
          await tap(w);
          h = await here(k);
          trail.push(`${['up', 'down', 'left', 'right'][w - UP]}:${h.at}`);
          if (h.at >= 0) got.add(h.at);
          if (h.at !== was) break;
        }
      }
      if (h.at === k) got.add(k);
      if (!got.has(k)) missed.push(h.name);
    }
    if (missed.length) console.log(`  (the sweep went: ${trail.join(' ')})`);
    return { n, missed };
  };
  const state = (fn) => page.evaluate(fn);
  const TABS = ['controls', 'camera', 'display', 'sound', 'access', 'assists'];
  const tabNow = () => state(() => document.querySelector('.gb-settings')?.dataset.tab);
  /** With the focus on a settings tab: left or right along the tabs until `id` is chosen. */
  const toTab = async (id) => {
    for (let i = 0; i < 8; i++) {
      const now = await tabNow();
      if (now === id) return true;
      await tap(TABS.indexOf(now) < TABS.indexOf(id) ? RIGHT : LEFT);
    }
    return (await tabNow()) === id;
  };

  // ------------------------------------------------------------------ p1. no pad, no cost
  const asked = await state(() => ({ asked: window.__padAsked, seen: window.__gull.game.padSeen }));
  check('p1. before a pad is connected, nothing asks for one', asked.asked === 0 && asked.seen === false, JSON.stringify(asked));
  await page.evaluate(() => window.dispatchEvent(new Event('gamepadconnected')));
  await polled();
  check('p1. once connected, the pad is polled', (await state(() => window.__padAsked)) > 0);

  // ------------------------------------------------------------------ p2. the title
  let f = await focus();
  check('p2. title: File 1 has the focus when it opens', /File 1/.test(f.name), f.name);
  await tap(DOWN);
  f = await ok('p2. title, D-pad down');
  check('p2. title: down moves on from File 1, and the pad was used last', !/File 1/.test(f.name) && f.device === 'pad', `${f.name} (${f.device})`);
  check('p2. title: the pad’s prompt line names its buttons', f.hints && /A choose/.test(f.hintText) && /D-pad move/.test(f.hintText), f.hintText);
  check('p2. title: the focus ring has 3:1 or more against the card', f.ringContrast >= 3, `${f.ringContrast}:1`);
  await tap(UP);
  f = await ok('p2. title, D-pad up');
  check('p2. title: up comes back to File 1', /File 1/.test(f.name), f.name);
  const stranger = await sweep();
  check('p2. title before File 1: the D-pad reaches every button, and there are only six', stranger.n === 6 && stranger.missed.length === 0, `${stranger.n}; missed: ${stranger.missed.join(', ')}`);
  await focusTo(/File 1/, UP, 8);
  // Credits: A opens, the right stick scrolls, B closes.
  // (badges) Controls, Settings and Credits are three to a row, at the foot: down to Controls, and along the row.
  check('p2. the D-pad reaches Credits', !!((await focusTo(/^Controls/, DOWN, 16)) && (await focusTo(/^Credits/, RIGHT, 3))));
  await tap(A);
  await ok('p2. credits');
  const top0 = await state(() => document.querySelector('.gb-card').scrollTop);
  await setAxis(3, 1);
  for (let i = 0; i < 4; i++) await polled();
  await setAxis(3, 0);
  await polled();
  const top1 = await state(() => document.querySelector('.gb-card').scrollTop);
  check('p2. credits: the right stick scrolls the card', top1 > top0, `${top0} → ${top1}`);
  await tap(B);
  f = await ok('p2. credits closed with B');
  check('p2. B goes back to the title’s menu', /Free flight|File|Credits|Operations/.test(f.name) && (await state(() => !!document.querySelector('.gb-menu') && !document.querySelector('.gb-credits-full'))), f.name);
  // The survey's logbook (Form 27G): A opens it, the right stick scrolls it, B closes it.
  // On a short screen the two forms share a row (review 1210, S-1: the title fits 960×540), so the logbook may be to the
  // right of Form 7G.
  // (landfall, O-130) It is offered once there is something in it: a station fixed, for the test.
  await page.evaluate(() => window.__gull.game.publish({ survey: { fixed: ['pontoon'], memos: [] } }));
  await waitFor(page, () => !!document.querySelector('[data-logbook]'), null, 15000);
  check('p2. the D-pad reaches the survey’s logbook', !!((await focusTo(/^Form 27G/, DOWN, 16)) || (await focusTo(/^Form 27G/, UP, 16)) || ((await focusTo(/^Form 7G/, UP, 16)) && (await focusTo(/^Form 27G/, RIGHT, 2)))));
  await tap(A);
  check('p2. A opens the logbook', await waitFor(page, () => !!document.querySelector('.gb-logbook-sheet [data-station]'), null, 15000));
  await ok('p2. logbook');
  const l0 = await state(() => document.querySelector('.gb-sheet-body').scrollTop);
  await setAxis(3, 1);
  for (let i = 0; i < 4; i++) await polled();
  await setAxis(3, 0);
  await polled();
  const l1 = await state(() => document.querySelector('.gb-sheet-body').scrollTop);
  check('p2. the right stick scrolls the logbook', l1 > l0, `${l0} → ${l1}`);
  await tap(B);
  check('p2. B closes the logbook', await waitFor(page, () => !document.querySelector('.gb-logbook-sheet') && !!document.querySelector('.gb-menu'), null, 15000));
  await ok('p2. back from the logbook');
  await page.evaluate(() => window.__gull.game.publish({ survey: { fixed: [], memos: [] } }));
  check('p2. the D-pad reaches File 1 again', !!(await focusTo(/File 1/, UP)));
  await tap(A);

  // ------------------------------------------------------------------ p3. File 1's briefing
  check('p3. A on File 1 opens its briefing', await waitScreen(page, 'briefing', 30000));
  f = await ok('p3. briefing');
  check('p3. briefing: Begin has the focus, and the prompt line is there', /Begin operation/.test(f.name) && f.hints, `${f.name} | ${f.hintText}`);
  check('p3. briefing: the D-pad reaches Read full dossier', !!(await focusTo(/Read full dossier/, UP)));
  await tap(A);
  check('p3. A opens the full dossier', await waitFor(page, () => !!document.querySelector('.gb-brief-full'), null, 15000));
  await ok('p3. full dossier');
  const b0 = await state(() => document.querySelector('.gb-sheet-body').scrollTop);
  await setAxis(3, 1);
  for (let i = 0; i < 4; i++) await polled();
  await setAxis(3, 0);
  await polled();
  const b1 = await state(() => document.querySelector('.gb-sheet-body').scrollTop);
  check('p3. the right stick scrolls the dossier', b1 > b0, `${b0} → ${b1}`);
  check('p3. the D-pad reaches Begin operation', !!(await focusTo(/Begin operation/, DOWN)));
  await tap(A);

  // ------------------------------------------------------------------ p4. the Ready gate
  check('p4. A on Begin goes to the Ready gate', await waitGate(page, 'ready', 60000));
  f = await ok('p4. Ready gate');
  check('p4. Ready gate: the fly button has the focus, the prompt line has no Back', /^Fly$/.test(f.name.trim()) && f.hints && !/go back/.test(f.hintText), `${f.name} | ${f.hintText}`);
  check('p4. Ready gate: the focus ring has 3:1 or more against the plate', f.ringContrast >= 3, `${f.ringContrast}:1`);
  await tap(B);
  check('p4. B at the Ready gate does nothing (as Escape)', (await state(() => window.__gull.game.state.gate)) === 'ready');
  await tap(A);
  check('p4. A takes control with the pad', await waitGate(page, 'flying', 20000));
  check('p4. flying with the pad profile', (await state(() => window.__gull.game.state.inputMode)) === 'pad');

  // ------------------------------------------------------------------ p5. pause, settings
  await tap(MENU);
  check('p5. Menu pauses', await waitGate(page, 'paused', 20000));
  f = await ok('p5. pause menu');
  check('p5. pause: Resume has the focus', /Resume/.test(f.name), f.name);
  check('p5. the D-pad reaches the notebook’s tabs', !!(await focusTo(/^Orders$/, DOWN)));
  await focusTo(/^Settings$/, RIGHT, 5); // (badges) six pages in the notebook: five to the right of the first
  check('p5. right along the tabs opens the Settings page', (await state(() => window.__gull.game.state.pauseTab)) === 'settings');
  await ok('p5. Settings page');
  // Down into the settings' own tabs, along them to Sound, down to the master volume, and right.
  check('p5. the D-pad reaches the settings’ tabs', !!(await focusTo(/^(Controls|Camera and comfort|Display|Sound|Accessibility|Assists)$/, DOWN, 3)));
  check('p5. left and right choose the Sound tab', await toTab('sound'));
  check('p5. the D-pad reaches Master volume', !!(await focusTo(/^Master volume/, DOWN, 3)));
  await ok('p5. a slider');
  const vol0 = await state(() => window.__gull.game.state.settings.master);
  await tap(RIGHT);
  await tap(LEFT);
  await tap(LEFT);
  const vol1 = await state(() => window.__gull.game.state.settings.master);
  check('p5. right then left twice moves the slider one step down', Math.abs(vol1 - Math.max(0, vol0 - 0.05)) < 1e-6, `${vol0} → ${vol1}`);
  check('p5. up from the slider goes back to the tabs', !!(await focusTo(/^Sound$/, UP, 3)));
  await tap(RIGHT);
  check('p5. right chooses Accessibility', (await state(() => document.querySelector('.gb-settings')?.dataset.tab)) === 'access');
  check('p5. the D-pad reaches Subtitle background', !!(await focusTo(/^Subtitle background/, DOWN, 5)));
  await ok('p5. a choice');
  const bg0 = await state(() => window.__gull.game.state.settings.subtitleBg);
  await tap(RIGHT);
  const bg1 = await state(() => window.__gull.game.state.settings.subtitleBg);
  check('p5. right changes the subtitle background', bg0 !== bg1, `${bg0} → ${bg1}`);
  await tap(A);
  const bg2 = await state(() => window.__gull.game.state.settings.subtitleBg);
  check('p5. A moves the choice on again', bg2 !== bg1, `${bg1} → ${bg2}`);
  await tap(B);
  check('p5. B in the pause menu goes back to the Ready gate (as Escape)', await waitGate(page, 'ready', 20000));
  await ok('p5. Ready gate again');
  await tap(A);
  check('p5. A flies again', await waitGate(page, 'flying', 20000));
  await tap(MENU);
  await waitGate(page, 'paused', 20000);
  await tap(MENU);
  check('p5. Menu pauses and Menu resumes', await waitGate(page, 'flying', 20000));

  // ------------------------------------------------------------------ p6. the end of the file
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    const m = g.mission;
    m.skipTutorial();
    m.delivered = true;
    m.lunchDone = true;
    for (let i = 0; i < 600 && g.state.screen !== 'results'; i++) g.step(1 / 60);
    g.frozen = false;
  });
  check('p6. the end of the file comes up', await waitScreen(page, 'results', 30000));
  for (const kind of ['intercept']) {
    check(`p6. the ${kind}`, await sheetIs(page, kind));
    f = await ok(`p6. ${kind}`);
    check(`p6. ${kind}: its way on has the focus, with the prompt line`, /On to the/.test(f.name) && f.hints && /go back/.test(f.hintText), `${f.name} | ${f.hintText}`);
    const all = await sweep();
    check(`p6. ${kind}: the D-pad reaches every button`, all.n === 2 && all.missed.length === 0, `${all.n}; missed: ${all.missed.join(', ')}`);
    await focusTo(/On to the results/, LEFT, 3);
    await tap(A);
  }
  check('p6. the review', await sheetIs(page, 'review'));
  f = await ok('p6. review');
  check('p6. review: Proceed to File 2 has the focus', /Proceed to File 2/.test(f.name), f.name);
  const onResults = await sweep();
  check('p6. review: the D-pad reaches every button', onResults.n >= 6 && onResults.missed.length === 0, `${onResults.n}; missed: ${onResults.missed.join(', ')}`);
  await focusTo(/Proceed to File 2/, DOWN, 12);
  check('p6. the D-pad reaches Save card (up to the share row, then right)', !!(await focusTo(/^Copy result$/, UP, 4)) && !!(await focusTo(/^Save card$/, RIGHT, 2)));
  await tap(A);
  check('p6. A saves the share card', await waitFor(page, () => !!window.__gull.lastCard, null, 60000));
  await ok('p6. card saved');
  // (the lead, B-39) Along the foot from its first button; where the foot is two rows (it is one or two by the
  // machine's fonts), down to the second and along that. Down first, on a foot of one row, goes round to the head of
  // the card (as Tab does), and no step sideways leaves the line that is there.
  const toForm = async () => {
    if (await focusTo(/^Form 7G$/, RIGHT, 4)) return true;
    await tap(DOWN);
    return !!(await focusTo(/^Form 7G$/, RIGHT, 4)) || !!(await focusTo(/^Form 7G$/, LEFT, 4));
  };
  check('p6. the D-pad reaches Form 7G (along the foot, or down to its second row and along)', await toForm());
  await tap(A);
  check('p6. A opens Form 7G', await sheetIs(page, 'form'));
  await ok('p6. Form 7G');
  await tap(B);
  check('p6. B closes Form 7G, back to the review', await sheetIs(page, 'review'));
  await ok('p6. review again');
  await tap(B);
  check('p6. B on the review goes to the title', await waitScreen(page, 'title', 30000));
  await ok('p6. title after the file');
  const onTitle = await sweep();
  check('p6. title after File 1: the D-pad reaches every button', onTitle.n >= 11 && onTitle.missed.length === 0, `${onTitle.n}; missed: ${onTitle.missed.join(', ')}`);
  await focusTo(/File 1: /, UP, 14);
  check('p6. the next file is open and the D-pad reaches it', !!(await focusTo(/File 2/, DOWN, 3)));
  // (sitting, D174) The file just closed can be sat again: its button is beside it, and A opens the second briefing.
  check('p6. the D-pad reaches File 1’s second sitting', !!(await focusTo(/File 1\b/, UP, 3)) && !!(await focusTo(/^File 1, second sitting/, RIGHT, 2)), (await focus()).name);
  await ok('p6. the second sitting’s button');
  await tap(A);
  check('p6. A opens the second sitting’s briefing', (await waitScreen(page, 'briefing', 30000)) && (await state(() => /second sitting/i.test(document.querySelector('.gb-stamp')?.textContent ?? ''))));
  await ok('p6. the second briefing');
  await tap(B);
  check('p6. B goes back to the cabinet', await waitScreen(page, 'title', 30000));

  // ------------------------------------------------------------------ p7. remapping with the pad
  // Controls and Settings share a row (review 1210, S-1): to Controls, then right.
  check('p7. the D-pad reaches Settings', !!((await focusTo(/^Controls$/, DOWN, 12)) && (await focusTo(/^Settings$/, RIGHT, 2))));
  await tap(A);
  await waitFor(page, () => !!document.querySelector('.gb-settings'), null, 15000);
  await ok('p7. settings from the title');
  // To the Controls tab, then down to flap's controller binding.
  // From Back (the foot), down wraps round to the first control: the chosen settings tab.
  check('p7. down from Back wraps round to the settings’ tabs', !!(await focusTo(/^(Controls|Camera and comfort|Display|Sound|Accessibility|Assists)$/, DOWN, 2)));
  check('p7. the Controls tab', await toTab('controls'));
  // Down into the table, right to the controller's column, then down that column to flap.
  const inTable = !!(await focusTo(/^[a-z]+:(keys|pad):\d$/, DOWN, 12));
  const inPad = inTable && !!(await focusTo(/:pad:0$/, RIGHT, 3));
  check('p7. the D-pad reaches flap’s controller binding, down the controller’s column', inPad && !!(await focusTo(/^flap:pad:0$/, DOWN, 8)), (await focus()).name);
  await tap(A);
  const waiting = await state(() => document.querySelector('[data-remap-waiting]')?.textContent ?? '');
  check('p7. A starts the wait, and that A is not taken as the binding', /Press a button on the controller/.test(waiting) && (await state(() => window.__gull.game.input.pad.flap[0])) === 'Pad0', waiting);
  check('p7. the screen says the rule for B in words', /Tap B to leave it as it was, or hold B to use it/.test(waiting), waiting);
  await tap(B);
  const left = await state(() => ({ waiting: !!document.querySelector('[data-remap-waiting]'), flap: window.__gull.game.input.pad.flap[0], status: document.querySelector('.gb-remap-status')?.textContent }));
  check('p7. a tap of B leaves it as it was', !left.waiting && left.flap === 'Pad0' && /Left as it was/.test(left.status), JSON.stringify(left));
  check('p7. B there did not close the settings', await state(() => !!document.querySelector('.gb-settings')));
  await tap(A);
  await tap(X);
  check('p7. another button binds', (await state(() => window.__gull.game.input.pad.flap[0])) === 'Pad2');
  await ok('p7. after binding');
  await tap(A);
  await setButton(B, true);
  const held = await waitFor(page, () => window.__gull.game.input.pad.flap[0] === 'Pad1', null, 20000);
  await setButton(B, false);
  await polled();
  check('p7. holding B binds B', !!held && (await state(() => window.__gull.game.input.pad.flap[0])) === 'Pad1');
  check('p7. still on the settings after the hold', await state(() => !!document.querySelector('.gb-settings')));
  // Put the defaults back, by pad: Reset to defaults.
  check('p7. the D-pad reaches Reset to defaults', !!(await focusTo(/^Reset to defaults$/, DOWN, 40)));
  await tap(A);
  check('p7. A resets the bindings', (await state(() => window.__gull.game.input.pad.flap[0])) === 'Pad0');
  await ok('p7. reset');
  await tap(B);
  check('p7. B leaves the settings for the title’s menu', await waitFor(page, () => !document.querySelector('.gb-settings') && !!document.querySelector('.gb-menu'), null, 15000));
  await ok('p7. title');

  // ------------------------------------------------------------------ p8. the keyboard again
  const before = await focus();
  check('p8. no key or mouse event in the whole walk', before.keys === 0 && before.mouse === 0, `keys ${before.keys}, mouse ${before.mouse}`);
  await page.keyboard.press('Shift');
  const after = await waitFor(page, () => window.__gull.game.state.device === 'keys' && !document.querySelector('[data-pad-hints]'), null, 15000);
  check('p8. a key press hands the prompts back to the keyboard', !!after);

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  console.log(`(the walk took ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  await browser.close();
  process.exit(finish());
})();
