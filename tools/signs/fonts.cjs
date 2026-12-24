// The widths of real letterforms for tests/gull/signAudit.ts: every font a sign is painted in, measured once in the
// browser, a character at a time (advance, ascent and descent in ems, and the middle's height over the baseline).
//   node tools/signs/fonts.cjs <list of [font key, characters], as JSON> [tests/gull/signFonts.json]
// The test names the fonts and characters it has no figures for; add them to the list and run this again.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const [list, out = path.join(__dirname, '../../tests/gull/signFonts.json')] = process.argv.slice(2);
const ALL = [...Array(95)].map((_, i) => String.fromCharCode(32 + i)).join('') + [...Array(64)].map((_, i) => String.fromCharCode(0x410 + i)).join('') + 'Ёё№£½·•–—’‘“”«»…×°\u200a\u00a0';
(async () => {
  const had = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
  const want = JSON.parse(fs.readFileSync(list, 'utf8'));
  const browser = await chromium.launch({ args: ['--headless=new'], executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage();
  const got = await page.evaluate(({ want, ALL }) => {
    const c = document.createElement('canvas').getContext('2d');
    const r = (x) => Math.round(x * 1000) / 1000;
    const o = {};
    for (const [key, more] of want) {
      const [style, fam] = [key.slice(0, key.indexOf('|')), key.slice(key.indexOf('|') + 1)];
      c.font = `${style} 200px ${fam}`;
      const ch = {};
      c.textBaseline = 'alphabetic';
      for (const x of new Set(ALL + more)) {
        const m = c.measureText(x);
        ch[x] = [r(m.width / 200), r(Math.max(0, m.actualBoundingBoxAscent) / 200), r(Math.max(0, m.actualBoundingBoxDescent) / 200)];
      }
      const a = c.measureText('H').actualBoundingBoxAscent;
      c.textBaseline = 'middle';
      o[key] = { mid: r((a - c.measureText('H').actualBoundingBoxAscent) / 200), ch };
    }
    return o;
  }, { want, ALL });
  await browser.close();
  const all = { ...had, ...got };
  fs.writeFileSync(out, '{\n' + Object.keys(all).sort().map((k) => `${JSON.stringify(k)}:${JSON.stringify(all[k])}`).join(',\n') + '\n}\n');
  console.log(Object.keys(all).length, 'fonts');
})();
