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
      S.cam(lin([13, 1041, 4.4], [7, 1029, 5.6], t / 4.8), [k.e - 42, k.n - 14, 13], 24);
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
      S.cam(lin([-414, 937, 50], [-430, 944, 59], t / 2.6), [-640, 1005, 65 + 2 * (t / 2.6)], 30);
    },
  };
  // Tank 217 on its round: low on the road as it comes, and from over the river wall as it passes the bandstand.
  const tank = (name, from, camera) => ({
    name,
    seconds: 4.8,
    pre(S) {
      free(S);
      S.quiet();
      S.to(from);
      const k = S.driver('garrison').tank.pose;
      this.k0 = { e: k.e, n: k.n, h: k.h, heading: k.heading };
      return P(k);
    },
    each(S, t) {
      camera(S, t, this.k0, S.driver('garrison').tank.pose);
    },
  });
  const a3_tank_low = tank('a3_tank_low', 42.4, (S, t, k0, k) => {
    const c = S.rel(k0, 15, 3.6, 0);
    S.cam([c[0], c[1], S.foot(c[0], c[1]) + 0.85 + 0.15 * t], [k.e, k.n, k.h + 1.5], 40);
  });
  const a3_tank_high = tank('a3_tank_high', 43.0, (S, t, k0, k) => {
    S.cam(lin([-240, 452, 17], [-234, 474, 15], t / 4.8), [k.e - 3, k.n + 3, k.h + 1.2], 32);
  });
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
      S.cam([lineE(311) + 0.5, 311 + 1.5 * u, 1.2 + 0.5 * u], [lineE(338), 338, 3.4], 38);
    },
  };
  const a5_cruiser = {
    name: 'a5_cruiser',
    seconds: 4.8,
    pre(S) {
      free(S, EVENING);
      S.quiet();
      S.to(3);
    },
    each(S, t) {
      const u = t / 4.8;
      S.cam(lin([1042, -1160, 23], [1022, -1132, 30], u), [760, -850, 10], 38 - 2 * u);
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
      const a = S.at();
      this.a0 = { ...a, heading: a.yaw };
      let called = false;
      S.auto = (m, dt) => {
        const t = S.now();
        // A slow look along the waterfront and back, as a gull does.
        if (t < 2.6) S.look(this.a0.yaw + 0.5 * Math.sin((t / 2.6) * Math.PI * 2), 0, dt, 1.2);
        if (t >= 2.9 && !called) {
          called = true;
          m.press('call');
        }
        S.ctl = t >= 4.3 ? { flap: true, forward: true } : {};
      };
      return a;
    },
    each(S, t) {
      const a0 = this.a0;
      const u = t / 5.2;
      S.cam(lin(S.rel(a0, 2.5, 1.15, 0.5), S.rel(a0, 2.05, 0.85, 0.42), u), [a0.e, a0.n, a0.h + 0.26], 28);
    },
  };
  // Away over the Boat Float and up the Embankment: from ahead of her, from her side, from close behind.
  const c1_flight = {
    name: 'c1_flight',
    seconds: 9,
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
      const cut = t < 2.6 ? 0 : t < 5.2 ? 1 : 2;
      if (cut !== this.cut) S.followReset();
      this.cut = cut;
      if (cut === 0) S.follow(-6, 2.5, 0.6, 0, 32, 0.25);
      else if (cut === 1) S.follow(0.5, 6, 0.3, 0.5, 32, 0.25);
      else S.follow(2.6, 0.7, 0.5, 14, 60, 0.2);
    },
  };
  // File 2: the Wing called out, formed up over the Boat Float, and the run down the parade; then the parade.
  const c3_wing = {
    name: 'c3_wing',
    seconds: 34,
    pre(S) {
      S.open('m2');
      const m = S.g.mission;
      m.wingCalled = true; // the film's liberty: the Wing knows her voice already (the first call is from the hotel roof)
      const st = (this.st = { signalled: false, run: false, dropAt: -1, drops: 0, brokeAt: -1 });
      const route = [
        [-300, 420, 22],
        [-290, 470, 22],
        [lineE(452), 452, 18],
        [lineE(425), 425, 17.5],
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
        if (!st.run && S.leg >= route.length - 1 && g.pos.n < 440) st.run = true;
        if (!st.run) return pilot(mm, dt);
        // The run, as a good player flies it: the drop's mark kept on the column's line, let go when it is on the men
        // in front of the stand.
        const aheadN = g.pos.n - 25;
        const dh = 17.2 - g.pos.h;
        const mark = mm.dropPrediction();
        const ref = mark && !mark.onTarget ? mark.point : g.pos;
        const off = lineE(ref.n) - ref.e + (lineE(aheadN) - lineE(g.pos.n));
        S.look(Math.atan2(off, aheadN - g.pos.n), S.clamp(dh * 0.08, -0.35, 0.35), dt, 3);
        if (mark && mark.onTarget && mm.inZone() && g.payload > 0 && st.drops < 2) {
          const before = mm.stats.drops;
          S.drop = true;
          st.pressed = before;
        }
        if (st.pressed !== undefined && mm.stats.drops > st.pressed) {
          st.drops += mm.stats.drops - st.pressed;
          st.pressed = undefined;
          if (st.dropAt < 0) st.dropAt = t;
        }
        if (mm.brokenCount > 0 && st.brokeAt < 0) st.brokeAt = t;
        S.ctl = { forward: g.airSpeed < 12, flap: dh > 1.5 };
      };
      this.cut = -1;
      return { anchorN: r1(m.anchorN), allies: m.allies.length };
    },
    each(S, t, i) {
      const m = S.g.mission;
      const st = this.st;
      // Behind and above her while the Wing forms; close behind down the run; then down among the parade.
      const cut = st.dropAt >= 0 && S.now() > st.dropAt + 0.45 ? 2 : st.run ? 1 : 0;
      if (cut !== this.cut) S.followReset();
      this.cut = cut;
      if (cut === 0) S.follow(9, 0, 3.5, 10, 60, 0.2);
      else if (cut === 1) S.follow(7, 0, 2.6, 30, 58, 0.25);
      else {
        if (this.a === undefined) this.a = m.anchorN;
        const a = this.a;
        S.cam([lineE(a) + 1, a + 17, 5], [lineE(a), a - 2, 3.2], 38);
      }
      if (i % 30 === 0) return { t: r1(t), cut, at: [r1(m.gull.pos.e), r1(m.gull.pos.n), r1(m.gull.pos.h)], anchorN: r1(m.anchorN), st: { ...st }, broken: m.brokenCount, chaos: r1(m.chaosTimer) };
      return undefined;
    },
  };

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
    each(S) {
      const a = S.driver('jets').movers.filter((m) => m.active)[0];
      if (!a) return;
      const want = [a.pose.e, a.pose.n, a.pose.h - 4];
      this.at = this.at ? lin(this.at, want, 0.35) : want;
      S.cam([-60, 330, 2.5], this.at, 56);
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
    S.cam(lin([-262, 232, 7], [-258, 228, 7.4], t / 3), [k.e, k.n, k.h - 9], 17);
  });
  const c6_heli_low = heli('c6_heli_low', (S, t, k) => {
    S.cam(lin([-150, 72, 2.4], [-146, 76, 2.4], t / 3), [k.e, k.n, k.h - 10], 44);
  });
  const c7_sam = {
    name: 'c7_sam',
    seconds: 6,
    pre(S) {
      free(S);
      S.to(271.5);
      const sm = S.driver('sam');
      this.at = [-276, 828, 12];
      return [sm.runs.map((r) => r.state + ':' + (r.engaging || '')), sm.movers.map((m) => P(m.pose))];
    },
    each(S, t, i) {
      const sm = S.driver('sam');
      const fl = sm.movers.filter((m) => m.active !== false && m.pose.e > -600 && m.pose.h > 8)[0];
      const want = fl ? lin([-276, 828, 12], [fl.pose.e, fl.pose.n, fl.pose.h], 0.7) : [-276, 828, 12];
      this.at = lin(this.at, want, 0.2);
      S.cam([-215, 760, 10], this.at, 46);
      if (i % 15 === 0) return [r1(t), sm.runs.map((r) => r.state), fl ? P(fl.pose) : null];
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
      const r = S.until(() => S.leg >= 15, 400);
      return [r, S.at(), S.leg];
    },
    each(S, t, i) {
      S.follow(5.5, 1.3, 1.3, 60, 50, 0.2);
      if (i % 30 === 0) return [S.at(), S.leg];
      return undefined;
    },
  };

  return [a1_steamer, a2_banner, a3_tank_low, a3_tank_high, a4_parade, a5_cruiser, b1_scrumpy, c1_flight, c3_wing, c5_jets, c6_heli_far, c6_heli_low, c7_sam, c8_finale];
})();
