// What a frame costs at fixed views: draw calls, triangles and indices per pass (main view, each shadow cascade, the
// water's reflection) and per group of the scene by name, programs, memory, culling and the game's own JavaScript.
//
//   node tools/budget.cjs <url> <out.json> [preset] [views]
//
//   preset   balanced (default; loads with ?quality=high and applies Balanced's water and reflections) or performance
//   views    comma-separated names from tools/budget/views.cjs, or "survey", "missions", "all" (default "all")
//
//   SHOTS=<dir>  also save a picture of each view (held still: same instant, same size, for tools/budget-compare.cjs)
//   W, H         picture size (default 640×360: counts do not depend on it)
//   GROUPS=n     how many groups to list in the printed table (default 25)
//
// Prints a table per view and writes everything to out.json. One browser: wait for any other to finish first.
// Under software rendering a frame takes one to six seconds; the whole run, about 15 minutes per preset.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const { VIEWS, prepare, place } = require('./budget/views.cjs');

async function launch() {
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  try {
    return await chromium.launch({ args });
  } catch (e) {
    if (!exe) throw e;
    return chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
  }
}

const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(Math.round(n)));

function printView(name, r, top) {
  const passes = Object.keys(r.passes).sort();
  const tot = passes.reduce((a, p) => ({ calls: a.calls + r.passes[p].calls, tris: a.tris + r.passes[p].tris }), { calls: 0, tris: 0 });
  console.log(`\n## ${name}: ${tot.calls} calls, ${fmt(tot.tris)} triangles; programs ${r.info.programs}; geometry ${r.info.geometryMB} MB, textures ${r.info.textureMB} MB; submitted ${r.cull.submitted}, drawn in view ${r.cull.drawnMain}; JS outside render ${r.cpu.jsOutsideRenderMs} ms`);
  console.log('pass        calls   tris     objects');
  for (const p of passes) console.log(`${p.padEnd(11)} ${String(r.passes[p].calls).padStart(5)}  ${fmt(r.passes[p].tris).padStart(7)}  ${String(r.passes[p].objects).padStart(6)}`);
  const rows = Object.entries(r.groups).map(([k, g]) => [k, Object.values(g).reduce((a, q) => a + q.calls, 0), Object.values(g).reduce((a, q) => a + q.tris, 0), g]);
  rows.sort((a, b) => b[1] - a[1]);
  console.log('group (by calls)                              calls   tris    ' + passes.join(' '));
  for (const [k, c, t, g] of rows.slice(0, top)) console.log(`${k.slice(0, 44).padEnd(44)} ${String(c).padStart(5)} ${fmt(t).padStart(7)}   ${passes.map((p) => (g[p] ? `${g[p].calls}/${fmt(g[p].tris)}` : '-')).join(' ')}`);
}

(async () => {
  const [url, outFile, presetArg, viewsArg] = process.argv.slice(2);
  if (!url || !outFile) {
    console.error('usage: node tools/budget.cjs <url> <out.json> [balanced|performance] [views]');
    process.exit(2);
  }
  const preset = presetArg || 'balanced';
  const sel = !viewsArg || viewsArg === 'all' ? Object.keys(VIEWS) : viewsArg === 'survey' ? Object.keys(VIEWS).filter((k) => k[0] === 's') : viewsArg === 'missions' ? Object.keys(VIEWS).filter((k) => k[0] === 'm') : viewsArg.split(',');
  const shots = process.env.SHOTS;
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 640), height: +(process.env.H || 360) }, deviceScaleFactor: 1 });
  const t0 = Date.now();
  const log = (...a) => console.error(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
  let shaderErrors = 0;
  page.on('console', (m) => {
    const t = m.text();
    if (/Shader Error|program not valid|VALIDATE_STATUS false/i.test(t)) shaderErrors++;
    if (m.type() === 'error') log('[console]', t.slice(0, 200));
  });
  page.on('pageerror', (e) => log('[pageerror]', e.message));
  await page.goto(url + (preset === 'balanced' ? '?play&quality=high' : '?play'));
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: +(process.env.TITLE_MS || 900000), polling: 250 });
  await page.evaluate(() => window.__gull.game.flushBuilds?.()); // what the game makes only after the title (src/render/later.ts)
  log('title');
  await prepare(page, preset);
  if (shots) await page.addStyleTag({ content: 'body *{visibility:hidden!important} .gb-canvas, .gb-canvas *{visibility:visible!important}' });
  const out = { preset, url, when: new Date().toISOString(), views: {} };
  for (const name of sel) {
    const v = VIEWS[name];
    if (!v) {
      log('no such view', name);
      continue;
    }
    await place(page, v);
    const r = await page.evaluate(() => window.__budget.frame());
    out.views[name] = r;
    printView(name, r, +(process.env.GROUPS || 25));
    if (shots) {
      await page.evaluate(() => window.__budget.frame().then(() => 1));
      await page.screenshot({ path: path.join(shots, `${name}.png`), timeout: 240000 });
    }
    log('done', name);
  }
  out.shaderErrors = shaderErrors;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  if (shaderErrors) console.log(`\n${shaderErrors} shader error(s) in the log`);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
