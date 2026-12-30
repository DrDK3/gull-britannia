// End-to-end: load the game in Chromium (software WebGL is fine), and fly both missions on the real, captured town.
// The flying is done by an autopilot that steers the gull's view and presses the same controls a player does.
//
//   npm run build && npm run e2e            (serves dist/ itself and runs every suite)
//   node tests/e2e/missions.e2e.cjs <url>    (this suite alone, against a server already running)
//
// Exits non-zero on any failure. Takes a minute or two (most of it loading under software rendering).
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:4173/';

/** Runs in the page. */
function suite() {
  const { game } = window.__gull;
  const results = [];
  const check = (name, ok, info = '') => results.push({ name, ok: !!ok, info: String(info) });
  const DT = 1 / 60;
  const NO = { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false };
  const step = (n, c = {}) => {
    for (let i = 0; i < n; i++) {
      game.mission.step(DT, { ...NO, ...c }, false);
      game.world.waterLevel = game.waterLevel();
    }
  };
  const until = (sec, fn, c = {}) => {
    for (let i = 0; i < sec * 60; i++) {
      step(1, c);
      if (fn()) return true;
    }
    return false;
  };
  /** Autopilot: look at the target, cruise over the roofs, then come down; land with R when asked. */
  const flyTo = (t, radius, sec, land = false) => {
    const m = game.mission;
    const g = m.gull;
    for (let i = 0; i < sec * 60; i++) {
      const flat0 = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      const aimH = flat0 > 35 ? Math.max(t.h + 4, 34) : t.h + (land ? 1.5 : 0);
      const de = t.e - g.pos.e;
      const dn = t.n - g.pos.n;
      const dh = aimH - g.pos.h;
      const flat = Math.hypot(de, dn);
      const d3 = Math.hypot(flat, t.h - g.pos.h);
      if (land ? g.mode === 0 && d3 < radius : d3 < radius) return true;
      g.yaw = Math.atan2(de, dn);
      g.pitch = Math.max(-0.9, Math.min(0.6, Math.atan2(dh, Math.max(flat, 0.1))));
      const c = { ...NO };
      if (g.mode !== 1) c.flap = i % 20 < 10;
      else {
        c.forward = flat > 25 || g.airSpeed < 9;
        c.flap = dh > 2 && g.airSpeed < 14;
        c.back = flat < 12 && g.airSpeed > 8;
        c.land = land && flat < 20;
      }
      m.step(DT, c, false);
    }
    return false;
  };

  // ---------------------------------------------------------------- the real town
  const w = game.world;
  const roofs = { 'nest roof': [-330, 298], 'station roof': [-277, 372], 'Custom House': [-326, 60], 'fort parapet': [-282.4, -14.7], 'Royal Castle Hotel': [-372, 390] };
  for (const [k, [e, n]] of Object.entries(roofs)) {
    const top = w.highestNear(e, n, 1.5).h;
    check(`captured: ${k} stands above the quay`, top > w.groundAt(e, n) + 3, top.toFixed(1));
  }
  check('captured: the Boat Float is water', w.isWater(-318, 392));
  check('captured: Bayard’s Cove quay is dry', !w.isWater(-314, 56));
  check('people stand on the quay as drawn', Math.abs(w.groundAt(-314, 56) - w.cellTop(-314, 56)) < 0.05, `${w.groundAt(-314, 56).toFixed(2)} / ${w.cellTop(-314, 56).toFixed(2)}`);

  // ---------------------------------------------------------------- Mission 1, flown
  game.startOperation('m1');
  game.begin('keys');
  game.frozen = true;
  let m = game.mission;
  check('m1: starts on the nest', m.gull.mode === 0 && m.gull.pos.h > 15, m.gull.pos.h.toFixed(1));
  check('m1: takes off', until(2, () => m.objectiveState('takeoff') === 'done', { flap: true }));
  const st = m.stationPerch.pos;
  check('m1: flies to the station', flyTo({ e: st.e, n: st.n, h: st.h + 5 }, 7, 60));
  check('m1: lands on the station roof with R', until(10, () => m.gull.perch === m.stationPerch, { land: true, back: true }));
  check('m1: lunch and the dispatch open up', m.objectiveState('dispatch') === 'active' && m.objectiveState('lunch') === 'active');
  // To the Custom House gutter, and wait there for his back.
  const gp = m.gutterPerch.pos;
  m.gull.takeOff(m);
  check('m1: flies to the Custom House', flyTo({ e: gp.e + 6, n: gp.n, h: gp.h + 6 }, 8, 90));
  m.gull.spawn({ e: gp.e, n: gp.n, h: gp.h + 0.35 }, Math.PI / 2, -0.4);
  const s = m.sentry;
  check('m1: the sentry walks his routine to the river wall', until(60, () => s.stepIndex() === 2 && !s.moving && Math.hypot(s.pos.e - s.routine[2].e, s.pos.n - s.routine[2].n) < 0.4));
  check('m1: he never noticed the gull on the gutter', m.stats.spotted === 0 && s.state === 0, s.stateName);
  m.gull.spawn({ e: m.dispatch.pos.e + 0.9, n: m.dispatch.pos.n, h: m.dispatch.pos.h - 0.4 }, -Math.PI / 2);
  step(20);
  m.interact();
  check('m1: snatches the dispatch', m.beak === m.dispatch, m.beak && m.beak.name);
  m.gull.takeOff(m);
  const pot = m.pot.pos;
  // West over the roofs and north behind the town, as the unit tests' pilot goes (tests/gull/m1pilot.ts): the bird
  // climbs at about 2.5 m/s, and straight up and over the cove it was still in the sentry's view.
  flyTo({ e: -372, n: 45, h: 32 }, 22, 40);
  flyTo({ e: -372, n: 330, h: 32 }, 30, 60);
  // (Within 2 m: the drop counts from 2.4 m across, and in the breeze the gull may still be drifting.)
  check('m1: flies the dispatch to the Boat Float', flyTo({ e: pot.e, n: pot.n, h: pot.h + 2.5 }, 2, 120));
  m.interact();
  check('m1: delivers it to the Dorothy May', m.delivered, m.prompt());
  check('m1: unseen all the way', m.stats.spotted === 0, m.stats.spotted);
  const chip = m.chips[0];
  m.gull.takeOff(m);
  check('m1: flies to the clerk’s chips', flyTo({ e: chip.pos.e + 1.5, n: chip.pos.n, h: chip.pos.h + 1.2 }, 2.4, 60));
  // The last metre: onto the bench beside the chips.
  m.gull.spawn({ e: chip.pos.e, n: chip.pos.n + 0.9, h: chip.pos.h + 0.3 }, Math.PI);
  step(20);
  m.interact();
  check('m1: snatches a chip', m.beak && m.beak.kind === 'chip');
  m.eat();
  step(80);
  check('m1: eats it', m.lunchDone);
  let screen = '';
  for (let i = 0; i < 300 && screen !== 'results'; i++) {
    game.step(DT);
    screen = game.state.screen;
  }
  const r = game.state.results;
  check('m1: the performance review', screen === 'results' && r && r.total > 0, r && `${r.grade} ${r.total}`);
  check('m1: stealth and clean escape bonuses', r && r.lines.some((l) => l[0].startsWith('Stealth: never') && l[1] === 300) && r.lines.some((l) => l[0].startsWith('Clean escape: never') && l[1] === 200));

  // ---------------------------------------------------------------- Mission 1, the tea
  game.startOperation('m1');
  game.begin('keys');
  m = game.mission;
  m.skipTutorial();
  m.sentry.jumpToStep(0);
  const mug = m.mug.pos;
  m.gull.spawn({ e: mug.e, n: mug.n, h: mug.h + 7 }, 0);
  m.gull.setMode(1);
  m.gull.airSpeed = 0.5;
  m.gull.flyDir = { e: 0, n: 1, h: 0 };
  m.gull.vel = { e: 0, n: 0, h: 0 };
  m.gull.poop(m);
  check('m1 tea: a drop in his tea sends him for a refill', until(3, () => m.sentry.distractionKind() === 'tea', { back: true, flap: true }));
  check('m1 tea: he gets to the field kitchen up the lane', until(40, () => m.sentry.isBusy()), `${m.sentry.pos.e.toFixed(1)},${m.sentry.pos.n.toFixed(1)}`);

  // ---------------------------------------------------------------- Mission 2
  game.startOperation('m2');
  game.begin('keys');
  m = game.mission;
  check('m2: Bomber lead, six drops', m.gull.profile.maxPayload === 6);
  // From the mooring pile behind the stand (from the station roof its own turret is in the way; from the pavement
  // beside the stand, its deck).
  const pile = m.perches.find((p) => p.id === 'pile').pos;
  m.gull.spawn({ e: pile.e, n: pile.n, h: pile.h + 0.35 }, -Math.PI / 2);
  step(30);
  const head = m.voronova.headPosition();
  m.gull.yaw = Math.atan2(head.e - m.gull.pos.e, head.n - m.gull.pos.n);
  m.gull.pitch = Math.atan2(head.h - m.gull.eye().h, Math.hypot(head.e - m.gull.pos.e, head.n - m.gull.pos.n));
  check('m2: tags Voronova from the mooring pile', until(3, () => m.voronova.tagged, { scout: true }));
  const ro = m.roostPerch.pos;
  m.gull.takeOff(m);
  check('m2: flies to the Royal Castle Hotel', flyTo({ e: ro.e, n: ro.n, h: ro.h + 4 }, 6, 60));
  check('m2: lands on the roost', until(10, () => m.gull.perch === m.roostPerch, { land: true, back: true }));
  m.signal();
  check('m2: the Wing scrambles', m.allies.every((a) => a.state === 1));
  // The strike, flown: round to the south of the column and up its line against the march, 14 m over the road,
  // releasing when the marker reads ON TARGET. (The parade is put at the top of its beat for the timing; the gull and
  // the Wing are not placed.)
  m.setParade(332, -1);
  m.gull.takeOff(m);
  const lineE = m.marchers[1].pos.e;
  const runH = w.groundAt(lineE, 300) + 14;
  check('m2: flies round to the south end of the Embankment', flyTo({ e: lineE, n: 212, h: runH + 3 }, 10, 60));
  let released = 0;
  let slotError = 0;
  for (let i = 0; i < 40 * 60 && m.brokenCount === 0 && m.gull.pos.n < 360; i++) {
    const g = m.gull;
    // Put the drop marker on the line, as a bomber aims off for the wind (the drops drift in it), and head a little
    // into the crosswind so that the track runs along the line.
    const mark = m.dropPrediction();
    const track = Math.atan2(lineE - (mark && !mark.onTarget ? mark.point.e : g.pos.e), 25);
    const w = g.wind || { e: 0, n: 0 };
    g.yaw = track - Math.asin(Math.max(-0.6, Math.min(0.6, (w.e * Math.cos(track) - w.n * Math.sin(track)) / Math.max(g.airSpeed, 3))));
    g.pitch = Math.max(-0.35, Math.min(0.35, (runH - g.pos.h) * 0.08));
    const pred = m.dropPrediction();
    const press = !!(pred && pred.onTarget) && m.inZone() && released < 2;
    if (press && released === 0) for (const a of m.allies) slotError = Math.max(slotError, Math.hypot(a.pos.e - a.slotPosition(g).e, a.pos.n - a.slotPosition(g).n));
    const before = m.stats.drops;
    m.step(DT, { ...NO, forward: g.airSpeed < 12, flap: runH - g.pos.h > 1.5 }, press);
    if (m.stats.drops > before) released++;
  }
  step(120, { forward: true });
  check('m2: the Wing is on its slots at the release', released > 0 && slotError < 0.8, `${slotError.toFixed(2)} m`);
  check('m2: following ON TARGET, the Wing breaks the formation', m.brokenCount === 1, `leader ${m.stats.hits}, Wing ${m.stats.flockHits}`);
  check('m2: Voronova leaves the lectern', until(8, () => m.voronova.isBusy()));
  m.gull.spawn({ e: m.document.pos.e + 0.6, n: m.document.pos.n, h: m.document.pos.h + 0.25 }, -Math.PI / 2);
  m.gull.setMode(1);
  m.interact();
  check('m2: takes the Inspection Order', m.beak === m.document);
  // Away low and fast to the south for 3 s first (as tests/gull/m2banner.test.ts does): a slow climb from the stand
  // kept the bird in the platform party's view with the Order in its beak.
  for (let i = 0; i < 180; i++) {
    m.gull.yaw = Math.PI;
    m.gull.pitch = 0.15;
    m.step(DT, { ...NO, forward: true, flap: true }, false);
  }
  const p2 = m.pot.pos;
  check('m2: flies it to the Dorothy May', flyTo({ e: p2.e, n: p2.n, h: p2.h + 2.5 }, 2, 90));
  m.interact();
  check('m2: delivered', m.delivered);
  screen = '';
  // (W-11) The flight home first: Mother's lines and the Wing's three, 40 s at the most, then the sheet.
  for (let i = 0; i < 3000 && screen !== 'results'; i++) {
    game.step(DT);
    screen = game.state.screen;
  }
  check('m2: the performance review', screen === 'results' && game.state.results.lines.some((l) => l[0].startsWith('Formation broken') && l[1] === 400), game.state.results && game.state.results.total);

  // ---------------------------------------------------------------- File 3, Low Tide
  game.startOperation('m3');
  game.begin('keys');
  m = game.mission;
  const W3 = game.world;
  check('m3: spring low water, the Boat Float dry', game.waterLevel() < -2 && !W3.isWater(-314.5, 392) && W3.isWater(-252, 384), game.waterLevel().toFixed(2));
  check('m3: starts on the nest', m.gull.mode === 0 && m.gull.pos.h > 15, m.gull.pos.h.toFixed(1));
  check('m3: twelve boats aground on the list', m.props.filter((p) => p.data && p.data.aground).length === 12);
  // Everybody stands on what is drawn: the search party on the mud, the Colonel on the pontoon.
  const dun = m.watch.corporal;
  check('m3: the search party is on the mud, not under it', Math.abs(dun.pos.h - W3.cellTop(dun.pos.e, dun.pos.n)) < 1.3, `${dun.pos.h.toFixed(2)} / ${W3.cellTop(dun.pos.e, dun.pos.n).toFixed(2)}`);
  const gk = m.npcs.find((n) => n.id === 'grushkov');
  check('m3: the Colonel stands on the pontoon', Math.abs(gk.pos.h - W3.cellTop(gk.pos.e, gk.pos.n)) < 0.2, gk.pos.h.toFixed(2));
  // Tag the tower from the nest.
  const eye3 = m.sorokin.headPosition();
  m.gull.yaw = Math.atan2(eye3.e - m.gull.pos.e, eye3.n - m.gull.pos.n);
  m.gull.pitch = Math.atan2(eye3.h - m.gull.eye().h, Math.hypot(eye3.e - m.gull.pos.e, eye3.n - m.gull.pos.n));
  check('m3: tags Sgt Sorokin on the tower from the nest', until(3, () => m.sorokin.tagged, { scout: true }));
  check('m3: takes off', until(3, () => m.objectiveState('takeoff') === 'done', { flap: true }));
  // To the river under the Embankment wall, out of the glass's reach, and down onto the ledge.
  const ledge = m.perches.find((p) => p.id === 'wall').pos;
  check('m3: flies to the river under the Embankment wall', flyTo({ e: -258, n: 372, h: 3 }, 6, 60));
  check('m3: lands on the ledge', flyTo({ e: ledge.e, n: ledge.n, h: ledge.h }, 1.2, 30, true) || m.gull.perch?.id === 'wall', `${m.gull.pos.e.toFixed(1)},${m.gull.pos.n.toFixed(1)},${m.gull.pos.h.toFixed(1)}`);
  m.gull.spawn({ e: ledge.e, n: ledge.n, h: ledge.h + 0.3 }, -Math.PI / 2);
  check('m3: the ledge is out of the tower’s reach', !m.spotter.inRange(m.gull.pos));
  // When the glass is off the Boat Float and the search is elsewhere, onto the wheelhouse.
  const away = () => !m.sorokin.watchingNow && m.sorokin.windowTimeLeft > 12 && m.watch.party.every((p) => Math.hypot(p.pos.e - m.potAt.e, p.pos.n - m.potAt.n) > 15);
  check('m3: the glass moves off the Boat Float', until(200, away));
  const wh = m.wheelhouseTop;
  m.gull.spawn({ e: wh.e, n: wh.n, h: wh.h + 0.3 }, Math.PI);
  m.gull.perch = m.perches.find((p) => p.id === 'dorothy:wheelhouse');
  // (middles) Osipov has his eye on the pot: the long call sets him counting gulls, and the lid comes up.
  step(60);
  check('m3: Osipov is watching the pot, and the lid stays down', m.potWatched() && !m.lidOpen, m.prompt());
  m.press('call');
  check('m3: the skipper lifts the lid for a gull on his wheelhouse', until(3, () => m.lidOpen));
  m.gull.spawn({ e: m.potAt.e, n: m.potAt.n + 0.7, h: m.potAt.h + 0.4 }, Math.PI);
  step(5);
  m.interact();
  check('m3: takes the tin', m.beak === m.tin, m.prompt());
  // (play10, B-5) Under the wall with it first: opened, gone through a layer at a time, and shut.
  m.gull.spawn({ e: ledge.e, n: ledge.n, h: ledge.h + 0.3 }, -Math.PI / 2);
  // (the lead) Down on the ledge first, and a press only when the look before it is over (seven seconds a layer:
  // at 380 frames a press the second fell inside the first look and the tin was never shut).
  step(40);
  for (let k = 0; k < 6 && !m.counted; k++) {
    m.interact();
    step(440);
  }
  check('m3: the tin is gone through under the wall', m.counted && m.objectiveState('home') === 'active', m.prompt());
  m.gull.takeOff(m);
  const nest3 = m.home.pos;
  // (the lead) Home as the file tells a player to go (D108): over the river, down behind the bank's roof where the
  // glass cannot follow, and across to the nest on the plan's "go". Flown straight in, this step was right only
  // while the glass happened to be elsewhere, and the tin's thirty seconds under the wall moved it.
  const overRiver3 = flyTo({ e: -258, n: 392, h: 4 }, 6, 30) && flyTo({ e: -262, n: 310, h: 8 }, 8, 60);
  const hide3 = m.hidePerch.pos;
  m.gull.spawn({ e: hide3.e, n: hide3.n, h: hide3.h + 0.3 }, 0);
  step(40);
  const go3 = until(300, () => m.homeKey() === 'homeGo');
  m.gull.takeOff(m);
  check('m3: flies the tin home over the river', overRiver3 && go3 && flyTo({ e: nest3.e, n: nest3.n, h: nest3.h + 2.5 }, 3, 90), `over the river ${overRiver3}, go ${go3}, ${m.homeKey()}`);
  flyTo({ e: nest3.e, n: nest3.n, h: nest3.h }, 1.5, 20, true);
  m.interact();
  check('m3: delivers it to the nest', m.delivered, m.prompt());
  check('m3: never read by the tower', !m.readByTower && m.stats.spotted === 0, `read ${m.readByTower}, spotted ${m.stats.spotted}`);
  screen = '';
  for (let i = 0; i < 120 * 60 && screen !== 'results'; i++) {
    game.step(DT);
    screen = game.state.screen;
  }
  const r3 = game.state.results;
  check('m3: boat nine: the set piece, then the review', screen === 'results' && m.watch.pieceDone() && r3.outcome === 'complete', r3 && `${r3.grade} ${r3.total}`);
  check('m3: the tin is home and the review says so', r3 && r3.lines.some((l) => l[0].startsWith('The tin brought home') && l[1] === 500) && r3.lines.some((l) => l[0].startsWith('Stealth: never') && l[1] === 300));

  // ---------------------------------------------------------------- File 4, Watch Your Steppe
  game.startOperation('m4');
  game.begin('keys');
  m = game.mission;
  const W4 = game.world;
  // In S-197's own frame: a along her from amidships to the bow (south), c across to starboard (west).
  const at4 = (a, c, h) => ({ e: -222 - c, n: 1169.5 - a, h });
  check('m4: high water at Sandquay, a fresh westerly', Math.abs(game.waterLevel() - 2.26) < 0.15 && W4.windSpec && W4.windSpec.speed > 7, `${game.waterLevel().toFixed(2)} ${W4.windSpec && W4.windSpec.speed.toFixed(1)}`);
  check('m4: starts on the hotel roof beside Mrs Wimbush', m.gull.mode === 0 && m.gull.pos.h > 9, m.gull.pos.h.toFixed(1));
  check('m4: S-197, her jetty and her stores are there', m.props.some((p) => p.kind === 'submarine') && m.props.some((p) => p.kind === 'fuel_jetty') && m.watch.crates === 24);
  const bor = m.watch.borovsky;
  check('m4: Borovsky stands on the casing, the crew on her deck plates', Math.abs(bor.pos.h - 4.36) < 0.1 && m.watch.crew.every((c) => Math.abs(c.pos.h - 1.46) < 0.05), `${bor.pos.h.toFixed(2)}`);
  const plates = at4(6, 0.6, 1.46);
  check('m4: below decks it is dry, though under the river', W4.roomAt(plates.e, plates.n, plates.h + 0.5) && !W4.supportUnder({ e: plates.e, n: plates.n, h: plates.h + 0.4 }, 0.3).water);
  // From the jetty's lamp, tag the casing watch.
  const lamp4 = m.perches.find((p) => p.id === 'lamp');
  m.gull.spawn({ e: lamp4.pos.e, n: lamp4.pos.n, h: lamp4.pos.h + 0.3 }, 0);
  m.gull.perch = lamp4;
  const bh = bor.headPosition();
  m.gull.yaw = Math.atan2(bh.e - m.gull.pos.e, bh.n - m.gull.pos.n);
  m.gull.pitch = Math.atan2(bh.h - m.gull.eye().h, Math.hypot(bh.e - m.gull.pos.e, bh.n - m.gull.pos.n));
  check('m4: tags Borovsky from the lamp', until(3, () => bor.tagged, { scout: true }));
  // Onto the crate ramp, inside the hatch (the pilot tests fly it; here the gull is put there).
  const ramp4 = m.perches.find((p) => p.id === 'ramp');
  m.gull.spawn({ e: ramp4.pos.e, n: ramp4.pos.n, h: ramp4.pos.h + 0.3 }, Math.PI);
  step(30);
  check('m4: on the crate ramp, inside the hatch, standing', m.aboard() && m.gull.mode === 0, `${m.gull.pos.h.toFixed(2)}`);
  check('m4: aboard: Mother says so, and the objective is done', m.objectiveState('aboard') === 'done');
  // The chase camera stays inside the compartment the gull is in.
  const pipe4 = at4(-5.1, -0.875, 3.36);
  m.gull.spawn({ e: pipe4.e, n: pipe4.n, h: pipe4.h + 0.31 }, Math.PI / 2 + 0.3);
  game.setCamera('chase');
  step(20);
  for (let i = 0; i < 6; i++) game.renderFrame(1 / 30);
  const cam = game.view.camera.position;
  const room4 = W4.roomAt(cam.x, -cam.z, cam.y + game.waterLevel(), 0);
  check('m4: the chase camera stays inside the wireless office', room4 && room4.id === 'wireless', room4 ? room4.id : `${cam.x.toFixed(1)},${(-cam.z).toFixed(1)},${(cam.y + game.waterLevel()).toFixed(1)}`);
  check('m4: overhead on the pipes nobody looks up', m.overhead());
  m.interact();
  step(2);
  check('m4: takes the wheel from the cipher machine, and it is heavy', m.beak === m.wheel && m.gull.hopReach < 1, m.prompt());
  // To Mrs Wimbush on the roof, and deliver it.
  const roof4 = m.roof.pos;
  m.gull.spawn({ e: roof4.e, n: roof4.n, h: roof4.h + 0.3 }, 0);
  step(10);
  m.interact();
  check('m4: delivers the wheel to Mrs Wimbush', m.delivered, m.prompt());
  screen = '';
  for (let i = 0; i < 120 * 60 && screen !== 'results'; i++) {
    game.step(DT);
    screen = game.state.screen;
  }
  const r4 = game.state.results;
  check('m4: the Marshal asks his question, then the review', screen === 'results' && m.watch.pieceDone() && r4.outcome === 'complete', r4 && `${r4.grade} ${r4.total}`);
  check('m4: the review counts the wheel', r4 && r4.lines.some((l) => l[0].startsWith('The wheel brought') && l[1] === 500));

  // ---------------------------------------------------------------- File 5, The Dachshund Exchange
  game.startOperation('m5');
  game.begin('keys');
  m = game.mission;
  const W5 = game.world;
  const w5 = m.watch;
  check('m5: dawn, the tide on the make, seven knots, mist', Math.abs(game.waterLevel() - 2.12) < 0.15 && W5.windSpec && Math.abs(W5.windSpec.speed / 0.5144 - 7) < 0.5 && m.visibility() >= 250 && m.visibility() <= 710, `${game.waterLevel().toFixed(2)} ${m.visibility().toFixed(0)} m`);
  check('m5: starts on the Floating Bridge’s roof beside Mrs Wimbush and the wheel', m.gull.mode === 0 && m.gull.pos.h > 9 && Math.hypot(m.wheel.pos.e - m.gull.pos.e, m.wheel.pos.n - m.gull.pos.n) < 2, m.gull.pos.h.toFixed(1));
  check('m5: the 1967 ferry, the dog, the steamer and the halt are the mission’s; the scenery’s ferry is left out', ['floating_bridge', 'dachshund', 'paddle_steamer', 'halt', 'dmu'].every((k) => m.props.some((p) => p.kind === k)) && m.hiddenVessels.includes('Dartmouth Higher Ferry'));
  check('m5: the party stands on her deck', [w5.voronova, w5.dunayev, w5.osipov, w5.krull].every((g) => Math.abs(g.pos.h - w5.deck) < 0.05), w5.deck.toFixed(2));
  check('m5: Borovsky stands at the Kingswear gate, above the water', w5.borovsky.pos.h > game.waterLevel() + 0.3, w5.borovsky.pos.h.toFixed(2));
  m.interact();
  step(2);
  check('m5: takes the wheel from Mrs Wimbush', m.beak === m.wheel, m.prompt());
  check('m5: she leaves the slip on time', until(60, () => w5.s > 5), w5.s.toFixed(1));
  // Onto her deck (the pilot tests fly it; here the gull is put there), and she carries it.
  const deck5 = w5.at(-6, 2.5, 0);
  m.gull.spawn({ e: deck5.e, n: deck5.n, h: deck5.h + 0.32 }, 0);
  step(30);
  const n0 = m.gull.pos.n;
  step(300);
  check('m5: aboard, she carries the gull', m.gull.riding === m.ferry && m.gull.pos.n - n0 > 3 && m.gull.mode === 0, `${(m.gull.pos.n - n0).toFixed(1)} m`);
  check('m5: mid-river by the clock', until(200, () => m.midRiver()), w5.s.toFixed(1));
  const c5 = m.circle.pos;
  m.gull.spawn({ e: c5.e, n: c5.n, h: c5.h + 0.32 }, 0);
  step(20);
  m.interact();
  step(2);
  check('m5: the wheel into the chalk circle', m.exchanged, m.prompt());
  const out5 = w5.at(-2, 1.5, 0);
  m.gull.spawn({ e: out5.e, n: out5.n, h: out5.h + 0.32 }, 0);
  step(10);
  check('m5: out of the circle: the skipper freed, no net', m.objectiveState('released') === 'done' && !m.kulikNetted);
  check('m5: the Padre’s service, and Krull picks the dog up', until(60, () => w5.dog.doing === 'carried'));
  check('m5: she lands at Kingswear, and Krull goes ashore to the gate; Borovsky holds the dog', until(400, () => w5.gateHold && w5.krull.isBusy()), `${w5.krullPhase} ${w5.dog.doing}`);
  const col = w5.dog.collar();
  m.gull.spawn({ e: col.e - 0.8, n: col.n, h: w5.dog.pos.h + 0.32 }, Math.PI / 2);
  step(5);
  m.interact();
  step(2);
  check('m5: takes the film from the collar under Borovsky’s hand', m.beak === m.film && m.filmHow === 'borovsky', m.prompt());
  const pot5 = m.pot.pos;
  m.gull.spawn({ e: pot5.e, n: pot5.n, h: pot5.h + 1.2 }, 0);
  m.gull.takeOff();
  step(10, { back: true });
  m.interact();
  check('m5: delivers the film to the Dorothy May’s pot', m.delivered, m.prompt());
  screen = '';
  for (let i = 0; i < 90 * 60 && screen !== 'results'; i++) {
    game.step(DT);
    screen = game.state.screen;
  }
  const r5 = game.state.results;
  check('m5: the review', screen === 'results' && r5.outcome === 'complete', r5 && `${r5.grade} ${r5.total}`);
  check('m5: the review counts the film and the exchange', r5 && r5.lines.some((l) => l[0].startsWith('The film brought') && l[1] === 500) && r5.lines.some((l) => l[0].startsWith('The exchange made')));

  // ---------------------------------------------------------------- File 6, The Last Ferry
  game.startOperation('m6');
  // (the lead, D662) The Ready card stands under the file's own sky, late dusk, which is the first flying frame's. Given
  // to the scene before the mission existed it was the old evening's, and the night came in at the click.
  const sky6 = game.view.weather.sunElevationDeg;
  check('m6: the Ready card stands under late dusk, the sky of the first flying frame', sky6 < -4 && sky6 === game.sceneWeather().sunElevationDeg, `${sky6} ${game.sceneWeather().sunElevationDeg}`);
  game.begin('keys');
  m = game.mission;
  const W6 = game.world;
  check('m6: after sunset on the ebb, 22 knots rising, lockdown from the start', Math.abs(game.waterLevel() - 1.79) < 0.15 && W6.windSpec && Math.abs(W6.windSpec.speed / 0.5144 - 22) < 0.5 && m.alert.name === 'searching', `${game.waterLevel().toFixed(2)} ${m.alert.name}`);
  // (W-1) File 6 stands on "searching" all night. That is not the quiet HUD's climax, which puts a lesson's prompt,
  // the wind mark and the toasts away: until the sixth review's fix it was, for the whole file.
  step(2);
  game.publishHud(m);
  const hud6 = game.state.hud;
  const first6 = game.coach.prompt();
  check('m6: its standing alert is not the HUD’s climax, and the first lesson is on the screen', !!hud6 && hud6.climax === false && !!first6 && first6.kind === 'lesson' && (first6.id === 'upwind' || first6.id === 'relaunch'), `${hud6 && hud6.climax} ${first6 && first6.id}`);
  check('m6: the play area reaches the harbour mouth', W6.bounds.eMax >= 620 && W6.bounds.nMin <= -800, JSON.stringify(W6.bounds));
  check('m6: starts on the nest, the Royal Castle Hotel, with the Wing roosting', m.gull.mode === 0 && m.gull.pos.h > 15 && m.wing.length === 4, m.gull.pos.h.toFixed(1));
  check('m6: dark enough for lamps; the 1967 ferries are the mission’s', m.darkness() > 0.5 && ['pavilion', 'launch', 'boom', 'winch', 'searchlight', 'submarine'].every((k) => m.props.some((p) => p.kind === k)) && m.hiddenVessels.includes('Dartmouth Pedestrian Ferry'));
  check('m6: the queue stands on the jetty, the College on its terrace', [m.borovsky, m.dunayev, m.kulik].every((g) => Math.abs(g.pos.h - W6.cellTop(g.pos.e, g.pos.n)) < 0.4) && [m.grushkov, m.voronova].every((g) => Math.abs(g.pos.h - 72.6) < 0.1), `${m.borovsky.pos.h.toFixed(2)} ${m.grushkov.pos.h.toFixed(2)}`);
  check('m6: the Colonel dozes', until(60, () => m.asleep));
  const tray6 = m.warrant.pos;
  m.gull.spawn({ e: tray6.e, n: tray6.n - 0.9, h: 72.92 }, 0);
  step(5);
  m.interact();
  step(10);
  m.interact();
  step(2);
  check('m6: two pulls at the in-tray: the warrant', m.beak === m.warrant && m.warrantHow === 'doze', m.prompt());
  check('m6: the queue lines up: the corporal reads a ticket, Borovsky turns to the river', until(60, () => m.dunayev.offDuty && m.borovsky.routineStep === 0 && m.borovsky.stepTimeLeft < 1.5));
  const rail6 = m.perches.find((p) => p.id === 'pontoon').pos;
  m.gull.spawn({ e: rail6.e, n: rail6.n, h: rail6.h + 0.32 }, Math.PI);
  check('m6: on the rail, he faces the gull', until(10, () => m.borovskyFacing()), m.prompt());
  m.interact();
  check('m6: into his hand, and he goes aboard', m.givenAt > 0 && until(20, () => m.onFerryNow.includes(m.borovsky)));
  check('m6: Mother’s broadcast at 22.30; S-197 slips, her searchlight lit', until(400, () => m.boatUnderWay && m.light.on && m.hasPlayed('m6.broadcast')), `${m.elapsed.toFixed(0)} s`);
  m.moonSide = true;
  const nB = m.boatYaw;
  check('m6: she turns with the channel', until(120, () => Math.abs(m.boatYaw - nB) > 0.1), m.boatYaw.toFixed(2));
  check('m6: Mrs Wimbush brings the key to the castle', until(200, () => m.keyAt > 0), m.wimbushState);
  check('m6: the boom comes up and S-197 stops on it', until(90, () => m.chainAt > 0) && m.boomUp, m.s.toFixed(0));
  check('m6: the last ferry goes at 22.45 with Mother aboard', until(40, () => m.ferryGone) && m.onFerryNow.includes(m.mother));
  check('m6: the ring is asked for', until(30, () => m.objectiveState('ring') === 'active'));
  const pot6 = m.pot.pos;
  m.gull.spawn({ e: pot6.e, n: pot6.n, h: pot6.h + 0.6 }, 0);
  step(10);
  m.interact();
  check('m6: the ring in the pot', m.ringAt > 0, m.prompt());
  screen = '';
  for (let i = 0; i < 90 * 60 && screen !== 'results'; i++) {
    game.step(DT);
    screen = game.state.screen;
  }
  const r6 = game.state.results;
  check('m6: the review', screen === 'results' && r6.outcome === 'complete', r6 && `${r6.grade} ${r6.total} ${r6.outcome}`);
  check('m6: the review counts the warrant, the key and the boom', r6 && ['Into Borovsky', 'The key to the castle', 'S-197 met the boom'].every((k) => r6.lines.some((l) => l[0].startsWith(k))));
  const rec6 = game.state.record;
  check('m6: the file has its epilogue and its Form 7G entries', rec6 && rec6.file === 'm6' && rec6.undecided.length === 0 && rec6.awarded.some((a) => a.id === 'm6.on_time'), rec6 && rec6.awarded.map((a) => a.id).join(' '));

  // ---------------------------------------------------------------- restart
  game.startOperation('m1');
  game.begin('keys');
  m = game.mission;
  check('restart: a fresh mission', m.stats.drops === 0 && m.objectiveState('takeoff') === 'active' && m.dispatch.state === 0 && m.sentry.state === 0);
  game.toTitle();
  check('back to the title', game.state.screen === 'title');
  return results;
}

(async () => {
  const fs = require('fs');
  // A preinstalled Chromium (CHROMIUM_PATH, or a Playwright install at /opt/pw-browsers) when this Playwright has no
  // browser of its own.
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  let browser;
  try {
    browser = await chromium.launch({ args });
  } catch (e) {
    if (!exe) throw e;
    browser = await chromium.launch({ args: [...args, '--headless=new'], executablePath: exe });
  }
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  require('./lib.cjs').watchShaders(page, errors);
  await page.goto(url);
  await page.waitForFunction(() => ['title', 'error'].includes(window.__gull?.game.state.screen), null, { timeout: 360000, polling: 1000 });
  const screen = await page.evaluate(() => window.__gull.game.state.screen);
  if (screen !== 'title') {
    console.log('FAIL load:', await page.evaluate(() => window.__gull.game.state.error));
    process.exit(1);
  }
  const results = await page.evaluate(`(${suite.toString()})()`);
  let failed = 0;
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.info ? `  (${r.info})` : ''}`);
    if (!r.ok) failed++;
  }
  for (const e of errors) console.log('PAGE ERROR', e);
  console.log(`${results.length - failed} of ${results.length} passed`);
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
