import * as THREE from 'three';
import { taperGeometry, type Taper } from './geom';

/**
 * Gull Britannia: (coachwork) a body lofted from its side profile, for the near model of a car, a van, a cab or a tilt.
 *
 * A body drawn as its side profile extruded across its width is a slab: flat flanks meeting a flat top at a hard edge,
 * every face lit as a facet. A loft takes the same profile and, at each station along the body, draws a section that
 * is a curve: the foot tucked under, the flank (drawn in above the waist by the body's own Taper), the shoulder rolled
 * over and the top crowned; the sections are joined into one indexed surface whose normals are smooth across a panel.
 * It stays inside the extrusion it replaces (the measured shape, Part.use): no wider, no longer, and its top on the
 * centre line is the profile's own top, so a gull stands where it stood (the crown falls away to each side by `crown`).
 *
 * Frame as the Kit's: x across (centred), y up, z along with the nose at -L/2; profiles are (z from the nose, y).
 */
export interface LoftOptions {
  /** The vehicle's length (m): the frame's z = fromNose - L/2. */
  L: number;
  /** Width of the extrusion this replaces (m), centred at `x`. */
  width: number;
  x?: number;
  /** The shoulder's radius (m) and how far the top falls from the middle to the shoulder (m). */
  shoulder: number;
  crown: number;
  /** How far the foot tucks under (m). */
  tuck?: number;
  /** The ends rounded in plan over this length (m). */
  endRound?: number;
  /** Drawn in from foot to shoulder by this much each side (m): a glasshouse's own tumblehome. */
  topIn?: number;
  /** Stations every `step` m, and every `fine` m inside each [z0, z1] of `dense`; `at` are kept as stations too. */
  step: number;
  dense?: readonly (readonly [number, number])[];
  fine?: number;
  at?: readonly number[];
  /** The body's taper (taperGeometry), in the whole vehicle's width `W`. */
  taper?: Taper;
  W: number;
  /** Fewer points a section (a small piece: a wing). */
  lean?: boolean;
  /** Moves each point after the taper and before the normals (a tilt's sag between its bows): (x, y, z from the nose). */
  warp?: (v: THREE.Vector3) => void;
  /** Close the underside (the foot of each section joined across): an underside geometry is returned as 'under'. */
  under?: boolean;
  /** Close the two ends with a fan each (returned as 'cap'). */
  caps?: boolean;
  /** Which piece a triangle of the surface goes to: by the middle of its edge on the section (z from the nose, y), the band. */
  classify?: (z: number, y: number, band: Band) => string;
  /** A colour to multiply the paint by at a vertex (road dirt): by (z from the nose, y). */
  tint?: (z: number, y: number) => readonly [number, number, number] | undefined;
}

export type Band = 'foot' | 'flank' | 'shoulder' | 'top';

/** The highest and lowest of a closed outline (z, y points) on the upright at z, or undefined off it. */
export function spanAt(pts: readonly THREE.Vector2[], z: number): [number, number] | undefined {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const z0 = Math.min(a.x, b.x);
    const z1 = Math.max(a.x, b.x);
    if (z < z0 || z > z1) continue;
    if (z1 - z0 < 1e-9) {
      lo = Math.min(lo, a.y, b.y);
      hi = Math.max(hi, a.y, b.y);
      continue;
    }
    const y = a.y + ((b.y - a.y) * (z - a.x)) / (b.x - a.x);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return hi > lo ? [lo, hi] : undefined;
}

function stations(z0: number, z1: number, o: LoftOptions): number[] {
  const set: number[] = [];
  const e = 0.004;
  const a = z0 + e;
  const b = z1 - e;
  for (let z = a; z < b; z += o.step) set.push(z);
  set.push(b);
  for (const [d0, d1] of o.dense ?? []) for (let z = Math.max(a, d0); z <= Math.min(b, d1); z += o.fine ?? o.step / 2) set.push(z);
  for (const z of o.at ?? []) if (z > a && z < b) set.push(z);
  // The ends rounded in plan want stations close together there.
  const r = o.endRound ?? 0;
  if (r > 0) for (const f of [0.15, 0.4, 0.7]) set.push(a + r * f, b - r * f);
  set.sort((p, q) => p - q);
  const out: number[] = [];
  for (const z of set) if (z >= a && z <= b && (!out.length || z - out[out.length - 1]! > 0.012)) out.push(z);
  if (out[out.length - 1]! < b - 1e-6) out.push(b);
  return out;
}

