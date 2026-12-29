// The sound board (?soundboard): it loads without the town, every sound has its button, pressing them makes sound
// (audio nodes in use) without an error, the voice cap holds under a burst, and every recipe measures clean.
// (mixdown, O-127) Then the game itself: the interface's sounds by mouse, keyboard and pad (each act one sound, the
// right one, none for a pointer that crosses), and each volume and the mute, measured where the sound goes out.
const { launch, openGame, reload, still, tally, waitFor, waitGate, waitScreen } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';

/** What the interface asked for since it was last read. */
const said = async (page) => {
  await page.waitForTimeout(250);
  return page.evaluate(() => window.__desk.splice(0).map((x) => x.replace('ui_', '')).join(' '));
};
const byName = (page, text) =>
  waitFor(page, (t) => {
    const b = [...document.querySelectorAll('button')].filter((el) => el.textContent.includes(t)).pop();
    if (!b) return null;
    b.scrollIntoView({ block: 'nearest' });
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, text, 20000);
const press = async (page, text) => {
  const at = await byName(page, text);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(60);
  await page.mouse.up();
};

/** How loud each of the mix's ways is now (dB RMS over 0.17 s, `ms` after `act`): what goes out, the effects, the music, the interface. */
const levels = (page, act = '', ms = 700) =>
  page.evaluate(async ([a, wait]) => {
    const g = window.__gull.game;
    const s = g.audio;
    window.__taps ??= Object.fromEntries(Object.entries({ out: s.headroom, fx: s.fxBus, music: s.musicBus, desk: s.deskBus }).map(([k, n]) => {
      const m = s.ctx.createAnalyser();
      m.fftSize = 8192;
      n.connect(m);
      return [k, m];
    }));
    new Function('g', a)(g);
    await new Promise((r) => setTimeout(r, wait));
    const x = new Float32Array(8192);
    return Object.fromEntries(Object.entries(window.__taps).map(([k, m]) => {
      m.getFloatTimeDomainData(x);
      return [k, Math.round(10 * Math.log10(x.reduce((q, v) => q + v * v, 0) / x.length + 1e-20))];
    }));
  }, [act, ms]);

async function inTheGame(browser, t) {
  const { page, errors } = await openGame(browser, url, { width: 960, height: 540 });
  await page.evaluate(() => {
    const g = window.__gull.game;
    g.view.setDynamicScale(0.3);
    window.__desk = [];
    const desk = g.audio.desk.bind(g.audio);
    g.audio.desk = (name, ...more) => {
      if (more.length < 3) window.__desk.push(name); // (a call with three more is one that waited to be baked)
      desk(name, ...more);
    };
  });
  await still(page, async () => {
    for (let k = 0; k < 6; k++) await page.mouse.move(200 + 90 * k, 120 + 60 * k, { steps: 4 });
    t.check('ui: a pointer that only crosses says nothing, and turns nothing on', (await said(page)) === '' && !(await page.evaluate(() => window.__gull.game.audio.running)));
    await page.keyboard.press('Tab');
    const first = await said(page);
    t.check('ui: the first key turns the sound on, and moves the focus', first === 'move' && (await waitFor(page, () => window.__gull.game.audio.running, undefined, 5000)), first);
    // Paced, or a quick machine sends all twelve inside one sound's 70 ms (RUN_MS.move), and one is then right.
    const from = Date.now();
    for (let k = 0; k < 12; k++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(25);
    }
    const most = Math.min(12, Math.floor((Date.now() - from) / 70) + 1);
    const run = (await said(page)).split(' ');
    t.check('ui: a run through the list is a run, thinned', run.length >= 2 && run.length <= most && run.every((x) => x === 'move'), `${run.length} for 12, ${most} at the most`);
    await press(page, 'File 3');
    t.check('ui: a locked file is refused', (await said(page)) === 'refuse');
    await press(page, 'Settings');
    const sheet = await said(page);
    t.check('ui: a sheet opened is a folder', sheet === 'open', sheet);
    await press(page, 'Sound');
    const tab = await said(page);
    t.check('ui: a tab is a key', tab === 'press', tab);
    await page.evaluate(() => [...document.querySelectorAll('input[type=range]')].pop().focus());
    await said(page);
    await page.keyboard.press('ArrowLeft');
    t.check('ui: a slider’s step is a pencil’s tick', (await said(page)) === 'tick');
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => [...document.querySelectorAll('input[type=checkbox]')].find((x) => /Even/.test(x.closest('label').textContent)).focus());
    await said(page);
    await page.keyboard.press('Space');
    t.check('ui: a switch is a tick', (await said(page)) === 'tick');
    await page.keyboard.press('Space');
    await said(page);
    await page.keyboard.press('Escape');
    const back = await said(page);
    t.check('ui: Escape lays the paper down', back === 'back', back);
    // The pad: its layer is asked as the game's loop asks it (nothing is drawn meanwhile).
    await page.evaluate(() => {
      const g = window.__gull.game;
      g.setDevice('pad');
      g.padMenu.poll({ axes: [0, 1, 0, 0], buttons: [] }, [], 0.02);
      g.padMenu.poll({ axes: [0, 0, 0, 0], buttons: [] }, [], 0.02);
    });
    const pad = await said(page);
    t.check('ui: the pad moves the focus with the same sound', pad === 'move', pad);
    await page.evaluate(() => window.__gull.game.setDevice('keys'));
    // The title's music by itself, then each control at the title.
    await page.waitForTimeout(2500);
    const s0 = await levels(page);
    const s1 = await levels(page, "g.updateSettings({ music: 0 })", 400);
    const s2 = await levels(page, "g.updateSettings({ music: 0.6 })", 900);
    t.check('controls at the title: music at nought silences it, and it comes back', s0.music > -70 && s1.music < -100 && s2.music > -70, JSON.stringify([s0, s1, s2]));
    await press(page, 'File 1');
    t.check('ui: a briefing opened is a folder', (await said(page)) === 'open');
  });
  await still(page, () => page.evaluate(() => document.querySelector('[data-sound="begin"]').click()));
  await waitGate(page, 'ready', 120000);
  const begun = await said(page);
  t.check('ui: a file begun is the stamp and its drawer, and the card it brings says nothing', begun === 'begin', begun);
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying', 60000);
  await waitFor(page, () => window.__gull.game.audio.stats().beds > 0 && window.__gull.game.audio.stats().waiting === 0, undefined, 60000);
  const LOUD = "g.audio.play('long_call'); g.audio.play('deliver');";
  await still(page, async () => {
    const a = await levels(page, LOUD, 500);
    const muted = await levels(page, `${LOUD} g.toggleMute();`, 300);
    const back = await levels(page, `g.toggleMute(); ${LOUD}`, 500);
    // The window is 0.17 s long and ends 0.3 s after: all of it lies past the first tenth.
    t.check('controls: the mute is silence within a tenth of a second, tails and all, and lets go', a.out > -60 && muted.out < -90 && back.out > -60, JSON.stringify([a, muted, back]));
    const m0 = await levels(page, `${LOUD} g.updateSettings({ master: 0 })`, 300);
    const e0 = await levels(page, `g.updateSettings({ master: 0.8, effects: 0 }); ${LOUD} g.audio.desk('ui_press');`, 500);
    // The press is a tenth of a second long, so the interface is listened to at once, at nought and then turned up.
    const d0 = await levels(page, "g.audio.desk('ui_press')", 120);
    const u0 = await levels(page, `g.updateSettings({ effects: 0.9, music: 0 }); ${LOUD}`, 500);
    await page.evaluate(() => window.__gull.game.updateSettings({ music: 0.6 }));
    t.check('controls: the master at nought silences everything', m0.out < -90, JSON.stringify(m0));
    const d1 = await levels(page, "g.audio.desk('ui_press')", 120);
    t.check('controls: effects at nought silences the effects and the interface, and not the music’s own way', e0.fx < -90 && e0.music > -70 && d0.desk < -90 && d1.desk > -70, JSON.stringify([e0, d0, d1]));
    t.check('controls: music at nought silences the music and nothing else', u0.music < -90 && u0.fx > -60, JSON.stringify(u0));
    // (the lead, D612) What tells the player something is the effect itself, with the music on as with it off: the
    // score's sting answers it and does not stand in its place.
    const CUES = ['objective', 'deliver', 'tag', 'rung_up_1'];
    const asked = await page.evaluate((cues) => {
      const g = window.__gull.game;
      const e = g.audio.engine;
      const play = e.play.bind(e);
      const got = [];
      e.play = (name, ...more) => {
        got.push(name);
        return play(name, ...more);
      };
      for (const n of cues) g.audio.play(n);
      e.play = play;
      return got;
    }, CUES);
    t.check('with the music on a cue is still the effect itself', CUES.every((n) => asked.includes(n)), asked.join(' '));
    for (const how of ['headphones', 'one', 'speakers']) {
      const h = await levels(page, `g.updateSettings({ listening: '${how}' }); g.audio.play('deliver');`, 600);
      t.check(`controls: listening on ${how} is heard`, h.out > -60, JSON.stringify(h));
    }
    const even = await levels(page, "g.updateSettings({ evenSound: true }); g.audio.play('deliver');", 600);
    t.check('controls: even sound is heard, through its press', even.out > -60 && (await page.evaluate(() => !!window.__gull.game.audio.press)), JSON.stringify(even));
    await page.evaluate(() => window.__gull.game.updateSettings({ evenSound: false }));
    // The pause: the effects fall silent, the interface does not.
    await said(page);
    await page.evaluate(() => window.__gull.game.pause());
    await waitGate(page, 'paused');
    const paused = await said(page);
    t.check('ui: paused is the teacup down', paused === 'pause', paused);
    const quiet = await levels(page, "g.audio.play('long_call')", 900);
    const loud = await levels(page, "g.audio.desk('ui_press')", 120);
    t.check('in the pause menu the effects are silent and the interface is not', quiet.fx < -90 && loud.desk > -70, JSON.stringify([quiet, loud]));
    await page.evaluate(() => window.__gull.game.toggleMute());
  });
  // Muted, and the page loaded again: it is still muted.
  await reload(page);
  await waitFor(page, () => !!window.__gull, undefined, 120000);
  await waitScreen(page, 'title', 360000);
  await still(page, async () => {
    await page.keyboard.press('Tab');
    await waitFor(page, () => window.__gull.game.audio.running, undefined, 5000);
    // Once what is played has been baked: it sounds, and nothing of it goes out; let go, it does.
    await levels(page, "g.audio.play('deliver'); g.audio.desk('ui_press');", 4000);
    const muted = await page.evaluate(() => window.__gull.game.state.settings.muted);
    const m = await levels(page, "g.audio.desk('ui_press')", 120);
    const free = await levels(page, "g.toggleMute(); g.audio.desk('ui_press');", 120);
    t.check('controls: the mute holds after a reload, on the title', muted && m.desk > -70 && m.out < -90 && free.out > -70, JSON.stringify([m, free]));
  });
  t.check('no page errors in the game', errors.length === 0, errors.slice(0, 3).join(' | '));
}

