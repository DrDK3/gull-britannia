/**
 * What hangs in the air in a model (review 10: "lamps, mirrors and strakes in the air"; the owner: "the star beneath
 * it appears to be floating"). The model's triangles are welded into pieces; pieces whose surfaces come within `gap`
 * of each other are one cluster, and so is the ground where the thing stands on it. Every cluster but the largest is
 * loose. After the review's own tool (tools/review10/loose.ts), which is how its findings were measured.
 */
import * as THREE from 'three';

class Find {
  p: number[] = [];
  add(): number { this.p.push(this.p.length); return this.p.length - 1; }
  of(i: number): number { while (this.p[i] !== i) i = this.p[i] = this.p[this.p[i]!]!; return i; }
  join(a: number, b: number): void { this.p[this.of(a)] = this.of(b); }
}

export interface Loose { tris: number; at: [number, number, number]; size: [number, number, number] }

export function looseClusters(geos: THREE.BufferGeometry[], gap = 0.05, ground = 0.03): Loose[] {
  const weld = new Map<string, number>();
  const uf = new Find();
  const at: number[][] = [];
  const tri: [number, number, number][] = [];
  geos.forEach((g, m) => {
    const pos = g.getAttribute('position');
    const idx = g.index;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      const c = [0, 1, 2].map((k) => {
        const j = idx ? idx.getX(i + k) : i + k;
        const q = [pos.getX(j), pos.getY(j), pos.getZ(j)];
        const key = m + ':' + q.map((x) => Math.round(x * 5000)).join();
        let v = weld.get(key);
        if (v === undefined) { v = uf.add(); weld.set(key, v); at.push(q); }
        return v;
      }) as [number, number, number];
      if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) continue;
      uf.join(c[0], c[1]);
      uf.join(c[1], c[2]);
      tri.push(c);
    }
  });
  const pieces = new Map<number, [number, number, number][]>();
  for (const t of tri) {
    const r = uf.of(t[0]);
    (pieces.get(r) ?? pieces.set(r, []).get(r)!).push(t);
  }
  const all = [...pieces.values()];
  const cl = new Find();
  all.forEach(() => cl.add());
  const floor = cl.add();
  const grid = new Map<number, number>();
  const key = (a: number, b: number, c: number) => ((a + 65536) * 131072 + (b + 65536)) * 131072 + (c + 65536);
  const put = (i: number, x: number, y: number, z: number) => {
    const a = Math.floor(x / gap), b = Math.floor(y / gap), c = Math.floor(z / gap);
    if (y < ground) cl.join(i, floor);
    const k0 = key(a, b, c);
    if (grid.get(k0) === i) return;
    for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) for (let dc = -1; dc <= 1; dc++) {
      const n = grid.get(key(a + da, b + db, c + dc));
      if (n !== undefined) cl.join(n, i);
    }
    grid.set(k0, i);
  };
  all.forEach((q, i) => {
    for (const t of q) {
      const [a, b, c] = [at[t[0]]!, at[t[1]]!, at[t[2]]!];
      const e = Math.max(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!), Math.hypot(c[0]! - b[0]!, c[1]! - b[1]!, c[2]! - b[2]!), Math.hypot(a[0]! - c[0]!, a[1]! - c[1]!, a[2]! - c[2]!));
      const n = Math.min(400, Math.max(1, Math.ceil(e / gap)));
      for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) {
        const f = u / n, g = w / n, h = 1 - f - g;
        put(i, a[0]! * f + b[0]! * g + c[0]! * h, a[1]! * f + b[1]! * g + c[1]! * h, a[2]! * f + b[2]! * g + c[2]! * h);
      }
    }
  });
  const groups = new Map<number, [number, number, number][][]>();
  all.forEach((q, i) => { const r = cl.of(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push(q); });
  const size = (g: [number, number, number][][]) => g.reduce((s, q) => s + q.length, 0);
  const sorted = [...groups.values()].sort((a, b) => size(b) - size(a));
  return sorted.slice(1).map((g) => {
    const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
    for (const q of g) for (const t of q) for (const v of t) for (const k of [0, 1, 2]) { lo[k] = Math.min(lo[k]!, at[v]![k]!); hi[k] = Math.max(hi[k]!, at[v]![k]!); }
    const r = (x: number) => +x.toFixed(2);
    return { tris: size(g), at: [r((lo[0]! + hi[0]!) / 2), r((lo[1]! + hi[1]!) / 2), r((lo[2]! + hi[2]!) / 2)], size: [r(hi[0]! - lo[0]!), r(hi[1]! - lo[1]!), r(hi[2]! - lo[2]!)] };
  });
}
