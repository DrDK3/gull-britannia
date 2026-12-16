(() => {
  // No picture to speak of: where the film's subjects are, and when (written to probe1_pre.json).
  const r1 = (x) => +x.toFixed(1);
  const pose = (m) => [r1(m.pose.e), r1(m.pose.n), r1(m.pose.h), +(m.pose.heading ?? 0).toFixed(2)];
  return {
    name: 'probe1',
    seconds: 1 / 30,
    pre(S) {
      const out = { t0: Date.now() };
      const fresh = () => {
        S.open('free', 'breeze');
        // The gull out of everybody's way: round and round over the town.
        S.route([[-420, 250, 80]], { radius: 30 });
        return S.g.mission.world;
      };
      // ---- A: twelve minutes of the town as it comes: trains, the tank, the steamer, helicopters, the battery.
      let w = fresh();
      const d = (n) => w.movers.driver(n);
      out.kinds = [...new Set(w.movers.all.map((m) => m.kind))];
      out.drivers = ['road', 'river', 'moorings', 'people', 'trains', 'garrison', 'jets', 'helicopters', 'sam', 'steamer'].map((n) => [n, !!d(n), d(n) ? d(n).movers.length : 0]);
      const A = (out.A = { trains: [], tank: [], heli: [], sam: [], steamer: [], river: [] });
      let leg = '';
      let samS = '';
      let heliS = '';
      for (let s = 0; s < 720; s++) {
        S.run(60);
        const tr = d('trains');
        if (tr && tr.leg !== leg) {
          leg = tr.leg;
          const first = tr.movers.find((m) => m.active);
          A.trains.push([s + 1, leg, tr.train, tr.formation.length, first ? pose(first) : null]);
        }
        const tk = d('garrison');
        if (tk && s % 10 === 9) A.tank.push([s + 1, pose(tk.tank), r1(tk.v), tk.held || '', tk.rounds]);
        const h = d('helicopters');
        const hs = h && h.flight ? String(h.flight.phase ?? h.flight.state ?? 'on') : '';
        if (h && hs !== heliS) {
          heliS = hs;
          A.heli.push([s + 1, hs, h.mover.active ? pose(h.mover) : null, h.flight ? Object.keys(h.flight).join(',') : '']);
        }
        const sm = d('sam');
        const ss = sm ? sm.runs.map((r) => r.state + (r.engaging ? ':' + r.engaging : '')).join('|') : '';
        if (ss !== samS) {
          samS = ss;
          A.sam.push([s + 1, ss]);
        }
        const st = d('steamer');
        if (st && s % 30 === 29) A.steamer.push([s + 1, ...st.movers.filter((m) => m.active !== false).slice(0, 1).map(pose)]);
        if (s === 60 || s === 300) A.river.push([s + 1, d('river').movers.filter((m) => m.active !== false).map((m) => [m.id, m.kind, ...pose(m)])]);
      }
      out.tA = Date.now() - out.t0;
      // ---- B: the jets, forced: where each is, every quarter second from the warning's end.
      w = fresh();
      S.run(120);
      const j = w.movers.driver('jets');
      j.nextAt = j.clock + 0.2;
      const B = (out.B = []);
      for (let q = 0; q < 26 * 4; q++) {
        S.run(15);
        const on = j.movers.filter((m) => m.active);
        if (on.length && q % 2 === 0) B.push([q / 4, on.map(pose)]);
      }
      // ---- C: a helicopter, forced: its visit by the second.
      w = fresh();
      S.run(120);
      const h = w.movers.driver('helicopters');
      h.nextAt = h.clock + 0.2;
      const C = (out.C = []);
      for (let s = 0; s < 150; s++) {
        S.run(60);
        if (h.mover.active && s % 3 === 0) C.push([s + 1, pose(h.mover), h.flight ? [h.flight.type ?? h.flight.kind ?? '', h.flight.station ?? '', h.flight.phase ?? ''].join('/') : '']);
      }
      // ---- D: the battery's practice, forced.
      w = fresh();
      S.run(120);
      const sm = w.movers.driver('sam');
      const D = (out.D = { keys: sm ? Object.keys(sm).join(',') : '', log: [] });
      if (sm) {
        sm.nextAt = sm.clock + 0.2;
        let last = '';
        for (let q = 0; q < 120 * 4; q++) {
          S.run(15);
          const ss = sm.runs.map((r) => r.state + (r.engaging ? ':' + r.engaging : '')).join('|');
          const on = sm.movers.filter((m) => m.active).map((m) => [m.id, ...pose(m)]);
          if (ss !== last || (on.length && q % 2 === 0)) D.log.push([q / 4, ss, on]);
          last = ss;
        }
        D.runs = sm.runs.map((r) => Object.keys(r).join(','))[0];
      }
      out.t = Date.now() - out.t0;
      return out;
    },
    each(S) {
      S.cam([-60, 250, 16], [-300, 380, 8], 42);
    },
  };
})();
