// The glue between the tests' players (bundled by bundle.cjs as HANDS) and the built game in the page. After the
// helper (tools/review8/helper.js, `S`): S.hand() is the literal stranger playing the page's own mission through key
// events, Gull.look and the game's own step, `S.hplay(secs)` plays it on for that long, and `S.record(which)` flies a
// second-sitting pilot ('one' or 'three') to its end in one go, writing down every control of every step, and
// `S.replay(untilT)` flies the same controls again from the same start, so that pictures can be taken on the way.
/* global HANDS */
(() => {
  const S = window.S;
  const g = S.g;
  const CODE = { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', flap: 'Space', dive: 'ShiftLeft', land: 'KeyR', scout: 'KeyT' };
  const TAP = { interact: 'KeyE', eat: 'KeyF', signal: 'KeyG', call: 'KeyY' };
  const tap = (code) => {
    S.key(code, true);
    S.key(code, false);
  };
  let tape = null;
  let presses = [];
  const drive = (c, poop) => {
    for (const k in CODE) S.key(CODE[k], !!(c && c[k]));
    S.key('KeyQ', !!poop);
    S.run(1);
    if (tape) {
      tape.push({ c: { ...c }, poop: !!poop, look: S.looks, presses });
      S.looks = [];
      presses = [];
    }
  };
  // The mission as the players see it, its one-press verbs turned into key presses.
  const seen = (m) =>
    new Proxy(m, {
      get(t, k) {
        if (k === 'interact' || k === 'eat' || k === 'signal') return () => { if (tape) presses.push(TAP[k]); tap(TAP[k]); };
        if (k === 'press') return (v) => { if (tape) presses.push(TAP[v]); tap(TAP[v]); };
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
      set(t, k, v) { t[k] = v; return true; },
    });
  S.looks = [];
  S.watchLook = (gull) => {
    if (gull.__w) return;
    gull.__w = true;
    const look = gull.look.bind(gull);
    gull.look = (a, b) => { S.looks.push([a, b]); look(a, b); };
  };
  // A file at its Ready gate, begun with the keyboard, lessons and all (nothing skipped), held still.
  S.sit = (id, sitting, wind) => {
    g.messages.hold = false;
    // Always the same start: the file built afresh, and its movers dealt as on a first sortie.
    g.builtFor = undefined;
    g.sorties = 0;
    S.at_ = 0;
    g.startOperation(id, wind, sitting);
    g.begin('keys');
    g.frozen = true;
    S.st = null;
    S.release();
    const m = g.mission;
    return { id: m.id, sitting: m.sitting, seed: m.missionSeed, t: m.elapsed };
  };
  S.hand = () => {
    const m = g.mission;
    const h = new HANDS.Stranger(seen(m));
    Object.defineProperty(h, 'coach', { value: g.coach });
    h.step = (c, poop) => drive(c, poop);
    S.h = h;
    return m.id;
  };
  S.hplay = (secs) => {
    const end = g.mission.elapsed + secs;
    while (g.state.screen === 'playing' && g.mission.running && g.mission.elapsed < end) {
      if (g.state.gate !== 'flying') break;
      S.h.think();
    }
    return S.brief();
  };
  S.brief = () => {
    const h = S.hud();
    return { t: h.t, screen: h.screen, gate: h.gate, prompt: h.prompt, radio: h.radio, feed: h.feed, alert: h.alert, gull: h.gull, objectives: g.mission && g.mission.objectives.map((o) => o.id + ':' + o.state).join(' ') };
  };
  S.record = (which) => {
    const m = g.mission;
    S.watchLook(m.gull);
    S.looks = [];
    presses = [];
    tape = [];
    S.marks = [];
    globalThis.__pageMission = seen(m);
    const from = S.log.length;
    HANDS.Pilot.prototype.step = function (c = {}, poop = false) {
      if (g.state.screen !== 'playing' || !m.running) this.results ||= { outcome: m.outcome, over: true };
      if (tape.length > 60 * 420) throw new Error('too long');
      drive(c, poop);
      this.t += 1 / 60;
    };
    let f;
    let err;
    try {
      f = which === 'one' ? HANDS.one.theNoise(m.world, m.missionSeed) : HANDS.three.theLid(m.missionSeed);
    } catch (e) { err = String(e && e.stack).slice(0, 400); }
    S.tape = tape;
    tape = null;
    S.release();
    return { steps: S.tape.length, t: +m.elapsed.toFixed(1), outcome: m.outcome, completed: m.completed, finished: m.finished, err, log: f && f.p.log, said: S.log.slice(from) };
  };
  S.replay = (untilT) => {
    const m = g.mission;
    while (S.at_ < S.tape.length && m.elapsed < untilT && g.state.screen === 'playing') {
      const s = S.tape[S.at_++];
      for (const [a, b] of s.look) m.gull.look(a, b);
      for (const p of s.presses) tap(p);
      drive(s.c, s.poop);
    }
    return S.brief();
  };
  return 'ok';
})();
