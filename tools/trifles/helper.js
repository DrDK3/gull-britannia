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
  /** Every program made so far with the texture units it takes, the fullest first (said on the page's console). */
  units() {
    const r = g.view.renderer, gl = r.getContext();
    const kinds = new Set([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_3D, gl.SAMPLER_2D_ARRAY]);
    const list = r.info.programs.map((p) => {
      let n = 0;
      for (let i = 0; i < gl.getProgramParameter(p.program, gl.ACTIVE_UNIFORMS); i++) {
        const u = gl.getActiveUniform(p.program, i);
        if (kinds.has(u.type)) n += u.size;
      }
      return [n, p.name || p.type];
    });
    list.sort((a, b) => b[0] - a[0]);
    console.warn(`units of ${gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)}: ${list.map(([n, k]) => `${k}=${n}`).join(' ')}`);
    return `${list.length} programs, most ${list[0][0]}`;
  },
};
