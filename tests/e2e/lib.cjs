// Shared by the end-to-end suites: starting Chromium with software WebGL, opening the game, and a pass/fail tally.
const fs = require('fs');
const { chromium } = require('playwright');

/** Chromium: Playwright's own where it has one, else a preinstalled one (CHROMIUM_PATH, or /opt/pw-browsers). */
async function launch() {
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  try {
    return await chromium.launch({ args });
  } catch (e) {
    if (!exe) throw e;
    return chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
  }
}

/**
 * A shader that does not compile leaves its meshes undrawn (a town with no houses) and nothing else fails: the page
 * only warns. The first such warning counts as a page error. A good build gives none.
 */
function watchShaders(page, errors) {
  let seen = false;
  let refused = false;
  page.on('console', (m) => {
    const t = m.text();
    if (!seen && /Shader Error|program not valid|VALIDATE_STATUS false/i.test(t)) {
      seen = true;
      errors.push(`a shader did not compile: ${t.slice(0, 200)}`);
    }
    // A draw the graphics library refuses is not drawn, and the page only warns (E-30: the water's first mirror, 255
    // times, for weeks). The first such warning counts as a page error too.
    if (!refused && REFUSED_DRAW.test(t)) {
      refused = true;
      errors.push(`the graphics library refused a draw: ${t.slice(0, 200)}`);
    }
  });
}

/** What a browser says when the graphics library refuses a call (and when it has said it too often to go on). */
const REFUSED_DRAW = /GL_INVALID_|WebGL: INVALID_|too many errors, no more errors will be reported/;

/** Open the game and wait for its title screen. */
async function openGame(browser, url, viewport = { width: 800, height: 450 }, query = '') {
  // In a context of its own (axe opens a second page beside the one it checks, which the default context forbids).
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  watchShaders(page, errors);
  const t0 = Date.now();
  await page.goto(url + query);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 360000, polling: 100 });
  return { page, errors, loadMs: Date.now() - t0 };
}