(async () => {
  const browser = await launch();
  const t = tally();
  try {
    const context = await browser.newContext({ viewport: { width: 800, height: 450 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const geo = [];
    page.on('request', (r) => /\/geo\//.test(r.url()) && geo.push(r.url()));
    const t0 = Date.now();
    await page.goto(url + '?soundboard');
    const ok = await waitFor(page, () => !!window.__sound && !!document.querySelector('[data-sound]'), undefined, 60000);
    t.check('the sound board loads', ok, `${Date.now() - t0} ms`);
    t.check('none of the town is fetched', geo.length === 0, geo.slice(0, 2).join(', '));
    const inv = await page.evaluate(() => ({
      oneShots: window.__sound.oneShots,
      beds: window.__sound.beds,
      tracks: window.__sound.tracks,
      buttons: {
        oneShots: [...document.querySelectorAll('[data-sound]')].map((b) => b.dataset.sound),
        beds: [...document.querySelectorAll('[data-bed]')].map((b) => b.dataset.bed),
        tracks: [...document.querySelectorAll('[data-track]')].map((b) => b.dataset.track),
      },
      unlabelled: [...document.querySelectorAll('button, input')].filter((el) => !(el.textContent.trim() || el.closest('label')?.textContent.trim())).length,
    }));
    const missing = (all, have) => all.filter((n) => !have.includes(n));
    t.check('a button for every one-shot', missing(inv.oneShots, inv.buttons.oneShots).length === 0, `${inv.buttons.oneShots.length} of ${inv.oneShots.length}`);
    t.check('a toggle for every bed', missing(inv.beds, inv.buttons.beds).length === 0, `${inv.buttons.beds.length} of ${inv.beds.length}`);
    t.check('a toggle for every music track', missing(inv.tracks, inv.buttons.tracks).length === 0, `${inv.buttons.tracks.length} of ${inv.tracks.length}`);
    t.check('every control is labelled', inv.unlabelled === 0, `${inv.unlabelled} unlabelled`);

    // Nothing is made before a gesture.
    const before = await page.evaluate(() => window.__sound.audio.stats().peakNodes);
    t.check('no sound before the first gesture', before === 0, `${before} nodes`);

    // A real click on a one-shot (the gesture that unlocks sound).
    await page.click('[data-sound="squawk"]');
    const running = await waitFor(page, () => window.__sound.audio.running, undefined, 10000);
    t.check('the first press starts sound', running);
    const made = await page.evaluate(() => window.__sound.audio.stats().peakNodes);
    t.check('pressing a sound makes audio nodes', made > 0, `${made} nodes`);

    // A bed and a track, by keyboard.
    await page.focus('[data-bed="bed_water"]');
    await page.keyboard.press('Enter');
    await page.focus('[data-track="title"]');
    await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
    const playing = await page.evaluate(() => ({ s: window.__sound.audio.stats(), pressed: document.querySelector('[data-bed="bed_water"]').getAttribute('aria-pressed') }));
    t.check('a bed starts from the keyboard', playing.s.beds >= 1 && playing.pressed === 'true', JSON.stringify(playing.s));

    // A burst: every one-shot at once. The voice cap holds.
    const burst = await page.evaluate(async () => {
      const a = window.__sound.audio;
      for (const n of window.__sound.oneShots) a.play(n);
      const voices = a.stats().voices;
      await new Promise((r) => setTimeout(r, 400));
      return { voices, peak: a.stats().peakNodes };
    });
    t.check('the voice cap holds under a burst of every sound', burst.voices <= 24, `${burst.voices} voices; most nodes at once ${burst.peak}`);

    // Everything turned off again: the nodes are taken apart.
    await page.click('[data-bed="bed_water"]');
    await page.click('[data-track="title"]');
    const settled = await waitFor(page, () => window.__sound.audio.stats().nodes === 0 && window.__sound.audio.stats(), undefined, 20000);
    t.check('finished sounds are taken apart', !!settled, JSON.stringify(settled));

    // Every recipe measured offline: nothing clips, nothing is silent, nothing outlasts its length.
    const m = await page.evaluate(() => window.__sound.measure());
    const failed = m.rows.filter((r) => r.fail);
    t.check('every sound measures clean', failed.length === 0, failed.map((r) => `${r.name}: ${r.fail}`).join('; ') || `${m.rows.length} measured`);
    t.check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
    await context.close();
    await inTheGame(browser, t);
  } finally {
    await browser.close();
  }
  process.exit(t.finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