/** One section's points (x, y, band of the edge from it to the next), from the left foot over the top to the right foot. */
function section(o: LoftOptions, half: number, yb: number, yt: number): { x: number; y: number; band: Band }[] {
  const h = Math.max(1e-4, yt - yb);
  const R = Math.max(0.002, Math.min(o.shoulder, h * 0.4, half * 0.6));
  const c = Math.min(o.crown, h * 0.12);
  const tk = Math.min(o.tuck ?? 0, h * 0.2, half * 0.2);
  const ySh = yt - c - R;
  const xc = half - R;
  const yf = yb + Math.min(0.05, h * 0.15);
  const topIn = o.topIn ?? 0;
  // Drawn in from the foot by topIn, growing to the shoulder (a quadratic: the flank's curve).
  const inAt = (y: number) => (topIn > 0 && ySh > yf ? topIn * Math.min(1, Math.max(0, (y - yf) / (ySh - yf))) ** 2 : 0);
  const left: { x: number; y: number; band: Band }[] = [];
  left.push({ x: -(half - tk - inAt(yb)), y: yb, band: 'foot' });
  // Every section has the same points (a short one has them close together), so that the sections join point to point.
  const yS = Math.max(yb, ySh);
  const yF = Math.min(yf, yS);
  left.push({ x: -(half - tk * 0.3 - inAt(yF)), y: yF, band: 'flank' });
  for (const f of o.lean ? [] : [0.33, 0.66]) {
    const y = yF + (yS - yF) * f;
    left.push({ x: -(half - inAt(y)), y, band: 'flank' });
  }
  const inSh = topIn;
  left.push({ x: -(half - inSh), y: Math.max(ySh, yb), band: 'shoulder' });
  for (const a of [Math.PI / 4]) left.push({ x: -(xc - inSh + R * Math.cos(a)), y: Math.max(yb, ySh) + R * Math.sin(a), band: 'shoulder' });
  const xcI = Math.max(0.001, xc - inSh);
  left.push({ x: -xcI, y: yt - c, band: 'top' });
  if (!o.lean) left.push({ x: -xcI * 0.5, y: yt - c * 0.25, band: 'top' });
  const mid = { x: 0, y: yt, band: 'top' as Band };
  // Right: the mirror; each point's band is the band of the edge from it onward (towards the right foot).
  const right = left.map((p, i) => ({ x: -p.x, y: p.y, band: i === 0 ? 'foot' : left[i - 1]!.band })).reverse();
  return [...left, mid, ...right];
}

/**
 * Loft `shape` (a side profile, as Kit.profile takes it). Returns the pieces by name: the surface split by `classify`
 * (or all 'body'), 'under' and 'cap' if asked for. Each is non-indexed, with smooth normals (and `aTint` if `tint`).
 */
