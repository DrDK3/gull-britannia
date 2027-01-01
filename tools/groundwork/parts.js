/* global g */
// What the ground costs, by parts, for tools/proof/times.cjs (PARTS=tools/groundwork/parts.js; agent groundwork). The first
// four are things drawn, hidden in every pass (as tools/proof/parts.js); the rest are the terrain's own program with a block of
// it cut out, each a program of its own that three.js keeps, so that only the first drawing compiles it.
(() => {
  const v = g.view;
  const held = [];
  const all = (test) => {
    const out = [];
    v.scene.traverse((o) => { if (o.isMesh && test(window.__budget.groupKey(o), o)) out.push(o); });
    return out;
  };
  const hide = (test) => ({ off() { for (const o of all(test)) { held.push([o, o.layers.mask]); o.layers.mask = 0; } }, on() { for (const [o, m] of held.splice(0)) o.layers.mask = m; } });
  const grounds = new Set();
  v.scene.traverse((o) => { for (const m of [o.material].flat()) if (m && /uGroundBox/.test(String(m.onBeforeCompile)) && /uShelf/.test(String(m.onBeforeCompile))) grounds.add(m); });
  let want = '';
  const between = (s, a, b, put) => { const i = s.indexOf(a); const j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`no such block: ${a}`); return s.slice(0, i) + put + s.slice(j); };
  const CUTS = {
    // The shore's rock, mud, wrack, rills, stones and wet band.
    shore: (s) => between(s, /float rock = (?:steep|0\.0)/.exec(s)[0], '// Gull Britannia: the towns', `${/float shorePx = [^;]*;/.exec(s)?.[0] ?? ''}float rock = 0.0, mud = 0.0, wetBand = 0.0, fsWet = 0.0;\n`),
    // The towns' paving.
    paving: (s) => s.replace('if (uGroundBox.z > 0.0) {', 'if (false) {'),
    // The tussocks' bump.
    bump: (s) => { const i = s.indexOf('float tussockW'); const j = s.indexOf('if (gNear > 0.0) normal = gTilt', i); return i < 0 || j < 0 ? s : s.slice(0, i) + s.slice(j); },
    // This sitting's own: the tar's history, and where a lawn ends.
    tar: (s) => s.replace(/tarC \*= openTar\(gp[^;]*;/, 'lie = vec3(0.0);'),
    lawnedge: (s) => between(s, 'lawnT.rb = gTile', 'if (gm.r < 1.0)', '').replace('if (gm.r < 1.0) {', 'if (false) {'),
  };
  for (const m of grounds) {
    const was = m.onBeforeCompile;
    const key = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = function (shader, r) { was.call(this, shader, r); if (want) shader.fragmentShader = CUTS[want](shader.fragmentShader); };
    m.customProgramCacheKey = () => key() + want;
  }
  const cut = (name) => ({ off() { want = name; for (const m of grounds) m.needsUpdate = true; window.DRAW(); }, on() { want = ''; for (const m of grounds) m.needsUpdate = true; window.DRAW(); } });
  window.PARTS = {
    terrain: hide((k) => /terrain/.test(k)),
    roads: hide((k) => /\/roads/.test(k)),
    mud: hide((k) => /\/mud/.test(k)),
    tufts: hide((k) => /tufts/.test(k)),
    ...Object.fromEntries(Object.keys(CUTS).map((k) => [`t.${k}`, cut(k)])),
  };
  window.KEYS = () => ({ grounds: grounds.size });
})();
