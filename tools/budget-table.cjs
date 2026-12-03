// Markdown tables from tools/budget.cjs results: per view and pass, and per group of the scene.
//
//   node tools/budget-table.cjs <result.json> [compare-to.json]
//
// With a second file, each figure is shown as "before → after" (the first file is "before").
const fs = require('fs');

const [fa, fb] = process.argv.slice(2);
if (!fa) {
  console.error('usage: node tools/budget-table.cjs <result.json> [after.json]');
  process.exit(2);
}
const A = JSON.parse(fs.readFileSync(fa, 'utf8'));
const B = fb ? JSON.parse(fs.readFileSync(fb, 'utf8')) : undefined;
const k = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' k' : String(Math.round(n)));
const pair = (a, b, f = String) => (B ? `${a === undefined ? '–' : f(a)} → ${b === undefined ? '–' : f(b)}` : f(a));

const PASSES = ['main', 'shadow', 'shadow0', 'shadow1', 'shadow2', 'reflection'];
const passesOf = (r) => Object.keys(r.passes).sort((x, y) => (PASSES.indexOf(x) + 99 * (PASSES.indexOf(x) < 0)) - (PASSES.indexOf(y) + 99 * (PASSES.indexOf(y) < 0)));
const total = (r, what) => Object.values(r.passes).reduce((s, p) => s + p[what], 0);

console.log(`### ${A.preset}${B ? ` (${fa} → ${fb})` : ''}\n`);
const views = Object.keys(A.views).filter((v) => !B || B.views[v]);
const allPasses = [...new Set(views.flatMap((v) => passesOf(A.views[v]).concat(B ? passesOf(B.views[v]) : [])))].sort((x, y) => PASSES.indexOf(x) - PASSES.indexOf(y));
console.log(`| view | calls | triangles | ${allPasses.map((p) => `${p} calls / tris`).join(' | ')} | programs | submitted / drawn in view |`);
console.log(`|---|---|---|${allPasses.map(() => '---').join('|')}|---|---|`);
for (const v of views) {
  const a = A.views[v];
  const b = B?.views[v];
  const cells = allPasses.map((p) => {
    const x = a.passes[p];
    const y = b?.passes[p];
    return B ? `${x ? `${x.calls} / ${k(x.tris)}` : '–'} → ${y ? `${y.calls} / ${k(y.tris)}` : '–'}` : x ? `${x.calls} / ${k(x.tris)}` : '–';
  });
  console.log(`| ${v} | ${pair(total(a, 'calls'), b && total(b, 'calls'))} | ${pair(total(a, 'tris'), b && total(b, 'tris'), k)} | ${cells.join(' | ')} | ${pair(a.info.programs, b?.info.programs)} | ${pair(`${a.cull.submitted} / ${a.cull.drawnMain}`, b && `${b.cull.submitted} / ${b.cull.drawnMain}`)} |`);
}

// Groups: summed over the views, by the first level below the top container.
const groupSum = (R) => {
  const out = {};
  for (const v of views) {
    for (const [key, g] of Object.entries(R.views[v].groups)) {
      const top = key.split('/').slice(0, 2).join('/');
      const o = (out[top] ||= { calls: 0, tris: 0, passes: {} });
      for (const [p, q] of Object.entries(g)) {
        o.calls += q.calls;
        o.tris += q.tris;
        const pp = (o.passes[p] ||= { calls: 0, tris: 0 });
        pp.calls += q.calls;
        pp.tris += q.tris;
      }
    }
  }
  return out;
};
const GA = groupSum(A);
const GB = B ? groupSum(B) : {};
const n = views.length;
console.log(`\nPer group, mean over the ${n} views above (calls / triangles, by pass):\n`);
console.log(`| group | calls | triangles | ${allPasses.join(' | ')} |`);
console.log(`|---|---|---|${allPasses.map(() => '---').join('|')}|`);
const keys = [...new Set([...Object.keys(GA), ...Object.keys(GB)])].sort((x, y) => (GA[y]?.tris ?? 0) - (GA[x]?.tris ?? 0));
for (const g of keys.slice(0, +(process.env.ROWS || 40))) {
  const a = GA[g];
  const b = GB[g];
  const cell = (q) => (q ? `${(q.calls / n).toFixed(0)} / ${k(q.tris / n)}` : '–');
  console.log(`| ${g} | ${pair(a && +(a.calls / n).toFixed(0), b && +(b.calls / n).toFixed(0))} | ${pair(a && a.tris / n, b && b.tris / n, k)} | ${allPasses.map((p) => (B ? `${cell(a?.passes[p])} → ${cell(b?.passes[p])}` : cell(a?.passes[p]))).join(' | ')} |`);
}
const mem = (R) => R.views[views[0]].info;
console.log(`\nMemory (first view): geometry ${pair(mem(A).geometryMB, B && mem(B).geometryMB)} MB in ${pair(mem(A).geometries, B && mem(B).geometries)} geometries; textures ${pair(mem(A).textureMB, B && mem(B).textureMB)} MB in ${pair(mem(A).textures, B && mem(B).textures)}.`);
const cpu = (R) => (views.reduce((s, v) => s + R.views[v].cpu.jsOutsideRenderMs, 0) / n).toFixed(1);
console.log(`Game JavaScript per frame outside renderer.render (mean, software renderer): ${pair(cpu(A), B && cpu(B))} ms.`);
