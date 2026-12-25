// End-to-end: taking and giving up control, through the real buttons and keys.
//
// Nothing runs and the mission clock does not start until the player has control; Escape pauses and steps back; Resume
// gives control back; Restart puts the day, the tide and the sky back; T scouts; the fps readout stays out of sight
// unless the page is opened with ?debug.
//
//   node tests/e2e/gate.e2e.cjs <url>
const { chromium } = require('playwright');
const { countScene, sceneSteps } = require('../../tools/count-scene.cjs');

// A tenth over what the lower preset made when these were set (loadtime): 1,569 geometries; 7,026,884 vertices, and
// 7,524,737 once the held-back models are in (the page may have begun on them); 51 programs in the first picture.
const TITLE_CAPS = { made: 1726, vertices: 7730000, programs: 56 };

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const results = [];
const check = (name, ok, info = '') => {
  results.push(!!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== '' ? `  (${info})` : ''}`);
};

async function openGame(browser, query = '') {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  require('./lib.cjs').watchShaders(page, errors);
  const t0 = Date.now();
  await page.goto(url + query);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 360000, polling: 100 });
  return { page, errors, loadMs: Date.now() - t0 };
}

const state = (page) =>
  page.evaluate(() => {
    const g = window.__gull.game;
    const m = g.mission;
    return {
      screen: g.state.screen,
      gate: g.state.gate,
      mode: g.state.inputMode,
      refused: g.state.captureRefused,
      elapsed: m ? m.elapsed : -1,
      running: m ? m.running : false,
      epoch: g.epochMs(),
      water: g.waterLevel(),
      locked: !!document.pointerLockElement,
      debugLine: !!document.querySelector('.gb-debug'),
      scouting: m ? m.gull.scouting : false,
      takeoff: m ? m.objectiveState('takeoff') : '',
      focus: document.activeElement ? document.activeElement.textContent.slice(0, 40) : '',
    };
  });
const waitGate = (page, gate, ms = 20000) => page.waitForFunction((g) => window.__gull.game.state.gate === g && window.__gull.game.state.screen === 'playing', gate, { timeout: ms, polling: 100 }).then(() => true, () => false);
const waitScreen = (page, s, ms = 30000) => page.waitForFunction((x) => window.__gull.game.state.screen === x, s, { timeout: ms, polling: 100 }).then(() => true, () => false);
// A click that starts or restarts a file is followed by a first frame that can hold the page for many seconds on a
// software renderer. The click itself has landed by then: do not wait on the page afterwards, and allow a slow machine.
const click = (page, text) => page.click(`button:has-text("${text}")`, { timeout: 60000, noWaitAfter: true });

(async () => {
  const fs = require('fs');
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  let browser;
  try {
    browser = await chromium.launch({ args });
  } catch (e) {
    if (!exe) throw e;
    browser = await chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
  }

  const { page, errors, loadMs } = await openGame(browser);
  // The time is printed for the record (compare it between runs on the same machine); it is not a pass mark.
  check('loads to the title screen', (await state(page)).screen === 'title', `${(loadMs / 1000).toFixed(1)} s at 800×450`);
  // What is made before the title, held by count: a count is the same on every machine, a time is not (P-3). To make
  // more before the title is to make everyone wait for it: hold it back (src/render/later.ts) before raising a cap.
  const made = await page.evaluate(countScene);
  for (const [what, cap] of Object.entries(TITLE_CAPS)) check(`at the title: ${what} under the cap`, made[what] <= cap, `${made[what]} of ${cap}`);
  // For the record, not a pass mark: the steps of raising the town as multiples of a fixed piece of work in this page.
  const { steps, unit } = await page.evaluate(sceneSteps);
  const total = Object.values(steps).reduce((a, b) => a + b, 0);
  console.log(`the town raised in ${(total / unit).toFixed(0)} units of ${unit.toFixed(1)} ms: ${Object.entries(steps).sort((a, b) => b[1] - a[1]).map(([k, ms]) => `${k} ${(ms / unit).toFixed(1)}`).join(', ')}`);

  // ---------------------------------------------------------------- the Ready gate
  await click(page, 'File 1');
  check('File 1 opens the dossier', await waitScreen(page, 'briefing'));
  await click(page, 'Begin operation');
  // (the lead, 25 December 2026) A file's first frame after this click took 1.7 s on one CI machine and over 20 s on
  // the next, on the same commit (a machine whose every step was half as slow again, and then some): the gate was
  // there for the checks that follow, seconds after this one gave up, and the publish failed on it. What a player waits for is held by
  // the counts above, not by this wait.
  check('Begin operation shows the scene at the Ready gate', await waitGate(page, 'ready', 60000));
  const t0 = await state(page);
  check('the day is Saturday 3 June 1967, 13.20 BST', new Date(t0.epoch).toISOString().startsWith('1967-06-03T12:20'), new Date(t0.epoch).toISOString());
  await page.waitForTimeout(1500);
  const t1 = await state(page);
  check('at the gate the mission has not started', t1.elapsed === 0 && !t1.running, `elapsed ${t1.elapsed}`);
  check('at the gate the clock and the tide stand still', t1.epoch === t0.epoch && t1.water === t0.water, `${t1.epoch - t0.epoch} ms`);
  check('no fps or camera readout without ?debug', !t1.debugLine);

  // ---------------------------------------------------------------- with the mouse
  await click(page, 'Click to fly');
  // Fifteen seconds, not six: on a slow machine the capture came after the wait had given up, and the game, which
  // had then started as it should, failed the check below for a browser that gives no capture (CI, 23 December).
  let mouse = await waitGate(page, 'flying', 15000);
  let tm = await state(page);
  // The capture can come as the wait gives up (CI, 25 December: neither flying in time nor still at the gate). Give
  // a game that has left the gate five seconds more to be flying, and read it again.
  if (!mouse && tm.gate !== 'ready') {
    mouse = await waitGate(page, 'flying', 5000);
    tm = await state(page);
  }
  if (mouse) {
    check('Click to fly captures the mouse and starts the mission', tm.locked && tm.running);
    await page.keyboard.press('Escape');
    check('Escape pauses', await waitGate(page, 'paused'));
    const p0 = await state(page);
    check('pausing lets the mouse go', !p0.locked);
    await page.waitForTimeout(1200);
    const p1 = await state(page);
    check('paused: the mission and the clock stand still', p1.elapsed === p0.elapsed && p1.epoch === p0.epoch, `${(p1.elapsed - p0.elapsed).toFixed(3)} s`);
    check('paused: focus is on Resume', p1.focus.startsWith('Resume'), p1.focus);
    await click(page, 'Resume');
    let resumed = await waitGate(page, 'flying', 6000);
    // A browser may refuse the mouse for a moment after Escape gave it back (Chromium does, and how long depends on
    // the machine): the game then stays paused and counts the refusal, and a player clicks again. So does the test,
    // once. (This check failed on CI at f6c014e, on a run that changed nothing in the game.)
    let clicks = 1;
    if (!resumed && (await state(page)).refused > 0) {
      await page.waitForTimeout(1500);
      await click(page, 'Resume');
      clicks = 2;
      resumed = await waitGate(page, 'flying', 6000);
    }
    const r1 = await state(page);
    check('Resume captures the mouse again', resumed && r1.locked, `${clicks === 2 ? 'at the second click (the browser refused the first); ' : ''}gate ${r1.gate}, ${r1.locked ? 'captured' : 'not captured'}, refused ${r1.refused}`);
    await page.keyboard.press('Escape');
    await waitGate(page, 'paused');
    await page.keyboard.press('Escape');
    check('Escape from the pause menu steps back to the Ready gate, not into flight', await waitGate(page, 'ready', 5000));
  } else if (tm.gate === 'paused') {
    // The browser gave the capture and took it back before the game was seen flying: the game pauses, as it should,
    // and Escape steps back to the gate.
    await page.keyboard.press('Escape');
    check('the capture given and lost: the game paused, and Escape steps back to the Ready gate', await waitGate(page, 'ready', 5000));
  } else {
    // A browser that will not give the capture (some headless builds): the game must stay at the gate, not started.
    check('no capture given: the game stays at the gate and has not started', tm.gate === 'ready' && !tm.running && tm.elapsed === 0, `gate ${tm.gate}, ${tm.running ? 'running' : 'not running'}, elapsed ${tm.elapsed}; refusals shown: ${tm.refused}`);
  }

  // ---------------------------------------------------------------- with the keyboard alone
  await click(page, 'Keyboard only');
  check('Keyboard only starts the mission at once', await waitGate(page, 'flying', 6000));
  await page.waitForFunction(() => window.__gull.game.mission.elapsed > 0.3, null, { timeout: 120000, polling: 100 });
  const k0 = await state(page);
  check('flying: the mission runs and the clock moves', k0.running && k0.elapsed > 0.3 && k0.epoch > t0.epoch, `elapsed ${k0.elapsed.toFixed(2)}`);
  check('still no readout in play', !k0.debugLine);
  await page.keyboard.down('KeyT');
  const scout = await page.waitForFunction(() => window.__gull.game.mission.gull.scouting, null, { timeout: 60000, polling: 50 }).then(() => true, () => false);
  await page.keyboard.up('KeyT');
  check('T scouts', scout);
  await page.keyboard.down('Space');
  const off = await page.waitForFunction(() => window.__gull.game.mission.objectiveState('takeoff') === 'done', null, { timeout: 180000, polling: 100 }).then(() => true, () => false);
  await page.keyboard.up('Space');
  check('Space takes off', off);

  // ---------------------------------------------------------------- restart puts the day back
  await page.waitForFunction(() => window.__gull.game.mission.elapsed > 4, null, { timeout: 600000, polling: 200 });
  await page.keyboard.press('Escape');
  check('Escape pauses (keyboard)', await waitGate(page, 'paused'));
  await click(page, 'Restart operation');
  await click(page, 'Restart');
  check('Restart goes straight back to flying', await waitGate(page, 'flying', 60000));
  const r = await state(page);
  check('restart: a fresh mission', r.elapsed < 2 && r.takeoff === 'active', `elapsed ${r.elapsed.toFixed(2)}`);
  check('restart: the clock is back at 13.20', Math.abs(r.epoch - t0.epoch) < 4000, `${((r.epoch - t0.epoch) / 1000).toFixed(1)} s from the start`);
  check('restart: the tide is back', Math.abs(r.water - t0.water) < 0.005, `${(r.water - t0.water).toFixed(4)} m`);

  // ---------------------------------------------------------------- each file has its own day
  const m2 = await page.evaluate(() => {
    const g = window.__gull.game;
    g.toTitle();
    g.startOperation('m2');
    const iso = new Date(g.epochMs()).toISOString();
    g.toTitle();
    return { iso, back: new Date(g.epochMs()).toISOString() };
  });
  check('File 2 is Wednesday 7 June 1967, 18.30 BST', m2.iso.startsWith('1967-06-07T17:30'), m2.iso);
  check('the title screen returns to File 1’s afternoon', m2.back.startsWith('1967-06-03T12:2'), m2.back);
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await page.close();

  // ---------------------------------------------------------------- ?debug
  const dbg = await openGame(browser, '?debug');
  await dbg.page.evaluate(() => {
    window.__gull.game.startOperation('free');
    window.__gull.game.begin('keys');
  });
  const shown = await dbg.page.waitForSelector('.gb-debug', { timeout: 20000 }).then(() => true, () => false);
  check('with ?debug the readout is shown', shown);
  await browser.close();

  const failed = results.filter((x) => !x).length;
  console.log(`${results.length - failed} of ${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
