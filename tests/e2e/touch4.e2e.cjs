// End-to-end: File 7 by finger on the smallest glass (667×375): the signal read on its sheet, the paddle and the take-off from the water.
// thumbs.cjs has the two thumbs, the literal player who has them and the rules held all the way (playFile).
//
//   node tests/e2e/touch4.e2e.cjs <url>        SHOTS=<dir> keeps a picture of every prompt; FILE=m5 plays another file
const { launch, tally, scanner, watchShaders } = require('./lib.cjs');
const { openGlass, playFile, thumbs } = require('./thumbs.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const { context, page } = await openGlass(browser, url, { width: 667, height: 375 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  const t = await thumbs(context, page);
  await playFile({ page, t, check, scan: scanner(page, check, 'touch4:') }, process.env.FILE ?? 'm7', { width: 667, height: 375, cap: process.env.FILE ? 1000 : 500 });
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
