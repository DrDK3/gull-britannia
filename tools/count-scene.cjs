// What the scene holds, counted in the page (page.evaluate(countScene)): used by tools/measure-load.cjs and the gate suite.
//
// `made` counts every geometry in the scene graph, drawn or not, whatever the renderer has had to do with it; `onCard`
// and `programs` are the renderer's own.
exports.countScene = () => {
  const view = window.__gull.game.view;
  const seen = new Set();
  let vertices = 0;
  let bytes = 0;
  view.scene.traverse((o) => {
    const g = o.geometry;
    if (!g || seen.has(g)) return;
    seen.add(g);
    vertices += g.attributes.position ? g.attributes.position.count : 0;
    for (const a of [...Object.values(g.attributes), g.index]) if (a) bytes += a.array ? a.array.byteLength : (a.data && a.data.array.byteLength) || 0;
  });
  const info = view.renderer.info;
  return { made: seen.size, vertices, megabytes: Math.round(bytes / 1e5) / 10, onCard: info.memory.geometries, textures: info.memory.textures, programs: info.programs.length };
};
