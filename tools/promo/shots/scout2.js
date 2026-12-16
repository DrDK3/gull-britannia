(() => {
  // Stills to compose the film's shots by (W=960 H=540): what moves, found where it is at the time; Scrumpy on her nest
  // and in the air; File 2's parade and the Wing.
  const r1 = (x) => +x.toFixed(1);
  const fwd = (h) => [Math.sin(h), Math.cos(h)];
  const right = (h) => [Math.cos(h), -Math.sin(h)];
  /** A point `f` metres ahead of a pose, `r` to its right, `u` above it. */
  const rel = (p, f, r, u) => {
    const a = fwd(p.heading ?? p.yaw ?? 0);
    const b = right(p.heading ?? p.yaw ?? 0);
    return [p.e + a[0] * f + b[0] * r, p.n + a[1] * f + b[1] * r, p.h + u];
  };
  const P = (p) => [r1(p.e), r1(p.n), r1(p.h), +(p.heading ?? p.yaw ?? 0).toFixed(2)];
  const to = (S, t) => {
    const m = S.g.mission;
    let n = 0;
    while (m.elapsed < t && n < 60 * 900) {
      S.g.step(1 / 60);
      n++;
    }
    return r1(m.elapsed);
  };
  const D = (S, n) => S.g.mission.world.movers.driver(n);
  const park = (S) => S.route([[-100, 250, 115]], { radius: 30 });
  const lead = (S) => {
    const on = D(S, 'trains').movers.filter((m) => m.active && /dmu|loco|coach/.test(m.kind));
    on.sort((a, b) => a.pose.n - b.pose.n);
    return on[0];
  };

  const JETS = [
    (S) => {
      const j = D(S, 'jets');
      S.run(120);
      j.nextAt = j.clock + 0.2;
      S.run(60 * 18.5);
      const a = j.movers.filter((m) => m.active).map((m) => m.pose);
      S.cam([-60, 330, 2.5], [a[0].e, a[0].n, a[0].h], 50);
      return ['jets +18.5', a.map(P)];
    },
    ...[1.5, 1, 0.6, 0.6].map((dt) => (S) => {
      S.run(60 * dt);
      const a = D(S, 'jets').movers.filter((m) => m.active).map((m) => m.pose);
      if (a[0]) S.cam([-60, 330, 2.5], [a[0].e, a[0].n, a[0].h], 50);
      return ['jets +' + dt, a.map(P)];
    }),
  ];

  const FREE = [
    (S) => {
      const t = to(S, 42);
      const k = D(S, 'garrison').tank.pose;
      const c = rel(k, 18, 4.5, 0);
      S.cam([c[0], c[1], S.foot(c[0], c[1]) + 1.0], [k.e, k.n, k.h + 1.6], 38);
      return ['tank ahead low', t, P(k), S.at()];
    },
    (S) => {
      const t = to(S, 44);
      const k = D(S, 'garrison').tank.pose;
      const f = S.foot(-286.4, 411);
      S.cam([-283, 432, f + 1.7], [-286.4, 409, f + 1.1], 42);
      return ['barrier from the north, tank coming', t, P(k)];
    },
    (S) => {
      const k = D(S, 'garrison').tank.pose;
      const f = S.foot(-286.4, 411);
      S.cam([-279, 402, f + 1.6], [-286.4, 411, f + 1.2], 40);
      return ['barrier as scout1', P(k)];
    },
    (S) => {
      const t = to(S, 47);
      const k = D(S, 'garrison').tank.pose;
      S.cam([-236, 468, 20], [k.e, k.n, k.h + 1.5], 34);
      return ['tank from the river side, high', t, P(k)];
    },
    (S) => {
      const t = to(S, 104);
      const k = lead(S).pose;
      const c = rel(k, 60, 28, 0);
      S.cam([c[0], c[1], 2.6], [k.e, k.n, k.h + 2], 40);
      return ['train from the river ahead', t, P(k)];
    },
    (S) => {
      const t = to(S, 116);
      const k = lead(S).pose;
      const c = rel(k, 45, 40, 0);
      S.cam([c[0], c[1], 2.6], [k.e, k.n, k.h + 2], 34);
      return ['train nearer', t, P(k)];
    },
    (S) => {
      const t = to(S, 126);
      const k = lead(S).pose;
      S.cam([-40, 150, 3], [k.e, k.n, k.h + 2], 36);
      return ['train into Kingswear from the river', t, P(k)];
    },
    (S) => {
      const t = to(S, 160);
      const k = D(S, 'helicopters').mover.pose;
      S.cam([-262, 232, 7], [k.e, k.n, k.h - 6], 17);
      return ['helicopter from the Embankment', t, P(k), D(S, 'helicopters').flight.type];
    },
    (S) => {
      const k = D(S, 'helicopters').mover.pose;
      S.cam([-150, 72, 2.5], [k.e, k.n, k.h - 8], 42);
      return ['helicopter from the river, low', P(k)];
    },
    (S) => {
      const k = D(S, 'helicopters').mover.pose;
      S.cam([15, 175, 44], [k.e, k.n, k.h - 3], 36);
      return ['helicopter from over Kingswear', P(k)];
    },
    (S) => {
      const t = to(S, 205);
      const k = D(S, 'steamer').movers[0].pose;
      S.cam([30, 1085, 3], [k.e, k.n, 5], 30);
      return ['steamer from the east bank', t, P(k)];
    },
    (S) => {
      const t = to(S, 232);
      const k = D(S, 'steamer').movers[0].pose;
      S.cam([10, 1035, 5], [k.e, k.n, 6], 22);
      return ['steamer under the College', t, P(k)];
    },
    (S) => {
      const k = D(S, 'steamer').movers[0].pose;
      const c = rel(k, 55, -22, 0);
      S.cam([c[0], c[1], 2.2], [k.e, k.n, 5], 38);
      return ['steamer bow on', P(k), [r1(c[0]), r1(c[1])]];
    },
    (S) => {
      const t = to(S, 274.3);
      const sm = D(S, 'sam');
      S.cam([-215, 760, 10], [-276, 828, 12], 46);
      return ['battery at the off', t, sm.runs.map((r) => r.state), sm.movers.map((m) => [m.id, ...P(m.pose)])];
    },
    ...[0.5, 0.6, 0.8, 1.2].map((dt) => (S) => {
      S.run(60 * dt);
      const sm = D(S, 'sam');
      const fl = sm.movers.filter((m) => m.pose.h > 8 && m.pose.e > -600)[0];
      if (fl) S.cam([-150, 720, 14], [fl.pose.e, fl.pose.n, fl.pose.h], 40);
      return ['round away +' + dt, sm.runs.map((r) => r.state), fl ? P(fl.pose) : null];
    }),
  ];

  const M1 = [
    (S) => {
      const a = S.at();
      const c = rel({ ...a, heading: a.yaw }, 2.2, 1.0, 0.45);
      S.cam(c, [a.e, a.n, a.h + 0.28], 28);
      return ['nest, front right', a, S.g.mission.elapsed];
    },
    (S) => {
      const a = S.at();
      S.cam(rel({ ...a, heading: a.yaw }, 2.2, -1.0, 0.45), [a.e, a.n, a.h + 0.28], 28);
      return 'nest, front left';
    },
    (S) => {
      const a = S.at();
      S.cam(rel({ ...a, heading: a.yaw }, 0.3, -4.2, 0.35), [a.e, a.n, a.h + 0.28], 16);
      return 'nest, profile, long lens';
    },
    (S) => {
      const a = S.at();
      S.cam(rel({ ...a, heading: a.yaw }, -1.9, 0.55, 0.8), rel({ ...a, heading: a.yaw }, 30, 0, -3), 52);
      return 'nest, over her shoulder';
    },
    (S) => {
      const a = S.at();
      S.cam(rel({ ...a, heading: a.yaw }, 9, 5, 3), [a.e, a.n, a.h + 0.3], 30);
      return 'nest, wider';
    },
    (S) => {
      S.g.mission.press('call');
      S.run(24);
      const a = S.at();
      S.cam(rel({ ...a, heading: a.yaw }, 2.2, 1.0, 0.45), [a.e, a.n, a.h + 0.28], 28);
      return 'the call, 0.4 s in';
    },
    (S) => {
      S.route([[-272, 345, 15], [-252, 430, 17], [-215, 560, 18], [-160, 700, 20]]);
      S.run(150);
      S.followReset();
      return ['away 2.5 s, behind', S.follow(5, 1, 1.6, 10, 55, 1), S.at()];
    },
    (S) => {
      S.run(120);
      S.followReset();
      return ['4.5 s, from her side', S.follow(0.5, 6, 0.3, 0.5, 32, 1), S.at()];
    },
    (S) => {
      S.run(30);
      S.followReset();
      return ['from ahead', S.follow(-6, 2.5, 0.6, 0, 32, 1)];
    },
    (S) => {
      S.run(30);
      S.followReset();
      return ['from above', S.follow(3, 0, 9, 6, 50, 1)];
    },
    (S) => {
      S.run(30);
      S.followReset();
      return ['close behind, low', S.follow(2.6, 0.7, 0.5, 14, 60, 1), S.at()];
    },
  ];

  const lineE = (n) => -288.7 + Math.max(0, n - 261) * 0.04365;
  const M2 = [
    (S) => {
      const m = S.g.mission;
      S.cam([lineE(365) + 3.5, 366, 5.5], [lineE(m.anchorN), m.anchorN, 3.6], 34);
      return ['the column from the north', { anchorN: r1(m.anchorN), dir: m.dir, marchers: m.marchers.length, allies: m.allies.map((a) => a.state), gull: S.at() }];
    },
    (S) => {
      const m = S.g.mission;
      S.cam([-268, 318, 5.2], [lineE(m.anchorN), m.anchorN, 3.8], 40);
      return 'the column from the river side';
    },
    (S) => {
      const m = S.g.mission;
      m.wingCalled = true;
      S.route([[-300, 420, 22], [-290, 470, 22], [lineE(450), 452, 18], [lineE(400), 400, 17.5], [lineE(330), 330, 17], [lineE(250), 250, 17], [lineE(180), 180, 20]], { radius: 16 });
      S.run(90);
      m.press('signal');
      S.run(60 * 5);
      S.followReset();
      return ['the Wing called, 5 s on', S.follow(9, 0, 3.5, 10, 60, 1), m.allies.map((a) => [a.state, r1(a.pos.e), r1(a.pos.n), r1(a.pos.h)]), S.at(), S.leg];
    },
    (S) => {
      const m = S.g.mission;
      const r = S.until(() => S.gull().pos.n < 415 && S.leg >= 3, 40);
      S.followReset();
      return ['at the head of the run', r, S.follow(8, 0, 3, 30, 58, 1), S.at(), r1(m.anchorN), m.dir];
    },
    (S) => {
      const m = S.g.mission;
      // The run: let go when the mark is on the column, in front of the stand.
      let n = 0;
      const before = m.stats.drops;
      while (n < 60 * 25 && m.stats.drops === before) {
        const pr = m.dropPrediction();
        if (pr && pr.onTarget && m.inZone()) S.drop = true;
        S.g.step(1 / 60);
        n++;
      }
      const dropped = m.stats.drops - before;
      S.followReset();
      return ['the drop', { after: r1(n / 60), dropped, inZone: m.inZone(), anchorN: r1(m.anchorN) }, S.follow(4, 0, 6, 12, 60, 1), S.at()];
    },
    (S) => {
      const m = S.g.mission;
      S.run(40);
      S.cam([-275, m.anchorN + 6, 4.4], [lineE(m.anchorN), m.anchorN - 2, 3.6], 40);
      return ['0.7 s after, from the river side', { broken: m.brokenCount, chaos: r1(m.chaosTimer), hits: m.hitTimes.length, poops: m.poops.length }];
    },
    (S) => {
      const m = S.g.mission;
      S.run(60);
      S.cam([-275, m.anchorN + 6, 4.4], [lineE(m.anchorN), m.anchorN - 2, 3.6], 40);
      return ['1.7 s after', { broken: m.brokenCount, chaos: r1(m.chaosTimer), hits: m.hitTimes.length }];
    },
    (S) => {
      const m = S.g.mission;
      S.run(90);
      S.cam([lineE(m.anchorN) + 2, m.anchorN + 24, 6.5], [lineE(m.anchorN), m.anchorN, 3.4], 36);
      return ['3.2 s after, down the road', { broken: m.brokenCount, chaos: r1(m.chaosTimer) }];
    },
    (S) => {
      const m = S.g.mission;
      S.run(120);
      S.cam([-262, m.anchorN - 10, 12], [lineE(m.anchorN), m.anchorN, 3.4], 34);
      return ['5.2 s after, from over the water', { broken: m.brokenCount, chaos: r1(m.chaosTimer) }];
    },
  ];

  const shot = (name, V, open) => ({
    name,
    seconds: V.length / 30,
    pre(S) {
      const r = open(S);
      S.sun(24, 110, 0);
      return r;
    },
    each(S, t, i) {
      try {
        return V[i](S);
      } catch (e) {
        return 'FAILED ' + e.message;
      }
    },
  });
  return [
    shot('jets', JETS, (S) => {
      S.open('free', 'breeze');
      park(S);
      return 'free';
    }),
    shot('free', FREE, (S) => {
      S.open('free', 'breeze');
      park(S);
      return 'free';
    }),
    shot('m1', M1, (S) => S.open('m1')),
    shot('m2', M2, (S) => S.open('m2')),
  ];
})();
