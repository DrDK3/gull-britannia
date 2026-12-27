// End-to-end: a finger, from the link to a finished file (review 11, C-1). No key and no mouse at any point.
//
//  On a telephone's glass on its side (844×390, touch) the page opens on the landing page, "Try anyway" loads the town,
//  File 1 is opened, begun and flown to its end with the buttons on the glass, its last sheet offers free flight, and one
//  survey station is fixed there. On the way: Pause and Resume, the card that asks for the telephone to be turned, that
//  no plate lies under a thumb at 844×390 and 667×375, and an axe scan of the flying HUD with its buttons up.
//
//   node tests/e2e/touch.e2e.cjs <url>        SHOTS=<dir> keeps a picture of the glass in flight
//
// The touches are the browser's own (Input.dispatchTouchEvent), two thumbs at a time. The game's clock is stepped by the
// script while they are down, with the picture held still, as the keyboard suite does it. The script decides only from
// what the glass shows (the prompt's words, which button is lit) and where the marker is from the view, as a player does.
const zlib = require('zlib');
const { launch, tally, waitFor, waitGate, waitScreen, drawn, still, scanner, watchShaders } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

/** The stick's reach, its dead middle and its curve (src/gull/app/touch.ts), read backwards: how far to slide for a turn. */
const slideFor = (v) => (Math.abs(v) < 0.02 ? 0 : Math.sign(v) * 56 * (0.15 + 0.85 * Math.pow(Math.min(1, Math.abs(v)), 1 / 1.6)));
const LOOK_RATE = 2.2;
const CHUNK = 0.2;

