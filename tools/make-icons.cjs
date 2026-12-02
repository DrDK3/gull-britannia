// Draws the favicon set from public/icons/favicon.svg, in headless Chromium (no image library needed).
//
//   node tools/make-icons.cjs
//
// Writes public/icons/: favicon-16.png, favicon-32.png, apple-touch-icon.png (180, square: iOS rounds it itself),
// icon-192.png, icon-512.png and icon-maskable-512.png (the gull inside the middle 80%, for Android's masks), and
// docs/screenshots/launch/favicon_sizes.png, the set side by side at true size and enlarged, to look at.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'public/icons');
const svg = fs.readFileSync(path.join(dir, 'favicon.svg'), 'utf8');
const square = svg.replace(/ rx="6"/, '');
const uri = (s) => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');

async function launch() {
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  try {
    return await chromium.launch();
  } catch (e) {
    if (!exe) throw e;
    return chromium.launch({ args: ['--headless=new'], executablePath: exe });
  }
}

(async () => {
  const browser = await launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const draw = async (src, size, out, { pad = 0, bg = 'transparent' } = {}) => {
    await page.setViewportSize({ width: size, height: size });
    const inner = Math.round(size * (1 - 2 * pad));
    await page.setContent(`<html><body style="margin:0;background:${bg};width:${size}px;height:${size}px;display:grid;place-items:center"><img src="${src}" width="${inner}" height="${inner}"></body></html>`);
    await page.waitForFunction(() => document.images[0].complete);
    await page.screenshot({ path: out, omitBackground: bg === 'transparent' });
    console.log('wrote', path.relative(root, out));
  };
  await draw(uri(svg), 16, path.join(dir, 'favicon-16.png'));
  await draw(uri(svg), 32, path.join(dir, 'favicon-32.png'));
  await draw(uri(square), 180, path.join(dir, 'apple-touch-icon.png'));
  await draw(uri(svg), 192, path.join(dir, 'icon-192.png'));
  await draw(uri(svg), 512, path.join(dir, 'icon-512.png'));
  await draw(uri(square), 512, path.join(dir, 'icon-maskable-512.png'), { pad: 0.1, bg: '#17324d' });

  // A sheet to look at: each size at 1:1 on a light and a dark tab colour, then the 16 px one enlarged 8 times.
  const shots = path.join(root, 'docs/screenshots/launch');
  fs.mkdirSync(shots, { recursive: true });
  const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64');
  await page.setViewportSize({ width: 560, height: 220 });
  const strip = (bg) => `<div style="background:${bg};padding:10px;display:flex;gap:14px;align-items:center"><img src="${b64('favicon-16.png')}"><img src="${b64('favicon-32.png')}"><img src="${b64('apple-touch-icon.png')}" width="60"><span style="font:13px sans-serif;color:${bg === '#fff' ? '#222' : '#eee'}">Gull Britannia</span></div>`;
  await page.setContent(`<html><body style="margin:0;display:flex;gap:10px;padding:10px;background:#888"><div>${strip('#fff')}${strip('#202124')}</div><img src="${b64('favicon-16.png')}" width="128" height="128" style="image-rendering:pixelated;background:#fff"></body></html>`);
  await page.screenshot({ path: path.join(shots, 'favicon_sizes.png') });
  console.log('wrote docs/screenshots/launch/favicon_sizes.png');
  await browser.close();
})();
