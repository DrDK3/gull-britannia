// A sum over every number of the fixed scenery's geometry at the title, by mesh name: run it before and after a
// change that must draw nothing differently (C-16 let the builders' lists go and had to prove it), and compare.
//
//   node tools/memory/sum.cjs <out.json> [?quality=high]      (PORT=4395 by default; the source is served unbuilt)
//
// It opens its browser first and then the server: never run it beside another browser (CLAUDE.md).
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const repo = path.resolve(__dirname, '../..');
const out = process.argv[2];
const { launch } = require('../../tests/e2e/lib.cjs');
const PORT = Number(process.env.PORT || 4395);
const base = `http://127.0.0.1:${PORT}/`;
if (!out) {
  console.log('usage: node tools/memory/sum.cjs <out.json> [?quality=high]');
  process.exit(2);
}
const ok = () => new Promise((r) => http.get(base, (x) => { x.resume(); r(x.statusCode === 200); }).on('error', () => r(false)));
(async () => {
  const browser = await launch();
  if (await ok()) { console.log(`port ${PORT} is taken`); await browser.close(); process.exit(2); }
  const dev = spawn('node', ['node_modules/.bin/vite', '--port', String(PORT), '--strictPort'], { cwd: repo, stdio: 'ignore' });
  let code = 0;
  try {
    for (let i = 0; i < 120 && !(await ok()); i++) await new Promise((r) => setTimeout(r, 500));
    const context = await browser.newContext({ viewport: { width: 640, height: 360 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log('page error', e.message.slice(0, 200)));
    await page.goto(base + (process.argv[3] || ''));
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 200 });
    const res = await page.evaluate(() => {
      const g = window.__gull.game;
      const names = new Map();
      let all = 2166136261 >>> 0, words = 0, meshes = 0;
      const fixed = (o) => { for (let x = o; x; x = x.parent) if (x.name === 'dart-fixed') return true; return false; };
      g.view.scene.traverse((o) => {
        const geo = o.geometry; if (!geo || !fixed(o)) return;
        let sum = 2166136261 >>> 0;
        for (const name of Object.keys(geo.attributes).sort()) {
          const a = geo.attributes[name]; const arr = a.data ? a.data.array : a.array; if (!arr) continue;
          const u = new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
          for (let i = 0; i < u.length; i++) { sum ^= u[i]; sum = Math.imul(sum, 16777619) >>> 0; all ^= u[i]; all = Math.imul(all, 16777619) >>> 0; }
          words += u.length;
        }
        meshes++;
        const k = o.name || o.type;
        const e = names.get(k) || { n: 0, sum: 0 };
        e.n++; e.sum = (e.sum ^ sum) >>> 0; names.set(k, e);
      });
      return { all: all.toString(16), words, meshes, names: [...names.entries()].map(([k, e]) => [k, e.n, e.sum.toString(16)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)) };
    });
    fs.writeFileSync(out, JSON.stringify(res, null, 1));
    console.log(`fixed scenery: ${res.meshes} meshes, ${res.words} words, sum ${res.all}`);
  } catch (e) {
    console.log('failed', String(e).slice(0, 400));
    code = 1;
  } finally {
    dev.kill();
    await browser.close().catch(() => {});
  }
  process.exit(code);
})();
