// End-to-end: accessibility of the screens a player reads and operates, checked with axe-core. Part 1 of 3: the menus,
// File 1's briefing, the Ready gate and the pause menu, in one page load.
//
//  h. No serious or critical violation on the title, settings, controls, Form 7G, briefing, Ready gate, pause (each
//     page) and the restart confirmation.
//
// The ends of files are in a11yends.e2e.cjs, Files 3 to 5 in a11yfiles.e2e.cjs, File 6 in a11ylast.e2e.cjs (each suite is its own CI job). Each
// scan holds the picture still (lib.cjs, still): with the town being drawn, a scan took two minutes on CI.
//
//   node tests/e2e/a11y.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitScreen, waitFor, clickNow, drawn, scanner } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });
  const scan = scanner(page, check);
  const shown = (sel) => waitFor(page, (s) => !!document.querySelector(s), sel, 15000);

  // The title's first frames are being drawn: let them pass, so that nothing below waits on them.
  await drawn(page, 2);
  await scan('title');
  // (sitting, D174) And with files closed: each has its second sitting beside it, one of them with a grade.
  const second = (on) =>
    page.evaluate((on) => {
      const g = window.__gull.game;
      const mark = { total: 1240, grade: 'A' };
      g.publish({ saved: { ...g.state.saved, done: on ? ['m1', 'm3'] : [], best: on ? { m1: mark, m3: mark } : {}, second: on ? { m1: mark } : undefined } });
    }, on);
  await second(true);
  await shown('[data-again=m3]');
  await scan('title, with second sittings');
  // On a 1080-line screen the button's words are 16 px or more.
  await page.setViewportSize({ width: 1920, height: 1080 });
  const size = await page.evaluate(() => Math.min(...[...document.querySelectorAll('[data-again=m1], [data-again=m1] .gb-best')].map((el) => parseFloat(getComputedStyle(el).fontSize))));
  await page.setViewportSize({ width: 1280, height: 720 });
  check('h. the second sitting’s button is 16 px or more at 1080 lines', size >= 16, `${size.toFixed(1)} px`);
  await second(false);
  await clickNow(page, 'Settings');
  await shown('.gb-settings');
  await scan('settings');
  await clickNow(page, 'Back');
  await clickNow(page, 'Controls');
  await shown('.gb-controls-list');
  await scan('controls');
  await clickNow(page, 'Back');
  // (landfall, O-130) A stranger's title has no Form 7G; one who has fixed a station has it, with no file on it yet.
  await page.evaluate(() => window.__gull.game.publish({ survey: { fixed: ['pontoon'], memos: [] } }));
  await shown('[data-logbook]');
  await clickNow(page, 'Form 7G');
  await shown('.gb-form7g');
  await scan('Form 7G, nothing on file');
  await clickNow(page, 'Close the file');
  await page.evaluate(() => window.__gull.game.publish({ survey: { fixed: [], memos: [] } }));

  await clickNow(page, 'File 1');
  await waitScreen(page, 'briefing');
  await scan('briefing');
  await clickNow(page, 'Read full dossier');
  await shown('.gb-brief-full');
  await scan('briefing, full dossier');

  await clickNow(page, 'Begin operation');
  await waitGate(page, 'ready');
  await scan('Ready gate');
  await clickNow(page, 'Keyboard only');
  await waitGate(page, 'flying');
  await page.keyboard.press('Escape');
  await waitGate(page, 'paused');
  await shown('.gb-orders-page');
  await scan('pause: orders');
  for (const [tab, sel] of [
    ['Controls', '.gb-controls-list'],
    ['Radio log', '.gb-log'],
    ['Settings', '.gb-settings'],
  ]) {
    await clickNow(page, tab);
    await shown(sel);
    await scan(`pause: ${tab.toLowerCase()}`);
  }
  await clickNow(page, 'Restart operation');
  await shown('[role="alertdialog"]');
  await scan('pause: confirm restart');
  await clickNow(page, 'Cancel');

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})();
