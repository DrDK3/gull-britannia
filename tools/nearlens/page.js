// (nearlens) Run in the page by see.cjs: a kept walk played again, step by step, and the gull counted.
(() => {
  const g = (window.g = window.__gull.game);
  const W = 320;
  const H = 180;
  const N = (window.N = {
    i: 0,
    off: 0,
    k: 0,
    open(tape, shots, every, from, to, count) {
      Object.assign(this, { tape, shots, every, from, to, count });
      g.flushBuilds?.();
      g.startOperation(tape.file, tape.weather);
      if (tape.wind) g.mission.world.setWind(tape.wind); // (one day's flight under another's sky)
      g.frozen = true;
      g.begin('keys');
      g.setCamera('chase');
      // The picture keeps its size however slowly it is drawn here.
      g.view.setDynamicScale(1);
      g.view.setDynamicScale = () => {};
      g.view.renderer.domElement.classList.add('held');
    },
    // The camera of a step, by the game's own code (a frame that is not drawn).
    camera() {
      const m = g.mission;
      const w = m.world;
      g.prev = { ...g.prev, e: m.gull.pos.e, n: m.gull.pos.n, h: m.gull.pos.h };
      const pose = g.pose(1);
      const env = g.cameraWorld ? g.cameraWorld(pose) : { groundAt: (e, n) => w.cellTop(e, n), solidAt: g.solidsNear([...w.solids, ...w.sceneryNear(pose.e, pose.n, 42)], pose) };
      g.view.updateCamera(pose, { ...env, time: 0, frameDt: 1 / 60, waterLevel: w.waterLevel, windFromDir: 0, windSpeed: 0 });
      g.view.camera.updateMatrixWorld(true);
      this.pose = pose;
    },
    // Her pixels in the scene and alone, from the camera as it stands.
    see() {
      const v = g.view;
      const r = v.renderer;
      const T = (this.T ||= this.kit());
      const cam = v.camera;
      const meshes = [];
      g.model.root.traverse((o) => o.isSkinnedMesh && meshes.push(o));
      const was = meshes.map((o) => o.material);
      for (const o of meshes) o.material = T.pink;
      const target = r.getRenderTarget();
      const auto = r.shadowMap.autoUpdate;
      const tone = r.toneMapping;
      r.shadowMap.autoUpdate = false;
      r.toneMapping = 0;
      const read = () => {
        r.setRenderTarget(T.rt);
        r.clear();
        r.render(v.scene, cam);
        r.readRenderTargetPixels(T.rt, 0, 0, W, H, T.px);
        let n = 0;
        for (let i = 0; i < T.px.length; i += 4) if (T.px[i] > 240 && T.px[i + 1] < 12 && T.px[i + 2] > 240) n++;
        return n;
      };
      v.thin?.(this.pose, new cam.position.constructor(this.pose.e, this.pose.h - g.mission.world.waterLevel, -this.pose.n));
      const seen = read();
      const mask = cam.layers.mask;
      for (const o of meshes) o.layers.enable(28);
      cam.layers.set(28);
      const bg = v.scene.background;
      v.scene.background = null;
      const alone = read();
      v.scene.background = bg;
      cam.layers.mask = mask;
      for (const [i, o] of meshes.entries()) {
        o.layers.disable(28);
        o.material = was[i];
      }
      r.shadowMap.autoUpdate = auto;
      r.toneMapping = tone;
      r.setRenderTarget(target);
      return [seen, alone];
    },
    // three.js is bundled: its classes are taken from what is already in the scene.
    kit() {
      const v = g.view;
      const rtOf = v.reflection.target.constructor;
      const rt = new rtOf(W, H, { depthBuffer: true });
      let std;
      g.model.root.traverse((o) => (std ||= o.isSkinnedMesh ? o.material : undefined));
      const proto = Object.getPrototypeOf(std).constructor;
      const pink = new proto();
      pink.color.setRGB(0, 0, 0);
      pink.emissive.setRGB(1, 0, 1);
      pink.fog = false;
      pink.toneMapped = false;
      pink.envMapIntensity = 0;
      pink.roughness = 1;
      pink.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor = vec4(1.0, 0.0, 1.0, 1.0);');
      };
      pink.customProgramCacheKey = () => 'nearlens-pink';
      return { rt, pink, px: new Uint8Array(W * H * 4) };
    },
    // On to the next frame wanted: a picture, or one counted.
    next() {
      const m = g.mission;
      const steps = this.tape.steps;
      const NO = { forward: false, back: false, left: false, right: false, flap: false, land: false, scout: false, dive: false };
      while (this.i < steps.length) {
        const [looks, calls, held, poop, on, at] = steps[this.i++];
        this.off = Math.max(this.off, Math.hypot(at[0] - m.gull.pos.e, at[1] - m.gull.pos.n, at[2] - m.gull.pos.h));
        for (let k = 0; k < looks.length; k += 2) m.gull.look(looks[k], looks[k + 1]);
        for (const [f, ...a] of calls) m[f](...a);
        const c = { ...NO };
        for (const k of held) c[k] = true;
        m.step(1 / 60, c, !!poop);
        m.takeEvents();
        if (!on) continue;
        this.camera();
        const t = m.elapsed;
        if (t < this.from || t > this.to) {
          if (t > this.to) break;
          continue;
        }
        const shot = this.shots.length && t >= this.shots[0] ? this.shots.shift() : undefined;
        const row = this.count && this.k++ % this.every === 0;
        if (shot === undefined && !row) continue;
        g.renderFrame(1e-6);
        const out = { t, off: this.off };
        if (shot !== undefined) out.shot = shot;
        if (row) {
          out.row = [Math.round(t * 100) / 100, ...this.see()];
          if (shot !== undefined) g.renderFrame(1e-6);
        }
        return out;
      }
      return { done: true, off: this.off, t: m.elapsed };
    },
  });
  void N;
})();
