// Two emulated thumbs on the glass, for the suites and the pictures (agent glass): real touches from the browser
// (Input.dispatchTouchEvent), the game's clock stepped by the script while they are down, and a player who knows only
// what the glass shows: the prompt's words, the marker, and which buttons are there. It is the literal stranger of
// tests/gull/stranger.ts, with one right thumb.
const { waitFor, waitGate, waitScreen, drawn } = require('./lib.cjs');

/** The stick's reach, its dead middle and its curve (src/gull/app/touch.ts), read backwards: how far to slide for a turn. */
const slideFor = (v) => (Math.abs(v) < 0.02 ? 0 : Math.sign(v) * 56 * (0.15 + 0.85 * Math.pow(Math.min(1, Math.abs(v)), 1 / 1.6)));
const LOOK_RATE = 2.2;
const CHUNK = 0.2;
const TOUCH = { hasTouch: true, isMobile: true, deviceScaleFactor: 1 };

/** A page on a telephone's glass, past the landing page, at the title. */
async function openGlass(browser, url, viewport = { width: 844, height: 390 }) {
  const context = await browser.newContext({ viewport, ...TOUCH });
  const page = await context.newPage();
  await page.goto(url);
  await waitFor(page, () => !!document.querySelector('[data-try-anyway]'), null, 20000);
  await page.tap('[data-try-anyway]');
  await waitFor(page, () => ['title', 'error'].includes(window.__gull?.game.state.screen), null, 360000, 200);
  await page.waitForTimeout(500);
  return { context, page };
}