export function loftProfile(shape: THREE.Shape, o: LoftOptions): Map<string, THREE.BufferGeometry> {
  const pts = shape.getPoints(10);
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const p of pts) {
    z0 = Math.min(z0, p.x);
    z1 = Math.max(z1, p.x);
  }
  const zs = stations(z0, z1, o);
  const x0 = o.x ?? 0;
  const pos: number[] = [];
  const ringBands: Band[][] = [];
  const rings: number[] = [];
  let n = -1;
  const endR = o.endRound ?? 0;
  for (const z of zs) {
    const s = spanAt(pts, z) ?? [0, 0.001];
    // Rounded in plan at the ends: a quarter ellipse over endRound.
    let half = o.width / 2;
    if (endR > 0) {
      const d = Math.min(z - z0, z1 - z);
      if (d < endR) half *= Math.max(0.25, Math.sqrt(1 - (1 - d / endR) ** 2));
    }
    const sec = section(o, half, s[0], s[1]);
    if (n < 0) n = sec.length;
    rings.push(pos.length / 3);
    for (const p of sec) pos.push(x0 + p.x, p.y, z - o.L / 2);
    ringBands.push(sec.map((p) => p.band));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Each quad's two triangles, with the quad's own corners (a piece is chosen by the quad's middle, so that a boundary
  // between two pieces runs along the sections and the rings, never zigzags across a quad).
  const tris: [number, number, number, Band, number, number, number, number][] = [];
  for (let i = 0; i + 1 < zs.length; i++) {
    for (let j = 0; j + 1 < n; j++) {
      const a = i * n + j;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      const band = ringBands[i]![j]!;
      tris.push([a, c, b, band, a, b, c, d], [b, c, d, band, a, b, c, d]);
    }
  }
  geo.setIndex(tris.flatMap(([a, b, c]) => [a, b, c]));
  // Taper (in plan at the ends, over the waist) moves x by the vertex's own height and place, then smooth normals.
  if (o.taper) taperGeometry(geo, o.L, o.W, o.taper);
  if (o.warp) {
    const p = geo.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i) + o.L / 2);
      o.warp(v);
      p.setXYZ(i, v.x, v.y, v.z - o.L / 2);
    }
    p.needsUpdate = true;
  }
  if (!o.taper || o.warp) geo.computeVertexNormals();
  const P = geo.getAttribute('position');
  const N = geo.getAttribute('normal');
  const out = new Map<string, { p: number[]; n: number[] }>();
  const put = (key: string, ids: readonly number[], normals?: readonly [number, number, number]) => {
    let b = out.get(key);
    if (!b) out.set(key, (b = { p: [], n: [] }));
    for (const i of ids) {
      b.p.push(P.getX(i), P.getY(i), P.getZ(i));
      if (normals) b.n.push(...normals);
      else b.n.push(N.getX(i), N.getY(i), N.getZ(i));
    }
  };
  for (const [a, b, c, band, q0, q1, q2, q3] of tris) {
    const zm = (P.getZ(q0) + P.getZ(q1) + P.getZ(q2) + P.getZ(q3)) / 4 + o.L / 2;
    const ym = (P.getY(q0) + P.getY(q1) + P.getY(q2) + P.getY(q3)) / 4;
    put(o.classify ? o.classify(zm, ym, band) : 'body', [a, b, c]);
  }
  const flat = (a: number, b: number, c: number): [number, number, number] => {
    const va = new THREE.Vector3().fromBufferAttribute(P, a);
    const vb = new THREE.Vector3().fromBufferAttribute(P, b);
    const vc = new THREE.Vector3().fromBufferAttribute(P, c);
    const nn = vb.sub(va).cross(vc.sub(va)).normalize();
    return [nn.x, nn.y, nn.z];
  };
  if (o.under) {
    // The underside: each section's two feet joined (right foot to left foot), facing down.
    for (let i = 0; i + 1 < zs.length; i++) {
      const a = i * n + (n - 1);
      const b = i * n;
      const c = a + n;
      const d = b + n;
      put('under', [a, c, b], flat(a, c, b));
      put('under', [b, c, d], flat(a, c, b));
    }
  }
  if (o.caps) {
    // Each end closed by a fan from its middle, facing out along the body.
    for (const [i, dir] of [[0, -1], [zs.length - 1, 1]] as const) {
      let cx = 0;
      let cy = 0;
      const zz = P.getZ(i * n);
      for (let j = 0; j < n; j++) {
        cx += P.getX(i * n + j) / n;
        cy += P.getY(i * n + j) / n;
      }
      const b = out.get('cap') ?? { p: [], n: [] };
      out.set('cap', b);
      for (let j = 0; j < n; j++) {
        const p = i * n + j;
        const q = i * n + ((j + 1) % n);
        const A = [cx, cy, zz];
        const Bv = [P.getX(p), P.getY(p), P.getZ(p)];
        const Cv = [P.getX(q), P.getY(q), P.getZ(q)];
        // Wound so that the face looks along dir (z).
        const nz = (Bv[0]! - A[0]!) * (Cv[1]! - A[1]!) - (Bv[1]! - A[1]!) * (Cv[0]! - A[0]!);
        const tri = nz * dir >= 0 ? [A, Bv, Cv] : [A, Cv, Bv];
        for (const v of tri) b.p.push(v[0]!, v[1]!, v[2]!);
        for (let k = 0; k < 3; k++) b.n.push(0, 0, dir);
      }
    }
  }
  const res = new Map<string, THREE.BufferGeometry>();
  for (const [key, b] of out) {
    if (!b.p.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    if (o.tint) {
      const t: number[] = [];
      for (let i = 0; i < b.p.length; i += 3) {
        const c = o.tint(b.p[i + 2]! + o.L / 2, b.p[i + 1]!) ?? [1, 1, 1];
        t.push(c[0], c[1], c[2]);
      }
      g.setAttribute('aTint', new THREE.Float32BufferAttribute(t, 3));
    }
    res.set(key, g);
  }
  return res;
}

