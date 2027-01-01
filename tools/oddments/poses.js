/* global g */
// Poses for agent oddments' frames, run in the page after the rooms' and the third review's:
//   cat tools/interiors/rooms.js tools/proof/third.js tools/oddments/poses.js > <scratch>/swap.js;  SWAP=<scratch>/swap.js
(() => {
  /** An eye at (u, i) of the Old Battery's plan, h above datum, looking at (u2, i2, h2). */
  const battery = (u, i) => {
    const o = [545.3, -696.8], q = [557.5, -687.3];
    const L = Math.hypot(q[0] - o[0], q[1] - o[1]);
    const ue = (q[0] - o[0]) / L, un = (q[1] - o[1]) / L;
    return [o[0] + ue * u - un * i, o[1] + un * u + ue * i];
  };
  window.O = {
    gun(u, i, h, u2, i2, h2) { window.CAM = [[...battery(u, i), h], [...battery(u2, i2), h2]]; return JSON.stringify(window.CAM); },
    /** The cruiser at one distance under one of her two models: 0 her near one, 1 her far one, 2 none (the sea behind her). */
    ship(which) {
      let lod;
      g.view.scene.traverse((o) => { if (o.isLOD && o.levels.length === 2 && o.levels[1].distance > 800 && o.levels[1].distance < 1000) lod = o; });
      if (!lod) return 'no cruiser';
      lod.autoUpdate = false;
      lod.levels.forEach((l, k) => { l.object.visible = k === which; });
      return lod.name + ' ' + which;
    },
    /** S-197's rooms from an eye of our own: a along her (bow +), c across, h over datum. */
    below(a, c, h, a2, c2, h2) { window.CAM = [[-222 - c, 1169.5 - a, h], [-222 - c2, 1169.5 - a2, h2]]; return ''; },
    /** The nearest wall's piece of a thing by name, for an eye: its box in e, n, h. */
    box(name) {
      const o = g.view.scene.getObjectByName(name);
      o.updateWorldMatrix(true, true);
      const b = o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox);
      return JSON.stringify(b);
    },
  };
})();
