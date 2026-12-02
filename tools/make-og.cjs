// Composes the link preview, public/og.jpg (1200×630), from a screenshot of the real game and the title, in headless
// Chromium. The picture is taken with tools/shoot.cjs and tools/ogshot.json (free flight, the gull over the harbour
// with the town behind, the HUD hidden):
//
//   W=1200 H=630 node tools/shoot.cjs http://127.0.0.1:4173/ /tmp/og tools/ogshot.json
//   node tools/make-og.cjs /tmp/og/og_base.png
//
// Writes public/og.jpg and docs/screenshots/launch/og_base.jpg (the picture without the title, for the press page).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const src = process.argv[2];
if (!src) {
  console.error('usage: node tools/make-og.cjs <screenshot.png>');
  process.exit(2);
}
const shot = 'data:image/png;base64,' + fs.readFileSync(path.resolve(src)).toString('base64');

const html = `<!doctype html><html><head><style>
  body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0d1216}
  .pic{position:absolute;inset:0;background:url(${shot}) center/cover}
  .shade{position:absolute;inset:0;background:linear-gradient(100deg,rgba(10,16,22,.55) 0%,rgba(10,16,22,0) 55%)}
  .card{position:absolute;left:40px;top:34px;width:620px;box-sizing:border-box;background:#efe8d6;color:#1d1c19;padding:20px 28px 20px;
    border:1px solid #c9bea3;box-shadow:0 10px 30px rgba(0,0,0,.35);font-family:'Courier New','Liberation Mono',Courier,monospace;transform:rotate(-1deg)}
  .stamp{display:inline-block;color:#a3261b;border:3px solid #a3261b;padding:3px 10px;font-weight:bold;text-transform:uppercase;letter-spacing:.12em;font-size:18px;transform:rotate(-2deg)}
  h1{font-size:62px;line-height:1;margin:12px 0 10px;letter-spacing:.01em;white-space:nowrap}
  p{margin:0;font-size:22px;line-height:1.3}
  .free{position:absolute;right:40px;bottom:34px;background:#1d1c19;color:#f7f5ee;font:bold 24px 'Courier New','Liberation Mono',monospace;padding:10px 16px;letter-spacing:.04em}
</style></head><body>
  <div class="pic"></div><div class="shade"></div>
  <div class="card">
    <div class="stamp">Section G · Most secret</div>
    <h1>Gull Britannia</h1>
    <p>Dartmouth, Devon, 1967.<br>The town is under occupation.<br>The gulls are not.</p>
  </div>
  <div class="free">Free · plays in the browser</div>
</body></html>`;

(async () => {
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    if (!exe) throw e;
    browser = await chromium.launch({ args: ['--headless=new'], executablePath: exe });
  }
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(root, 'public/og.jpg'), type: 'jpeg', quality: 86 });
  console.log('wrote public/og.jpg');
  const dir = path.join(root, 'docs/screenshots/launch');
  fs.mkdirSync(dir, { recursive: true });
  await page.setContent(`<body style="margin:0"><img src="${shot}" width="1200" height="630"></body>`);
  await page.screenshot({ path: path.join(dir, 'og_base.jpg'), type: 'jpeg', quality: 86 });
  console.log('wrote docs/screenshots/launch/og_base.jpg');
  await browser.close();
})();
