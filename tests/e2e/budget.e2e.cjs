// End-to-end: the frame budget. At fixed views, on Balanced (cascaded shadows, the water's reflection) and on
// Performance, a frame's draw calls and triangles (all passes together: the view, the shadow maps, the reflection)
// stay under caps set about 10% above what the scenery cost when they were set (docs/perf/budget-after.md). A change
// that blows the budget fails here; read where the cost went with tools/budget.cjs, and either win it back or, if
// the cost is worth it, raise the cap here with a line in the report saying why.
//
// Also: the view draws something (a broken shader draws nothing and is cheap), and no shader fails to compile.
//
// Counts do not depend on the machine or the picture's size, so this is drawn small and is as reliable on CI's
// software renderer as on a graphics card. About five minutes here (311 s on 3 December 2026).
//
//   node tests/e2e/budget.e2e.cjs <url>
const { launch, tally, waitFor, watchShaders } = require('./lib.cjs');
const { prepare, measure, totals } = require('../../tools/budget/views.cjs');

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();

/** Caps per preset and view: draw calls and triangles per frame, all passes. */
const CAPS = {
  performance: {
    s05_town_roofs_oblique: { calls: 435, tris: 3.65e6 },
    s08_lower_ferry: { calls: 730, tris: 4.15e6 },
    m1_opening: { calls: 595, tris: 4.2e6 },
    m6_opening: { calls: 520, tris: 4.05e6 },
  },
  balanced: {
    s05_town_roofs_oblique: { calls: 1000, tris: 8.8e6 },
    s08_lower_ferry: { calls: 1370, tris: 8.75e6 },
    m1_opening: { calls: 1750, tris: 11.65e6 },
    m6_opening: { calls: 1990, tris: 13.9e6 },
  },
};
/** The view itself draws at least this much (a town with no houses is cheap and wrong). */
const FLOOR = { calls: 150, tris: 1e6 };

/**
 * The game at its title screen (asked from here, with lib's waitFor). Drawn small, so the URL carries `play`: a window
 * under 560 px is otherwise shown the landing page, and the game is never started.
 */
async function openAt(browser, query) {
  const context = await browser.newContext({ viewport: { width: 480, height: 270 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  const said = [];
  page.on('console', (m) => said.length < 20 && m.type() !== 'debug' && said.push(`${m.type()}: ${m.text().slice(0, 160)}`));
  const t0 = Date.now();
  await page.goto(url + query);
  const screen = await waitFor(page, () => ['title', 'error'].includes(window.__gull?.game.state.screen) && window.__gull.game.state.screen, null, 420000, 500);
  console.log(`${query || '(default)'}: ${screen || 'no title'} after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (screen !== 'title') {
    const at = await page.evaluate(() => ({ screen: window.__gull?.game.state.screen, text: document.body.innerText.slice(0, 300) })).catch((e) => e.message);
    console.log('where it stopped:', JSON.stringify(at), '\nconsole:', said.join('\n  '), '\nerrors:', errors.join(' | '));
    throw new Error(`the game did not reach its title screen (${screen || 'timed out'})`);
  }
  return { page, errors };
}

const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : String(n));

(async () => {
  const browser = await launch();
  for (const [preset, views] of Object.entries(CAPS)) {
    const { page, errors } = await openAt(browser, preset === 'balanced' ? '?play&quality=high' : '?play');
    await prepare(page, preset);
    for (const [name, cap] of Object.entries(views)) {
      const r = await measure(page, name);
      const t = totals(r);
      const passes = Object.entries(r.passes)
        .map(([p, x]) => `${p} ${x.calls}/${fmt(x.tris)}`)
        .join(', ');
      check(`${preset} ${name}: draw calls within ${cap.calls}`, t.calls <= cap.calls, `${t.calls}: ${passes}`);
      check(`${preset} ${name}: triangles within ${fmt(cap.tris)}`, t.tris <= cap.tris, fmt(t.tris));
      const main = r.passes.main ?? { calls: 0, tris: 0 };
      check(`${preset} ${name}: the view draws the town`, main.calls >= FLOOR.calls && main.tris >= FLOOR.tris, `${main.calls} calls, ${fmt(main.tris)}`);
      if (preset === 'balanced') check(`${preset} ${name}: three shadow cascades drawn`, ['shadow0', 'shadow1', 'shadow2'].every((p) => r.passes[p]?.calls > 0), Object.keys(r.passes).join(' '));
    }
    check(`${preset}: no page or shader errors`, errors.length === 0, errors.join(' | ').slice(0, 300));
    await page.context().close();
  }
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
