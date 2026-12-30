// End-to-end: accessibility, part 2 of 5: File 1's Ready gate and the pause menu, checked with axe-core, in one page
// load.
//
//  h. No serious or critical violation on the Ready gate, each page of the pause menu and the restart confirmation.
//
// Cut from a11y.e2e.cjs (B-36): the two together took 20 minutes of the job's 30 on a slow CI machine, each scan a
// minute and a half. Each scan holds the picture still (lib.cjs, still).
//
//   node tests/e2e/a11ypause.e2e.cjs <url>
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
  await clickNow(page, 'File 1');
  await waitScreen(page, 'briefing');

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
