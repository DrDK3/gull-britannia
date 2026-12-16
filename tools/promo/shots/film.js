(() => {
  // The film's shots. One at a time, each in a page of its own (ONLY=<name>), so that every one begins from the same
  // first sitting and comes out the same every time. What moves is found where the game has it; nothing is placed.
  const r1 = (x) => +x.toFixed(1);
  const P = (p) => [r1(p.e), r1(p.n), r1(p.h), +(p.heading ?? p.yaw ?? 0).toFixed(2)];
  const lin = (a, b, u) => a.map((x, i) => x + (b[i] - x) * Math.max(0, Math.min(1, u)));
  /** File 2's column marches on the crown of the Embankment road: how far east that is at `n`. */
  const lineE = (n) => -288.7 + Math.max(0, n - 261) * 0.04365;
  /** The gull out of the picture and out of harm's way: round and round, high over the river. */
  const park = (S) => S.route([[-100, 250, 115]], { radius: 30 });
  /** `o.at` moved a share `k` of the way to `want` for each frame of the film gone by, however often it is asked. */
  const eased = (S, o, want, k) => {
    const steps = o.n === undefined ? 2 : Math.max(1, S.n - o.n);
    o.n = S.n;
    o.at = lin(o.at, want, 1 - Math.pow(1 - k, steps / 2));
    return o.at;
  };
  const MORNING = [24, 110, 0];
  const AFTERNOON = [30, 235, 0.15];
  const EVENING = [9, 285, 0.7];
  const free = (S, sun) => {
    S.open('free', 'breeze');
    park(S);
    S.sun(...(sun || MORNING));
  };

  // ---------------------------------------------------------------- the town, occupied
  const a1_steamer = {
    name: 'a1_steamer',
    seconds: 4.8,
    pre(S) {
      free(S);
      S.quiet();
      S.to(227.2);
      return P(S.driver('steamer').movers[0].pose);
    },
    each(S, t) {
      const k = S.driver('steamer').movers[0].pose;
      S.cam(lin([13, 1041, 4.4], [7, 1029, 5.6], t / 4.8), [k.e - 42, k.n - 5, 13], 27);
    },
  };
  const a2_banner = {
    name: 'a2_banner',
    seconds: 2.6,
    pre(S) {
      free(S);
      S.quiet();
      S.to(3);
    },
    each(S, t) {
      const u = t / 2.6;
      S.cam(lin([-518, 959, 58], [-530, 964, 59.5], u), [-640, 1010, 74], 34 - 2 * u);
    },
  };
  // Tank 217 on its round: low on the road as it comes, and from over the river wall as it passes the bandstand.
  const tank = (name, from, camera) => ({
    name,
    seconds: 2.6,
    pre(S) {
      free(S);
      S.quiet();
      // Where it is at 42.4 s is what the low camera stands by (a shot that begins before then has no use for it).
      S.to(Math.min(from, 42.4));
      const k = S.driver('garrison').tank.pose;
      this.k0 = { e: k.e, n: k.n, h: k.h, heading: k.heading };
      S.to(from);
      return [P(this.k0), P(k)];
    },
    each(S, t) {
      camera(S, t, this.k0, S.driver('garrison').tank.pose);
    },
  });
  const a3_tank_high = tank('a3_tank_high', 41.0, (S, t, k0, k) => {
    S.cam(lin([-241, 446, 17.2], [-238, 457, 16.2], t / 2.6), [k.e - 3, k.n + 3, k.h + 1.2], 32);
  });
  const a3_tank_low = tank('a3_tank_low', 43.2, (S, t, k0, k) => {
    const c = S.rel(k0, 15, 3.6, 0);
    S.cam([c[0], c[1], S.foot(c[0], c[1]) + 0.9 + 0.12 * t], [k.e, k.n, k.h + 1.5], 40);
  });
  const road = (S, n, up) => [lineE(n) + 0.4, n, S.foot(lineE(n) + 0.4, n) + up];
  const a4_parade = {
    name: 'a4_parade',
    seconds: 2.6,
    pre(S) {
      S.open('m2');
      S.to(3.5);
      const m = S.g.mission;
      return { anchorN: r1(m.anchorN), dir: m.dir };
    },
    each(S, t) {
      const u = t / 2.6;
      S.cam(lin([-279, 366, 11.5], [-275.5, 364, 10.6], u), road(S, 326 - 3 * u, 0.5 + 0.3 * u), 44 - 2 * u);
    },
  };
  const a5_cruiser = {
    name: 'a5_cruiser',
    seconds: 4.8,
    pre(S) {
      free(S, [9, 300, 0.7]);
      S.quiet();
      S.to(3);
    },
    each(S, t) {
      const u = t / 4.8;
      S.cam(lin([1114, -1052, 5], [1104, -1070, 5.6], u), [913, -1027, 14], 33 - 2 * u);
    },
  };

  // ---------------------------------------------------------------- the gull
  // File 1 as it opens: Scrumpy on her nest. She looks the town over, gives the long call, and goes.
  const b1_scrumpy = {
    name: 'b1_scrumpy',
    seconds: 5.2,
    pre(S) {
      S.open('m1');
      S.sun(...MORNING);
      S.quiet();
      S.to(2.0);
      const a = S.at();
      this.a0 = { ...a, heading: a.yaw };
      // She stands right of the middle, her head against the dark roof behind her: the look is at a point a hand to
      // the camera's left of her, and the line has the lower left to itself.
      this.stand = S.rel(this.a0, -0.076, 0.166, 0.07);
      this.o = { at: this.stand };
      const T0 = S.now();
      let called = false;
      S.auto = (m, dt) => {
        const t = S.now() - T0;
        // A slow look along the waterfront and back, as a gull does; the long call; and away.
        if (t < 2.3) S.look(this.a0.yaw + 0.5 * Math.sin((t / 2.3) * Math.PI * 2), 0, dt, 1.2);
        if (t >= 2.6 && !called) {
          called = true;
          m.press('call');
        }
        S.ctl = t >= 4.7 ? { flap: true, forward: true } : {};
      };
      return a;
    },
    each(S, t) {
      const a0 = this.a0;
      const a = S.at();
      // On her feet the look stays where it is; once she leaps it goes with her, a frame behind.
      const up = a.mode !== 0 || Math.abs(a.h - a0.h) > 0.05;
      const at = eased(S, this.o, up ? [a.e, a.n, a.h + 0.05] : this.stand, 0.55);
      S.cam(lin(S.rel(a0, 1.75, 0.8, 0.3), S.rel(a0, 1.5, 0.62, 0.24), t / 5.2), at, 30);
    },
  };
  // Away over the Boat Float and up the Embankment: from ahead of her, from her side, from close behind.
  const c1_flight = {
    name: 'c1_flight',
    seconds: 7.7,
    pre(S) {
      S.open('m1');
      S.sun(...MORNING);
      S.quiet();
      S.route([
        [-272, 345, 15],
        [-252, 430, 17],
        [-224, 540, 18],
        [-190, 650, 20],
        [-150, 760, 22],
      ]);
      S.to(1.8);
      this.cut = -1;
      return S.at();
    },
    each(S, t) {
      const cut = t < 2.5 ? 0 : t < 5.0 ? 1 : 2;
      if (cut !== this.cut) S.followReset();
      this.cut = cut;
      if (cut === 0) S.follow(-6, 2.5, 0.6, 0, 32, 0.25);
      else if (cut === 1) S.follow(-1.5, 3.6, 0.9, 0, 30, 0.25);
      else S.follow(2.4, 0.5, 0.6, 14, 52, 0.3);
    },
  };
  // Out past Dartmouth Castle and St Petrox, low over the river's mouth.
  const c2_castle = {
    name: 'c2_castle',
    seconds: 4.2,
    pre(S) {
      S.open('free', 'breeze');
      S.sun(...MORNING);
      S.quiet();
      S.route(
        [
          [-111, 80, 32],
          [-125, -25, 32],
          [-74, -181, 34],
          [17, -269, 36],
          [119, -338, 34],
          [292, -438, 30],
          [450, -530, 24],
          [553, -596, 19],
          [680, -690, 19],
          [756, -760, 24],
          [800, -900, 30],
        ],
        { radius: 22 },
      );
      const r = S.until(() => S.at().e > 566, 400);
      return [r, S.at(), S.leg];
    },
    each(S, t, i) {
      S.follow(-2, -6, 0.7, 0, 32, 0.25);
      return i % 30 === 0 ? [S.at(), S.leg] : undefined;
    },
  };
  // File 2: the Wing called out and formed up over the Gardens, the run down the parade as the game's own marker
  // leads it, and the strike let go when the screen says "now".
  const wingFlight = (S) => {
    S.open('m2');
    const m = S.g.mission;
    m.wingCalled = true; // the film's liberty: the Wing knows her voice already (the first call is from the hotel roof)
    const st = { signalled: false, run: false, runAt: -1, i: 0, off: 0, key: '', nowAt: -1, pressedAt: -9, before: 0, dropAt: -1 };
    const route = [
      [-300, 420, 22],
      [-290, 470, 22],
      [lineE(452), 452, 16],
      [lineE(425), 425, 13],
    ];
    S.route(route, { radius: 16 });
    const pilot = S.auto;
    S.auto = (mm, dt) => {
      const g = mm.gull;
      const t = S.now();
      if (!st.signalled && t >= 1.5) {
        st.signalled = true;
        mm.press('signal');
      }
      if (!st.run && S.leg >= route.length - 1 && g.pos.n < 440) {
        st.run = true;
        st.runAt = t;
        st.i = -5; // the breeze is on her starboard bow all the way down
      }
      if (!st.run) return pilot(mm, dt);
      if (st.dropAt >= 0 && g.pos.n < 262) {
        // Away over the river when it is done.
        S.route(
          [
            [-215, 228, 24],
            [-120, 320, 34],
          ],
          { radius: 30 },
        );
        return undefined;
      }
      // The game's marker is on the line to fly (upwind of the crown by the wind's push on a drop) and at its height.
      const mk = mm.runMarker();
      const aheadN = g.pos.n - 25;
      const off = lineE(g.pos.n) + (mk.e - lineE(mk.n)) - g.pos.e;
      st.off = off;
      st.i = S.clamp(st.i + off * dt * 3.5, -12, 12);
      const u = S.clamp(off * 4 + st.i, -16, 16) + (lineE(aheadN) - lineE(g.pos.n));
      const dh = mk.h - g.pos.h;
      const path = S.clamp(Math.atan2(dh, 14), -0.5, 0.45);
      S.look(Math.atan2(u, -25), Math.abs(dh) < 0.15 ? 0 : Math.sign(path) * (Math.abs(path) * 0.87 + 0.17), dt, 3);
      st.key = mm.strikeKey() || '';
      // The game says "now" a reaction's time before the moment (RUN.lead, 0.3 s): she lets go as a player would.
      if (st.key === 'now' && st.nowAt < 0) st.nowAt = t;
      if (st.key !== 'now' && st.dropAt < 0 && st.pressedAt < 0) st.nowAt = -1;
      if (st.nowAt >= 0 && t >= st.nowAt + 0.3 && g.payload > 0 && st.dropAt < 0 && t > st.pressedAt + 0.4) {
        st.before = mm.stats.drops;
        st.pressedAt = t;
        S.drop = true;
      }
      if (st.dropAt < 0 && st.pressedAt > 0 && mm.stats.drops > st.before) st.dropAt = t;
      S.ctl = { forward: g.airSpeed < 12, flap: dh > 1.5 };
      return undefined;
    };
    return st;
  };
  const wingNote = (S, st, t) => {
    const m = S.g.mission;
    const g = m.gull.pos;
    return [r1(t), r1(g.e), r1(g.n), r1(g.h), r1(m.anchorN), st.key, r1(st.off), st.dropAt, m.stats.drops, m.stats.flockHits || 0, m.brokenCount, r1(m.chaosTimer)];
  };
  const wing = (name, from, seconds, camera) => ({
    name,
    from,
    seconds,
    pre(S) {
      this.st = wingFlight(S);
      return { anchorN: r1(S.g.mission.anchorN), allies: S.g.mission.allies.length };
    },
    each(S, t, i) {
      if (this.on === undefined || (t >= from && !this.on)) {
        S.followReset();
        this.on = t >= from;
      }
      camera(S, t);
      return i % 30 === 0 ? wingNote(S, this.st, t) : undefined;
    },
  });
  /** The whole flight with no picture taken, for its times: when the run begins, "now", the drop, the break. */
  const c3_log = {
    name: 'c3_log',
    seconds: 0.1,
    pre(S) {
      const st = wingFlight(S);
      const out = [];
      for (let t = 12; t <= 42; t += 0.5) {
        S.to(t);
        out.push(wingNote(S, st, t));
      }
      return { runAt: st.runAt, nowAt: st.nowAt, pressedAt: st.pressedAt, dropAt: st.dropAt, out };
    },
    each(S) {
      S.follow(7, 0, 2.6, 30, 58, 0.25);
    },
  };
  const c3_form = wing('c3_form', 7.4, 3.2, (S) => S.follow(6, 0, 2.2, 10, 50, 0.2));
  const c3_run = wing('c3_run', 17, 8.5, (S) => S.follow(7, 0, 2.6, 30, 58, 0.25));
  // The strike from the road: the camera goes back before the column's head, the Wing comes over the men.
  const c4_strike = wing('c4_strike', 22.5, 7, (S) => {
    const m = S.g.mission;
    const n = m.anchorN - 13;
    const p = road(S, n, 1.3);
    const at = road(S, n + 17, 2.3);
    S.cam(p, at, 38);
  });

  // ---------------------------------------------------------------- the garrison answers
  const c5_jets = {
    name: 'c5_jets',
    seconds: 3.4,
    pre(S) {
      free(S);
      S.to(2);
      const j = S.driver('jets');
      j.nextAt = j.clock + 0.2;
      S.to(2 + 19.0);
      this.at = undefined;
      return j.movers.filter((m) => m.active).map((m) => P(m.pose));
    },
    each(S, t, i) {
      // From their own height, off their port side: the pair comes down the river with the town behind it.
      const js = S.driver('jets').movers.filter((m) => m.active);
      const a = js[0];
      if (!a) return undefined;
      const b = js[1] || a;
      const at = [a.pose.e * 0.7 + b.pose.e * 0.3, a.pose.n * 0.7 + b.pose.n * 0.3 - 6, a.pose.h * 0.7 + b.pose.h * 0.3 - 1.5];
      S.cam(lin([2, 446, 49.5], [6, 434, 50.5], t / 3.4), at, 34);
      return i % 15 === 0 ? js.map((m) => P(m.pose)) : undefined;
    },
  };
  const heli = (name, camera) => ({
    name,
    seconds: 3.0,
    pre(S) {
      free(S, AFTERNOON);
      S.to(151.5);
      const h = S.driver('helicopters');
      return [h.flight ? [h.flight.phase, h.flight.station, String(h.flight.type && (h.flight.type.id || h.flight.type.name))] : 'no visit', P(h.mover.pose)];
    },
    each(S, t) {
      camera(S, t, S.driver('helicopters').mover.pose);
    },
  });
  const c6_heli_far = heli('c6_heli_far', (S, t, k) => {
    S.cam(lin([-262, 232, 7], [-256, 226, 7.6], t / 3), [k.e, k.n, k.h - 9], 17 - 1.2 * (t / 3));
  });
  // A practice round from the battery on Coronation Park, under the College: the launcher laid, the round away.
  const RAILS = [-276, 828, 12];
  const c7_sam = {
    name: 'c7_sam',
    seconds: 5,
    pre(S) {
      free(S);
      S.to(258);
      const sm = S.driver('sam');
      const a = S.until(() => sm.runs.some((r) => r.state === 'tracking' && r.trackT >= 3.7), 60);
      this.o = { at: RAILS };
      return [a, r1(S.now()), sm.runs.map((r) => [r.state, r.engaging || '', r1(r.trackT || 0)])];
    },
    each(S, t, i) {
      const sm = S.driver('sam');
      const R = sm.runs.map((r) => r.round).filter(Boolean)[0];
      // The eye goes up after the round, but not so far that it leaves the park and the College behind.
      let want = RAILS;
      if (R) {
        const w = lin(RAILS, [R.pos.e, R.pos.n, R.pos.h], 0.6);
        const d = Math.hypot(w[0] - RAILS[0], w[1] - RAILS[1]);
        const k = d > 30 ? 30 / d : 1;
        want = [RAILS[0] + (w[0] - RAILS[0]) * k, RAILS[1] + (w[1] - RAILS[1]) * k, Math.min(w[2], 38)];
      }
      const at = eased(S, this.o, want, 0.2);
      S.cam([-215, 760, 10], at, 46);
      if (i % 15 === 0) return [r1(t), sm.runs.map((r) => r.state), R ? [r1(R.pos.e), r1(R.pos.n), r1(R.pos.h)] : null];
      return undefined;
    },
  };
  // One herring gull, and the cruiser «Протокол» across the river's mouth.
  const c8_finale = {
    name: 'c8_finale',
    seconds: 4.2,
    pre(S) {
      S.open('free', 'breeze');
      S.sun(...EVENING);
      S.quiet();
      // Down the river by the line the aircraft keep (open water all the way), out past the cruiser's port side, round
      // astern of her, and in along her wake.
      S.route(
        [
          [-111, 80, 32],
          [-125, -25, 32],
          [-74, -181, 34],
          [17, -269, 36],
          [119, -338, 36],
          [292, -438, 38],
          [450, -530, 38],
          [553, -596, 38],
          [680, -690, 36],
          [756, -760, 34],
          [800, -900, 32],
          [840, -1060, 30],
          [930, -1190, 26],
          [1040, -1245, 22],
          [1073, -1205, 20],
          [1028, -1139, 18],
          [990, -1086, 22],
          [930, -1000, 46],
        ],
        { radius: 22 },
      );
      // The film takes her up as she steadies astern of the ship, 75 m off.
      const r = S.until(() => S.leg >= 16 && Math.hypot(S.at().e - 990, S.at().n + 1086) < 75, 420);
      return [r, S.at(), S.leg];
    },
    each(S, t, i) {
      S.follow(5.5, 1.3, 1.3, 60, 50, 0.2);
      if (i % 30 === 0) return [S.at(), S.leg];
      return undefined;
    },
  };

  return [a1_steamer, a2_banner, a3_tank_high, a3_tank_low, a4_parade, a5_cruiser, b1_scrumpy, c1_flight, c2_castle, c3_log, c3_form, c3_run, c4_strike, c5_jets, c6_heli_far, c7_sam, c8_finale];
})();
