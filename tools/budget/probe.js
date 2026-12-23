// The frame's cost, read in the page: draw calls, triangles and indices per pass (the main view, each shadow cascade,
// the water's reflection, anything else drawn into a target) and per group of the scene by name; programs, memory,
// and how many objects were submitted against how many drawn. Injected by tools/budget.cjs and the budget e2e suite;
// it reads the game through window.__gull and changes nothing in it while it is not measuring.
//
//   await window.__budget.frame()            the next frame drawn: { passes, groups, info, cull, cpu }
//   window.__budget.balanced() / .performance()   apply that preset's options (scenery and shadows come from ?quality)
//   window.__budget.hold()                   stop dynamic resolution and anything else that would change the picture
(() => {
  if (window.__budget) return;
  const game = () => window.__gull.game;
  const view = () => game().view;

  /** A readable name for where an object sits in the scene: its top container and the first named group below it. */
  const keyCache = new WeakMap();
  function groupKey(o) {
    let k = keyCache.get(o);
    if (k) return k;
    const chain = [];
    for (let p = o; p && !p.isScene; p = p.parent) chain.unshift(p);
    const v = view();
    const top = chain[0];
    let topName = top ? top.name || top.type : '?';
    if (top === v.game) topName = 'game';
    else if (top === v.camera) topName = 'camera';
    // The first named object below the top (or the object itself, if it is the top).
    let sub = '';
    for (let i = 1; i < chain.length; i++) {
      if (chain[i].name) {
        sub = chain[i].name;
        // A few containers hold many named parts: go one level further for them.
        const next = chain[i + 1];
        if (next && /^(traffic|woodland|street-furniture)$/.test(sub)) {
          if (next.name) sub += '/' + next.name;
          else if (next.isInstancedMesh) sub += `/inst${next.geometry.index ? next.geometry.index.count / 3 : next.geometry.attributes.position.count / 3}`;
          else sub += '/~' + next.type;
        }
        break;
      }
    }
    if (!sub && chain.length > 1) {
      const c = chain[1];
      sub = '~' + (c.isMesh ? (c.material?.name || c.geometry?.type || 'mesh') : c.type) + (chain.length > 2 ? '…' : '');
    }
    k = sub ? `${topName}/${sub}` : topName;
    keyCache.set(o, k);
    return k;
  }

  function shadowCameras() {
    const v = view();
    const sun = v.sun;
    const lights = sun.csm ? sun.csm.lights : sun.single ? [sun.single] : [];
    const m = new Map();
    lights.forEach((l, i) => m.set(l.shadow.camera, `shadow${sun.csm ? i : ''}`));
    return m;
  }

  function passOf(renderer, camera, shadowCams) {
    const s = shadowCams.get(camera);
    if (s) return s;
    const rt = renderer.getRenderTarget();
    const v = view();
    if (rt && rt === v.reflection?.target) return 'reflection';
    // The mirror's cleaned copy for the water (E-29): one triangle.
    if (rt && rt === v.reflection?.picture) return 'mirrorCopy';
    if (!rt) return 'main';
    if (camera === v.camera) return 'main'; // a post-processing pipeline's scene target
    return 'other:' + (rt.texture?.name || 'target');
  }

  /** Everything that would be drawn if nothing were culled: visible meshes, lines, points and sprites. */
  function submitted(scene, cam) {
    let n = 0;
    let casters = 0;
    const walk = (o) => {
      if (!o.visible) return;
      if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.layers.test(cam.layers)) {
        n++;
        if (o.castShadow) casters++;
      }
      for (const c of o.children) walk(c);
    };
    walk(scene);
    return { objects: n, casters };
  }

  /** Geometry and texture memory reachable from the scene (bytes), counted once each. */
  function memory(scene) {
    const geos = new Set();
    const texs = new Set();
    scene.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) for (const k in m) { const t = m[k]; if (t && t.isTexture) texs.add(t); }
      if (o.material?.uniforms) for (const k in o.material.uniforms) { const t = o.material.uniforms[k]?.value; if (t && t.isTexture) texs.add(t); }
    });
    let geoBytes = 0;
    for (const g of geos) {
      for (const k in g.attributes) geoBytes += g.attributes[k].array?.byteLength ?? 0;
      if (g.index) geoBytes += g.index.array.byteLength;
      for (const k in g.morphAttributes || {}) for (const a of g.morphAttributes[k]) geoBytes += a.array.byteLength;
    }
    let texBytes = 0;
    for (const t of texs) {
      const im = t.image;
      const w = im?.width ?? 0, h = im?.height ?? 0, d = im?.depth ?? 1;
      const bpp = t.type === 1016 /* HalfFloat */ ? 8 : t.type === 1015 /* Float */ ? 16 : 4;
      texBytes += w * h * d * bpp * (t.generateMipmaps ? 4 / 3 : 1);
    }
    return { geometries: geos.size, geometryMB: +(geoBytes / 1048576).toFixed(1), textures: texs.size, textureMB: +(texBytes / 1048576).toFixed(1) };
  }

  let pending = null;
  /** Hold the frame clock: clouds, rain and animation that run on the frame's dt stand still. */
  let still = false;

  function install() {
    const g = game();
    if (g.__budgetWrapped) return;
    g.__budgetWrapped = true;
    const origFrame = g.renderFrame;
    g.renderFrame = function (dt) {
      if (still) dt = 0;
      const job = pending;
      if (!job) return origFrame.call(this, dt);
      pending = null;
      const v = view();
      const r = v.renderer;
      const shadowCams = shadowCameras();
      const passes = {};
      const groups = {};
      const drawnSet = {};
      const unculled = {};
      let cur = null;
      let inRender = 0;
      let renderMs = 0;
      const origRBD = r.renderBufferDirect;
      const origUpdate = r.info.update;
      const origRender = r.render;
      const timings = {};
      const timed = [];
      const time = (obj, name, label) => {
        if (!obj || typeof obj[name] !== 'function') return;
        const f = obj[name];
        obj[name] = function (...a) {
          const t0 = performance.now();
          try { return f.apply(this, a); } finally { timings[label] = (timings[label] || 0) + performance.now() - t0; }
        };
        timed.push(() => (obj[name] = f));
      };
      time(v.dart, 'update', 'dart.update');
      time(v.sun, 'update', 'sun.update');
      time(v.water, 'update', 'water.update');
      time(v.water, 'updateField', 'water.updateField');
      time(g.missionView, 'sync', 'missionView.sync');
      time(v, 'updateWaterMarks', 'view.updateWaterMarks');
      r.render = function (scene, camera) {
        inRender++;
        const t0 = performance.now();
        try { return origRender.call(this, scene, camera); } finally { inRender--; if (!inRender) renderMs += performance.now() - t0; }
      };
      r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
        const pass = passOf(r, camera, shadowCams);
        cur = { pass, key: groupKey(object) };
        if (!object.frustumCulled) ((unculled[cur.key] ||= {})[pass] ||= new Set()).add(object);
        (drawnSet[pass] ||= new Set()).add(object);
        try { return origRBD.call(this, camera, scene, geometry, material, object, group); } finally { cur = null; }
      };
      r.info.update = function (count, mode, instances) {
        if (cur) {
          const tris = mode === 4 ? (count / 3) * instances : mode === 5 || mode === 6 ? Math.max(0, count - 2) * instances : 0;
          const P = (passes[cur.pass] ||= { calls: 0, tris: 0, indices: 0, objects: 0 });
          P.calls++; P.tris += tris; P.indices += count * instances;
          const G = (groups[cur.key] ||= {});
          const q = (G[cur.pass] ||= { calls: 0, tris: 0 });
          q.calls++; q.tris += tris;
        }
        return origUpdate.call(this, count, mode, instances);
      };
      const t0 = performance.now();
      let out;
      try { out = origFrame.call(this, dt); } finally {
        r.renderBufferDirect = origRBD;
        r.info.update = origUpdate;
        r.render = origRender;
        for (const u of timed) u();
      }
      const frameMs = performance.now() - t0;
      for (const p in passes) passes[p].objects = drawnSet[p].size;
      for (const k in unculled) for (const p in unculled[k]) if (groups[k]?.[p]) groups[k][p].unculled = unculled[k][p].size;
      const sub = submitted(v.scene, v.camera);
      job.resolve({
        passes,
        groups,
        info: { programs: r.info.programs?.length ?? 0, memory: { ...r.info.memory }, ...memory(v.scene) },
        cull: { submitted: sub.objects, casters: sub.casters, drawnMain: passes.main?.objects ?? 0 },
        cpu: { frameMs: +frameMs.toFixed(2), jsOutsideRenderMs: +(frameMs - renderMs).toFixed(2), renderCallMs: +renderMs.toFixed(2), parts: Object.fromEntries(Object.entries(timings).map(([k, x]) => [k, +x.toFixed(2)])) },
      });
      return out;
    };
  }

  window.__budget = {
    groupKey,
    /** The next frame's cost (the loop must be running: a frozen game still draws). */
    frame() {
      install();
      return new Promise((resolve) => (pending = { resolve }));
    },
    /** Keep the picture steady between runs: no dynamic resolution, full scale. */
    hold() {
      const g = game();
      g.afterDraw = () => undefined;
      view().setDynamicScale(1);
      still = true;
      install();
      return true;
    },
    apply(preset) {
      const v = view();
      const base = { performance: { resolutionScale: 0.75, maxPixelRatio: 1, scenery: 'low', shadows: 'standard', water: 'low', reflections: 'off', ambientOcclusion: false }, balanced: { resolutionScale: 1, maxPixelRatio: 1.5, scenery: 'high', shadows: 'standard', water: 'high', reflections: 'low', ambientOcclusion: false } }[preset];
      v.applyGraphics({ ...v.graphics, ...base, preset });
      return v.graphics.preset;
    },
    balanced() { return this.apply('balanced'); },
    performance() { return this.apply('performance'); },
  };
})();
