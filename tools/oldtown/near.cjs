#!/usr/bin/env node
// Gull Britannia (oldtown): list the data's building footprints near (e, n): index, centroid, distance, base, top,
// name, kind, bounding box, vertices. Usage: node tools/oldtown/near.cjs <e> <n> [radius=25]
const f = require('../../public/geo/features.json');
const [e, n, r = 25] = process.argv.slice(2).map(Number);
const rows = [];
f.buildings.forEach((b, i) => {
  const ce = b.r.reduce((a, p) => a + p[0], 0) / b.r.length;
  const cn = b.r.reduce((a, p) => a + p[1], 0) / b.r.length;
  const d = Math.hypot(ce - e, cn - n);
  if (d > r) return;
  let a = 0;
  for (let k = 0; k < b.r.length; k++) {
    const p = b.r[k];
    const q = b.r[(k + 1) % b.r.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  const es = b.r.map((p) => p[0]);
  const ns = b.r.map((p) => p[1]);
  rows.push({ i, c: [+ce.toFixed(1), +cn.toFixed(1)], d: +d.toFixed(1), b: b.b, t: b.t, area: +Math.abs(a / 2).toFixed(0), box: `${(Math.max(...es) - Math.min(...es)).toFixed(1)}x${(Math.max(...ns) - Math.min(...ns)).toFixed(1)}`, v: b.r.length, n: b.n, k: b.c, s: b.s, l: b.l });
});
rows.sort((x, y) => x.d - y.d);
for (const x of rows) console.log(JSON.stringify(x));