/** A tally: check(name, ok, info) prints PASS or FAIL; finish() prints the count and returns the exit code. */
function tally() {
  const results = [];
  return {
    check(name, ok, info = '') {
      results.push(!!ok);
      console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== '' ? `  (${info})` : ''}`);
    },
    finish() {
      const failed = results.filter((x) => !x).length;
      console.log(`${results.length - failed} of ${results.length} passed`);
      return failed ? 1 : 0;
    },
  };
}

/**
 * Wait until `fn(arg)`, run in the page, gives something truthy; that value, or false after `ms`.
 *
 * The page is asked from here, every few tens of milliseconds, with page.evaluate. (page.waitForFunction polls from
 * timers inside the page, and on the CI runner those stopped answering once axe had opened and closed its own page
 * beside this one: the button was there, the page said so when asked, and the wait still ran out.)
 */
async function waitFor(page, fn, arg, ms = 30000, every = 40) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await page.evaluate(fn, arg).catch((e) => {
      // A page that is between documents has nothing to ask yet.
      if (/context was destroyed|navigation|Target closed/i.test(e.message)) return undefined;
      throw e;
    });
    if (v) return v;
    if (Date.now() > end) return false;
    await new Promise((r) => setTimeout(r, every));
  }
}
const waitGate = (page, gate, ms = 20000) => waitFor(page, (g) => window.__gull.game.state.gate === g && window.__gull.game.state.screen === 'playing', gate, ms);
const waitScreen = (page, s, ms = 30000) => waitFor(page, (x) => window.__gull.game.state.screen === x, s, ms);
const click = (page, text) => page.click(`button:has-text("${text}")`, { timeout: 20000 });

/**
 * A real mouse click on a button, sent the moment the button exists. (page.click first waits for the element to hold
 * still over two frames, and a frame takes seconds on a software renderer: fine for a test's steps, not for timing
 * what a player waits for. The page itself answers at once: it is only the drawing that is slow.)
 */
async function clickNow(page, text, ms = 90000) {
  const at = await waitFor(
    page,
    (t) => {
      const b = [...document.querySelectorAll('button')].find((el) => el.textContent.includes(t) && !el.disabled);
      if (!b) return null;
      b.scrollIntoView({ block: 'nearest' });
      const r = b.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    text,
    ms,
    20,
  );
  if (!at) {
    // Say what was on the page instead: a bare timeout tells nothing.
    const seen = await page.evaluate(() => ({ screen: window.__gull?.game.state.screen, gate: window.__gull?.game.state.gate, visible: document.visibilityState, buttons: [...document.querySelectorAll('button')].map((b) => b.textContent.trim().slice(0, 30)) })).catch(() => 'the page did not answer');
    throw new Error(`no button "${text}" to click after ${ms} ms: ${JSON.stringify(seen)}`);
  }
  await page.mouse.click(at.x, at.y);
}

/**
 * Wait until the page has drawn `n` more frames. The first frame of a new screen compiles its shaders, and on a
 * software renderer that holds the page for seconds: a test that is about to time something, or to wait with a limit,
 * lets that pass first, as a player reading the screen does.
 */
const drawn = (page, n = 2) =>
  page.evaluate(
    (count) =>
      new Promise((resolve) => {
        let left = count;
        const tick = () => (--left <= 0 ? resolve(true) : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    n,
  );

/**
 * Run `fn` with the game's picture held still: no frame is drawn until it returns. On CI's software renderer a frame of
 * the town holds the page's main thread for many seconds, and an axe scan makes many round trips to the page, each
 * waiting for the frame in hand to finish: a scan took two minutes while the town was being drawn, and seconds while
 * it is not. Nothing in the game changes: its frame loop is simply not asked for the next frame until the scan is done.
 */
async function still(page, fn) {
  // A page without the game (the phone landing page, the press page) has no picture to hold.
  if (!(await page.evaluate(() => !!window.__gull))) return fn();
  await page.evaluate(() => {
    const g = window.__gull.game;
    cancelAnimationFrame(g.raf);
  });
  try {
    return await fn();
  } finally {
    await page.evaluate(() => {
      const g = window.__gull.game;
      cancelAnimationFrame(g.raf);
      g.lastFrame = performance.now();
      g.raf = requestAnimationFrame(g.frame);
    });
  }
}

/**
 * What the browser's processes are doing, for the log of a reload that hangs: each renderer's memory, and each of its
 * threads with its state and the processor time it took in a second (hundredths). Linux alone.
 */
function browserAtWork() {
  try {
    const { execSync } = require('child_process');
    const out = [];
    const read = (pid) =>
      Object.fromEntries(
        fs.readdirSync(`/proc/${pid}/task`).map((x) => {
          const s = fs.readFileSync(`/proc/${pid}/task/${x}/stat`, 'utf8');
          const r = s.slice(s.lastIndexOf(')') + 2).split(' ');
          let at = '';
          try {
            at = fs.readFileSync(`/proc/${pid}/task/${x}/wchan`, 'utf8');
          } catch {
            // Not ours to read.
          }
          return [x, { name: s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')), state: r[0], cpu: +r[11] + +r[12], at }];
        }),
      );
    const all = execSync("ps -eo pid,rss,args | grep -E 'type=(renderer|gpu-process|utility)' | grep -v grep || true").toString().trim().split('\n').filter(Boolean);
    for (const l of all) {
      const [pid, rss] = l.trim().split(/\s+/);
      const a = read(pid);
      execSync('sleep 1');
      const b = read(pid);
      out.push(`${/type=([\w-]+)/.exec(l)[1]} ${pid}, ${Math.round(+rss / 1024)} MB: ${Object.entries(b).filter(([k, v]) => k === pid || v.cpu > (a[k]?.cpu ?? 0) || /Audio|Worker/.test(v.name)).map(([k, v]) => `${v.name} ${v.state} ${v.at} +${v.cpu - (a[k]?.cpu ?? 0)}`).join('; ')}`);
    }
    return [execSync('free -m').toString().split('\n')[1], ...out].join('\n      ');
  } catch (e) {
    return `(could not be read: ${e.message})`;
  }
}

/**
 * Wait until the graphics process has drawn every frame it has been given; how long that took (ms), or undefined if it
 * had not after `ms`. A fence is asked about, so the page itself is not held.
 */
async function pictureDone(page, ms = 300000) {
  const t0 = Date.now();
  const asked = await page.evaluate(() => {
    const gl = window.__gull?.game?.view?.renderer?.getContext?.();
    if (!gl?.fenceSync) return false;
    window.__fence = { gl, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) };
    gl.flush();
    return true;
  });
  if (!asked) return 0;
  const done = await waitFor(page, () => window.__fence.gl.getSyncParameter(window.__fence.sync, window.__fence.gl.SYNC_STATUS) === window.__fence.gl.SIGNALED, undefined, ms, 250);
  return done ? Date.now() - t0 : undefined;
}

/**
 * Reload the page. The picture is stopped first, and the frames already given to the graphics process are waited for:
 * a document does not go before they are drawn, and on CI's software renderer those of a file just begun took 85 to
 * 113 s, and once more than the 120 s a reload has (measured in the `sound` suite, 30 December 2026: the four threads
 * of the drawing at work, every thread of the page and of its sound idle). So the wait for the picture has a limit of
 * its own, and the reload's is for the page: its scripts, its workers and its sound letting go. The log of one that
 * hangs says what the browser was doing.
 */
async function reload(page, ms = 120000) {
  await page.evaluate(() => {
    const g = window.__gull?.game;
    if (g) cancelAnimationFrame(g.raf);
  });
  const drawn = await pictureDone(page);
  if (drawn === undefined) throw new Error('the frames already asked for were not drawn in five minutes');
  const crashed = () => console.log('note: the page crashed');
  page.on('crash', crashed);
  const slow = setTimeout(() => console.log(`note: a reload has not gone through in 40 s; the browser:\n      ${browserAtWork()}`), 40000);
  const t0 = Date.now();
  try {
    await page.reload({ waitUntil: 'commit', timeout: ms });
    console.log(`note: reloaded in ${Date.now() - t0} ms, after ${drawn} ms for the frames already asked for`);
  } finally {
    clearTimeout(slow);
    page.off('crash', crashed);
  }
}

/**
 * An axe-core scan as a check: "<prefix> <name>: no serious or critical violation" (prefix "h." by default), the
 * picture held still while it runs.
 * `check` is the suite's tally.
 */
function scanner(page, check, prefix = 'h.') {
  const axe = require('@axe-core/playwright');
  const AxeBuilder = axe.AxeBuilder || axe.default || axe;
  return async (name) => {
    const r = await still(page, () => new AxeBuilder({ page }).analyze());
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    const minor = r.violations.length - bad.length;
    check(`${prefix} ${name}: no serious or critical violation`, bad.length === 0, bad.length ? bad.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`).join(' | ') : `${r.passes.length} rules passed${minor ? `, ${minor} lesser: ${r.violations.map((v) => v.id).join(', ')}` : ''}`);
  };
}

