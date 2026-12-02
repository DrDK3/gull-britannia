// The sound board (?soundboard): it loads without the town, every sound has its button, pressing them makes sound
// (audio nodes in use) without an error, the voice cap holds under a burst, and every recipe measures clean.
const { launch, tally, waitFor } = require('./lib.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';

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
  } finally {
    await browser.close();
  }
  process.exit(t.finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
