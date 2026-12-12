// The sixth review's keyboard play: one browser held open while a person (the reviewer) plays a file a few seconds at a
// time, reading each picture before choosing the next keys.
//
//   node tools/review6/play.cjs <url> <file id> <dir>
//
// It opens the file through the game's own hooks (the briefing skipped, the lessons kept), presses Ready with the
// keyboard profile, then waits for <dir>/cmd_<n>.json: [{ "keys": ["KeyW", "ArrowLeft"], "secs": 2 }, …]. Each move
// holds those keys (keyboard events to the window, as tools/review6/helper.js sends them) while the game is stepped at
// 60 Hz with its messages, then lets go. After the moves it writes <dir>/shot_<n>.png and <dir>/state_<n>.json (what the
// HUD shows, and every line said since the last command). A command file holding {"quit": true} ends it.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [url, file, dir] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const helper = fs.readFileSync(path.join(__dirname, 'helper.js'), 'utf8');

(async () => {
  const exe = fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--headless=new'];
  const browser = await chromium.launch({ args, executablePath: exe });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) } });
  await page.goto(url);
  await page.waitForFunction(() => window.__gull?.game?.state?.screen === 'title', null, { timeout: 600000, polling: 1000 });
  await page.evaluate(helper);
  await page.evaluate((id) => {
    const S = window.S;
    S.instrument();
    S.g.messages.hold = false;
    S.g.startOperation(id);
    S.g.begin('keys');
    S.g.frozen = true;
    S.run(1);
    S.g.setCamera('chase');
  }, file);
  let n = 0;
  let from = 0;
  const shot = async () => {
    await page.screenshot({ path: path.join(dir, `shot_${n}.png`), timeout: 300000 });
    const st = await page.evaluate((f) => ({ hud: window.S.hud(), said: window.S.log.slice(f), next: window.S.log.length }), from);
    from = st.next;
    fs.writeFileSync(path.join(dir, `state_${n}.json`), JSON.stringify(st, null, 1));
    console.log('shot', n, JSON.stringify(st.hud.gull), st.hud.t);
  };
  await shot();
  for (;;) {
    n++;
    const cmd = path.join(dir, `cmd_${n}.json`);
    while (!fs.existsSync(cmd)) await new Promise((r) => setTimeout(r, 2000));
    await new Promise((r) => setTimeout(r, 300));
    const moves = JSON.parse(fs.readFileSync(cmd, 'utf8'));
    if (moves.quit) break;
    for (const mv of moves) {
      await page.evaluate(({ keys, secs }) => {
        const S = window.S;
        for (const k of keys || []) S.key(k, true);
        const frames = Math.round((secs || 0) * 60);
        for (let i = 0; i < frames; i++) {
          if (S.g.state.screen !== 'playing') break;
          S.run(1);
        }
        S.release();
        S.run(1);
      }, mv);
    }
    await shot();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