/**
 * Road dirt along a body's sills and behind its wheels (a factor for the paint, 1 where clean): darker and browner
 * within `rise` m of the sill, and in a fan behind each wheel's arch.
 */
export function roadDirt(sill: number, axles: readonly number[], r: number, rise = 0.22, depth = 0.22): (z: number, y: number) => readonly [number, number, number] | undefined {
  return (z, y) => {
    let d = 0;
    if (y < sill + rise) d = Math.max(d, 1 - (y - sill) / rise);
    for (const a of axles) {
      // Behind the wheel (z > a: the tyre throws it back) and round the arch.
      const dz = z - a;
      const dist = Math.hypot(dz, y - r);
      const ring = 1 - Math.abs(dist - (r + 0.08)) / 0.18;
      if (ring > 0) d = Math.max(d, ring * (dz > 0 ? 1 : 0.55));
    }
    if (d <= 0) return undefined;
    d = Math.min(1, d) ** 1.5 * depth;
    // Towards a dull brown grey (0.62, 0.57, 0.5), by d.
    return [1 - d * 0.38, 1 - d * 0.43, 1 - d * 0.5];
  };
}

/**
 * Road dirt on the painted parts of a whole model that have none of their own (a van's flanks, a lorry's wings and
 * bed, the tank's hull): within `rise` m of the lowest paint, darker and browner towards it, by `depth` at the foot.
 * `wear` dulls all of them a little and streaks them along their length (a service vehicle's paint and canvas). A
 * colour at each vertex: no triangle is added. Frame as the Kit's; `L` the vehicle's length.
 */
export function weather(parts: readonly { geo: THREE.BufferGeometry; role: string; colour?: number }[], roles: readonly string[], o: { rise: number; depth: number; wear?: number; foot?: number }): void {
  const mine = parts.filter((p) => roles.includes(p.role) && !p.geo.getAttribute('aTint'));
  let foot = o.foot ?? Infinity;
  if (o.foot === undefined) {
    for (const p of mine) {
      const ps = p.geo.getAttribute('position');
      for (let i = 0; i < ps.count; i++) foot = Math.min(foot, ps.getY(i));
    }
  }
  if (!Number.isFinite(foot)) return;
  const wear = o.wear ?? 0;
  for (const p of mine) {
    const ps = p.geo.getAttribute('position');
    const t = new Float32Array(ps.count * 3);
    let any = false;
    for (let i = 0; i < ps.count; i++) {
      const y = ps.getY(i);
      let d = y < foot + o.rise ? Math.min(1, 1 - (y - foot) / o.rise) ** 1.4 * o.depth : 0;
      // Streaks: washed down by the rain, a fixed pattern along the body (no random stream: the same every load).
      const z = ps.getZ(i);
      const w = wear > 0 ? wear * (0.6 + 0.4 * Math.sin(z * 7.3 + ps.getX(i) * 2.1) * Math.sin(z * 2.9)) : 0;
      d = Math.min(1, d);
      const k = 1 - w;
      t[i * 3] = (1 - d * 0.36) * k;
      t[i * 3 + 1] = (1 - d * 0.42) * k;
      t[i * 3 + 2] = (1 - d * 0.5) * k;
      if (d > 0 || w > 0) any = true;
    }
    if (any) p.geo.setAttribute('aTint', new THREE.BufferAttribute(t, 3));
  }
}
