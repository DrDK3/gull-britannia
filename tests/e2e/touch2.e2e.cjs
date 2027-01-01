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
  // ---------------------------------------------------------------- the one order over the buttons (B-33)
  // Notes of changed orders wait their turn, so "New order: …" can come up after that order is done. With nothing in
  // hand it stood under the plate's title, taller than the room over the buttons ("orders over signal", twice on CI);
  // and at 360 px three lines never fitted. Put up by hand at three sizes: the note of the order in hand, a note that
  // outstayed its order with only an optional one left, and one about another order than the one in hand.
  const LONG = 'Take the courier’s dispatch from the table outside the Custom House with {interact}, and bring it home to the pot';
  const BUN = { id: 'bun', text: 'Optional: liberate a saffron bun from the Marshal’s table', state: 'active', optional: true };
  const NOTES = [
    ['the note of the order in hand', LONG, [{ id: 'a', text: LONG, state: 'active', current: true }, BUN]],
    ['a note that outstayed its order', LONG, [BUN]],
    ['a note about another order', 'Signal the Bomber Wing from the Royal Castle Hotel roof', [{ id: 'a', text: LONG, state: 'active', current: true }, BUN]],
  ];
  for (const [w, h] of [[844, 390], [640, 360], [667, 375]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    for (const [name, note, orders] of NOTES) {
      const c = await page.evaluate(
        async ({ note, orders }) => {
          const g = window.__gull.game;
          const M = g.messages;
          M.clear(true);
          g.mission.radioCleared();
          M.objective(note, 'new');
          M.step(0.05);
          g.publish({ msg: M.view, hud: { ...g.state.hud, lessons: undefined, arriving: undefined, climax: undefined, cue: undefined, deadline: undefined, alert: { ...g.state.hud.alert, level: 0 } }, objectives: orders });
          await new Promise((r) => setTimeout(r, 60));
          const plate = document.querySelector('.gb-hudroot [data-hud="orders"]');
          const col = document.querySelector('.gb-hudroot .gb-col-right');
          const line = plate?.querySelector('.gb-order-new, .gb-order');
          return {
            note: !!plate?.querySelector('.gb-order-new'),
            order: !!plate?.querySelector('.gb-order'),
            title: !!plate?.querySelector('.gb-orders-title'),
            // The plate whole inside its column (which cuts what does not fit), and whole lines of the order only.
            foot: plate && col ? plate.getBoundingClientRect().bottom - col.getBoundingClientRect().bottom : 99,
            lines: line ? line.getBoundingClientRect().height / parseFloat(getComputedStyle(line).lineHeight) : 0,
          };
        },
        { note, orders },
      );
      const a = await t.apart();
      const right = name === 'the note of the order in hand' ? c.note && !c.order && !c.title : name === 'a note that outstayed its order' ? !c.note && !c.order && c.title : !c.note && c.order && !c.title;
      check(`${name}, at ${w}×${h}: the plate says what is in hand, whole in its column and on no button`, right && a.bad.length === 0 && c.foot <= 0.5 && c.lines < 4.4, `${a.bad.join(', ') || 'apart'}; ${c.note ? 'the note' : c.order ? 'the order' : c.title ? 'the title alone' : 'nothing'}, ${c.lines.toFixed(2)} lines, its foot ${c.foot.toFixed(1)} px past the column`);
      // As it stands: a frame drawn would put the file's own orders back on the plate.
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/note_${w}_${NOTES.findIndex((x) => x[0] === name)}.jpg`, type: 'jpeg', quality: 60, timeout: 300000 });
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
  // (lead, B-42) File 2 cannot be lost, and a thumb on a slow machine takes more passes: 147 to 366 s of the file's clock on
  // four machines, and once past the 500 s this stood at with no game code changed. The suite is 4 to 6 minutes of 30.
  await playFile({ page, t, check, scan }, 'm2', { width: 667, height: 375, started: true, cap: 900 });
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
