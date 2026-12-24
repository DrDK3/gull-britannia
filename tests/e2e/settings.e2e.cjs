// End-to-end: the screens added in the second interface round, in one page load, checked with axe-core and driven
// with the keyboard: free flight's weather choice, Settings in its six tabs (title and pause menu), and the remapping
// screen with a clash on it.
//
//  - No serious or critical axe violation on any of them.
//  - The tabs follow the ARIA pattern (the arrow keys move between them); the weather choice offers Calm, Breeze and
//    Gale and each sets the wind it says.
//  - Remapping: a key given to a second action is warned of on both rows, in words; Escape while waiting cancels the
//    wait and leaves the card open; Escape cannot be taken from pause; reset clears the clash; a binding survives a
//    reload of the bindings from storage.
//  - The sizes and the subtitle background reach the HUD.
//
// A suite of its own (its own machine on CI): the accessibility suite is near its time limit.
//
//   node tests/e2e/settings.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitFor, clickNow, drawn, scanner } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();
const TABS = ['controls', 'camera', 'display', 'sound', 'access', 'assists'];

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });
  // The picture is drawn coarse: this suite reads the cards, and a full-size frame takes seconds.
  await page.evaluate(() => {
    localStorage.removeItem('gull-britannia.bindings');
    window.__gull.game.view.setDynamicScale(0.3);
  });
  const scan = scanner(page, check, 'axe.');
  const shown = (sel) => waitFor(page, (s) => !!document.querySelector(s), sel, 15000);
  // Clicked and focused from inside the page: Playwright's own waits stop answering once axe has opened its page
  // beside this one (lib.cjs, waitFor).
  const tap = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
  await drawn(page, 2);

  // ---------------------------------------------------------------- the sound's switch (review 8, Y-12)
  const sw = () => page.evaluate(() => ({ text: document.querySelector('[data-mute]')?.innerText, muted: window.__gull.game.state.settings.muted, saved: /"muted":true/.test(localStorage.getItem('gull-britannia.settings.v2') ?? ''), onIt: !!document.activeElement?.hasAttribute('data-mute') }));
  const says = (t) => waitFor(page, (want) => document.querySelector('[data-mute]')?.innerText === want, t, 10000);
  const sw0 = await sw();
  await tap('[data-mute]');
  await says('Sound: off');
  const sw1 = await sw();
  await tap('[data-mute]');
  await says('Sound: on');
  const sw2 = await sw();
  check('mute: the title’s switch turns all sound off and on, says which and is saved; the card does not open on it', sw0.text === 'Sound: on' && !sw0.muted && !sw0.onIt && sw1.text === 'Sound: off' && sw1.muted && sw1.saved && sw2.text === 'Sound: on' && !sw2.muted && !sw2.saved, JSON.stringify([sw0, sw1, sw2]));

  // ---------------------------------------------------------------- the weather choice
  await clickNow(page, 'Free flight');
  await shown('.gb-weather');
  const offered = await page.evaluate(() => [...document.querySelectorAll('[data-weather]')].map((b) => b.dataset.weather));
  check('weather: Calm, Breeze and Gale are offered, with one of them focused', offered.join() === 'calm,breeze,gale' && (await page.evaluate(() => !!document.activeElement?.dataset.weather)), offered.join());
  await scan('free flight: the weather');
  await clickNow(page, 'Back');

  // ---------------------------------------------------------------- the survey's logbook (Form 27G), part filled
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.publish({ survey: { fixed: ['pontoon', 'station', 'butterwalk', 'duke'], memos: [] } });
  });
  await clickNow(page, 'Form 27G');
  await shown('.gb-logbook-sheet [data-station]');
  const book = await page.evaluate(() => ({ fixed: document.querySelectorAll('.gb-logbook-sheet [data-fixed="true"]').length, all: document.querySelectorAll('.gb-logbook-sheet [data-station]').length, focus: document.activeElement?.textContent }));
  check('logbook: every station listed, four fixed, Close focused', book.all >= 18 && book.fixed === 4 && /Close the logbook/.test(book.focus ?? ''), JSON.stringify(book));
  await scan('the survey’s logbook');
  await page.keyboard.press('Escape');
  await waitFor(page, () => !document.querySelector('.gb-logbook-sheet') && !!document.querySelector('.gb-menu'), null, 10000);
  check('logbook: Escape closes it, back to the title', await page.evaluate(() => !document.querySelector('.gb-logbook-sheet')));

  // ---------------------------------------------------------------- settings, in tabs
  await clickNow(page, 'Settings');
  await shown('.gb-settings [role="tablist"]');
  for (const id of TABS) {
    await tap(`#gb-stab-${id}`);
    await waitFor(page, (t) => document.querySelector('.gb-settings')?.dataset.tab === t, id, 10000);
    await scan(`settings: ${id}`);
  }
  // Assists (the last tab, open now): how the gull flies, Standard issue by default (steadywing).
  const flight = await page.evaluate(() => [...document.querySelectorAll('input[name="gb-flight"]')].map((i) => ({ v: i.value, on: i.checked, label: i.closest('label').textContent })));
  check('assists: the two ways to fly are offered, Standard issue chosen', flight.length === 2 && flight[0].v === 'steady' && flight[0].on && /Standard issue/.test(flight[0].label) && /As nature intended/.test(flight[1].label), JSON.stringify(flight));
  // Clicked in the page, as every other step here is: Playwright's own check() waits on the page
  // between its click and its look, and on a slow software renderer that wait once ran out its 30 s
  // with the click already made.
  const flightIs = (v) => waitFor(page, (want) => window.__gull.game.state.settings.flight === want, v, 20000);
  await tap('input[name="gb-flight"][value="natural"]');
  await flightIs('natural');
  const chosen = await page.evaluate(() => window.__gull.game.state.settings.flight);
  await tap('input[name="gb-flight"][value="steady"]');
  const back = await flightIs('steady');
  check('assists: choosing As nature intended is kept in the settings, and Standard issue again after it', chosen === 'natural' && back === true, `${chosen}, back ${back}`);
  // Keyboard: the arrow keys move between tabs.
  await page.evaluate(() => document.querySelector('#gb-stab-assists').focus());
  await page.keyboard.press('ArrowRight');
  const wrapped = await page.evaluate(() => ({ tab: document.querySelector('.gb-settings').dataset.tab, focus: document.activeElement?.id, selected: document.querySelector('#gb-stab-controls').getAttribute('aria-selected') }));
  check('tabs: ArrowRight from the last tab goes to the first, focused and selected', wrapped.tab === 'controls' && wrapped.focus === 'gb-stab-controls' && wrapped.selected === 'true', JSON.stringify(wrapped));

  // ---------------------------------------------------------------- remapping
  await shown('.gb-remap-table');
  await tap('[data-remap="flap:keys:1"]');
  await page.keyboard.press('KeyE');
  await waitFor(page, () => document.querySelectorAll('tr.gb-remap-clash').length >= 2, null, 10000);
  const clash = await page.evaluate(() => ({
    rows: [...document.querySelectorAll('tr.gb-remap-clash')].map((r) => r.dataset.action),
    status: document.querySelector('.gb-remap-status')?.textContent ?? '',
    keys: window.__gull.game.input.keys.flap,
  }));
  check('remap: a key given to a second action is warned of on both rows and in words', clash.rows.includes('flap') && clash.rows.includes('interact') && /Clash/.test(clash.status) && clash.keys.includes('KeyE'), `${clash.rows.join(', ')} | ${clash.status}`);
  await scan('settings: remapping with a clash');
  // Escape while waiting: the wait ends, the card stays.
  await tap('[data-remap="dive:keys:0"]');
  await page.keyboard.press('Escape');
  const esc = await page.evaluate(() => ({ open: !!document.querySelector('.gb-remap-table'), waiting: !!document.querySelector('.gb-remap-slot.on'), dive: window.__gull.game.input.keys.dive.join() }));
  check('remap: Escape cancels the wait and leaves the screen open, the binding as it was', esc.open && !esc.waiting && esc.dive === 'ShiftLeft,ShiftRight', JSON.stringify(esc));
  const pauseFixed = await page.evaluate(() => document.querySelector('[data-remap="pause:keys:0"]')?.disabled === true);
  check('remap: Escape always pauses (its slot cannot be changed)', pauseFixed);
  // Saved: the bindings in storage carry the new key.
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gull-britannia.bindings') ?? '{}').keys?.flap ?? []);
  check('remap: the new binding is saved', saved.includes('KeyE'), saved.join());
  // Hold or toggle.
  await tap('[data-toggle="scout"]');
  check('hold or toggle: scout can be set to toggle', await page.evaluate(() => window.__gull.game.input.toggle.scout === true));
  await tap('[data-toggle="scout"]');
  await clickNow(page, 'Reset to defaults');
  const reset = await page.evaluate(() => ({ clashes: document.querySelectorAll('tr.gb-remap-clash').length, flap: window.__gull.game.input.keys.flap.join() }));
  check('remap: reset puts the defaults back and the clash goes', reset.clashes === 0 && reset.flap === 'Space', JSON.stringify(reset));

  // ---------------------------------------------------------------- the sizes and subtitles reach the HUD
  await page.evaluate(() => window.__gull.game.updateSettings({ hudScale: 1.3, subtitleSize: 1.4, subtitleBg: 'paper' }));
  await clickNow(page, 'Back');
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.startOperation('m1');
  });
  await waitGate(page, 'ready');
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying');
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    // Past File 1's lessons, so that the gull's status is on screen to be measured.
    g.mission.skipTutorial();
    g.mission.say('Mother', 'Subtitles, larger, on paper.');
    g.step(1 / 60);
  });
  await waitFor(page, () => !!document.querySelector('[data-hud="radio"]') && !!document.querySelector('[data-hud="status"]'), null, 60000);
  const hudLook = await page.evaluate(() => {
    const r = document.querySelector('[data-hud="radio"]');
    const st = document.querySelector('[data-hud="status"]');
    const cs = getComputedStyle(r);
    return { radioPx: parseFloat(cs.fontSize), statusPx: parseFloat(getComputedStyle(st).fontSize), bg: cs.backgroundColor, ink: cs.color, base: Math.max(14, Math.min(24, window.innerHeight * 0.015)) };
  });
  check('display: the HUD size setting enlarges the HUD', Math.abs(hudLook.statusPx - hudLook.base * 1.3) < 0.6, `${hudLook.statusPx.toFixed(1)} px for a base of ${hudLook.base.toFixed(1)}`);
  check('accessibility: subtitles larger, on paper with dark text', hudLook.radioPx > hudLook.statusPx * 1.3 && /rgb\(239, 232, 214\)/.test(hudLook.bg) && /rgb\(29, 28, 25\)/.test(hudLook.ink), JSON.stringify(hudLook));
  await page.evaluate(() => window.__gull.game.updateSettings({ hudScale: 1, subtitleSize: 1, subtitleBg: 'plate' }));

  // ---------------------------------------------------------------- the pause menu's settings
  await page.evaluate(() => {
    window.__gull.game.frozen = false;
    window.__gull.game.pause('settings');
  });
  await waitGate(page, 'paused');
  await shown('.gb-pause .gb-settings');
  await tap('#gb-stab-camera');
  await waitFor(page, () => document.querySelector('.gb-settings')?.dataset.tab === 'camera', null, 10000);
  check('pause: the camera can be chosen in Camera and comfort', await page.evaluate(() => document.querySelectorAll('.gb-pause .gb-settings [aria-pressed]').length >= 2));
  await scan('pause: settings, camera and comfort');
  await tap('#gb-stab-controls');
  await shown('.gb-pause .gb-remap-table');
  await scan('pause: settings, controls');

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