async function thumbs(context, page) {
  const cdp = await context.newCDPSession(page);
  const down = new Map();
  const FINGER = { tap: 1, left: 2, right: 3 };
  const points = () => [...down].map(([id, p]) => ({ x: p.x, y: p.y, id: FINGER[id] }));
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : points() });
  const put = async (id, x, y) => {
    const had = down.get(id);
    if (had && had.x === x && had.y === y) return;
    down.set(id, { x, y });
    await send(had ? 'touchMove' : 'touchStart');
  };
  let LEFT = { x: 130, y: 250 };
  // The protocol can only lift every finger at once: the one that stays comes down again where it was.
  const lift = async (id) => {
    if (!down.delete(id)) return;
    const stay = [...down];
    down.clear();
    await send('touchEnd');
    for (const [k, p] of stay) {
      if (k === 'left') await put(k, LEFT.x, LEFT.y);
      await put(k, p.x, p.y);
    }
  };
  /** Tap a button by its words or a selector ('#x', '.x', '[x]'), as soon as it is there. */
  const tap = async (what, ms = 90000) => {
    const at = await waitFor(
      page,
      (w) => {
        const css = /^[.#[]/.test(w);
        const b = css ? document.querySelector(w) : [...document.querySelectorAll('button, a, summary, [role="tab"]')].find((el) => el.textContent.includes(w) && !el.disabled && el.getBoundingClientRect().height > 0);
        if (!b) return null;
        b.scrollIntoView({ block: 'nearest' });
        const r = b.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      },
      what,
      ms,
    );
    if (!at) throw new Error(`nothing "${what}" to tap: ${await page.evaluate(() => document.body.innerText.slice(0, 300))}`);
    await put('tap', at.x, at.y);
    await lift('tap');
  };
  /** Drag up the glass inside a card, as a reader scrolls (px). */
  const drag = async (x, y, dy) => {
    await put('tap', x, y);
    for (let i = 1; i <= 8; i++) await put('tap', x, y + (dy * i) / 8);
    await lift('tap');
  };

  /** Hold the picture, step the clock with whatever thumbs are down, and say what a player sees and would do. */
  const step = (seconds) =>
    page.evaluate(async (n) => {
      const g = window.__gull.game;
      cancelAnimationFrame(g.raf);
      g.frozen = true;
      // (hatchway, B-43) The thumbs are where the page knows them to be before its clock moves. A browser gives a page
      // a finger's slide with its next frame and not before (a tap it gives at once), and the protocol says "sent" long
      // before that: on a quick machine every turn of the stick came a step late, and on one still drawing the file's
      // first frames none came for seconds, so the gull flew straight on, over the marker and down the open hatch.
      if (n) await new Promise((r) => requestAnimationFrame(() => r()));
      for (let i = 0; i < n && g.state.gate === 'flying' && g.mission.running; i++) {
        g.step(1 / 60);
        if (i % 6 === 5 && i < n - 1) g.publishHud(g.mission);
      }
      const m = g.mission;
      g.showMessages(n / 60);
      g.publishHud(m);
      const b = m.gull;
      const T = m.currentTarget();
      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      const out = { t: m.elapsed, running: m.running, outcome: m.outcome, gate: g.state.gate, mode: b.mode, air: b.airSpeed, speed: b.speed(), tumbles: m.stats.tumbles, prompt: g.state.msg.prompt?.text ?? '', beak: !!m.beak?.isMission, pitch: b.pitch, slip: 0, fixed: g.state.survey.fixed.length, perch: b.perch?.id, pos: [b.pos.e, b.pos.n, b.pos.h].map((x) => +x.toFixed(1)) };
      const see = (p) => {
        const eye = b.eye();
        return { yaw: wrap(Math.atan2(p.e - eye.e, p.n - eye.n) - b.yaw), pitch: Math.atan2(p.h - eye.h, Math.max(0.1, Math.hypot(p.e - eye.e, p.n - eye.n))) - b.pitch };
      };
      if (T) {
        const de = T.e - b.pos.e;
        const dn = T.n - b.pos.n;
        const flat = Math.hypot(de, dn);
        let top = -Infinity;
        for (let s = 2; s <= Math.min(flat, 30); s += 1.5) top = Math.max(top, m.world.cellTop(b.pos.e + (de / flat) * s, b.pos.n + (dn / flat) * s));
        const low = /^Fly low\b/.test(out.prompt);
        const dh = (low && flat > 40 ? top + 2.5 : Math.max(T.h + 4, top + 2.5)) - b.pos.h;
        const path = Math.max(-0.5, Math.min(0.45, Math.atan2(dh, Math.max(flat, 12))));
        let view = path !== 0 ? Math.sign(path) * (Math.abs(path) * 0.75 + 0.08) : 0;
        if (low && dh < -1) view = Math.min(view, -0.22);
        const bearing = Math.atan2(de, dn);
        if (Math.hypot(b.vel.e, b.vel.n) > 4) out.slip = wrap(bearing - Math.atan2(b.vel.e, b.vel.n));
        Object.assign(out, { T: { e: T.e, n: T.n }, flat, dh, level: Math.abs(T.h - b.pos.h) < 2.5, at: see(T), over: { yaw: wrap(bearing - b.yaw), pitch: view - b.pitch } });
      }
      const near = m.guards.filter((x) => !x.civilian).sort((p, q) => Math.hypot(p.pos.e - b.pos.e, p.pos.n - b.pos.n) - Math.hypot(q.pos.e - b.pos.e, q.pos.n - b.pos.n))[0];
      if (near) out.guard = see({ e: near.pos.e, n: near.pos.n, h: near.pos.h + 1.5 });
      // The buttons as the page has drawn them for this moment, not for the one before.
      await new Promise((r) => setTimeout(r, 0));
      await new Promise((r) => setTimeout(r, 0));
      out.buttons = {};
      for (const el of document.querySelectorAll('.gb-thumb')) {
        const r = el.getBoundingClientRect();
        out.buttons[el.dataset.touch] = { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), live: !el.getAttribute('aria-disabled'), rest: el.classList.contains('gb-thumb-act') && !el.classList.contains('gb-thumb-live') };
      }
      return out;
    }, Math.round(seconds * 60));

  // How long until the thumbs are thought about again: half as long on foot, where a step too many is off a pipe.
  let dt = CHUNK;
  const look = async (d) => {
    const x = d ? slideFor(d.yaw / (LOOK_RATE * dt)) : 0;
    const y = d ? slideFor(d.pitch / (LOOK_RATE * 0.7 * dt)) : 0;
    if (!down.has('left')) await put('left', LEFT.x, LEFT.y);
    await put('left', Math.round(LEFT.x + x), Math.round(LEFT.y - y));
  };
  let holding;
  let seen = {};
  /** What was wanted and not on the glass, with the prompt that asked for it. */
  const missing = new Set();
  /** Each prompt as it came, and where the gull was: what a flight that went wrong can be read by. */
  const trail = [];
  const hold = async (id, prompt = '') => {
    if (id === holding) return;
    if (holding) await lift('right');
    holding = undefined;
    const b = id && seen[id];
    if (id && !b?.live) {
      if (prompt.includes(`{${id}}`)) missing.add(`${id}: ${prompt}`);
      return;
    }
    if (!id) return;
    holding = id;
    await put('right', b.x, b.y);
  };
  const press = async (id, prompt) => {
    await hold(undefined);
    await hold(id, prompt);
    // A drop is held over the next step, or the trigger is up again before the clock has moved.
    if (id !== 'poop') await hold(undefined);
  };

  /** Fly by the prompt and the marker until `done(s)`, or `cap` seconds of the file's clock. */
  const fly = async (cap, done = () => false, each = async () => {}) => {
    const size = page.viewportSize();
    LEFT = { x: Math.round(size.width * 0.16), y: size.height - 130 };
    let s = await step(0);
    const st = { ground: 0, wait: 0, scouted: 0, landing: 0, stuck: 0, near: 0, at0: 0, crab: 0, at: undefined, empty: false };
    const t0 = s.t;
    while (s.running && s.gate === 'flying' && s.t - t0 < cap && !done(s)) {
      seen = s.buttons;
      const p = s.prompt;
      const flying = s.mode === 1 || s.mode === 4;
      dt = s.mode === 0 && /\{forward\}/.test(p) ? CHUNK / 2 : CHUNK;
      // (Told to get closer and press, it presses; gets closer when that has done nothing for four seconds, with a hop
      // over what stops it; and after ten tries the press again.)
      st.near = /get closer/.test(p) && st.near < 10 ? st.near + dt : 0;
      const verb = st.near > 4 ? undefined : /^[^{]*\{(interact|eat|signal|call|poop)\}/.exec(p)?.[1];
      st.wait -= dt;
      if (!/\{scout\}/.test(p)) st.scouted = 0;
      if (s.mode === 3) {
        await look(undefined);
        await hold(undefined);
      } else if (!flying) {
        st.landing = 0;
        const face = s.over && { yaw: s.over.yaw, pitch: 0.1 - s.pitch };
        if (/\{scout\}/.test(p) && st.scouted < 6 && s.guard) {
          st.scouted += dt;
          await look(s.guard);
          await hold('scout', p);
        } else if (verb && !/\bWait\b[^{]*, or \{/.test(p) && st.wait <= 0) {
          await look(undefined);
          await press(verb, p);
          st.wait = 2.5;
        } else if (/watching you\. Wait/.test(p) && s.flat > 0.6 && s.flat < 8) {
          // Seen half way out of File 4's hatch, it waits where the marker is: back under the casing, not in the open.
          await look(face);
          await hold(Math.abs(face.yaw) > 0.7 ? undefined : 'forward', p);
        } else if (s.flat !== undefined && (/\{(forward|land)\}/.test(p) || st.near > 4) && (s.flat < 12 || (/\b(walk|paddle)/i.test(p) && s.flat < 40 && s.level))) {
          // (At the marker and still told the same, it does the other thing it is told: {flap}, at the head of File 8's
          // stair, under the sky.)
          st.at0 = s.flat < 1 && /\{flap\}/.test(p) ? st.at0 + dt : 0;
          const off = st.at0 > 1.5;
          await look(face);
          // (It turns to the marker before it walks: a walk begun looking the other way goes the other way.)
          const turning = !!face && Math.abs(face.yaw) > 0.7;
          st.stuck = s.speed < 0.2 && !turning ? st.stuck + dt : 0;
          // (Stopped, it hops, and is walking again before it is down: up a stair is a hop and a step at a time.)
          const hop = st.stuck > 0.9 && !/Don.t flap/.test(p) && (/\{flap\}/.test(p) || st.near > 4 || s.dh < 2.4);
          if (hop) st.stuck = 0;
          await hold(hop || off ? 'flap' : turning ? undefined : 'forward', p);
        } else {
          await look(face);
          st.ground = /\bWait\b/.test(p) ? 0 : st.ground + dt;
          await hold((st.ground > 2 || (/^[^{]*\{flap\}/.test(p) && st.ground > 0)) && Math.round(st.ground / dt) % 8 ? 'flap' : undefined, p);
        }
      } else {
        st.ground = 0;
        const flyOn = /^\{poop\}/.test(p) || (/^Fly\b/.test(p) && !/\{land\}/.test(p));
        if (flyOn) st.landing = 0;
        if (/^\{poop\}/.test(p) && st.wait <= 0) {
          await press('poop', p);
          st.wait = 2.5;
        } else if (((verb === 'interact' || verb === 'eat') || /^\{call\}/.test(p)) && st.wait <= 0) {
          await press(verb, p);
          st.wait = 2.5;
        } else if (s.at && !flyOn && (s.flat < 20 || st.landing > 0)) {
          if (!st.landing) Object.assign(st, { at: s.T, empty: !s.beak });
          st.landing = st.landing > 12 ? 0 : st.landing + dt;
          if (st.empty && s.beak && s.flat >= 20 && Math.hypot(s.T.e - st.at.e, s.T.n - st.at.n) > 25) st.landing = 0;
          await look(s.at);
          await hold(/\{scout\}/.test(p) ? 'scout' : 'land', p);
        } else if (s.over) {
          st.crab = flyOn && Math.abs(s.slip) < 0.5 ? Math.max(-0.6, Math.min(0.6, st.crab + s.slip * 2 * dt)) : 0;
          await look({ yaw: s.over.yaw + st.crab, pitch: s.over.pitch });
          await hold(s.dh > 1.5 && s.air < 15 ? 'flap' : s.air < 12.5 || /[Hh]old \{forward\}/.test(p) ? 'forward' : undefined, p);
        } else {
          await look({ yaw: 0.3, pitch: -s.pitch });
          await hold(undefined);
        }
      }
      const before = s.prompt;
      s = await step(dt);
      if (s.prompt !== before) trail.push(`${s.t.toFixed(0)} s, ${['feet', 'air', 'afloat', 'tumbling', 'landing'][s.mode]} at ${s.pos}, ${s.beak ? 'with it' : 'empty'}, ${Object.keys(s.buttons).join(' ')}: ${s.prompt}`);
      await each(s);
    }
    await hold(undefined);
    await lift('left');
    return s;
  };

  /** Every plate and every button apart from every other, and on the glass. */
  const apart = () =>
    page.evaluate(() => {
      const boxes = [...document.querySelectorAll('[data-hud]')].filter((e) => e.dataset.hud !== 'noticer').map((e) => ({ k: e.dataset.touch ?? e.dataset.hud, r: e.getBoundingClientRect() })).filter((b) => b.r.width && b.r.height);
      const bad = [];
      for (let i = 0; i < boxes.length; i++) {
        const a = boxes[i];
        if (a.r.left < -1 || a.r.top < -1 || a.r.right > innerWidth + 1 || a.r.bottom > innerHeight + 1) bad.push(`${a.k} off the glass`);
        for (const b of boxes.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) bad.push(`${a.k} over ${b.k}`);
      }
      return { bad, seen: boxes.map((b) => b.k) };
    });

  /** The picture moves by itself again. */
  const wake = () =>
    page.evaluate(() => {
      const g = window.__gull.game;
      g.frozen = false;
      cancelAnimationFrame(g.raf);
      g.lastFrame = performance.now();
      g.raf = requestAnimationFrame(g.frame);
    });

  /** A file from its Ready card, whatever the door says of it, and the first frames. */
  const start = async (id, sitting) => {
    await page.evaluate(([f, s]) => window.__gull.game.startOperation(f, undefined, s), [id, sitting]);
    if (!(await waitGate(page, 'ready', 90000))) throw new Error(`${id} did not come to its Ready card`);
    // The clock is the script's from the first step: a few frames' real time before it, and each run was another flight.
    await page.evaluate(() => {
      window.__gull.game.frozen = true;
    });
    await tap('Tap to fly');
    if (!(await waitGate(page, 'flying', 30000))) throw new Error(`${id} did not begin`);
    await drawn(page, 2);
  };

  return { put, lift, tap, drag, step, fly, apart, wake, start, missing, trail, still: () => step(0), hold: (id) => hold(id) };
}

/**
 * A whole file by finger, for a suite: from its Ready card to its last sheet with every rule of the glass held on the
 * way (never a button asked for that is not there, five at most and none under 64 px, no plate on another or under a
 * button), an axe scan once Go is up, and File 7's signal read on its sheet when it comes. SHOTS=<dir> keeps a picture
 * of every prompt.
 */
async function playFile({ page, t, check, scan }, id, { width, height, sitting = 1, cap = 500, started = false }) {
  const picture = async (name) => {
    if (!process.env.SHOTS) return;
    await page.evaluate(() => {
      for (let i = 0; i < 4; i++) window.__gull.game.renderFrame(0.25);
    });
    await page.screenshot({ path: `${process.env.SHOTS}/${name}.jpg`, type: 'jpeg', quality: 60, timeout: 300000 });
  };
  await page.setViewportSize({ width, height });
  if (!started) await t.start(id, sitting);
  const meetings = new Map();
  const used = new Set();
  const prompts = new Set();
  let most = 0;
  let small = '';
  let n = 0;
  const each = async (now) => {
    const ids = Object.keys(now.buttons);
    most = Math.max(most, ids.length);
    ids.forEach((b) => used.add(b));
    const fresh = now.prompt && !prompts.has(now.prompt);
    if (fresh) {
      prompts.add(now.prompt);
      await picture(`${id}_${width}_${String(prompts.size).padStart(2, '0')}`);
    }
    if (scan && used.has('forward') && now.t > 10 && now.prompt) {
      const once = scan;
      scan = undefined;
      await once('the glass with Go on it');
    }
    if (!fresh && n++ % 7) return;
    for (const b of (await t.apart()).bad) if (!meetings.has(b)) meetings.set(b, `at ${now.t.toFixed(0)} s, "${now.prompt}"`);
    small ||= await page.evaluate(() => [...document.querySelectorAll('.gb-thumb')].filter((b) => b.offsetWidth < 64 || b.offsetHeight < 64).map((b) => `${b.dataset.touch} ${b.offsetWidth}`).join(', '));
  };
  let s = await t.fly(cap, () => false, each);
  while (s.running && (await page.evaluate(() => !!window.__gull.game.state.decode))) {
    const r = await readSignal(page, t, () => picture(`${id}_${width}_signal`));
    check(`${id}: what he does for a word is on the glass without a scroll`, r.seen.foot <= r.seen.line + 1, JSON.stringify(r.seen));
    check(`${id}: the signal is read by finger, and the file goes on`, r.on);
    s = await t.fly(cap, () => false, each);
  }
  const size = `at ${width}×${height}`;
  check(`${id} is finished with two thumbs, ${size}`, !s.running && s.outcome === 'complete', `${s.running ? 'still flying' : s.outcome}, ${s.t.toFixed(0)} s of the file's clock, ${s.tumbles} tumbles, at ${s.pos}; the last prompt "${s.prompt}"`);
  if (s.running || s.outcome !== 'complete') console.log(`   how it went:\n     ${t.trail.slice(-60).join('\n     ')}`);
  check(`${id}: no button was asked for that is not there`, t.missing.size === 0, [...t.missing].join(' | '));
  check(`${id}: five buttons at most, each 64 px or more`, most <= 5 && !small, `${most} at most; seen ${[...used].join(' ')} ${small}`);
  check(`${id}: no plate lay on another or under a button`, meetings.size === 0, [...meetings].map((m) => m.join(' ')).join(' | ').slice(0, 500));
  console.log(`   ${id}'s prompts: ${[...prompts].join(' | ')}`);
  return s;
}

/** File 7's signal, on its sheet, by finger: the wheel a notch at a time, then each word's scraps in their order. */
async function readSignal(page, t, picture) {
  const stage = (x) => waitFor(page, (w) => window.__gull.game.state.decode?.stage === w, x, 20000);
  // Nothing here needs the picture to move: each frame of it is seconds on a software renderer.
  await page.evaluate(() => cancelAnimationFrame(window.__gull.game.raf));
  // (A tap that lands while the page is still putting the sheet up is not a click: another, as anyone would.)
  const work = async () => {
    for (let k = 0; k < 4; k++) {
      await t.tap('[data-decode-work]');
      if (await waitFor(page, () => !document.querySelector('[data-decode-work]'), null, 3000)) return;
    }
  };
  await work();
  for (let i = 0; i < 26 && !(await page.evaluate(() => window.__gull.game.state.decode.crib)); i++) {
    await t.tap('On one');
    await page.waitForTimeout(80);
  }
  await t.tap('That is it');
  await stage('mime');
  await work();
  await page.waitForTimeout(300);
  const seen = await page.evaluate(() => {
    const el = document.querySelector('.gb-decode-mime').getBoundingClientRect();
    const body = document.querySelector('.gb-decode .gb-sheet-body');
    const b = body.getBoundingClientRect();
    const more = body.querySelector('.gb-more-below')?.getBoundingClientRect();
    return { foot: Math.round(el.bottom), line: Math.round(Math.min(b.bottom, more?.top ?? Infinity)) };
  });
  await picture();
  for (let i = 0; i < 40 && (await page.evaluate(() => window.__gull.game.state.decode?.stage === 'mime')); i++) {
    await page.evaluate(() => {
      document.querySelectorAll('[data-pick]').forEach((e) => delete e.dataset.pick);
      const o = [...document.querySelectorAll('[data-decode-option]')].find((e) => !e.disabled);
      if (o) o.dataset.pick = '1';
    });
    await t.tap('[data-pick]');
    await page.waitForTimeout(80);
  }
  await t.tap('[data-decode-go]');
  const on = await waitFor(page, () => !window.__gull.game.state.decode && window.__gull.game.mission.decoder.solved && window.__gull.game.state.gate === 'flying', null, 20000);
  return { seen, on: !!on };
}

module.exports = { openGlass, thumbs, playFile, readSignal, TOUCH, CHUNK, waitScreen };
