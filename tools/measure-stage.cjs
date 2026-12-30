// (soundstage) The sound's stage measured: serves dist/ (npm run build first), opens the sound board (`?soundboard`,
// none of the town) in headless Chromium, runs one of the bench's jobs (src/gull/app/sound/stage/bench.ts) and prints
// what came back as JSON. Nothing is written but to <outdir>, and only by `wav`.
//
//   PORT=5430 node tools/measure-stage.cjs states
//   PORT=5430 node tools/measure-stage.cjs overBed '["calm","watched3"]'
//   PORT=5430 node tools/measure-stage.cjs jobs <outdir> '[["a","states",[]],["b","overBed",[["calm"]]]]'   (several in one browser, each to <outdir>/<name>.json)
//   PORT=5430 node tools/measure-stage.cjs wav <outdir> <name> <job> '<args>'     (a job that returns { pcm, rate })
//   (earshot) An argument "@/a/file.json" is what that file holds.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(process.env.ROOT || path.join(__dirname, '..'));
const PORT = +(process.env.PORT || 5430);
const argv = process.argv.slice(2);
const wav = argv[0] === 'wav' ? { dir: argv[1], name: argv[2] } : undefined;
const many = argv[0] === 'jobs' ? { dir: argv[1], list: JSON.parse(argv[2]) } : undefined;
const held = (x) => (typeof x === 'string' && x.startsWith('@') ? JSON.parse(fs.readFileSync(x.slice(1), 'utf8')) : x);
if (many) for (const j of many.list) j[2] = (j[2] ?? []).map(held);
const [job, given = '[]'] = wav ? argv.slice(3) : argv;
const args = given.includes('@') ? JSON.stringify(JSON.parse(given).map(held)) : given;
if (!job || ((wav || many) && !fs.existsSync((wav ?? many).dir || ''))) {
  console.error('usage: node tools/measure-stage.cjs [wav <existing outdir> <name>] <job> [args as JSON]');
  process.exit(2);
}

const up = (url) => new Promise((res) => http.get(url, (r) => (r.resume(), res(r.statusCode === 200))).on('error', () => res(false)));

(async () => {
  const server = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const url = `http://127.0.0.1:${PORT}/`;
  for (let i = 0; i < 60 && !(await up(url)); i++) await new Promise((r) => setTimeout(r, 300));
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  let browser;
  let code = 0;
  try {
    browser = await chromium.launch().catch(() => chromium.launch({ args: ['--headless=new'], executablePath: exe }));
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    page.on('pageerror', (e) => console.error('[pageerror]', e.message));
    page.on('console', (m) => m.type() === 'error' && console.error('[console]', m.text()));
    page.setDefaultTimeout(0);
    await page.goto(url + '?soundboard');
    await page.waitForFunction(() => !!window.__sound, null, { timeout: 60000 });
    const tidy = (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
    for (const [name, j, a] of many?.list ?? []) {
      const x = await page.evaluate(async ([jj, aa]) => (await window.__sound.bench())[jj](...aa.map((q) => q ?? undefined)), [j, a]);
      fs.writeFileSync(path.join(many.dir, `${name}.json`), JSON.stringify(x ?? null, tidy));
      console.log(name);
    }
    if (many) return;
    const out = await page.evaluate(async ([j, a]) => (await window.__sound.bench())[j](...JSON.parse(a)), [job, args]);
    if (wav) {
      const file = path.join(wav.dir, `${wav.name}.wav`);
      const pcm = Buffer.from(out.pcm, 'base64');
      const h = Buffer.alloc(44);
      h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
      h.writeUInt32LE(out.rate, 24); h.writeUInt32LE(out.rate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
      fs.writeFileSync(file, Buffer.concat([h, pcm]));
      if (process.env.MP3) spawnSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-b:a', '192k', file.replace(/wav$/, 'mp3')], { stdio: 'inherit' });
      delete out.pcm;
      console.log(file);
    }
    console.log(JSON.stringify(out, tidy));
  } catch (e) {
    console.error(e);
    code = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
  process.exit(code);
})();