(async () => {
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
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
  const cdp = await context.newCDPSession(page);

  // ---------------------------------------------------------------- two thumbs
  const down = new Map();
  const FINGER = { tap: 1, left: 2, right: 3 };
  const points = () => [...down].map(([id, p]) => ({ x: p.x, y: p.y, id: FINGER[id] }));
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : points() });
  const put = async (id, x, y) => {
    const had = down.get(id);
    if (had && had.x === x && had.y === y) return;
    down.set(id, { x, y });
    await send(had ? 'touchMove' : 'touchStart');
  };
  // The protocol can only lift every finger at once: the one that stays comes down again where it was (the left thumb by
  // way of its stick's middle, or its stick would start from there).
  const LEFT = { x: 150, y: 250 };
  const lift = async (id) => {
    if (!down.delete(id)) return;
    const stay = [...down];
    down.clear();
    await send('touchEnd');
    for (const [k, p] of stay) {
      if (k === 'left') await put(k, LEFT.x, LEFT.y);
      await put(k, p.x, p.y);
    }
  };
  const centre = (sel) =>
    page.evaluate((s) => {
      const r = document.querySelector(s)?.getBoundingClientRect();
      return r && { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    }, sel);
  /** Tap a button by its words, as soon as it is there (lib.cjs clickNow, with a finger). */
  const tap = async (words, ms = 90000) => {
    const at = await waitFor(
      page,
      (w) => {
        const b = [...document.querySelectorAll('button')].find((el) => el.textContent.includes(w) && !el.disabled);
        if (!b) return null;
        b.scrollIntoView({ block: 'nearest' });
        const r = b.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      },
      words,
      ms,
    );
    if (!at) throw new Error(`no button "${words}" to tap: ${await page.evaluate(() => document.body.innerText.slice(0, 300))}`);
    await put('tap', at.x, at.y);
    await lift('tap');
  };

  // ---------------------------------------------------------------- the front door
  check('a finger is shown the landing page', await waitFor(page, () => document.querySelector('[data-landing]')?.dataset.landing === 'finger', null, 20000));
  const front = await page.evaluate(() => ({ film: document.querySelector('[data-film]')?.networkState, words: document.body.innerText }));
  check('it says what a thumb can fly before it is asked to choose', /on its side/.test(front.words) && /File 1/.test(front.words) && /free flight/.test(front.words) && /want a keyboard/.test(front.words));
  await tap('Try anyway');
  await waitFor(page, () => ['title', 'error'].includes(window.__gull?.game.state.screen), null, 360000, 200);
  await page.waitForTimeout(500);
  page.off('response', weigh);
  const mb = wire.reduce((a, b) => a + b, 0) / 1e6;
  const said = parseFloat(/about ([\d.]+)\sMB/.exec(front.words)?.[1] ?? '0');
  check('the download is what the page said it was', Math.abs(mb - said) < 0.5, `${mb.toFixed(2)} MB from the link to the title; the page says ${said}`);

  // ---------------------------------------------------------------- the title, the briefing, the Ready card
  const files = await page.evaluate(() => [...document.querySelectorAll('.gb-menu-files > button')].map((b) => [b.textContent.trim().slice(0, 7), b.disabled]));
  check('the title offers File 1, and says that the others want a keyboard', files.length === 6 && files.every(([, off], i) => off === i > 0) && (await page.evaluate(() => /want a keyboard/.test(document.querySelector('.gb-locked-note')?.textContent ?? ''))), JSON.stringify(files));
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
  check('Flap, Land, the Beak, Scout and Pause are on the glass, each 64 px or more', buttons.length === 5 && buttons.every((b) => b.w >= 64 && b.h >= 64), JSON.stringify(buttons));

  // ---------------------------------------------------------------- flying
  /** Hold the picture, step the clock with whatever thumbs are down, and read what the glass shows. */
  const step = (seconds) =>
    page.evaluate((n) => {
      const g = window.__gull.game;
      cancelAnimationFrame(g.raf);
      g.frozen = true;
      for (let i = 0; i < n && g.state.gate === 'flying' && g.mission.running; i++) g.step(1 / 60);
      const m = g.mission;
      g.publishHud(m);
      const b = m.gull;
      const T = m.currentTarget();
      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      const out = { t: m.elapsed, running: m.running, outcome: m.outcome, mode: b.mode, air: b.airSpeed, yaw: b.yaw, pitch: b.pitch, tumbles: m.stats.tumbles, fixed: g.state.survey.fixed.length, prompt: g.state.msg.prompt?.text ?? '' };
      const see = (p) => {
        const eye = b.eye();
        return { yaw: wrap(Math.atan2(p.e - eye.e, p.n - eye.n) - b.yaw), pitch: Math.atan2(p.h - eye.h, Math.max(0.1, Math.hypot(p.e - eye.e, p.n - eye.n))) - b.pitch };
      };
      if (T) {
        const de = T.e - b.pos.e;
        const dn = T.n - b.pos.n;
        const flat = Math.hypot(de, dn);
        // The roofs in the way, as they are seen ahead.
        let top = -Infinity;
        for (let s = 2; s <= Math.min(flat, 30); s += 1.5) top = Math.max(top, m.world.cellTop(b.pos.e + (de / flat) * s, b.pos.n + (dn / flat) * s));
        const dh = Math.max(T.h + 4, top + 2.5) - b.pos.h;
        const path = Math.max(-0.5, Math.min(0.45, Math.atan2(dh, Math.max(flat, 12))));
        const view = path !== 0 ? Math.sign(path) * (Math.abs(path) * 0.75 + 0.08) : 0;
        Object.assign(out, { flat, dh, at: see(T), over: { yaw: wrap(Math.atan2(de, dn) - b.yaw), pitch: view - b.pitch } });
      }
      const near = m.guards.filter((x) => !x.civilian).sort((p, q) => Math.hypot(p.pos.e - b.pos.e, p.pos.n - b.pos.n) - Math.hypot(q.pos.e - b.pos.e, q.pos.n - b.pos.n))[0];
      if (near) out.guard = see({ e: near.pos.e, n: near.pos.n, h: near.pos.h + 1.5 });
      return out;
    }, Math.round(seconds * 60));
  /** The left thumb slides so that the view comes round by `d` in the next step, or goes back to its stick's middle. */
  const look = async (d) => {
    const x = d ? slideFor(d.yaw / (LOOK_RATE * CHUNK)) : 0;
    const y = d ? slideFor(d.pitch / (LOOK_RATE * 0.7 * CHUNK)) : 0;
    if (!down.has('left')) await put('left', LEFT.x, LEFT.y);
    await put('left', Math.round(LEFT.x + x), Math.round(LEFT.y - y));
  };
  const at = {};
  for (const id of ['flap', 'land', 'scout', 'pause']) at[id] = await centre(`[data-touch="${id}"]`);
  at.act = await centre('.gb-thumb-act');
  let holding;
  const hold = async (id) => {
    if (id === holding) return;
    await lift('right');
    holding = id;
    if (id) await put('right', at[id].x, at[id].y);
  };
  const beak = async () => {
    await hold(undefined);
    await put('right', at.act.x, at.act.y);
    await lift('right');
  };
  // src/gull/game/gull.ts Mode: in the air or gliding down to a landing; and tumbling, when it is hands off.
  const FLYING = [1, 4];
  const TUMBLE = 3;
  /** Fly by the prompt and the marker until `done(s)`, or `cap` seconds. */
  const fly = async (cap, done, each = async () => {}) => {
    let s = await step(0);
    const st = { ground: 0, wait: 0, scouted: false, landing: 0 };
    const t0 = s.t;
    while (s.running && s.t - t0 < cap && !done(s)) {
      const p = s.prompt;
      const flying = FLYING.includes(s.mode);
      st.wait -= CHUNK;
      if (s.mode === TUMBLE) {
        await look(undefined);
        await hold(undefined);
      } else if (/\{scout\}/.test(p) && s.guard && !flying) {
        await look(s.guard);
        await hold('scout');
      } else if (/^[^{]*\{(interact|eat)\}/.test(p) && st.wait <= 0) {
        await look(undefined);
        await beak();
        st.wait = 2.5;
      } else if (!flying) {
        st.landing = 0;
        st.ground += CHUNK;
        await look(s.over && { yaw: s.over.yaw, pitch: 0.1 - s.pitch });
        const waiting = /\bWait\b/.test(p) || /still/i.test(p);
        // Let go between two holds: a thumb that has been down since the last landing is not a fresh press.
        await hold(!waiting && (st.ground > 2 || /^[^{]*\{flap\}/.test(p)) && Math.round(st.ground / CHUNK) % 8 ? 'flap' : undefined);
      } else {
        st.ground = 0;
        if (s.at && (s.flat < 20 || st.landing > 0)) {
          st.landing = st.landing > 12 ? 0 : st.landing + CHUNK;
          await look(s.at);
          await hold('land');
        } else {
          await look(s.over);
          await hold(s.dh > 1.5 && s.air < 15 ? 'flap' : undefined);
        }
      }
      s = await step(CHUNK);
      await each(s);
    }
    await hold(undefined);
    await lift('left');
    return s;
  };

  /** Every plate and every button apart from every other, and on the glass. */
  const apart = () =>
    page.evaluate(() => {
      const boxes = [...document.querySelectorAll('[data-hud]')].filter((e) => e.dataset.hud !== 'noticer').map((e) => ({ k: e.dataset.touch ?? e.dataset.hud, r: e.getBoundingClientRect() })).filter((b) => b.r.width && b.r.height);
      const bad = [];
      for (let i = 0; i < boxes.length; i++) {
        const a = boxes[i];
        if (a.r.left < -1 || a.r.top < -1 || a.r.right > innerWidth + 1 || a.r.bottom > innerHeight + 1) bad.push(`${a.k} off the glass`);
        for (const b of boxes.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) bad.push(`${a.k} over ${b.k}`);
      }
      return { bad, seen: boxes.map((b) => b.k) };
    });

  const meetings = new Set();
  const lit = new Set();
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
      if (n++ % 7) return;
      for (const b of (await apart()).bad) meetings.add(b);
      const l = await page.evaluate(() => document.querySelector('.gb-thumb-act.gb-thumb-live')?.innerText.replace('\n', ' '));
      if (l) lit.add(l);
    },
  );
  check('File 1 is finished with two thumbs', !s.running && s.outcome === 'complete', `${s.running ? 'still flying' : s.outcome}, ${s.t.toFixed(0)} s of the file's clock, ${s.tumbles} tumbles; the last prompt "${s.prompt}"`);
  check('the one button that changes was lit for what the prompt named', [...lit].some((x) => /^Beak/.test(x)), [...lit].join(', '));
  check('no plate lay on another or under a button, all the way', meetings.size === 0, [...meetings].join(', ').slice(0, 300));

  // ---------------------------------------------------------------- the end of the file, and on to free flight
  const wake = () =>
    page.evaluate(() => {
      const g = window.__gull.game;
      g.frozen = false;
      cancelAnimationFrame(g.raf);
      g.lastFrame = performance.now();
      g.raf = requestAnimationFrame(g.frame);
    });
  if (s.running) throw new Error('File 1 was not finished: nothing after it can be tried');
  await wake();
  check('its last sheet comes', await waitScreen(page, 'results', 60000));
  for (let i = 0; i < 4 && !(await page.evaluate(() => /Free flight, off duty/.test(document.body.innerText))); i++) {
    await page.evaluate(() => (document.querySelector('.gb-sheet-foot button.gb-primary, .gb-sheet-foot button').dataset.next = '1'));
    const b = await centre('[data-next="1"]');
    await put('tap', b.x, b.y);
    await lift('tap');
    await page.waitForTimeout(600);
  }
  // handoff: (firstweek) The marker on the survey, not on the day's orders: which order comes first is the calendar's, and
  // on a day that began with a ride or a sighting no station was fixed.
  await page.evaluate(() => window.__gull.game.updateSettings({ ordersPin: false }));
  await tap('Free flight, off duty');
  check('and free flight is one tap from it', (await waitGate(page, 'ready', 60000)) && (await page.evaluate(() => window.__gull.game.state.operation === 'free')));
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
