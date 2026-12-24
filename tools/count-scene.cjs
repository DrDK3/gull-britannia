// What the scene holds, counted in the page (page.evaluate(countScene)): used by tools/measure-load.cjs and the gate suite.
//
// `made` counts every geometry in the scene graph, drawn or not, whatever the renderer has had to do with it; `onCard`
// is the renderer's own, and `programs` is what it had made when the first picture was drawn (more follow under the title).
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
  const first = performance.getEntriesByName('gb:drawn')[0];
  return { made: seen.size, vertices, megabytes: Math.round(bytes / 1e5) / 10, onCard: info.memory.geometries, textures: info.memory.textures, programs: first ? first.detail : info.programs.length };
};

/**
 * How long each step of raising the town took ("gb:scene:<step>", ms), and `unit`: a fixed piece of the same kind of
 * work (numbers into arrays, square roots, lookups) timed in the same page, the least of five. The steps as multiples of it are
 * comparable between machines, roughly; the times are not.
 */
exports.sceneSteps = () => {
  const steps = {};
  let prev;
  for (const m of performance.getEntriesByType('mark').filter((x) => x.name.startsWith('gb:')).sort((a, b) => a.startTime - b.startTime)) {
    if (m.name.startsWith('gb:scene:') && prev !== undefined) steps[m.name.slice(9)] = m.startTime - prev;
    prev = m.startTime;
  }
  const work = () => {
    const out = [];
    const map = new Map();
    for (let i = 0; i < 400000; i++) {
      out.push(Math.hypot(i % 97, i % 89) * Math.sin(i));
      if (i % 8 === 0) map.set(i % 5003, i);
    }
    return new Float32Array(out)[map.get(7) ?? 0];
  };
  let unit = Infinity;
  for (let k = 0; k < 5; k++) {
    const t = performance.now();
    work();
    unit = Math.min(unit, performance.now() - t);
  }
  return { steps, unit };
};
