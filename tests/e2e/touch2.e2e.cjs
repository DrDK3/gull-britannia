// End-to-end: the files after the first, by finger (agent glass). No key and no mouse at any point.
//
//  File 2 is flown to its end on the smallest glass (667×375), with Signal and Drop where Beak is, and File 4 on the
//  larger (844×390), with a walk inside the hull, a drop on the log and a way past Ilyin; File 7's signal is read on
//  its sheet; the settings send no thumb to the keys. All the way there are five buttons at most, none smaller than
//  64 px, none under a plate, and no button is asked for that is not there. Then the tallest stacks of plates those
//  files can raise, put up by hand, at both sizes, and an axe scan of the glass with Go on it and of the sheet.
//
//   node tests/e2e/touch2.e2e.cjs <url>        SHOTS=<dir> keeps a picture of every prompt
//
// The two thumbs, and the literal player who has them, are thumbs.cjs. FILES="m5 m9" flies those instead.
const { launch, tally, waitFor, scanner, watchShaders } = require('./lib.cjs');
const { openGlass, thumbs } = require('./thumbs.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();
const FLOWN = process.env.FILES ? process.env.FILES.split(' ').map((f) => [f, 667, 375]) : [['m2', 667, 375], ['m4', 844, 390]];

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

  // ---------------------------------------------------------------- whole files
  let scanned = false;
  for (const [id, width, height] of FLOWN) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.__gull.game.toTitle());
    await t.start(id);
    t.missing.clear();
    t.trail.length = 0;
    const meetings = new Map();
    const used = new Set();
    const prompts = new Set();
    let most = 0;
    let small = '';
    let n = 0;
    const s = await t.fly(id === 'm9' || id === 'm6' ? 1000 : 500, () => false, async (now) => {
      const ids = Object.keys(now.buttons);
      most = Math.max(most, ids.length);
      ids.forEach((b) => used.add(b));
      const fresh = now.prompt && !prompts.has(now.prompt);
      if (fresh) {
        prompts.add(now.prompt);
        await picture(`${id}_${width}_${String(prompts.size).padStart(2, '0')}`);
      }
      if (!scanned && used.has('forward') && now.t > 10 && now.prompt) {
        scanned = true;
        await scan('the glass with Go on it');
      }
      if (!fresh && n++ % 7) return;
      for (const b of (await t.apart()).bad) if (!meetings.has(b)) meetings.set(b, `at ${now.t.toFixed(0)} s, "${now.prompt}"`);
      small ||= await page.evaluate(() => [...document.querySelectorAll('.gb-thumb')].filter((b) => b.offsetWidth < 64 || b.offsetHeight < 64).map((b) => `${b.dataset.touch} ${b.offsetWidth}`).join(', '));
    });
    const size = `at ${width}×${height}`;
    check(`${id} is finished with two thumbs, ${size}`, !s.running && s.outcome === 'complete', `${s.running ? 'still flying' : s.outcome}, ${s.t.toFixed(0)} s of the file's clock, ${s.tumbles} tumbles, at ${s.pos}; the last prompt "${s.prompt}"`);
    if (s.running || s.outcome !== 'complete') console.log(`   how it went:\n     ${t.trail.slice(-60).join('\n     ')}`);
    check(`${id}: no button was asked for that is not there`, t.missing.size === 0, [...t.missing].join(' | '));
    check(`${id}: five buttons at most, each 64 px or more`, most <= 5 && !small, `${most} at most; seen ${[...used].join(' ')} ${small}`);
    check(`${id}: no plate lay on another or under a button`, meetings.size === 0, [...meetings].map((m) => m.join(' ')).join(' | ').slice(0, 500));
    console.log(`   ${id}'s prompts: ${[...prompts].join(' | ')}`);
    await t.wake();
    await page.waitForTimeout(300);
  }

  // ---------------------------------------------------------------- File 7's signal, read on its sheet
  if (!process.env.FILES) {
    await page.setViewportSize({ width: 667, height: 375 });
    await page.evaluate(() => window.__gull.game.toTitle());
    await t.start('m7');
    await page.evaluate(() => {
      const g = window.__gull.game;
      cancelAnimationFrame(g.raf);
      g.frozen = true;
      g.mission.decodeWanted = true;
      g.step(1 / 60);
    });
    await waitFor(page, () => !!document.querySelector('[data-decode-work]'), null, 20000);
    await t.tap('[data-decode-work]');
    for (let i = 0; i < 26 && !(await page.evaluate(() => window.__gull.game.state.decode.crib)); i++) {
      await t.tap('On one');
      await page.waitForTimeout(80);
    }
    await t.tap('That is it');
    await waitFor(page, () => window.__gull.game.state.decode?.stage === 'mime', null, 10000);
    await t.tap('[data-decode-work]');
    await page.waitForTimeout(300);
    const seen = await page.evaluate(() => {
      const el = document.querySelector('.gb-decode-mime').getBoundingClientRect();
      const body = document.querySelector('.gb-decode .gb-sheet-body');
      const b = body.getBoundingClientRect();
      const more = body.querySelector('.gb-more-below')?.getBoundingClientRect();
      return { foot: Math.round(el.bottom), line: Math.round(Math.min(b.bottom, more?.top ?? Infinity)) };
    });
    check('what he does for a word is on the glass without a scroll', seen.foot <= seen.line + 1, JSON.stringify(seen));
    await picture('decode_667');
    await scan('File 7’s signal');
    await hold(); // (the scan set it going again)
    for (let i = 0; i < 40 && (await page.evaluate(() => window.__gull.game.state.decode?.stage === 'mime')); i++) {
      await page.evaluate(() => {
        document.querySelectorAll('[data-pick]').forEach((e) => delete e.dataset.pick);
        const o = [...document.querySelectorAll('[data-decode-option]')].find((e) => !e.disabled);
        if (o) o.dataset.pick = '1';
      });
      await t.tap('[data-pick]');
      await page.waitForTimeout(80);
    }
    await t.tap('[data-decode-go]');
    check('the signal is read by finger, and the file goes on', await waitFor(page, () => !window.__gull.game.state.decode && window.__gull.game.mission.decoder.solved && window.__gull.game.state.gate === 'flying', null, 10000));

    // ---------------------------------------------------------------- the tallest stacks
    // [what it is, the cue, a clock, the ladder and why, Mother, the prompt]: the longest each file can put up together.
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
  }
  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
