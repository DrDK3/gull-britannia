// (nearlens) Run in the page by against.cjs, after page.js: the gull against what is behind her, as the picture has them.
(() => {
  const g = window.__gull.game;
  const N = window.N;
  const lin = new Float64Array(256).map((_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
  const F = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const lab = (px, i) => {
    const r = lin[px[i]], gg = lin[px[i + 1]], b = lin[px[i + 2]];
    const x = F((0.4124 * r + 0.3576 * gg + 0.1805 * b) / 0.9505), y = F(0.2126 * r + 0.7152 * gg + 0.0722 * b), z = F((0.0193 * r + 0.1192 * gg + 0.9505 * b) / 1.089);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const mean = (L) => L.reduce((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]], [0, 0, 0]).map((v) => v / Math.max(1, L.length));
  const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const hex = (h) => [16, 8, 0].map((s) => lin[(h >> s) & 255]);
  const v3 = (c) => `vec3( ${c.map((x) => x.toFixed(4)).join(', ')} )`;
  /** Her pixels in the picture's own size: the scene with her one flat colour, whatever stands before her before her. */
  N.mask = function () {
    const v = g.view, r = v.renderer, T = (this.T ||= this.kit()), cam = v.camera;
    const c = r.domElement;
    if (!this.big) this.big = new T.rt.constructor(c.width, c.height, { depthBuffer: true });
    const meshes = [];
    (this.of?.() ?? g.model.root).traverse((o) => o.isSkinnedMesh && meshes.push(o)); // (flock) or of another gull's mesh
    const was = meshes.map((o) => o.material);
    for (const o of meshes) o.material = T.pink;
    const [target, auto, tone] = [r.getRenderTarget(), r.shadowMap.autoUpdate, r.toneMapping];
    r.shadowMap.autoUpdate = false;
    r.toneMapping = 0;
    const px = (this.maskPx ||= new Uint8Array(c.width * c.height * 4));
    r.setRenderTarget(this.big);
    r.clear();
    r.render(v.scene, cam);
    r.readRenderTargetPixels(this.big, 0, 0, c.width, c.height, px);
    r.setRenderTarget(target);
    r.shadowMap.autoUpdate = auto;
    r.toneMapping = tone;
    for (const [i, o] of meshes.entries()) o.material = was[i];
    return px;
  };
  /** Her skin another way: words of the shader changed, on the hero's own material. */
  N.looks = {};
  N.wear = function (spec) {
    let mesh;
    g.model.root.traverse((o) => o.isSkinnedMesh && !mesh && (mesh = o));
    const own = (this.own ||= mesh.material);
    if (!spec || !Object.keys(spec).length) {
      mesh.material = own;
      return;
    }
    const key = JSON.stringify(spec);
    let m = this.looks[key];
    if (!m) {
      m = own.clone();
      m.onBeforeCompile = (s, r) => {
        own.onBeforeCompile(s, r);
        let f = s.fragmentShader;
        const old = /#define MANTLE (vec3\([^)]*\))/.exec(f)[1];
        const grey = spec.grey ? v3(hex(spec.grey)) : old;
        f = f.replace(`#define MANTLE ${old}`, `#define MANTLE ${grey}\n#define WASGREY ${old}`);
        // The wings' grey is the vertices': the same change on it.
        f = f.replace('diffuseColor.rgb = plumage(', 'diffuseColor.rgb = mix( diffuseColor.rgb, MANTLE, 1.0 - smoothstep( 0.02, 0.09, distance( diffuseColor.rgb, WASGREY ) ) );\n\tdiffuseColor.rgb = plumage(');
        for (const [a, b] of spec.swap ?? []) {
          if (!f.includes(a)) throw new Error(`not in the shader: ${a}`);
          f = f.replace(a, b);
        }
        s.fragmentShader = f;
      };
      m.customProgramCacheKey = () => `against-${key}`;
      this.looks[key] = m;
    }
    mesh.material = m;
  };
  /** The picture as it is drawn (after everything), measured. */
  N.against = function (mask) {
    const r = g.view.renderer, gl = r.getContext(), c = r.domElement;
    const W = c.width, H = c.height;
    g.renderFrame(1e-6);
    r.setRenderTarget(null);
    const px = (this.px ||= new Uint8Array(W * H * 4));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const is = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[(y * W + x) * 4] > 240 && mask[(y * W + x) * 4 + 1] < 12 && mask[(y * W + x) * 4 + 2] > 240;
    const bird = [];
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (is(x, y)) {
      bird.push([x, y]);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (bird.length < 40) return undefined;
    // The ring round her: from two pixels off (what is anti-aliased is neither) to a third of her size.
    const wide = Math.max(5, Math.round(Math.sqrt(bird.length) * 0.4));
    const near = new Uint8Array(W * H);
    for (const [x, y] of bird) if (!is(x - 1, y) || !is(x + 1, y) || !is(x, y - 1) || !is(x, y + 1))
      for (let j = -wide; j <= wide; j++) for (let i = -wide; i <= wide; i++) {
        const d = Math.hypot(i, j);
        if (d <= wide && x + i >= 0 && y + j >= 0 && x + i < W && y + j < H) near[(y + j) * W + x + i] = Math.max(near[(y + j) * W + x + i], d < 2 ? 2 : 1);
      }
    const at = (x, y) => lab(px, (y * W + x) * 4);
    const ring = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (near[y * W + x] === 1 && !is(x, y)) ring.push(at(x, y));
    const B = mean(bird.map(([x, y]) => at(x, y)));
    const R = mean(ring);
    // Her outline, a pixel in and three out: the share of it that is no more than 10 apart (a step an eye passes over).
    let edge = 0, lost = 0;
    for (const [x, y] of bird) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!is(x + i, y + j) && x + 3 * i >= 0 && x + 3 * i < W && y + 3 * j >= 0 && y + 3 * j < H && !is(x + 3 * i, y + 3 * j)) {
      edge++;
      if (dE(at(x - i, y - j), at(x + 3 * i, y + 3 * j)) < 10) lost++;
    }
    return { n: bird.length, L: +(B[0] - R[0]).toFixed(1), E: +dE(B, R).toFixed(1), lost: +(lost / Math.max(1, edge)).toFixed(3), bird: +B[0].toFixed(1), ring: +R[0].toFixed(1) };
  };
  /** The next frame wanted, in every look. */
  N.nextAgainst = function (looks, last) {
    if (last) return this.next();
    const r = this.next();
    if (r.done) return r;
    const mask = this.mask();
    r.looks = {};
    for (const [k, s] of Object.entries(looks)) {
      this.wear(s);
      r.looks[k] = this.against(mask);
    }
    this.wear(undefined);
    return r;
  };
})();
