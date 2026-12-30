// End-to-end: File 1 from the title screen to the first landing with the keyboard alone, through real key events.
//
//  Enter opens File 1 and begins it, Tab and Enter choose "Keyboard only" at the Ready gate, Space takes off, the arrow
//  keys steer, W flaps, R lands on the station roof. Nothing is placed or turned by the script: it only decides, from
//  what the game shows, which keys to hold, like a player.
//
//   node tests/e2e/keyboard.e2e.cjs <url>
//
// The keys are real key events. The game's clock is stepped by the script while they are held (a software renderer
// draws a frame every second or more, and the game advances at most a tenth of a second a frame).
const { launch, openGame, tally, waitGate, waitScreen, waitFor, drawn, heapKept } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

/** Step the game's clock for `seconds` of game time with whatever keys are held. */
const run = (page, seconds) =>
  page.evaluate((n) => {
    const g = window.__gull.game;
    g.frozen = true;
    for (let i = 0; i < n; i++) g.step(1 / 60);
  }, Math.round(seconds * 60));

/** What a player reads from the screen, from the game's state: where the roof is from the view, and the gull's state. */
const read = (page) =>
  page.evaluate(() => {
    const g = window.__gull.game;
    const m = g.mission;
    const gull = m.gull;
    const t = m.stationPerch.pos;
    const de = t.e - gull.pos.e;
    const dn = t.n - gull.pos.n;
    const flat = Math.hypot(de, dn);
    const d = Math.atan2(de, dn) - gull.yaw;
    return {
      yawErr: Math.atan2(Math.sin(d), Math.cos(d)),
      flat,
      dh: t.h - gull.pos.h,
      pitch: gull.pitch,
      mode: gull.mode,
      air: gull.airSpeed,
      perched: gull.perch === m.stationPerch,
      tumbles: m.stats.tumbles,
      lesson: g.coach?.lessonId() ?? '',
      learned: g.coach?.learned() ?? [],
      prompt: document.querySelector('[data-hud="prompt"]')?.textContent ?? '',
    };
  });

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url);
  await drawn(page, 2);

  // ---------------------------------------------------------------- what the page keeps (C-16)
  // The town's builders once left their lists behind them (roofs, walls, the landmarks' kits, the quay walls): 439 MB
  // kept at the title where it is 162 MB now. A builder that keeps its lists again is over this at once.
  const HEAP_CAP_MB = 260;
  const kept = await heapKept(page);
  check(`the page keeps under ${HEAP_CAP_MB} MB of heap at the title`, kept < HEAP_CAP_MB, `${kept.toFixed(0)} MB`);

  // ---------------------------------------------------------------- the menus, by keyboard
  const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
  check('the title has the focus on File 1', /^File 1/.test(await focused()), await focused());
  await page.keyboard.press('Enter');
  check('Enter opens the briefing', await waitScreen(page, 'briefing', 20000));
  await waitFor(page, () => /Begin operation/.test(document.activeElement?.textContent ?? ''), null, 10000);
  await page.keyboard.press('Enter');
  check('Enter on Begin goes to the Ready gate', await waitGate(page, 'ready', 30000));
  await waitFor(page, () => !!document.activeElement?.closest?.('.gb-ready-card'), null, 10000);
  let tabs = 0;
  while (!/Keyboard only/.test(await focused()) && tabs < 8) {
    await page.keyboard.press('Tab');
    tabs++;
  }
  check('Tab reaches "Keyboard only" on the Ready card', /Keyboard only/.test(await focused()), `${tabs} presses`);
  await page.keyboard.press('Enter');
  check('Enter on it starts the flight, with the keyboard alone', await waitGate(page, 'flying', 10000));
  check('the mouse is not captured', await page.evaluate(() => !document.pointerLockElement && window.__gull.game.state.inputMode === 'keys'));

  // ---------------------------------------------------------------- take off, steer, flap, land
  const held = new Set();
  const hold = async (want) => {
    for (const k of [...held]) if (!want.includes(k)) {
      await page.keyboard.up(k);
      held.delete(k);
    }
    for (const k of want) if (!held.has(k)) {
      await page.keyboard.down(k);
      held.add(k);
    }
  };
  let s = await read(page);
  let tookOff = false;
  let t = 0;
  const lessons = [];
  for (; t < 120 && !s.perched; t += 0.2) {
    const want = [];
    if (s.mode !== 1) {
      // Not in the air (the nest, or set down short): flap for height.
      want.push('Space');
    } else {
      tookOff = true;
      // Steer: the arrows turn the view towards the roof, and up or down towards a point above it.
      if (s.yawErr > 0.05) want.push('ArrowRight');
      else if (s.yawErr < -0.05) want.push('ArrowLeft');
      const aim = s.flat > 22 ? s.dh + 6 : s.dh + 1;
      const wantPitch = Math.max(-0.5, Math.min(0.4, Math.atan2(aim, Math.max(s.flat, 1))));
      if (s.pitch < wantPitch - 0.06) want.push('ArrowUp');
      else if (s.pitch > wantPitch + 0.06) want.push('ArrowDown');
      if (s.flat > 22) {
        if (s.air < 12) want.push('KeyW');
        if (aim > 2 && s.air < 14) want.push('Space');
      } else want.push('KeyR');
    }
    await hold(want);
    await run(page, 0.2);
    s = await read(page);
    if (s.lesson && lessons[lessons.length - 1] !== s.lesson) lessons.push(s.lesson);
  }
  await hold([]);
  await page.evaluate(() => window.__gull.game.coach?.step(0));
  s = await read(page);
  check('Space took off from the nest', tookOff);
  check('the arrows and W flew to the station roof, and R landed on it', s.perched && (await page.evaluate(() => window.__gull.game.mission.objectiveState('perch'))) === 'done', `${t.toFixed(1)} s of game time`);
  check('no tumble on the way', s.tumbles === 0, `${s.tumbles}`);
  // In steady flight, the default (steadywing), there is no flapping lesson: faster and climb come up only if wanted.
  const toLand = s.learned.slice(0, s.learned.indexOf('land') + 1);
  const taught = toLand.length > 2 && toLand.slice(0, 2).join() === 'takeoff,steer' && toLand.slice(2, -1).every((id) => id === 'faster' || id === 'climb');
  check('the coach taught take off, steer and land on the way, in that order (faster or climb as they came up)', taught, `${s.learned.join()} (shown: ${lessons.join(' > ')})`);
  await page.evaluate(() => (window.__gull.game.frozen = false));
  const next = await waitFor(page, () => document.querySelector('[data-hud="prompt"]')?.dataset.prompt === 'look', null, 90000);
  check('on the roof, the next prompt is up: a closer look', !!next);

  // ---------------------------------------------------------------- pause, by keyboard
  await page.keyboard.press('Escape');
  check('Escape pauses', await waitGate(page, 'paused', 10000));
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
