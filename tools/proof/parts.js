/* global g */
// What a frame is made of, for tools/proof/times.cjs (PARTS=tools/proof/parts.js): each part is switched off in the page
// for a drawing or two and put back, and what the frame costs without it is what it cost. A part that is a thing drawn is
// left out of every pass; behind it something else is then drawn, so the figures do not add up to the frame.
(() => {
  const v = g.view;
  const r = v.renderer;
  const meshes = (test) => {
    const out = [];
    v.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && test(window.__budget.groupKey(o), o)) out.push(o); });
    return out;
  };
  const hide = (test) => {
    let held = [];
    return { off() { held = meshes(test).map((o) => [o, o.layers.mask]); for (const [o] of held) o.layers.mask = 0; }, on() { for (const [o, m] of held) o.layers.mask = m; } };
  };
  const clouds = () => {
    let u;
    v.scene.traverse((o) => { if (u) return; for (const m of [o.material].flat()) { const q = m && r.properties.get(m).uniforms?.uCloudShade; if (q) { u = q.value; return; } } });
    return u;
  };
  let cloud = 0;
  let mirror;
  window.PARTS = {
    shadowMapsDrawn: { off() { r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; }, on() { r.shadowMap.autoUpdate = true; } },
    mirrorDrawn: { off() { mirror = v.reflection.render; v.reflection.render = () => true; }, on() { delete v.reflection.render; if (v.reflection.render !== mirror) v.reflection.render = mirror; } },
    cloudShade: { off() { const u = clouds(); cloud = u.z; u.z = 0; }, on() { clouds().z = cloud; } },
    woods: hide((k) => /woodland|tree/i.test(k)),
    ground: hide((k, o) => /terrain|ground/i.test(k + o.name)),
    water: hide((k, o) => /water|river/i.test(k + o.name)),
    sky: hide((k, o) => /sky|cloud/i.test(k + o.name)),
    houses: hide((k, o) => /building|town|facade|wall|roof/i.test(k + o.name)),
    people: hide((k, o) => /people|street|folk|crowd/i.test(k + o.name)),
  };
  window.KEYS = () => { const q = {}; for (const o of meshes(() => true)) { const k = window.__budget.groupKey(o); q[k] = (q[k] || 0) + 1; } return q; };
})();
