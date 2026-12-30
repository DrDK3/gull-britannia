// Where the page's memory goes (C-16; the figures are in docs/perf/memory.md).
//
// Serves the source unbuilt (vite dev), so that every live allocation has its file and function, and reads three
// things at the title, at File 1's Ready slip and a minute into File 1:
//   - the JavaScript heap kept after collection, with the buffers and the embedder's share beside it;
//   - a sampling profile of what is still alive, by file, by function and by caller;
//   - a census of every buffer the scene holds, by mesh, and of the collision grids, the canvases and the sounds.
//
//   node tools/memory/heap.cjs <out.json> [performance|balanced]      (PORT=4395 by default)
//
// It opens its browser first and then the server: never run it beside another browser (CLAUDE.md). A profile's line
// numbers are of the served JavaScript, not of the TypeScript file: find a function by its name. For the heap of the
// built game alone, the keyboard suite's own check is enough (heapKept, tests/e2e/lib.cjs).
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const repo = path.resolve(__dirname, '../..');
const out = process.argv[2];
const preset = process.argv[3] || 'performance';
const { launch } = require('../../tests/e2e/lib.cjs');
const PORT = Number(process.env.PORT || 4395);
const base = `http://127.0.0.1:${PORT}/`;
if (!out) {
  console.log('usage: node tools/memory/heap.cjs <out.json> [performance|balanced]');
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
    const cdp = await context.newCDPSession(page);
    await page.goto(base + 'robots.txt').catch(() => {});
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536 });
    const rows = [];
    const read = async (name) => {
      const raw = await cdp.send('Runtime.getHeapUsage');
      await cdp.send('HeapProfiler.collectGarbage');
      await cdp.send('HeapProfiler.collectGarbage');
      const kept = await cdp.send('Runtime.getHeapUsage');
      const mb = (x) => Math.round((x || 0) / 1048576);
      const row = { name, before: mb(raw.usedSize), used: mb(kept.usedSize), total: mb(kept.totalSize), embedder: mb(kept.embedderHeapUsedSize), backing: mb(kept.backingStorageSize) };
      rows.push(row);
      console.log(`${name}: ${row.before} MB as found, ${row.used} MB kept after collection (heap ${row.total}; buffers ${row.backing}; embedder ${row.embedder})`);
    };
    const t0 = Date.now();
    await page.goto(base + (preset === 'balanced' ? '?quality=high' : ''));
    await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 200 });
    console.log(`title after ${((Date.now() - t0) / 1000).toFixed(0)} s (unbuilt source); screen ${await page.evaluate(() => window.__gull.game.state.screen)}`);
    await read('title');
    await page.evaluate(() => { const g = window.__gull.game; g.startOperation('m1'); });
    await page.waitForFunction(() => window.__gull.game.state.screen === 'playing' && window.__gull.game.state.gate === 'ready', null, { timeout: 900000, polling: 200 });
    await read('File 1 at Ready');
    await page.evaluate(() => {
      const g = window.__gull.game;
      g.begin('keys');
      g.frozen = true;
      for (let i = 0; i < 3600; i++) { g.step(1 / 60); if (i % 300 === 299) g.renderFrame(1 / 60); }
    });
    await read('File 1 after a minute');
    const prof = (await cdp.send('HeapProfiler.getSamplingProfile')).profile;
    const byFn = new Map();
    const byFile = new Map();
    let all = 0;
    const walk = (n) => {
      const f = n.callFrame;
      const file = (f.url || '(native)').replace(base, '').replace(/\?.*$/, '');
      const k = `${file}:${f.lineNumber + 1} ${f.functionName || '(anonymous)'}`;
      byFn.set(k, (byFn.get(k) || 0) + n.selfSize);
      byFile.set(file, (byFile.get(file) || 0) + n.selfSize);
      all += n.selfSize;
      for (const c of n.children || []) walk(c);
    };
    walk(prof.head);
    fs.writeFileSync(out.replace(/\.json$/, '.profile.json'), JSON.stringify(prof));
    // What the engine's own functions made (push, set, add) goes to whoever called them, with the two callers above.
    const byCaller = new Map();
    const up = (n, chain) => {
      const f = n.callFrame;
      const file = (f.url || '').replace(base, '').replace(/\?.*$/, '');
      const here = file ? `${file.replace(/^src\//, '')}:${f.lineNumber + 1} ${f.functionName || '(anonymous)'}` : '';
      const next = here ? [here, ...chain].slice(0, 3) : chain;
      if (n.selfSize) { const k = next.join('  <  ') || '(engine)'; byCaller.set(k, (byCaller.get(k) || 0) + n.selfSize); }
      for (const c of n.children || []) up(c, next);
    };
    up(prof.head, []);
    // The buffers: every typed array of the scene's geometry by group, the pictures' own data, the world's grids.
    const census = await page.evaluate(() => {
      const g = window.__gull.game;
      const seen = new Set();
      const groups = new Map();
      const meshes = [];
      let tex = 0, canv = 0;
      const texSeen = new Set();
      const nameOf = (o) => { const path = []; for (let x = o; x && path.length < 12; x = x.parent) path.unshift(x.name || x.type); return path.slice(1, 4).join(' / '); };
      const takeTex = (t) => {
        if (!t || !t.isTexture || texSeen.has(t.uuid)) return; texSeen.add(t.uuid);
        const im = t.image; if (!im) return;
        if (im.data && im.data.byteLength && !seen.has(im.data.buffer)) { seen.add(im.data.buffer); tex += im.data.byteLength; }
        else if (im.width && im.height && !im.data) canv += im.width * im.height * 4 * (im.depth || 1);
      };
      g.view.scene.traverse((o) => {
        const geo = o.geometry;
        if (geo) {
          let b = 0;
          const arrs = [...Object.values(geo.attributes || {}), geo.index].filter(Boolean);
          for (const a of arrs) { const arr = (a.data ? a.data.array : a.array); if (arr && arr.buffer && !seen.has(arr.buffer)) { seen.add(arr.buffer); b += arr.byteLength; } }
          for (const k of ['instanceMatrix', 'instanceColor']) { const a = o[k]; if (a && a.array && !seen.has(a.array.buffer)) { seen.add(a.array.buffer); b += a.array.byteLength; } }
          if (b) { const k = nameOf(o); groups.set(k, (groups.get(k) || 0) + b); meshes.push([b, (o.name || o.type) + ' in ' + k]); }
        }
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of mats) { for (const v of Object.values(m)) takeTex(v); for (const u of Object.values(m.uniforms || {})) takeTex(u && u.value); }
      });
      // Typed arrays reachable from the mission's world (the grids, the lists), three levels down.
      let world = 0; const worldBig = [];
      const walkObj = (o, depth, path) => {
        if (!o || typeof o !== 'object' || depth > 4) return;
        if (ArrayBuffer.isView(o)) { if (!seen.has(o.buffer)) { seen.add(o.buffer); world += o.byteLength; if (o.byteLength > 2e6) worldBig.push([o.byteLength, path]); } return; }
        if (seen.has(o)) return; seen.add(o);
        if (Array.isArray(o)) { for (let i = 0; i < Math.min(o.length, 64); i++) walkObj(o[i], depth + 1, path + '[]'); return; }
        if (o instanceof Map) { let i = 0; for (const v of o.values()) { if (i++ > 64) break; walkObj(v, depth + 1, path + '{}'); } return; }
        for (const k of Object.keys(o)) walkObj(o[k], depth + 1, path + '.' + k);
      };
      walkObj(g.mission && g.mission.world, 0, 'world');
      const mb = (x) => +(x / 1048576).toFixed(1);
      return {
        geometry: mb([...groups.values()].reduce((a, b) => a + b, 0)),
        groups: [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [mb(v), k]),
        meshes: meshes.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([v, k]) => [mb(v), k]),
        textureData: mb(tex), canvasPixels: mb(canv), world: mb(world), worldBig: worldBig.sort((a, b) => b[0] - a[0]).slice(0, 12).map(([v, k]) => [mb(v), k]),
      };
    });
    // Every buffer of a megabyte or more that the game can reach, by the way to it; the sounds; and a sum over every
    // number of the scene's geometry, to hold a change to what is drawn against.
    const deep = await page.evaluate(() => {
      const g = window.__gull.game;
      const seenObj = new Set();
      const seenBuf = new Set();
      const big = [];
      let total = 0, audio = 0, visited = 0;
      const sounds = [];
      const stack = [[g, 'game', 0]];
      while (stack.length && visited < 6e6) {
        const [o, path, depth] = stack.pop();
        if (!o || (typeof o !== 'object' && typeof o !== 'function')) continue;
        if (seenObj.has(o)) continue;
        seenObj.add(o); visited++;
        if (typeof AudioBuffer !== 'undefined' && o instanceof AudioBuffer) { const b = o.length * o.numberOfChannels * 4; audio += b; if (b > 1e6) sounds.push([b, path]); continue; }
        if (ArrayBuffer.isView(o)) { if (!seenBuf.has(o.buffer)) { seenBuf.add(o.buffer); total += o.buffer.byteLength; if (o.buffer.byteLength >= 1e6) big.push([o.buffer.byteLength, path]); } continue; }
        if (o instanceof ArrayBuffer) { if (!seenBuf.has(o)) { seenBuf.add(o); total += o.byteLength; if (o.byteLength >= 1e6) big.push([o.byteLength, path]); } continue; }
        if (o instanceof Node || o === window || depth > 14) continue;
        if (Array.isArray(o)) { const n = Math.min(o.length, 4000); for (let i = 0; i < n; i++) { const v = o[i]; if (v && typeof v === 'object') stack.push([v, path + '[]', depth + 1]); } continue; }
        if (o instanceof Map) { for (const [k, v] of o) { if (v && typeof v === 'object') stack.push([v, path + '{}', depth + 1]); if (k && typeof k === 'object') stack.push([k, path + '{k}', depth + 1]); } continue; }
        if (o instanceof Set) { for (const v of o) if (v && typeof v === 'object') stack.push([v, path + '<>', depth + 1]); continue; }
        let keys; try { keys = Object.keys(o); } catch { continue; }
        for (const k of keys) { let v; try { v = o[k]; } catch { continue; } if (v && (typeof v === 'object')) stack.push([v, path.length < 90 ? path + '.' + k : path, depth + 1]); }
      }
      // The sum: every attribute of every geometry in the scene, in the scene's own order.
      let sum = 2166136261 >>> 0, count = 0;
      g.view.scene.traverse((o) => {
        const geo = o.geometry; if (!geo) return;
        for (const name of Object.keys(geo.attributes).sort()) {
          const a = geo.attributes[name]; const arr = a.data ? a.data.array : a.array; if (!arr) continue;
          const u = new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
          for (let i = 0; i < u.length; i++) { sum ^= u[i]; sum = Math.imul(sum, 16777619) >>> 0; }
          count += u.length;
        }
      });
      const mb = (x) => +(x / 1048576).toFixed(1);
      // Groups of like paths.
      const byPath = new Map();
      for (const [b, p] of big) { const k = p.replace(/\[\]|\{\}|<>/g, '*').slice(0, 110); const e = byPath.get(k) || [0, 0]; e[0] += b; e[1]++; byPath.set(k, e); }
      return { visited, total: mb(total), audio: mb(audio), sum: sum.toString(16), count,
        sounds: sounds.sort((a, b) => b[0] - a[0]).slice(0, 12).map(([b, p]) => [mb(b), p.slice(0, 120)]),
        paths: [...byPath.entries()].sort((a, b) => b[1][0] - a[1][0]).slice(0, 60).map(([k, e]) => [mb(e[0]), e[1], k]) };
    });
    console.log(`every number of the scene's geometry: ${deep.count} words, sum ${deep.sum}`);
    console.log(`reached from the game: ${deep.total} MB of buffers in all, sounds ${deep.audio} MB (${deep.visited} objects looked at)`);
    for (const [v, n, k] of deep.paths.slice(0, 45)) console.log(`  ${String(v).padStart(7)} MB  x${n}  ${k}`);
    console.log('the largest sounds:');
    for (const [v, k] of deep.sounds) console.log(`  ${String(v).padStart(7)} MB  ${k}`);
    console.log(`buffers by census: geometry ${census.geometry} MB, pictures' data ${census.textureData} MB, canvases ${census.canvasPixels} MB, the world ${census.world} MB`);
    for (const [v, k] of census.groups.slice(0, 26)) console.log(`  ${String(v).padStart(7)} MB  ${k}`);
    console.log('the largest meshes:');
    for (const [v, k] of census.meshes.slice(0, 22)) console.log(`  ${String(v).padStart(7)} MB  ${k}`);
    console.log('the world:');
    for (const [v, k] of census.worldBig) console.log(`  ${String(v).padStart(7)} MB  ${k}`);
    console.log('by caller:');
    for (const [k, v] of [...byCaller.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60)) console.log(`  ${String((v / 1048576).toFixed(1)).padStart(7)} MB  ${k}`);
    const top = (m, k) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([name, size]) => ({ name, mb: +(size / 1048576).toFixed(1) }));
    const res = { preset, rows, sampledMb: Math.round(all / 1048576), files: top(byFile, 50), functions: top(byFn, 70), census, deep, callers: [...byCaller.entries()].sort((a, b) => b[1] - a[1]).slice(0, 120).map(([name, size]) => ({ name, mb: +(size / 1048576).toFixed(1) })) };
    fs.writeFileSync(out, JSON.stringify(res, null, 1));
    console.log(`live by the sampler: ${res.sampledMb} MB`);
    for (const f of res.files.slice(0, 30)) console.log(`  ${String(f.mb).padStart(7)} MB  ${f.name}`);
    console.log('by function:');
    for (const f of res.functions.slice(0, 45)) console.log(`  ${String(f.mb).padStart(7)} MB  ${f.name}`);
  } catch (e) {
    console.log('failed', String(e).slice(0, 400));
    code = 1;
  } finally {
    dev.kill();
    await browser.close().catch(() => {});
  }
  process.exit(code);
})();
