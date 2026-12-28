// End-to-end: a finger, from the link to a finished file (review 11, C-1). No key and no mouse at any point.
//
//  On a telephone's glass on its side (844×390, touch) the page opens on the landing page, "Try anyway" loads the town,
//  File 1 is opened, begun and flown to its end with the buttons on the glass, its last sheet offers File 2, and one
//  survey station is fixed in free flight. (The other files' own buttons are the `touch2` suite's.) On the way: Pause and Resume, the card that asks for the telephone to be turned, that
//  no plate lies under a thumb at 844×390 and 667×375, and an axe scan of the flying HUD with its buttons up.
//
//   node tests/e2e/touch.e2e.cjs <url>        SHOTS=<dir> keeps a picture of the glass in flight
//
// The two thumbs, and the player who has them, are thumbs.cjs.
const zlib = require('zlib');
const { launch, tally, waitFor, waitGate, waitScreen, drawn, still, scanner, watchShaders } = require('./lib.cjs');
const { thumbs, TOUCH } = require('./thumbs.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, ...TOUCH });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  const wire = [];
  const weigh = async (r) => {
    const body = await r.body().catch(() => undefined);
    // GitHub Pages sends text compressed and pictures and fonts as they are.
    if (body) wire.push(/javascript|css|html|json|svg/.test(r.headers()['content-type'] ?? '') ? zlib.gzipSync(body).length : body.length);
  };
  page.on('response', weigh);
  await page.goto(url);
  const { put, lift, tap, fly, apart, wake } = await thumbs(context, page);
  const centre = (sel) =>
    page.evaluate((q) => {
      const r = document.querySelector(q)?.getBoundingClientRect();
      return r && { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    }, sel);

  // ---------------------------------------------------------------- the front door
  check('a finger is shown the landing page', await waitFor(page, () => document.querySelector('[data-landing]')?.dataset.landing === 'finger', null, 20000));
  const front = await page.evaluate(() => ({ film: document.querySelector('[data-film]')?.networkState, words: document.body.innerText }));
  check('it says what a thumb can fly before it is asked to choose', /on its side/.test(front.words) && /Every file can be flown on the glass/.test(front.words) && /free flight/.test(front.words));
  await tap('Try anyway');
  await waitFor(page, () => ['title', 'error'].includes(window.__gull?.game.state.screen), null, 360000, 200);
  await page.waitForTimeout(500);
  page.off('response', weigh);
  const mb = wire.reduce((a, b) => a + b, 0) / 1e6;
  const said = parseFloat(/about ([\d.]+)\sMB/.exec(front.words)?.[1] ?? '0');
  check('the download is what the page said it was', Math.abs(mb - said) < 0.5, `${mb.toFixed(2)} MB from the link to the title; the page says ${said}`);

  // ---------------------------------------------------------------- the title, the briefing, the Ready card
  const files = await page.evaluate(() => [...document.querySelectorAll('.gb-menu-files > button')].map((b) => [b.textContent.trim().slice(0, 7), b.disabled]));
  check('the title offers File 1, and says how the others are opened', files.length === 6 && files.every(([, off], i) => off === i > 0) && (await page.evaluate(() => /Finish the previous operation/.test(document.querySelector('.gb-locked-note')?.textContent ?? ''))), JSON.stringify(files));
  check('and starts on the smooth picture', await page.evaluate(() => window.__gull.game.state.graphics === 'performance'));
  await tap('File 1');
  await waitScreen(page, 'briefing');
  await tap('Begin operation');
  check('the Ready card is up', await waitGate(page, 'ready', 60000));
  check('and tells the thumbs what they do', await waitFor(page, () => /Left thumb/.test(document.querySelector('#gb-ready-how')?.textContent ?? ''), null, 10000));

  // Upright, it waits.
  await page.setViewportSize({ width: 390, height: 844 });
  check('held upright, a card asks for it to be turned, and there is no way to fly', await waitFor(page, () => !!document.querySelector('[data-turn]') && !document.querySelector('.gb-go'), null, 60000));
  await page.setViewportSize({ width: 844, height: 390 });
  await waitFor(page, () => !document.querySelector('[data-turn]'), null, 60000);
  await tap('Tap to fly');
  check('a tap flies it, and no pointer is captured', (await waitGate(page, 'flying', 30000)) && (await page.evaluate(() => !document.pointerLockElement && window.__gull.game.state.inputMode === 'touch')));
  await drawn(page, 2);
  const buttons = await page.evaluate(() => [...document.querySelectorAll('.gb-thumb')].map((b) => ({ id: b.dataset.touch, w: b.offsetWidth, h: b.offsetHeight, name: b.innerText.split('\n')[0] })));
  check('before its lessons a nest has Flap, Scout, the Beak and Pause, each 64 px or more, and no Go', buttons.map((b) => b.id).join(' ') === 'flap scout interact pause' && buttons.every((b) => b.w >= 64 && b.h >= 64), JSON.stringify(buttons));

  // ---------------------------------------------------------------- flying
  const meetings = new Set();
  const lit = new Set();
  const most = new Set();
  let n = 0;
  let scanned = false;
  let s = await fly(
    420,
    () => false,
    async (now) => {
      // The scan, with the buttons up and an ordinary minute's plates: here, where no frame is being drawn.
      if (!scanned && now.t > 45 && now.prompt) {
        scanned = true;
        await scanner(page, check, 'touch:')('the flying HUD with its buttons up');
      }
      most.add(Object.keys(now.buttons).length);
      if (now.buttons.forward) most.add('Go');
      if (n++ % 7) return;
      for (const b of (await apart()).bad) meetings.add(b);
      const l = await page.evaluate(() => document.querySelector('.gb-thumb-act.gb-thumb-live')?.innerText.replace('\n', ' '));
      if (l) lit.add(l);
    },
  );
  check('File 1 is finished with two thumbs', !s.running && s.outcome === 'complete', `${s.running ? 'still flying' : s.outcome}, ${s.t.toFixed(0)} s of the file's clock, ${s.tumbles} tumbles; the last prompt "${s.prompt}"`);
  check('the one button that changes was lit for what the prompt named', [...lit].some((x) => /^Beak/.test(x)), [...lit].join(', '));
  check('no plate lay on another or under a button, all the way', meetings.size === 0, [...meetings].join(', ').slice(0, 300));

  check('Go comes with its lesson, and there are never more than five buttons', most.has('Go') && Math.max(...[...most].filter((x) => x !== 'Go')) <= 5, [...most].join(', '));

  // ---------------------------------------------------------------- the end of the file, and on to free flight
  if (s.running) throw new Error('File 1 was not finished: nothing after it can be tried');
  await wake();
  check('its last sheet comes', await waitScreen(page, 'results', 60000));
  for (let i = 0; i < 4 && !(await page.evaluate(() => /Proceed to File 2/.test(document.body.innerText))); i++) {
    await page.evaluate(() => (document.querySelector('.gb-sheet-foot button.gb-primary, .gb-sheet-foot button').dataset.next = '1'));
    const b = await centre('[data-next="1"]');
    await put('tap', b.x, b.y);
    await lift('tap');
    await page.waitForTimeout(600);
  }
  // handoff: (firstweek) The marker on the survey, not on the day's orders: which order comes first is the calendar's, and
  // on a day that began with a ride or a sighting no station was fixed.
  await page.evaluate(() => window.__gull.game.updateSettings({ ordersPin: false }));
  check('and File 2 is what it offers', await page.evaluate(() => /Proceed to File 2/.test(document.querySelector('.gb-sheet-foot .gb-primary')?.textContent ?? '')));
  // The title and the weather with the picture held: every frame behind them is seconds on a software renderer.
  await page.evaluate(() => cancelAnimationFrame(window.__gull.game.raf));
  await tap('Title screen');
  await waitScreen(page, 'title', 30000);
  check('the title has File 2 open, and File 1 for a second sitting', await waitFor(page, () => !document.querySelectorAll('.gb-menu-files button')[2]?.disabled && !!document.querySelector('[data-again="m1"]'), null, 10000));
  await tap('Free flight');
  await tap('[data-weather="breeze"]');
  check('and free flight is there', (await waitGate(page, 'ready', 60000)) && (await page.evaluate(() => window.__gull.game.state.operation === 'free')));
  await tap('Tap to fly');
  await waitGate(page, 'flying', 30000);
  const before = await page.evaluate(() => window.__gull.game.state.survey.fixed.length);
  s = await fly(240, (x) => x.fixed > before);
  check('a survey station is fixed in free flight', s.fixed > before, `${s.fixed} after ${s.t.toFixed(0)} s`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/touch.png`, timeout: 300000 });

  // The tallest stack over the longest prompt, put up by hand with the picture held (the game is frozen after `fly`):
  // the ladder, a stamp or the last words and an award, 138 characters of Mother's and a toast, over a prompt of three
  // or four lines. On 25 December the publish stopped on "toast over prompt" in the flight above, which meets this only
  // by chance. What would lie on the prompt gives way to it (Hud.tsx, giveWay), and is back when there is room.
  const crowd = (top, long) =>
    page.evaluate(
      async ({ top, long }) => {
        const g = window.__gull.game;
        const M = g.messages;
        M.clear(true);
        g.mission.radioCleared();
        M.radio('MOTHER', 'The Embankment is watched from the station roof, so keep to the lee of the lamp and do not, on any account, stop to eat on the way back.', 'urgent');
        M.toast('A woman in a deckchair throws the crust of a fish paste sandwich at you, and it lands by the lamp', 'warn');
        if (top === 'stamp') M.alert('SEEN AT THE TABLE', 'bad', 5);
        M.setPrompt({ id: 'crowd', text: long ? 'Go: {flap} off the gutter, down to the table while his back is turned, {interact} to take the list, then away low over the water to the nest' : 'Hold {land}', kind: 'lesson', nudged: false });
        M.step(0.05);
        // handoff: (orders) a pass of the jets under way when the picture was held kept its warning on the watch, a third line up there.
        const hud = { ...g.state.hud, cue: undefined, debrief: top === 'award', alert: top === 'stamp' ? { ...g.state.hud.alert, level: 2, name: 'Suspicious', why: 'seen at the table', progress: 0.5 } : g.state.hud.alert };
        g.publish({ msg: M.view, hud, medal: top === 'award' ? { id: 'file.m1', cls: 1 } : undefined });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const shown = (k) => {
          const e = document.querySelector(`.gb-hudroot [data-hud="${k}"]`);
          return !!e && !e.dataset.gaveWay && e.getBoundingClientRect().height > 2;
        };
        return { radio: shown('radio'), prompt: shown('prompt'), toast: shown('toast'), watch: shown('watch'), over: document.querySelector('.gb-hudroot [data-hud="watch"]')?.textContent ?? '', gone: [...document.querySelectorAll('[data-gave-way]')].map((e) => e.dataset.hud).join(' ') };
      },
      { top, long },
    );
  for (const [w, h] of [[844, 390], [667, 375]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    for (const top of ['stamp', 'award']) {
      const c = await crowd(top, true);
      const a = await apart();
      check(`at ${w}×${h}, a full stack (${top}) over a long prompt: nothing lies on it, and the radio and the prompt are whole`, a.bad.length === 0 && c.radio && c.prompt && (top !== 'stamp' || c.watch), `${a.bad.join(', ') || 'apart'}; gave way: ${c.gone || 'nothing'}; the watch: ${c.over || 'none'}`);
    }
    const roomy = await crowd('none', false);
    check(`at ${w}×${h}, with room again the toast is back`, roomy.toast && roomy.radio && !roomy.gone && (await apart()).bad.length === 0, `gave way: ${roomy.gone || 'nothing'}`);
  }
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.messages.clear(true);
    g.mission.radioCleared();
    g.publishHud(g.mission);
  });
  const small = await still(page, apart);
  check('at 667×375 nothing lies on anything either', small.bad.length === 0, small.bad.join(', ') || small.seen.join(', '));
  await wake();

  // ---------------------------------------------------------------- pause
  // On a shared runner the first tap after the picture was held and the glass resized has once not taken (the branch
  // agent/record, 25 December): a second is tried only if the game is still flying ten seconds on, and the log says so.
  let taps = 0;
  let paused = false;
  for (; taps < 2 && !paused; ) {
    const p = await centre('[data-touch="pause"]');
    await put('tap', p.x, p.y);
    await lift('tap');
    taps++;
    paused = await waitGate(page, 'paused', taps === 1 ? 10000 : 30000);
  }
  check('Pause pauses', paused, taps === 1 ? '' : 'on the second tap');
  await tap('Resume');
  check('and Resume goes on, with the thumbs', (await waitGate(page, 'flying', 30000)) && (await page.evaluate(() => window.__gull.game.state.inputMode === 'touch')));
  await page.setViewportSize({ width: 375, height: 667 });
  // These two failed together once on a slow runner and passed on the same code at the next attempt (the lead's branch,
  // 26 December 2026), and the log could not say why: so each now says what the glass was when it failed, and the page
  // has twenty seconds to be laid out to the new glass before its zoom is read.
  const glass = () =>
    page.evaluate(() => ({ w: innerWidth, h: innerHeight, scale: +(visualViewport?.scale ?? 1).toFixed(3), top: document.scrollingElement.scrollTop, gate: window.__gull.game.state.gate, upright: window.__gull.game.state.upright, card: !!document.querySelector('[data-turn]') }));
  const isTurned = async (ms) => (await waitGate(page, 'paused', ms)) && (await waitFor(page, () => !!document.querySelector('[data-turn]'), null, 10000));
  let turned = await isTurned(30000);
  // The limit is for the machine and not for the game: on 27 December 2026 a slow runner was still laying the page out
  // after 30 s (the glass read 694×1235 at a zoom of 0.56, still flying), the next check found it paused at 375×667,
  // and a publish was lost to it. One more wait, and the log says what the glass was at the first.
  let late = '';
  if (!turned) {
    late = JSON.stringify(await glass());
    turned = await isTurned(45000);
  }
  check('turned upright in flight, it pauses and says why', turned, turned ? (late ? `late: after 30 s the glass was ${late}` : '') : JSON.stringify(await glass()));
  await waitFor(page, () => Math.abs((visualViewport?.scale ?? 1) - 1) < 0.01 && document.scrollingElement.scrollTop === 0, null, 20000);
  const last = await glass();
  check('the page was never zoomed or scrolled', Math.abs(last.scale - 1) < 0.01 && last.top === 0, JSON.stringify(last));
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
