/* global g */
// Run in the page by see.cjs (agent plumage), after the helpers it names: poses, and the gull measured as the picture has her.
(() => {
  const proto = Object.getPrototypeOf(g);
  // tools/proof/third.js gives the chase camera a second and a half, two steps of the town a frame: most of a pose's minute went on
  // that. Here she is held where she is and the camera alone is moved on, which is all that is wanted of it.
  window.T.fly = (e, n, h, te, tn, pitch) => {
    window.S.at(e, n, h, te, tn, pitch);
    const r = g.view.renderer, d = r.render, u = g.mission.gull, at = { ...u.pos };
    g.setCamera('chase');
    r.render = () => {};
    try {
      for (let i = 0; i < 24; i++) {
        if (i % 6 === 0) window.S.run(1);
        Object.assign(u.pos, at);
        proto.renderFrame.call(g, 1 / 15);
      }
    } finally {
      r.render = d;
    }
    return [u.pos.e, u.pos.n, u.pos.h].map((x) => x.toFixed(1)).join() + ' ' + u.modeName();
  };
  const draw = () => proto.renderFrame.call(g, 1e-6);
  window.L = {
    draw,
    /** File 6 at a second of its evening, with her where a player's gull is. */
    night(t, e, n, h, te, tn, pitch) {
      const m = g.mission;
      m.elapsed = t;
      if ('clock' in m && typeof m.clock === 'number') m.clock = t;
      return window.T.fly(e, n, h, te, tn, pitch);
    },
    /** Her own pixels: a flat colour, whatever stands before her before her (tools/nearlens/against.js). */
    measure() {
      const N = window.N;
      const r = g.view.renderer, gl = r.getContext(), c = r.domElement;
      const W = c.width, H = c.height;
      N.big = undefined;
      const mask = N.mask();
      draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const px = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const is = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[(y * W + x) * 4] > 240 && mask[(y * W + x) * 4 + 1] < 12 && mask[(y * W + x) * 4 + 2] > 240;
      const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const F = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
      const at = (x, y) => {
        const i = (y * W + x) * 4;
        const R = lin(px[i]), G = lin(px[i + 1]), B = lin(px[i + 2]);
        const X = F((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), Y = F(0.2126 * R + 0.7152 * G + 0.0722 * B), Z = F((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
        return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
      };
      const bird = [];
      let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (is(x, y)) {
        bird.push([x, y]);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      if (bird.length < 40) return { n: bird.length };
      const wide = Math.max(5, Math.round(Math.sqrt(bird.length) * 0.4));
      const near = new Uint8Array(W * H);
      const inner = (x, y) => is(x - 1, y) && is(x + 1, y) && is(x, y - 1) && is(x, y + 1);
      for (const [x, y] of bird) if (!inner(x, y)) for (let j = -wide; j <= wide; j++) for (let i = -wide; i <= wide; i++) {
        const d = Math.hypot(i, j), X = x + i, Y = y + j;
        if (d <= wide && X >= 0 && Y >= 0 && X < W && Y < H) near[Y * W + X] = Math.max(near[Y * W + X], d < 2 ? 2 : 1);
      }
      const mean = (a) => a.reduce((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]], [0, 0, 0]).map((v) => v / Math.max(1, a.length));
      const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      const ring = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (near[y * W + x] === 1 && !is(x, y)) ring.push(at(x, y));
      const own = bird.map(([x, y]) => at(x, y));
      const B = mean(own), R = mean(ring);
      let edge = 0, lost = 0;
      for (const [x, y] of bird) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!is(x + i, y + j) && x + 3 * i >= 0 && x + 3 * i < W && y + 3 * j >= 0 && y + 3 * j < H && !is(x + 3 * i, y + 3 * j)) {
        edge++;
        if (dE(at(x - i, y - j), at(x + 3 * i, y + 3 * j)) < 10) lost++;
      }
      // Dashes: pixels lighter than what lies two pixels off on both sides, along either axis, by more than 12 L*.
      let dash = 0, inside = 0, over = 0;
      for (const [x, y] of bird) {
        if (!is(x - 2, y) || !is(x + 2, y)) { if (!is(x, y - 2) || !is(x, y + 2)) continue; }
        inside++;
        const l = at(x, y)[0];
        const up = Math.max(is(x - 2, y) && is(x + 2, y) ? Math.min(l - at(x - 2, y)[0], l - at(x + 2, y)[0]) : 0, is(x, y - 2) && is(x, y + 2) ? Math.min(l - at(x, y - 2)[0], l - at(x, y + 2)[0]) : 0);
        if (up > 12) dash++;
        over += Math.max(0, up - 4);
      }
      const s = own.map((q) => q[0]).sort((a, b) => a - b);
      const f1 = (v) => +v.toFixed(1);
      return { n: bird.length, box: [x0, H - 1 - y1, x1 - x0 + 1, y1 - y0 + 1], L: f1(B[0]), behind: f1(R[0]), dL: f1(B[0] - R[0]), dE: f1(dE(B, R)), lost: Math.round((100 * lost) / Math.max(1, edge)), dash: f1((100 * dash) / Math.max(1, inside)), rough: f1((100 * over) / Math.max(1, inside) / 10), dark: f1(s[Math.floor(s.length * 0.05)]), light: f1(s[Math.floor(s.length * 0.95)]), mid: f1(s[Math.floor(s.length * 0.5)]) };
    },
  };
})();
