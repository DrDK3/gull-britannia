/* global g */
// The page's side of tools/trifles/frames.json (agent trifles): SWAP=tools/trifles/helper.js node tools/cinema/frames.cjs …
// Smoke is laid by the views as frames go by, so a picture of a plume wants the views run with the play and nothing drawn.
window.T = {
  /** Play `s` seconds with every view brought up to date ten times a second, and nothing drawn. */
  play(s, every = 6) {
    const v = g.view;
    const draw = v.render;
    v.render = () => {};
    try {
      for (let i = 0; i < Math.round((s * 60) / every); i++) {
        window.S.run(every);
        g.renderFrame(every / 60);
      }
    } finally {
      v.render = draw;
    }
  },
  look(eye, at) {
    window.CAM = [eye, at];
    g.view.freeCamera(eye, at);
  },
  /** Look at a thing from `d` m off, `up` m over it, from the bearing `deg` of it (compass). */
  from(p, d, up, deg, lift = 2) {
    const a = (deg * Math.PI) / 180;
    this.look([p.e + Math.sin(a) * d, p.n + Math.cos(a) * d, p.h + up], [p.e, p.n, p.h + lift]);
  },
  /** The first mover about that `test` accepts, as it is posed. */
  mover(name, test) {
    const d = g.mission.world.movers.driver(name);
    return d && d.movers.find((m) => m.active && test(m));
  },
};
