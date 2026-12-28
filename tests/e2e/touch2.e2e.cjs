// End-to-end: the files after the first, by finger (agent glass). No key and no mouse at any point.
//
//  The settings send no thumb to the keys; the tallest stacks of plates the later files can raise, put
//  up by hand at both sizes; then File 2 is flown to its end on the smallest glass (667×375), with Signal and Drop
//  where Beak is (thumbs.cjs playFile has the rules held on the way). File 4 is the `touch3` suite's and File 7 the `touch4` suite's: a
//  suite builds one file (CLAUDE.md), and each is a job of its own on CI.
//
//   node tests/e2e/touch2.e2e.cjs <url>        SHOTS=<dir> keeps a picture of every prompt
//
// The two thumbs, and the literal player who has them, are thumbs.cjs.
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
  const scan = scanner(page, check, 'touch2:');
  const picture = async (name) => {
    if (!process.env.SHOTS) return;
    await page.evaluate(() => window.__gull.game.renderFrame(0));
    await page.screenshot({ path: `${process.env.SHOTS}/${name}.jpg`, type: 'jpeg', quality: 60, timeout: 300000 });
  };

  // Nothing here needs the picture to move: each frame of it is seconds on a software renderer.
  const hold = () => page.evaluate(() => cancelAnimationFrame(window.__gull.game.raf));

  // ---------------------------------------------------------------- the settings and the list of controls
  await hold();
  await t.tap('Controls');
  const list = await page.evaluate(() => document.querySelector('.gb-controls-list')?.innerText ?? '');
  check('the controls a thumb is shown are the glass’s, and no keys', /Left thumb/.test(list) && /Go/.test(list) && !/Space|Shift|Mouse/.test(list), list.slice(0, 60));
  await t.tap('Back');
  await t.tap('Settings');
  await t.tap('#gb-stab-controls');
  check('and its settings have no keys to change', await page.evaluate(() => !document.querySelector('.gb-remap') && !/Mouse sensitivity/.test(document.querySelector('#gb-stabpanel').innerText)));
  await t.tap('Back');

  // ---------------------------------------------------------------- the tallest stacks
  // [what it is, the cue, a clock, the ladder and why, Mother, the prompt]: the longest each file can put up together.
  await t.start('m2');
  await hold();
  const MOTHER = 'The Embankment is watched from the station roof, so keep to the lee of the lamp and do not, on any account, stop to eat on the way back.';
  const STACKS = [
    ['the jets over File 3’s plan', 'Jets from the sea: go low · 12 s', true, false, 'The glass has moved on, but Osipov is watching the pot. {call}: he counts the gulls.'],
    ['the jets over File 4’s plan, with an alert', 'Jets from the sea: go low · 12 s', true, true, 'Golubev is back at his set, and he will hear the wheel come off. Tea would take him aft: walk to the samovar with {forward}.'],
    ['File 6’s gale and its clock', undefined, true, true, 'Fly low, with a row of roofs between you and the wind, and hold {forward}. It blows hardest over the top of them.'],
  ];
  for (const [w, h] of [[844, 390], [667, 375]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    for (const [name, cue, clock, alert, prompt] of STACKS) {
      const c = await page.evaluate(
        async ({ cue, clock, alert, prompt, mother }) => {
          const g = window.__gull.game;
          const M = g.messages;
          M.clear(true);
          g.mission.radioCleared();
          M.radio('MOTHER', mother, 'urgent');
          M.toast('A woman in a deckchair throws the crust of a fish paste sandwich at you, and it lands by the lamp', 'warn');
          M.setPrompt({ id: 'crowd', text: prompt, kind: 'action', nudged: false });
          M.step(0.05);
          const hud = {
            ...g.state.hud,
            lessons: undefined,
            arriving: undefined,
            climax: undefined,
            cue: cue ? { text: cue, live: true, tone: 'warn' } : undefined,
            deadline: clock ? { label: 'Last ferry', clock: '22.40', left: 312 } : undefined,
            alert: alert ? { ...g.state.hud.alert, level: 2, name: 'Suspicious', why: 'seen at the table by the sentry on the quay', progress: 0.5 } : { ...g.state.hud.alert, level: 0 },
          };
          g.publish({ msg: M.view, hud });
          await new Promise((r) => setTimeout(r, 60));
          const shown = (k) => {
            const e = document.querySelector(`.gb-hudroot [data-hud="${k}"]`);
            return !!e && !e.dataset.gaveWay && e.getBoundingClientRect().height > 2;
          };
          return { watch: shown('watch'), prompt: shown('prompt'), radio: shown('radio'), gone: [...document.querySelectorAll('[data-gave-way]')].map((e) => e.dataset.hud ?? 'why').join(' ') };
        },
        { cue, clock, alert, prompt, mother: MOTHER },
      );
      const a = await t.apart();
      check(`${name}, at ${w}×${h}: nothing lies on anything, the watch and the prompt whole`, a.bad.length === 0 && c.watch && c.prompt, `${a.bad.join(', ') || 'apart'}; gave way: ${c.gone || 'nothing'}; Mother ${c.radio ? 'up' : 'put away'}`);
      await picture(`stack_${w}_${STACKS.findIndex((x) => x[0] === name)}`);
    }
  }
  // The plates put up by hand go, and the file is flown.
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.messages.clear(true);
    g.mission.radioCleared();
    g.publishHud(g.mission);
  });

  // ---------------------------------------------------------------- File 2, whole
  await playFile({ page, t, check, scan }, 'm2', { width: 667, height: 375, started: true });
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