/** The end of a file as the player sees it: which sheet is up, its buttons and focus, and what has been filed. */
const sheet = (page) =>
  page.evaluate(() => {
    const g = window.__gull.game;
    const card = document.querySelector('.gb-overlay [role="dialog"]');
    const buttons = [...(card?.querySelectorAll('.gb-sheet-foot button') ?? [])].map((b) => b.textContent.trim());
    const kind = card?.classList.contains('gb-carbon') ? 'intercept' : card?.classList.contains('gb-results') ? 'review' : card?.classList.contains('gb-form7g') ? 'form' : card?.classList.contains('gb-epilogue') ? 'epilogue' : /Debrief/.test(card?.querySelector('.gb-stamp')?.textContent ?? '') ? 'debrief' : 'other';
    return { kind, screen: g.state.screen, outcome: g.state.results?.outcome, buttons, focus: document.activeElement?.textContent?.trim() ?? '', done: g.state.saved.done, best: Object.keys(g.state.saved.best), stamp: card?.querySelector('.gb-stamp')?.textContent ?? '', approach: document.querySelector('.gb-approach')?.textContent ?? '', stored: localStorage.getItem('gull-britannia.progress'), entries: [...document.querySelectorAll('[data-entry]')].map((e) => e.getAttribute('data-entry')) };
  });

/** Wait for a sheet of this kind: 'intercept', 'debrief', 'epilogue' (File 6), 'review' or 'form' (Form 7G). */
const sheetIs = (page, kind) =>
  waitFor(
    page,
    (k) => {
      const c = document.querySelector('.gb-overlay [role="dialog"]');
      if (!c) return false;
      if (k === 'intercept') return c.classList.contains('gb-carbon');
      if (k === 'review') return c.classList.contains('gb-results');
      if (k === 'form') return c.classList.contains('gb-form7g');
      if (k === 'epilogue') return c.classList.contains('gb-epilogue');
      return /Debrief/.test(c.querySelector('.gb-stamp')?.textContent ?? '');
    },
    kind,
    15000,
  );

/**
 * The megabytes of JavaScript heap the page keeps once what nobody holds has been collected (C-16). Not the buffers:
 * the scenery's vertices are counted apart, and the budget suite caps their triangles.
 */
async function heapKept(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.collectGarbage');
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  await cdp.detach().catch(() => {});
  return usedSize / 1048576;
}

module.exports = { launch, openGame, watchShaders, REFUSED_DRAW, tally, waitGate, waitScreen, waitFor, click, clickNow, drawn, still, reload, scanner, sheet, sheetIs, heapKept };
