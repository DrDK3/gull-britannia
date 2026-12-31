/* global g */
// Poses for the third review's own frames (agent proof3), run in the page after tools/interiors/rooms.js, whose `R` it
// leans on for the rooms:   cat tools/interiors/rooms.js tools/proof/third.js > <scratch>/swap.js;  SWAP=<scratch>/swap.js
// The gull is where a player's gull is and the picture is the chase camera's own, unless a pose names an eye.
(() => {
  // The chase camera's easing given its time with nothing drawn; `still`: the gull held in the air where she is meanwhile.
  const settle = (still) => {
    const r = g.view.renderer;
    const draw = r.render;
    const frame = Object.getPrototypeOf(g).renderFrame;
    const u = g.mission.gull;
    const at = still && { ...u.pos };
    g.setCamera('chase');
    r.render = () => {};
    try {
      for (let i = 0; i < 45; i++) {
        window.S.run(2);
        if (at) Object.assign(u.pos, at);
        frame.call(g, 1 / 30);
      }
    } finally {
      r.render = draw;
    }
  };
  const said = () => { const u = g.mission.gull; return [u.pos.e, u.pos.n, u.pos.h].map((x) => x.toFixed(1)).join() + ' ' + u.modeName(); };
  window.T = {
    /** In the air at (e, n, h), flying at (te, tn). */
    fly(e, n, h, te, tn, pitch) { window.S.at(e, n, h, te, tn, pitch); settle(true); return said(); },
    /** On her feet at (e, n), looking at (te, tn). */
    stand(e, n, te, tn) { window.S.stand(e, n, te, tn); settle(false); return said(); },
    /** On a perch of the file's by its id. */
    perch(id, yaw, pitch) { return window.R.perch(id, yaw, pitch); },
    /** Whatever moving bus is about within r m of (e, n), from a gull's height, `off` m to its side and `on` m ahead. */
    bus(e, n, r, off, on) {
      const M = g.mission.world.movers.driver('road').movers.filter((m) => m.kind === 'bus');
      let b;
      for (let i = 0; i < 60 * 300 && !b; i += 30) {
        window.S.run(30);
        b = M.find((m) => m.active && Math.hypot(m.pose.e - e, m.pose.n - n) < r && Math.hypot(m.vel.e, m.vel.n) > 1);
      }
      if (!b) return 'no bus: ' + M.map((m) => `${m.active} ${m.pose.e | 0},${m.pose.n | 0}`).join(' ');
      const p = b.pose;
      const s = Math.sin(p.heading);
      const c = Math.cos(p.heading);
      const x = p.e + s * on + c * off;
      const y = p.n + c * on - s * off;
      window.CAM = [[x, y, p.h + 1.7], [p.e, p.n, p.h + 1.5]];
      return `${b.id} ${p.e.toFixed(1)},${p.n.toFixed(1)}`;
    },
    /** The parked car nearest to (e, n), from d m off its front quarter with the glass towards the eye. */
    car(e, n, d, a = 0.75) {
      const L = g.mission.world.sceneryNear(e, n, 60).filter((s) => s.tag === 'car' && s.kind === 'box' && Math.max(s.hx, s.hy) > 0.7);
      const q = L.sort((x, y) => Math.hypot(x.e - e, x.n - n) - Math.hypot(y.e - e, y.n - n))[0];
      if (!q) return 'no car ' + JSON.stringify(g.mission.world.sceneryNear(e, n, 60).slice(0, 3));
      const yaw = (q.yaw ?? 0) + a;
      const x = q.e + Math.sin(yaw) * (d + 2.2);
      const y = q.n + Math.cos(yaw) * (d + 2.2);
      const h = g.mission.world.groundAt(x, y);
      window.CAM = [[x, y, h + 1.25], [q.e, q.n, h + 0.95]];
      return JSON.stringify(q);
    },
    /** File 7's lane: x, z of the cruiser's frame (her port side is -x), y over the water, looking aft along her. */
    lane(x, z, y) {
      const m = g.mission;
      const a = m.at(x, z, y);
      const b = m.at(x, z + 40, y);
      return this.fly(a.e, a.n, a.h, b.e, b.n, 0);
    },
    /** File 9's boat with her periscope up. */
    scope(back, up) {
      const m = g.mission;
      for (let i = 0; i < 40 && !(m.sub.v > 2.5 && m.props.find((p) => p.id === 'scope').data.down < 0.5); i++) window.S.run(60);
      window.S.run(600);
      const s = m.sub;
      return this.fly(s.e - Math.sin(s.yaw) * back, s.n - Math.cos(s.yaw) * back, up, s.e, s.n, -Math.atan2(up, back) * 0.7);
    },
  };
})();
