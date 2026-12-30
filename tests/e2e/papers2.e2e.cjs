// End-to-end: fewer papers (O-130), each button pressed. On a telephone on its side (667×375), first by the keyboard
// alone (Tab to it, then Enter), then by thumb alone (a tap at its middle, with nothing over it): every button of the
// title before File 1, of the title after it, and of both pages after a file, won and lost, and that each does its work.
// The pad's round of the same pages is in padmenus.
//
//   node tests/e2e/papers2.e2e.cjs <url>
const { launch, watchShaders, tally, waitGate, waitScreen, waitFor, drawn, reload, sheetIs } = require('./lib.cjs');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

(async () => {
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  await page.goto(`${url}?play`);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 360000, polling: 100 });
  await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));

  /** The button on the card on top whose words begin so, marked for the rest to find. */
  const mark = (name) =>
    waitFor(
      page,
      (n) => {
        document.querySelectorAll('[data-target]').forEach((b) => delete b.dataset.target);
        const cards = [...document.querySelectorAll('[role="dialog"]')].filter((c) => c.offsetParent !== null || c.getClientRects().length);
        const words = (b) => b.textContent.replace(/\s+/g, ' ').trim();
        const b = [...(cards.pop() ?? document).querySelectorAll('button')].filter((x) => !x.disabled && x.getClientRects().length && words(x).startsWith(n)).pop();
        if (b) b.dataset.target = '1';
        return !!b;
      },
      name,
      30000,
    );
  const press = {
    async key(name) {
      if (!(await mark(name))) return 'not there';
      for (let k = 0; k < 40; k++) {
        if (await page.evaluate(() => document.activeElement?.dataset?.target === '1')) {
          await page.keyboard.press('Enter');
          return '';
        }
        await page.keyboard.press('Tab');
      }
      return 'Tab does not reach it';
    },
    async thumb(name) {
      if (!(await mark(name))) return 'not there';
      const at = await page.evaluate(() => {
        const b = document.querySelector('[data-target]');
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const on = document.elementFromPoint(x, y);
        return { x, y, clear: on === b || b.contains(on) };
      });
      if (!at.clear) return 'something is over it';
      await page.touchscreen.tap(at.x, at.y);
      return '';
    },
  };
  const papersOn = () => page.evaluate(() => [...document.querySelectorAll('.gb-menu-more > button')].map((b) => (b.querySelector('b')?.textContent ?? b.textContent).trim()));
  const onTitle = () => waitFor(page, () => !!document.querySelector('.gb-menu-files'), null, 30000);
  /** File 1, finished or lost for the test, to its first page. */
  const file1 = async (lost) => {
    // (After "Try again" the file is up already, and flying.)
    if ((await page.evaluate(() => window.__gull.game.state.screen)) !== 'playing') {
      await page.evaluate(() => window.__gull.game.startOperation('m1'));
      await waitGate(page, 'ready', 120000);
    }
    if ((await page.evaluate(() => window.__gull.game.state.gate)) !== 'flying') await page.evaluate(() => window.__gull.game.begin('keys'));
    await waitGate(page, 'flying');
    await page.evaluate((lost) => {
      const g = window.__gull.game;
      g.frozen = true;
      const m = g.mission;
      m.skipTutorial();
      if (lost) m.compromise(0.2);
      else {
        m.delivered = true;
        m.lunchDone = true;
      }
      for (let k = 0; k < 900 && g.state.screen !== 'results'; k++) g.step(1 / 60);
      g.frozen = false;
    }, !!lost);
    await waitScreen(page, 'results', 30000);
    return sheetIs(page, 'intercept');
  };

  for (const by of ['key', 'thumb']) {
    /** Every button beside the files on the title: it opens something, and there is a way back from it. */
    const title = async (when) => {
      await onTitle();
      await drawn(page, 1);
      for (const name of await papersOn()) {
        const why = await press[by](name);
        const opened = !why && (await waitFor(page, () => !document.querySelector('.gb-menu-files'), null, 30000));
        await page.keyboard.press('Escape');
        check(`${by}, title ${when}: ${name} opens, and there is a way back`, opened && (await onTitle()), why);
      }
      const why = await press[by]('File 1');
      check(`${by}, title ${when}: File 1 opens its briefing`, !why && (await waitScreen(page, 'briefing', 30000)), why);
      await page.evaluate(() => window.__gull.game.toTitle());
      await waitScreen(page, 'title');
    };
    const does = async (what, name, then) => {
      const why = await press[by](name);
      check(`${by}, ${what}: ${name}`, !why && (await then()), why);
    };
    const results = () => sheetIs(page, 'review');
    const on = async (lost) => {
      await file1(lost);
      await does(lost ? 'the report, lost' : 'the report', 'On to the results', results);
    };

    await page.evaluate(() => window.__gull.game.publish({ saved: { ...window.__gull.game.state.saved, done: [], best: {} } }));
    if (by === 'key') await title('before File 1');
    else {
      // (By now the operative has a medal and a citation; a stranger again, for the thumb.)
      await page.evaluate(() => {
        for (const k of Object.keys(localStorage)) if (k.startsWith('gull-britannia.')) localStorage.removeItem(k);
      });
      await reload(page);
      await page.waitForFunction(() => window.__gull?.game.state.screen === 'title', null, { timeout: 360000, polling: 200 });
      await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));
      await title('before File 1');
    }

    check(`${by}: File 1 lost, the report comes first`, await file1(true));
    await does('the report, lost', 'Try again', () => waitScreen(page, 'playing', 60000));
    await on(true);
    await does('the results, lost', 'Back to the files', () => waitScreen(page, 'title', 30000));

    await on(false);
    for (const [name, label] of [
      ['Medal case', 'The medal case'],
      ['Form 7G:', 'Form 7G: personnel file'],
      ['Form 7G', 'Form 7G: personnel file'],
    ]) {
      const why = await press[by](name);
      const up = !why && (await waitFor(page, (l) => !!document.querySelector(`[role="dialog"][aria-label="${l}"]`), label, 30000));
      await page.keyboard.press('Escape');
      check(`${by}, the results: ${name} opens "${label}", and there is a way back`, up && (await results()), why);
    }
    await does('the results', 'Title screen', () => waitScreen(page, 'title', 30000));
    await title('after File 1');
    await on(false);
    await does('the results', 'Proceed to File 2', () => waitScreen(page, 'briefing', 30000));
    await on(false);
    await does('the results', 'Try again', () => waitScreen(page, 'playing', 60000));
    await page.evaluate(() => window.__gull.game.toTitle());
    await waitScreen(page, 'title');
  }

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
