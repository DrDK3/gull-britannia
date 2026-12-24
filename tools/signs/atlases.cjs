// Every canvas the drawn scene's lettering is painted on, as a picture (agent signs): all the boards' faces at once.
//   node tools/signs/atlases.cjs <url> <outdir> [ops: free,m3,m4]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [url, out, ops = 'free'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.addInitScript(() => localStorage.setItem('gull-britannia.graphics.v1', JSON.stringify({ preset: 'balanced', cameraMotion: 0.5 })));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 900000, polling: 250 });
  await page.evaluate(fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(__dirname, '../budget/probe.js'), 'utf8'));
  await page.evaluate(() => window.__budget.hold());
  console.log('open');
  const done = new Set();
  for (const op of ops.split(',')) {
    const got = await page.evaluate((id) => {
      const { S } = window;
      if (window.__gull.game.state.screen !== 'title') window.__gull.game.toTitle();
      S.open(id, id === 'free' ? 'breeze' : undefined);
      const seen = new Map();
      window.__gull.game.view.scene.traverse((o) => {
        for (const m of [o.material].flat()) for (const t of [m?.map, m?.userData?.shader?.uniforms?.uTrade?.value]) {
          const c = t?.image;
          if (c instanceof HTMLCanvasElement && !/^(fx|terrain|wake|ensign|bayards|kingswear-light|steamer|sandquay|light-label|pontoon|jetty)/.test(o.name) && !seen.has(c)) seen.set(c, o.name || o.parent?.name || 'mesh');
        }
      });
      return [...seen].map(([c, name]) => {
        const f = document.createElement('canvas');
        f.width = c.width;
        f.height = c.height;
        const g = f.getContext('2d');
        g.fillStyle = '#5a6a72';
        g.fillRect(0, 0, f.width, f.height);
        g.drawImage(c, 0, 0);
        return { name, w: c.width, h: c.height, data: f.toDataURL('image/jpeg', 0.85) };
      });
    }, op);
    for (const { name, w, h, data } of got) {
      const id = `${name.replace(/\W+/g, '_')}_${w}x${h}`;
      let k = id;
      for (let i = 2; done.has(k); i++) k = `${id}_${i}`;
      if (done.has(id)) continue;
      done.add(k);
      fs.writeFileSync(path.join(out, `${k}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
      console.log(op, k);
    }
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
