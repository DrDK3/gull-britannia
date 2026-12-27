// End-to-end: the orders of the day (O-117).
//
//  a. A fresh machine has no paper on the title, only one quiet line. With File 1 closed the paper is there, on the day
//     the hook sets: three orders, the week, the grade and the next rung; wholly on the screen and clear of the folder's
//     buttons at 1280×720, 960×540 and 667×375; the text 14 px or more. The same day gives the same three, the next day others.
//  b. Its Service record is reached with Tab alone, opens Form 7G on the record (the grade, three things nearest), passes
//     axe, and Escape brings the focus back to its button.
//  c. "Fly them now" by keyboard: free flight with the orders on the bill, the marker on one of them, the survey keeping
//     its count. An order done (said to be, through the hook) is stamped in play, said for a screen reader, entered in
//     the browser and clear of every other box; with the pin off the marker is the survey's.
//  d. The pause sheet's Orders page has it ticked, and so has the title's paper.
//
//   node tests/e2e/orders.e2e.cjs <url>
const { launch, openGame, tally, waitGate, waitFor, drawn, scanner } = require('./lib.cjs');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
const { check, finish } = tally();
const DAY = 20813;

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser, url, { width: 1280, height: 720 });
  await page.evaluate(() => window.__gull.game.view.setDynamicScale(0.3));
  const scan = scanner(page, check, 'b.');
  const focusIs = (sel) => page.evaluate((s) => !!document.activeElement?.matches(s), sel);
  async function tabTo(sel, n = 40) {
    for (let i = 0; i < n; i++) {
      if (await focusIs(sel)) return true;
      await page.keyboard.press('Tab');
    }
    return focusIs(sel);
  }
  const paper = () =>
    page.evaluate(() => {
      const el = document.querySelector('.gb-orders-paper');
      if (!el) return undefined;
      const r = el.getBoundingClientRect();
      const under = [...document.querySelectorAll('.gb-menu-cols button')].filter((b) => {
        const q = b.getBoundingClientRect();
        return q.width && q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom;
      }).length;
      let smallest = Infinity;
      for (const x of el.querySelectorAll('*')) if (x.textContent.trim()) smallest = Math.min(smallest, parseFloat(getComputedStyle(x).fontSize));
      return { orders: [...el.querySelectorAll('[data-order]')].map((x) => `${x.dataset.order}=${x.dataset.done}`), on: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, whole: el.scrollHeight <= el.clientHeight + 1, under, smallest, week: el.querySelector('[data-week]')?.textContent, grade: el.querySelector('[data-grade]')?.textContent };
    });

  // a. The title.
  check('a. a fresh machine has no paper, and one quiet line', !(await paper()) && (await page.evaluate(() => document.querySelectorAll('[data-orders-to-come]').length)) === 1);
  await page.evaluate((day) => {
    const g = window.__gull.game;
    g.publish({ saved: { done: ['m1'], best: { m1: { total: 8000, grade: 'B' } } } });
    g.setDay(day);
  }, DAY);
  await waitFor(page, () => !!document.querySelector('.gb-orders-paper'), null, 20000);
  let p;
  for (const [w, h] of [[667, 375], [960, 540], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h });
    await drawn(page, 1);
    p = await paper();
    check(`a. ${w}×${h}: the paper is whole, on the screen and over no button`, p.on && p.whole && p.under === 0, JSON.stringify(p));
    check(`a. ${w}×${h}: its text is 14 px or more`, p.smallest >= 13.99, `${p.smallest}`);
  }
  check('a. three orders, all open, the week and the next rung', p.orders.length === 3 && p.orders.every((o) => o.endsWith('=false')) && /\d of \d/.test(p.week) && / in \d+ days?\./.test(p.grade), JSON.stringify(p));
  check('a. the player’s first heavy order is the next file', p.orders[2] === 'next:m2=false', p.orders[2]);
  const first = p.orders.join();
  await page.evaluate((day) => window.__gull.game.setDay(day), DAY + 1);
  await drawn(page, 1);
  const second = (await paper()).orders;
  check('a. the next day has three others', second.length === 3 && second.every((o) => !first.includes(o)), second.join(' '));
  await page.evaluate((day) => window.__gull.game.setDay(day), DAY);
  await drawn(page, 1);
  check('a. and the day set back has the same three', (await paper()).orders.join() === first);

  // b. The service record.
  check('b. Tab reaches the service record', await tabTo('[data-service-record]'));
  await page.keyboard.press('Enter');
  await waitFor(page, () => !!document.querySelector('.gb-form7g .gb-service'), null, 20000);
  const rec = await page.evaluate(() => ({ grade: document.querySelector('.gb-service-grade b')?.textContent, near: document.querySelectorAll('.gb-service-near li').length, top: document.querySelector('.gb-service').getBoundingClientRect().top, focusIn: !!document.activeElement?.closest('[role="dialog"]') }));
  check('b. it opens on the record: a grade, and three things nearest to hand', !!rec.grade && rec.near === 3 && rec.top < 200 && rec.focusIn, JSON.stringify(rec));
  await scan('Form 7G with the service record');
  await page.keyboard.press('Escape');
  await waitFor(page, () => !document.querySelector('.gb-form7g'), null, 20000);
  check('b. Escape closes it, and the focus is back on its button', await focusIs('[data-service-record]'));
  await scan('the title with the orders’ paper');

  // c. In the air.
  check('c. Tab reaches “Fly them now”', await tabTo('[data-fly-orders]', 60));
  await page.keyboard.press('Enter');
  await waitGate(page, 'ready', 120000);
  await page.evaluate(() => window.__gull.game.begin('keys'));
  await waitGate(page, 'flying');
  const air = await page.evaluate(() => {
    const g = window.__gull.game;
    g.frozen = true;
    for (let i = 0; i < 120; i++) g.step(1 / 60);
    g.publishHud(g.mission);
    return { objectives: g.state.objectives, on: g.mission.onOrder, survey: g.state.hud.survey, distance: g.state.hud.distance };
  });
  check('c. two of the three are on the bill, one of them marked, and the survey keeps to its count', air.objectives.length === 2 && air.objectives.some((o) => o.current) && air.on && air.distance > 0 && !air.survey.next, JSON.stringify(air));
  const did = await page.evaluate(() => {
    const g = window.__gull.game;
    const w = g.ordersWatch;
    const o = w.orders[1];
    g.jetsWas = g.mission.jets.cue;
    g.mission.jets.cue = () => undefined;
    // (The rules are held by tests/gull/orders.test.ts, and flown by ordersPilot.test.ts: here it is only said to be done.)
    w.fresh.push(o.key);
    w.closed.add(o.key);
    // (Nothing else on the way: the jets and the radio are not what is measured here.)
    // (A lesson holds the stamp back, as it should: it is asked for nothing while this is measured.)
    g.coach.prompt = () => undefined;
    g.messages.clear(true);
    g.messages.setPrompt(undefined);
    g.messages.step(0.05);
    g.mission.radioCleared();
    g.publish({ medal: undefined, print: undefined, msg: g.messages.view });
    g.stepOrders(0);
    // (It stays five seconds on the frame's clock, and a frame here may take two: held up for the measuring.)
    g.orderLeft = 1e6;
    g.publishHud(g.mission);
    return o.key;
  });
  for (const [w, h] of [[1280, 720], [960, 540]]) {
    await page.setViewportSize({ width: w, height: h });
    await waitFor(page, () => !!document.querySelector('[data-hud="orderdone"]'), null, 60000);
    await drawn(page, 1);
    const up = await page.evaluate(() => ({ up: window.__gull.game.state.orderUp ?? null, prompt: window.__gull.game.state.msg.prompt ?? null, stamp: window.__gull.game.state.msg.stamp ?? null, medal: window.__gull.game.state.medal ?? null, helis: window.__gull.game.mission.helis.cue() ?? null, turn: window.__gull.game.mission.turnWaiting(), there: !!document.querySelector('[data-hud="orderdone"]') }));
    if (!up.there) {
      check(`c. ${w}×${h}: the slip is up`, false, JSON.stringify(up));
      continue;
    }
    const m = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('[data-hud], [data-label]')].filter((el) => getComputedStyle(el).visibility !== 'hidden').map((el) => ({ name: el.dataset.hud ?? el.dataset.label, r: el.getBoundingClientRect() })).filter((b) => b.r.width && b.r.height);
      const s = boxes.find((b) => b.name === 'orderdone');
      const meets = boxes.filter((b) => b !== s && b.r.left < s.r.right - 0.5 && s.r.left < b.r.right - 0.5 && b.r.top < s.r.bottom - 0.5 && s.r.top < b.r.bottom - 0.5).map((b) => b.name);
      return { meets, on: s.r.left >= 0 && s.r.top >= 0 && s.r.right <= innerWidth && s.r.bottom <= innerHeight, text: document.querySelector('[data-hud="orderdone"]').textContent, bg: getComputedStyle(document.querySelector('[data-hud="orderdone"]')).backgroundColor };
    });
    check(`c. ${w}×${h}: it is stamped where it was done, on a solid slip that meets no other box`, m.on && m.meets.length === 0 && /Carried out/.test(m.text) && /^rgb\(/.test(m.bg), JSON.stringify(m));
  }
  await page.evaluate(() => (window.__gull.game.orderLeft = 1e6));
  const said = await page.evaluate(() => document.querySelector('[data-order-said]')?.textContent ?? '');
  check('c. it is said for a screen reader, with what it paid', /Order of the day carried out: .*d\./.test(said) || /Order of the day carried out: .*s\./.test(said), said);
  const kept = await page.evaluate((day) => JSON.parse(localStorage.getItem('gull-britannia.orders.v1') ?? '{}').days?.[day], DAY);
  check('c. it is entered in the browser', kept?.done?.includes(did), JSON.stringify(kept));
  const off = await page.evaluate(() => {
    const g = window.__gull.game;
    g.mission.jets.cue = g.jetsWas;
    delete g.coach.prompt;
    g.updateSettings({ ordersPin: false });
    g.mission.ordersPin = false;
    for (let i = 0; i < 30; i++) g.step(1 / 60);
    g.publishHud(g.mission);
    const r = { next: g.state.hud.survey.next, open: g.state.objectives.filter((o) => o.state === 'active').length };
    g.updateSettings({ ordersPin: true });
    g.mission.ordersPin = true;
    g.frozen = false;
    return r;
  });
  check('c. with the orders’ marker off, the survey has its pin again', !!off.next && off.open === 0, JSON.stringify(off));

  // d. Ticked, on the pause sheet and on the title.
  await page.keyboard.press('Escape');
  check('d. Escape pauses', await waitGate(page, 'paused', 10000));
  await page.evaluate(() => window.__gull.game.setPauseTab('orders'));
  const ticked = await waitFor(page, (k) => document.querySelector(`.gb-tabpanel [data-order="${k}"]`)?.dataset.done === 'true', did, 15000);
  check('d. the pause sheet’s Orders page has it ticked', !!ticked);
  await page.evaluate(() => window.__gull.game.toTitle());
  await waitFor(page, () => !!document.querySelector('.gb-orders-paper'), null, 20000);
  p = await paper();
  check('d. and so has the paper on the title', p.orders.includes(`${did}=true`), p.orders.join(' '));

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  process.exit(finish());
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
