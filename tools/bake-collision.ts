/**
 * Bakes the collision world: opens the built game in headless Chromium with `?bake`, lets it read the town's solid
 * shape from the picture at full scenery detail (src/gull/view/heightCapture.ts), and writes the height grids to
 * public/geo/ as packed Int16 files plus collision.json (src/gull/view/collisionData.ts).
 *
 *   npm run build && npm run bake:collision && npm run build
 *
 * Run it again whenever the fixed scenery changes (a SailSim update, the 1967 removal list, the capture areas).
 * The files are committed, so players and CI never run the survey.
 */
import { spawn } from 'node:child_process';
import { existsSync, statSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium, type Browser } from 'playwright';
import { GRID_PACKING, encodeGridPlanes } from '../src/sim/geo/pack';
import { DETAIL_PACKING } from '../src/gull/view/collisionData';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4600 + Math.floor(Math.random() * 300);
const NAMES: Record<string, string> = { '0.5': 'collision-town.i16z', '2': 'collision-harbour.i16z' };

function waitFor(url: string, ms: number): Promise<void> {
  const t0 = Date.now();
  return new Promise((ok, fail) => {
    const retry = () => (Date.now() - t0 > ms ? fail(new Error(`no answer from ${url}`)) : setTimeout(tick, 300));
    const tick = () => {
      get(url, (res) => {
        res.resume();
        if (res.statusCode === 200) ok();
        else retry();
      }).on('error', retry);
    };
    tick();
  });
}

async function launch(): Promise<Browser> {
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const exe = process.env.CHROMIUM_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  try {
    return await chromium.launch({ args });
  } catch (e) {
    if (!exe) throw e;
    return chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
  }
}

if (!existsSync(join(root, 'dist/index.html'))) {
  console.error('dist/ is missing: run `npm run build` first.');
  process.exit(1);
}
const server = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
try {
  const url = `http://127.0.0.1:${PORT}/`;
  await waitFor(url, 20000);
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(`${url}?bake`);
  await page.waitForFunction(() => ['title', 'error'].includes((window as unknown as { __gull?: { game: { state: { screen: string } } } }).__gull?.game.state.screen ?? ''), null, { timeout: 600000, polling: 500 });
  type Exported = { grids: { name?: string; e0: number; n0: number; cell: number; nx: number; ny: number; ss?: number; b64: string; cover?: string; drop?: string }[]; posts: [number, number, number, number, number][]; scenery: unknown[] };
  const out = await page.evaluate(() => {
    const g = (window as unknown as { __gull: { game: { state: { screen: string; error?: string }; collisionSource: string; exportCollision(): Exported } } }).__gull.game;
    return { screen: g.state.screen, error: g.state.error, source: g.collisionSource, exported: g.exportCollision() };
  });
  await browser.close();
  if (out.screen !== 'title' || out.source !== 'surveyed' || !out.exported.grids.length) throw new Error(`the game did not survey the town (${out.screen}, ${out.source}, ${out.error ?? ''})`);
  const write = (file: string, b64: string, nx: number, ny: number, raw = false, keep?: (k: number) => boolean): { values: Int16Array; bytes: number } => {
    const bytes = Buffer.from(b64, 'base64');
    const values = new Int16Array(new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2));
    if (values.length !== nx * ny) throw new Error(`${file}: ${values.length} cells, expected ${nx * ny}`);
    if (keep) for (let k = 0; k < values.length; k++) if (!keep(k)) values[k] = 0;
    // The cover and drop planes plain (little-endian Int16, as the page made them), the heights as SailSim packs them.
    const packed = gzipSync(raw ? Buffer.from(values.buffer) : encodeGridPlanes(values, nx, ny), { level: 9 });
    writeFileSync(join(root, 'public/geo', file), packed);
    return { values, bytes: packed.length };
  };
  let total = 0;
  const grids = out.exported.grids.map((g) => {
    // handoff: (footing) Each grid named for its area (game.ts CAPTURE_AREAS), with its cover and drop planes.
    const stem = g.name ? `collision-${g.name}` : (NAMES[String(g.cell)] ?? `collision-${g.cell}m.i16z`).replace(/\.i16z$/, '');
    const file = `${stem}.i16z`;
    const top = write(file, g.b64, g.nx, g.ny);
    let empty = 0;
    for (const v of top.values) if (v === -32768) empty++;
    let extra = 0;
    const entry: { file: string; e0: number; n0: number; cell: number; nx: number; ny: number; ss?: number; cover?: string; drop?: string; detail?: string } = { file, e0: g.e0, n0: g.n0, cell: g.cell, nx: g.nx, ny: g.ny };
    if (g.cover && g.drop && g.ss) {
      entry.ss = g.ss;
      entry.cover = `${stem}-cover.i16z`;
      entry.drop = `${stem}-drop.i16z`;
      entry.detail = DETAIL_PACKING;
      // Where a finer grid covers a cell the world never reads it: its cover and drop are left at 0 (flat).
      const finer = out.exported.grids.filter((f) => f.cell < g.cell);
      const keep = (k: number) => {
        const e = g.e0 + ((k % g.nx) + 0.5) * g.cell;
        const n = g.n0 + (Math.floor(k / g.nx) + 0.5) * g.cell;
        return !finer.some((f) => e >= f.e0 && e < f.e0 + f.nx * f.cell && n >= f.n0 && n < f.n0 + f.ny * f.cell);
      };
      extra += write(entry.cover, g.cover, g.nx, g.ny, true, keep).bytes + write(entry.drop, g.drop, g.nx, g.ny, true, keep).bytes;
    }
    total += top.bytes + extra;
    console.log(`${file}: ${g.nx} × ${g.ny} cells of ${g.cell} m, ${(top.bytes / 1024).toFixed(0)} kB packed (+ ${(extra / 1024).toFixed(0)} kB cover and drop), ${empty} empty cells`);
    return entry;
  });
  const manifest = { version: 1, generated: new Date().toISOString(), scale: 0.01, nodata: -32768, packing: GRID_PACKING, order: 'row-major, rows south to north, cell centres at e0 + (i + 0.5)·cell; heights are the top of what is drawn, cm above Ordnance Datum Newlyn; cover: the cell\'s ss × ss samples that make its top, a bit each from the south-west; drop: how far below the top the rest lie (cm); posts: [e, n, foot, top, radius] in m; scenery: the solids the grids do not hold (src/gull/game/scenery.ts SceneryList)', grids, posts: out.exported.posts, scenery: out.exported.scenery };
  writeFileSync(join(root, 'public/geo/collision.json'), JSON.stringify(manifest) + '\n');
  console.log(`${out.exported.scenery.length} lists of scenery solids;`);
  console.log(`${out.exported.posts.length} posts; ${(total / 1024).toFixed(0)} kB of grids in all.`);
  console.log(`collision.json written (${statSync(join(root, 'public/geo/collision.json')).size} bytes). Rebuild to ship it.`);
} finally {
  server.kill();
}
