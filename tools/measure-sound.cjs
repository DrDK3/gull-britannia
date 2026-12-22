// Measures every sound in the game: renders each through an OfflineAudioContext in headless Chromium (the sound
// board's page, `?soundboard`, which loads none of the town, so it takes seconds) and prints its peak and RMS
// (dBFS), its loudness (LUFS) and how long it sounds. Exits non-zero if anything clips (peak above −1 dBFS), is silent, or (a one-shot)
// sounds longer than its stated length.
//
//   npm run build && node tools/measure-sound.cjs              serves dist/ on port 5430 (PORT to change it)
//   node tools/measure-sound.cjs http://127.0.0.1:4173/        uses a server already running
//
// Add MD=1 for a Markdown table (for a report).
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const given = process.argv.slice(2).find((a) => /^https?:/.test(a));
const PORT = +(process.env.PORT || 5430);

function waitFor(url, ms) {
  const t0 = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () =>
      http
        .get(url, (res) => {
          res.resume();
          if (res.statusCode === 200) resolve();
          else retry();
        })
        .on('error', retry);
    const retry = () => (Date.now() - t0 > ms ? reject(new Error(`no answer at ${url}`)) : setTimeout(tick, 300));
    tick();
  });
}

(async () => {
  let server;
  let url = given;
  if (!url) {
    if (!fs.existsSync(path.join(root, 'dist/index.html'))) {
      console.error('dist/ is missing: run `npm run build` first.');
      process.exit(2);
    }
    server = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
    url = `http://127.0.0.1:${PORT}/`;
    await waitFor(url, 20000);
  }
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    if (!exe) throw e;
    browser = await chromium.launch({ args: ['--headless=new'], executablePath: exe });
  }
  let code = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    page.on('pageerror', (e) => console.error('[pageerror]', e.message));
    await page.goto(url + '?soundboard');
    await page.waitForFunction(() => !!window.__sound, null, { timeout: 60000 });
    const t0 = Date.now();
    const { rows, mixNodes } = await page.evaluate(() => window.__sound.measure());
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    const md = !!process.env.MD;
    const f = (x) => (x < -150 ? '-inf' : x.toFixed(1));
    if (md) {
      console.log('| Kind | Sound | Peak dBFS | RMS dBFS | LUFS | Sounds for (s) | Stated (s) | Verdict |');
      console.log('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |');
    } else console.log(`${'kind'.padEnd(9)} ${'sound'.padEnd(58)} ${'peak'.padStart(6)} ${'rms'.padStart(6)} ${'lufs'.padStart(6)} ${'dur'.padStart(6)} ${'len'.padStart(5)}  verdict`);
    for (const r of rows) {
      const len = r.len === undefined ? '' : r.len.toFixed(2);
      const lufs = r.lufs === undefined || r.lufs === null ? '' : r.lufs.toFixed(1);
      if (md) console.log(`| ${r.kind} | ${r.name} | ${f(r.peakDb)} | ${f(r.rmsDb)} | ${lufs} | ${r.dur.toFixed(2)} | ${len} | ${r.fail ?? 'ok'} |`);
      else console.log(`${r.kind.padEnd(9)} ${r.name.slice(0, 58).padEnd(58)} ${f(r.peakDb).padStart(6)} ${f(r.rmsDb).padStart(6)} ${lufs.padStart(6)} ${r.dur.toFixed(2).padStart(6)} ${len.padStart(5)}  ${r.fail ?? 'ok'}`);
    }
    const failed = rows.filter((r) => r.fail);
    const peakOf = (k) => Math.max(...rows.filter((r) => r.kind === k).map((r) => r.peakDb));
    console.log(`\n${rows.length} measured in ${secs} s; ${failed.length} failed.`);
    console.log(`Loudest peak: one-shots ${f(peakOf('one-shot'))}, beds ${f(peakOf('bed'))}, music ${f(peakOf('music'))}, worst-case mix ${f(peakOf('mix'))} dBFS.`);
    console.log(`Nodes made for the worst-case mix: ${mixNodes}.`);
    if (failed.length) code = 1;
  } finally {
    await browser.close();
    server?.kill();
  }
  process.exit(code);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
