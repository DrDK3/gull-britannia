/**
 * Round "airnavy": what the helicopters are built from (heliModels.ts): skins lofted through a machine's own sections
 * with smooth normals, tubes and turned parts that are round, wings and blades with a section, and flat sheet with
 * hard edges. Each vertex has a colour and a gloss (0 flat paint to 1 glass): one material draws the whole machine.
 * Model frame: metres, nose towards −z, right +x, up +y.
 */
import * as THREE from 'three';
import type { RGB } from './jetModels';
import type { Skin } from './skin';

type V3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * One section of a lofted body, across the machine at station `z`: half as wide as `w`, from `y0` to `y1`, widest at
 * `yc` (halfway unless given), and how square it is (`n`: 2 an ellipse, 4 nearly a box with rounded corners).
 */
export interface Station {
  z: number;
  w: number;
  y0: number;
  y1: number;
  yc?: number;
  n?: number;
}

/** A value between two of a row, by a curve that never overshoots its points (Fritsch and Carlson's monotone cubic). */
function monotone(x: readonly number[], y: readonly number[], i: number, t: number): number {
  const h = x[i + 1]! - x[i]!;
  const slope = (k: number) => (y[k + 1]! - y[k]!) / (x[k + 1]! - x[k]!);
  const tangent = (k: number): number => {
    if (k === 0) return slope(0);
    if (k === x.length - 1) return slope(k - 1);
    const [a, b] = [slope(k - 1), slope(k)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [m0, m1] = [tangent(i) * h, tangent(i + 1) * h];
  const [t2, t3] = [t * t, t * t * t];
  return (2 * t3 - 3 * t2 + 1) * y[i]! + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y[i + 1]! + (t3 - t2) * m1;
}

/** Parts of a machine: triangles with a normal, a colour and a gloss a vertex. */
export class Airframe implements Skin {
  readonly pos: number[] = [];
  readonly col: number[] = [];
  readonly nor: number[] = [];
  readonly gloss: number[] = [];
  /** The gloss of what is added next. */
  shine = 0;

  get triangles(): number {
    return this.pos.length / 9;
  }

  add(o: Airframe): void {
    // (Not one push of everything: a call takes only so many arguments.)
    for (const k of ['pos', 'col', 'nor', 'gloss'] as const) for (const x of o[k]) this[k].push(x);
  }

  /** A triangle with its corners' normals, wound to face the way they point; nothing if it has no area. */
  tri(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, rgb: RGB): void {
    const [ux, uy, uz] = [b.x - a.x, b.y - a.y, b.z - a.z];
    const [vx, vy, vz] = [c.x - a.x, c.y - a.y, c.z - a.z];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (x * x + y * y + z * z < 1e-14) return;
    const turn = x * (na.x + nb.x + nc.x) + y * (na.y + nb.y + nc.y) + z * (na.z + nb.z + nc.z) < 0;
    for (const [p, n] of turn ? [[a, na], [c, nc], [b, nb]] : [[a, na], [b, nb], [c, nc]]) {
      this.pos.push(p!.x, p!.y, p!.z);
      this.nor.push(n!.x, n!.y, n!.z);
      this.col.push(rgb[0], rgb[1], rgb[2]);
      this.gloss.push(this.shine);
    }
  }

  /** A flat polygon (convex), facing `n`. */
  flat(pts: readonly V3[], n: V3, rgb: RGB): void {
    for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0]!, pts[i]!, pts[i + 1]!, n, n, n, rgb);
  }

  /** A grid of points joined into one smooth sheet (`rows[i][k]`; `round`: each row closes on itself), facing away from `inside`. */
  sheet(rows: readonly (readonly V3[])[], round: boolean, rgb: RGB | ((p: V3) => RGB), inside: (i: number) => V3): void {
    const nr = rows.length;
    const nk = rows[0]!.length;
    const at = (i: number, k: number) => rows[Math.max(0, Math.min(nr - 1, i))]![round ? (k + nk) % nk : Math.max(0, Math.min(nk - 1, k))]!;
    const normal = rows.map((row, i) => row.map((p, k) => {
      const du = V(0, 0, 0).subVectors(at(i, k + 1), at(i, k - 1));
      const dv = V(0, 0, 0).subVectors(at(i + 1, k), at(i - 1, k));
      const n = du.cross(dv);
      const out = V(0, 0, 0).subVectors(p, inside(i));
      if (n.lengthSq() < 1e-16) return out.lengthSq() > 1e-12 ? out.normalize() : V(0, 1, 0);
      n.normalize();
      return n.dot(out) < 0 ? n.negate() : n;
    }));
    const mid = V(0, 0, 0);
    for (let i = 0; i < nr - 1; i++) {
      for (let k = 0; k < (round ? nk : nk - 1); k++) {
        const j = round ? (k + 1) % nk : k + 1;
        const [a, b, c, d] = [rows[i]![k]!, rows[i]![j]!, rows[i + 1]![j]!, rows[i + 1]![k]!];
        const [na, nb, nc, nd] = [normal[i]![k]!, normal[i]![j]!, normal[i + 1]![j]!, normal[i + 1]![k]!];
        const paint = typeof rgb === 'function' ? rgb(mid.copy(a).add(b).add(c).add(d).multiplyScalar(0.25)) : rgb;
        this.tri(a, b, c, na, nb, nc, paint);
        this.tri(a, c, d, na, nc, nd, paint);
      }
    }
  }

  /**
   * A body lofted through its stations: `seg` points round each section, `sub` sections between two stations (one number, or one a gap), its ends
   * closed (a dome's cap, flat) unless `open` (a jet's intake and pipe, which are lined). The curves through the stations never overshoot them.
   */
  loft(st: readonly Station[], seg: number, sub: number | ((i: number) => number), rgb: RGB | ((p: V3) => RGB), open = false): void {
    const z = st.map((s) => s.z);
    const cols = {
      w: st.map((s) => s.w),
      y0: st.map((s) => s.y0),
      y1: st.map((s) => s.y1),
      yc: st.map((s) => s.yc ?? (s.y0 + s.y1) / 2),
      n: st.map((s) => s.n ?? 2),
    };
    const rows: V3[][] = [];
    const mids: V3[] = [];
    for (let i = 0; i < st.length - 1; i++) {
      const cut = typeof sub === 'number' ? sub : sub(i);
      for (let q = 0; q < cut || (i === st.length - 2 && q === cut); q++) {
        const t = q / cut;
        const g = (k: keyof typeof cols) => monotone(z, cols[k], i, t);
        const [zz, w, y0, y1, yc, n] = [z[i]! + (z[i + 1]! - z[i]!) * t, g('w'), g('y0'), g('y1'), g('yc'), g('n')];
        const row: V3[] = [];
        for (let k = 0; k < seg; k++) {
          const a = (k / seg) * Math.PI * 2;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          const x = Math.sign(c) * Math.abs(c) ** (2 / n) * w;
          const y = yc + Math.sign(s) * Math.abs(s) ** (2 / n) * (s > 0 ? y1 - yc : yc - y0);
          row.push(V(x, y, zz));
        }
        rows.push(row);
        mids.push(V(0, yc, zz));
      }
    }
    this.sheet(rows, true, rgb, (i) => mids[i]!);
    if (open) return;
    for (const [row, mid, dir] of [[rows[0]!, mids[0]!, -1], [rows[rows.length - 1]!, mids[mids.length - 1]!, 1]] as const) {
      const n = V(0, 0, dir);
      const paint = typeof rgb === 'function' ? rgb(mid) : rgb;
      for (let k = 0; k < seg; k++) this.tri(mid, row[k]!, row[(k + 1) % seg]!, n, n, n, paint);
    }
  }

  /** A turned part: `prof` [along, radius] about the axis from `at` along `axis`; hard edges where two points share a place along or `hard`. */
  turn(at: V3, axis: V3, prof: readonly (readonly [number, number])[], seg: number, rgb: RGB | ((along: number) => RGB), hard = false): void {
    const w = axis.clone().normalize();
    const u = V(0, 0, 0).crossVectors(w, Math.abs(w.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
    const v = V(0, 0, 0).crossVectors(w, u);
    const ring = ([a, r]: readonly [number, number]) => Array.from({ length: seg }, (_, k) => {
      const t = (k / seg) * Math.PI * 2;
      return at.clone().addScaledVector(w, a).addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r);
    });
    for (let i = 0; i < prof.length - 1; i++) {
      const [p, q] = [prof[i]!, prof[i + 1]!];
      const [rp, rq] = [ring(p), ring(q)];
      // The slope of the profile gives the normals: this piece's own if hard, the mean with its neighbour's if not.
      const own = (k: number): [number, number] => {
        const [a, b] = [prof[k]!, prof[k + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      };
      const mean = (k: number): [number, number] => {
        const o = own(i);
        if (hard || k < 0 || k > prof.length - 2) return o;
        const m = own(k);
        // Two pieces at more than 50 degrees to each other keep the edge between them.
        return o[0] * m[0] + o[1] * m[1] < 0.64 ? o : [(o[0] + m[0]) / 2, (o[1] + m[1]) / 2];
      };
      const [s0, s1] = [mean(i - 1), mean(i + 1)];
      const nrm = (s: [number, number], k: number) => {
        const t = (k / seg) * Math.PI * 2;
        return V(0, 0, 0).addScaledVector(w, s[0]).addScaledVector(u, Math.cos(t) * s[1]).addScaledVector(v, Math.sin(t) * s[1]).normalize();
      };
      const paint = typeof rgb === 'function' ? rgb((p[0] + q[0]) / 2) : rgb;
      for (let k = 0; k < seg; k++) {
        const j = (k + 1) % seg;
        this.tri(rp[k]!, rp[j]!, rq[j]!, nrm(s0, k), nrm(s0, j), nrm(s1, j), paint);
        this.tri(rp[k]!, rq[j]!, rq[k]!, nrm(s0, k), nrm(s1, j), nrm(s1, k), paint);
      }
    }
  }

  /** A round bar or pipe through points, `r` in radius (or one radius a point), its ends closed. */
  tube(pts: readonly V3[], r: number | readonly number[], round: number, rgb: RGB): void {
    const rad = (i: number) => (typeof r === 'number' ? r : r[i]!);
    // A thin rod is no rounder for more sides.
    const seg = rad(0) < 0.02 ? 3 : Math.min(round, rad(0) < 0.08 ? 6 : 10);
    const rows: V3[][] = [];
    let u = V(0, 0, 0);
    pts.forEach((p, i) => {
      const along = V(0, 0, 0).subVectors(pts[Math.min(pts.length - 1, i + 1)]!, pts[Math.max(0, i - 1)]!).normalize();
      if (i === 0) u = V(0, 0, 0).crossVectors(along, Math.abs(along.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
      else u = u.addScaledVector(along, -u.dot(along)).normalize();
      const v = V(0, 0, 0).crossVectors(along, u);
      rows.push(Array.from({ length: seg }, (_, k) => {
        const t = (k / seg) * Math.PI * 2;
        return p.clone().addScaledVector(u, Math.cos(t) * rad(i)).addScaledVector(v, Math.sin(t) * rad(i));
      }));
    });
    this.sheet(rows, true, rgb, (i) => pts[i]!);
    for (const [i, j] of [[0, 1], [pts.length - 1, pts.length - 2]] as const) {
      if (rad(i) < 0.03) continue;
      const n = V(0, 0, 0).subVectors(pts[i]!, pts[j]!).normalize();
      for (let k = 0; k < seg; k++) this.tri(pts[i]!, rows[i]![k]!, rows[i]![(k + 1) % seg]!, n, n, n, rgb);
    }
  }

  /** A box between two corners, its edges hard. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, rgb: RGB): void {
    const p = (i: number, j: number, k: number) => V(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0);
    this.flat([p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)], V(1, 0, 0), rgb);
    this.flat([p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)], V(-1, 0, 0), rgb);
    this.flat([p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), p(1, 1, 0)], V(0, 1, 0), rgb);
    this.flat([p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)], V(0, -1, 0), rgb);
    this.flat([p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], V(0, 0, 1), rgb);
    this.flat([p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), p(1, 0, 0)], V(0, 0, -1), rgb);
  }

  /**
   * A wing, a fin or a blade: a streamlined section carried through `ribs`, each the leading edge, the trailing edge
   * and the thickness there, `up` the way its thickness goes. Its tip (and root) closed.
   */
  foil(ribs: readonly { le: V3; te: V3; t: number }[], up: V3, rgb: RGB | ((p: V3) => RGB), detail: 'full' | 'thin' = 'full'): void {
    // A section's thickness along its chord, as a share of its greatest: round in front, sharp behind.
    const xs = detail === 'full' ? [0, 0.04, 0.14, 0.32, 0.62, 1] : [0, 0.1, 0.4, 1];
    const th = detail === 'full' ? [0, 0.52, 0.86, 1, 0.68, 0.05] : [0, 0.75, 1, 0.08];
    const rows = ribs.map(({ le, te, t }) => {
      const pt = (x: number, k: number) => le.clone().lerp(te, x).addScaledVector(up, (k * t) / 2);
      return [...xs.map((x, i) => pt(x, th[i]!)), ...xs.slice(1).map((x, i) => pt(x, -th[i + 1]!)).reverse()];
    });
    const mids = ribs.map(({ le, te }) => le.clone().lerp(te, 0.4));
    this.sheet(rows, true, rgb, (i) => mids[i]!);
    for (const [i, j] of [[0, 1], [ribs.length - 1, ribs.length - 2]] as const) {
      const n = V(0, 0, 0).subVectors(mids[i]!, mids[j]!).normalize();
      const row = rows[i]!;
      const paint = typeof rgb === 'function' ? rgb(mids[i]!) : rgb;
      for (let k = 0; k < row.length; k++) this.tri(mids[i]!, row[k]!, row[(k + 1) % row.length]!, n, n, n, paint);
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aGloss', new THREE.Float32BufferAttribute(this.gloss, 1));
    return g;
  }
}
