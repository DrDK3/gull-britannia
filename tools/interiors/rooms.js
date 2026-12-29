// Poses for the four rooms' pictures (agent interiors), run in the page by tools/cinema/frames.cjs (SWAP=): the gull is
// put on her feet where a player's gull stands, and the picture is the chase camera's own. Used by ./frames.json.
(() => {
  const g = window.g;
  const run = (n) => window.S.run(n);
  // The camera's easing, the gull's folding wings and the figures' poses are given a second and a half, drawing nothing.
  const settle = () => {
    const r = g.view.renderer;
    const draw = r.render;
    // (tools/budget/probe.js holds the frame clock of the game's own renderFrame: this is the one under it.)
    const frame = Object.getPrototypeOf(g).renderFrame;
    g.setCamera('chase');
    r.render = () => {};
    try {
      for (let i = 0; i < 45; i++) {
        run(2);
        frame.call(g, 1 / 30);
      }
    } finally {
      r.render = draw;
    }
  };
  const spawn = (e, n, h, yaw, pitch) => {
    const u = g.mission.gull;
    u.spawn({ e, n, h: h + 0.32 }, yaw, pitch);
    run(40);
    u.pitch = pitch;
    settle();
    return [u.pos.e, u.pos.n, u.pos.h, u.yaw, g.coach?.prompt()?.text].map((x) => (typeof x === 'number' ? +x.toFixed(2) : x)).join(' ');
  };
  window.R = {
    /** On a perch of the file's own, looking along `yaw`. */
    perch(id, yaw, pitch) {
      const p = g.mission.perches.find((x) => x.id === id);
      const u = g.mission.gull;
      u.spawn({ e: p.pos.e, n: p.pos.n, h: p.pos.h + 0.3 }, yaw, pitch);
      u.perch = p;
      run(40);
      settle();
      return id;
    },
    /** S-197: a along her (bow +), c across, h her floor (1.46); looking at (a2, c2). */
    m4: (a, c, h, a2, c2, pitch) => spawn(-222 - c, 1169.5 - a, h, Math.atan2(c - c2, a - a2), pitch),
    /** The Commandant's wing: a out through its front (south), c to its right (west), looking at (a2, c2). */
    m6: (a, c, a2, c2, pitch) => spawn(-745 - c, 1008 - a, 72.6, Math.atan2(c - c2, a - a2), pitch),
    /** The Old Battery: (u, i) of its plan, looking at (u2, i2). */
    m8(u, i, h, u2, i2, pitch) {
      const o = [545.3, -696.8], q = [557.5, -687.3];
      const L = Math.hypot(q[0] - o[0], q[1] - o[1]);
      const ue = (q[0] - o[0]) / L, un = (q[1] - o[1]) / L;
      const at = (x, y) => [o[0] + ue * x - un * y, o[1] + un * x + ue * y];
      const a = at(u, i), b = at(u2, i2);
      return spawn(a[0], a[1], h, Math.atan2(b[0] - a[0], b[1] - a[1]), pitch);
    },
    /** The floating bridge's deck: x along her, c across; looking at (x2, c2). */
    m5(x, c, up, x2, c2, pitch) {
      const w = g.mission.watch;
      const a = w.at(x, c, 0), b = w.at(x2, c2, 0);
      return spawn(a.e, a.n, a.h + up, Math.atan2(b.e - a.e, b.n - a.n), pitch);
    },
    until(t) {
      const n = Math.max(0, Math.round((t - g.mission.elapsed) * 60));
      for (let i = 0; i < n; i += 60) run(Math.min(60, n - i));
      return g.mission.elapsed;
    },
  };
})();
