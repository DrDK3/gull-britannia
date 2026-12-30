// The pictures' own glue, after tools/review9/drive.js: S.fly(flight) records one of flights.ts from the file's start,
// S.to(shot) flies the recording again as far as that picture.
/* global HANDS */
(() => {
  const S = window.S;
  const g = S.g;
  const CODE = { interact: 'KeyE', eat: 'KeyF', signal: 'KeyG' };
  const HOLD = { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', flap: 'Space', dive: 'ShiftLeft', land: 'KeyR', scout: 'KeyT' };
  const tap = (code) => {
    S.key(code, true);
    S.key(code, false);
  };
  const step = (s) => {
    for (const [a, b] of s.look) g.mission.gull.look(a, b);
    for (const p of s.presses) tap(p);
    for (const k in HOLD) S.key(HOLD[k], !!s.c[k]);
    S.key('KeyQ', s.poop);
    S.run(1);
  };
  const open = (flight) => {
    const r = S.sit(HANDS.FILES[flight], 1, 'breeze');
    if (g.mission.skipTutorial) g.mission.skipTutorial();
    return r;
  };
  S.fly = (flight) => {
    const from = open(flight);
    const real = g.mission;
    const tape = [];
    const marks = {};
    let looks = [];
    let presses = [];
    const gull = new Proxy(real.gull, {
      get(t, k) {
        if (k === 'look') return (a, b) => {
          looks.push([a, b]);
          t.look(a, b);
        };
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
    const m = new Proxy(real, {
      get(t, k) {
        if (k === 'gull') return gull;
        // The verbs are key presses: they reach the mission in the game's own step.
        if (CODE[k]) return () => void presses.push(CODE[k]);
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
    HANDS.Pilot.prototype.step = function (c = {}, poop = false) {
      if (tape.length > 60 * 400 || g.state.screen !== 'playing') throw new Error('over');
      const s = { c: { ...c }, poop: !!poop, look: looks, presses };
      looks = [];
      presses = [];
      tape.push(s);
      // The look has been given already; the rest goes in now.
      step({ ...s, look: [] });
      this.t += 1 / 60;
    };
    let err;
    try {
      HANDS.FLIGHTS[flight](m, (name) => (marks[name] = tape.length));
    } catch (e) {
      err = String(e && e.stack).slice(0, 500);
    }
    S.release();
    S.taped = { flight, tape, marks, at: -1 };
    return { from, steps: tape.length, marks, err };
  };
  S.to = (name) => {
    const r = S.taped;
    if (r.at < 0) {
      open(r.flight);
      r.at = 0;
    }
    const end = r.marks[name];
    if (end === undefined) return 'no such picture';
    while (r.at < end) step(r.tape[r.at++]);
    const p = g.mission.gull.pos;
    const x = g.mission.trouble || g.mission.count || g.mission.permits;
    return { t: +g.mission.elapsed.toFixed(1), at: [p.e, p.n, p.h].map((v) => +v.toFixed(1)), prompt: S.hud().prompt, log: x && x.log.entries.slice(-3).map((e) => e.what) };
  };
  return 'mischief ready';
})();
