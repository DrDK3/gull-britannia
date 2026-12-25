import * as THREE from 'three';
import { VMAT, place, type Hull, type Kit } from '../vessels';
import { shade } from './fitOut';
import { drum, faces, wire } from './warGear';

/**
 * Gull Britannia: (ships) what a ship is made of, for the larger vessels of June 1967 (lying1967.ts, m5props.ts): a
 * shell lofted from her own lines (flare, a raked stem, a round counter or cruiser stern) with her plates on it, decks
 * and bulwarks with their stays and freeing ports, walls with real openings, and the gear a ship works with. The owner,
 * 24 December 2026: "Please improve graphic fidelity of larger ships on the river."
 *
 * All of it is for a `ship` kit (vessels.ts): one mesh, one draw. What a gull stands on is the outline she had when
 * the grids were baked (`Kit.solid`), so everything here is laid to it: a deck, a hatch and a roof at the old height,
 * a mast and a funnel in the old place.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = VMAT.paint;
const GLASS = 0x26343c;
const DARK = 0x15181a;
const IRON = 0x2b2d30;
const BRASS = 0xb08d3e;
const VARNISH = 0x7d4a22;
const ROPE = 0xa8905f;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A number from 0 to 1 that is always the same for the same place. */
const hash = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + 0.37) * 43758.5453;
  return s - Math.floor(s);
};
/** `a` with `k` of `b` in it. */
export function mix(a: number, b: number, k: number): number {
  const c = (n: number, s: number) => (n >> s) & 255;
  let out = 0;
  for (const s of [16, 8, 0]) out |= Math.round(c(a, s) + (c(b, s) - c(a, s)) * k) << s;
  return out;
}

/** Triangles with a colour each, in one part. */
class Painted {
  private readonly pos: number[] = [];
  private readonly nrm: number[] = [];
  private readonly col: number[] = [];
  private static readonly C = new THREE.Color();
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, hex: number, n?: readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3]): void {
    const f = n ? undefined : b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const k = Painted.C.setHex(hex, THREE.SRGBColorSpace);
    [a, b, c].forEach((p, i) => {
      const m = n ? n[i]! : f!;
      this.pos.push(p.x, p.y, p.z);
      this.nrm.push(m.x, m.y, m.z);
      this.col.push(k.r, k.g, k.b);
    });
  }
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, hex: number, n?: readonly THREE.Vector3[]): void {
    this.tri(a, b, c, hex, n && [n[0]!, n[1]!, n[2]!]);
    this.tri(a, c, d, hex, n && [n[0]!, n[2]!, n[3]!]);
  }
  into(kit: Kit, material: THREE.Material = P): void {
    if (!this.pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    kit.add(g, material);
  }
}

// ------------------------------------------------------------------ the hull

export interface Lines {
  length: number;
  beam: number;
  /** The shell's upper edge at z: the bulwark's rail, the forecastle's (m over the waterline). */
  top(z: number): number;
  /** How deep she is drawn under the waterline (m): only what clear water shows. */
  deep: number;
  /** The share of her length over which the bow draws in; how full she is there at the rail and at the waterline (smaller is fuller). */
  entry: number;
  full: number;
  fine: number;
  /** The share of her length over which the stern draws in, and how square it is in plan (2 an ellipse, more squarer). */
  run: number;
  square: number;
  /** How far the stem's foot is abaft its head, and the stern's foot forward of the rail there (m). */
  rake: number;
  counter: number;
  /** Tumblehome or flare amidships: the rail's half-breadth over the waterline's (m). */
  flare?: number;
  /** Paint: under water, the boot-topping up to `boot` m, the topsides, and a line under the rail `line` m deep. */
  bottom: number;
  boot: [number, number];
  side: number;
  line?: [number, number];
  /** How worn she is, 0 to 1: plates that differ, rust at the boot-topping. */
  wear?: number;
  stations?: number;
  strakes?: number;
  /** (ships2) How dark the plates' laps and butts are against her side: 0.5 unless given (a white hull wants less). */
  seam?: number;
}

/** Loft a ship's shell and give back her measurements (as vessels.ts hull does, for the gear that goes on it). */
export function shell(kit: Kit, l: Lines): Hull {
  const L = l.length;
  const B = l.beam / 2;
  const zAt = (t: number) => -L / 2 + t * L;
  const plan = (t: number, k: number): number => {
    const f = t < l.entry ? Math.max(0.0, Math.sin((Math.PI / 2) * (t / l.entry))) ** k : 1;
    const s = clamp((t - (1 - l.run)) / l.run);
    return Math.max(0.035, f * (1 - s ** l.square) ** (1 / l.square));
  };
  const rail = (t: number) => B * plan(t, l.full);
  const water = (t: number) => (B - (l.flare ?? 0)) * plan(t, l.fine) * (1 - 0.3 * smooth(1 - l.run * 1.3, 1, t));
  const zOf = (t: number, y: number) => {
    const f = clamp(y / l.top(zAt(t)), -0.6, 1);
    let z = zAt(t);
    if (t < 0.35) z += l.rake * (1 - f) ** 1.25 * (1 - t / 0.35) ** 2;
    if (t > 0.8) z -= l.counter * (1 - f) ** 1.6 * ((t - 0.8) / 0.2) ** 2;
    return z;
  };
  const point = (t: number, y: number, side: number): THREE.Vector3 => {
    const H = l.top(zAt(t));
    const w = water(t);
    let x: number;
    if (y < 0) x = w * Math.sqrt(Math.max(0, 1 - (y / (l.deep * 1.25)) ** 2));
    else {
      // Hollow with flare forward, plumb amidships, and round under the counter aft.
      const p = t < 0.5 ? 1 + 0.9 * (1 - smooth(0, l.entry, t)) : 1 - 0.6 * smooth(1 - l.run * 1.4, 1 - l.run * 0.4, t);
      x = w + (rail(t) - w) * clamp(y / H) ** p;
    }
    return V(side * x, y, zOf(t, y));
  };
  // Stations closer together at the ends, where she curves.
  const N = l.stations ?? 26;
  const ts = Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N;
    return s + 0.62 * (Math.sin(2 * Math.PI * s) / (2 * Math.PI)) * -1;
  });
  const S = l.strakes ?? 5;
  /** Heights of the rows at a station: under water, the boot-topping, the strakes up to the rail (or to the line). */
  const rows = (t: number): number[] => {
    const H = l.top(zAt(t));
    const up = l.line ? H - l.line[1] : H;
    const out = [-l.deep, -l.deep * 0.45, 0, l.boot[0]];
    for (let k = 1; k <= S; k++) out.push(l.boot[0] + ((up - l.boot[0]) * k) / S);
    if (l.line) out.push(H);
    return out;
  };
  const R = rows(0).length;
  const wear = l.wear ?? 0.5;
  const RUST = 0x6b3a22;
  const paint = (i: number, j: number): number => {
    if (j < 2) return shade(l.bottom, 0.94 + 0.1 * hash(i, j));
    if (j === 2) return mix(l.boot[1], 0x3c4a34, 0.12 + 0.25 * hash(i, 9) * wear);
    if (l.line && j === R - 2) return l.line[0];
    // A plate is two or three stations long, its butts shifted from strake to strake.
    const plate = Math.floor((i + (j % 2) * 1.5) / 3);
    const tone = shade(l.side, 1 + (hash(plate, j) - 0.45) * 0.34 * wear);
    return mix(tone, RUST, wear * (j === 3 ? 0.1 + 0.16 * hash(i, 3) : 0.07 * hash(plate, j + 7)));
  };
  const out = new Painted();
  for (const side of [-1, 1]) {
    const grid = ts.map((t) => rows(t).map((y) => point(t, y, side)));
    const normal = (i: number, j: number) => {
      const a = grid[Math.max(0, i - 1)]![j]!;
      const b = grid[Math.min(N, i + 1)]![j]!;
      const c = grid[i]![Math.max(0, j - 1)]!;
      const d = grid[i]![Math.min(R - 1, j + 1)]!;
      const n = d.clone().sub(c).cross(b.clone().sub(a)).multiplyScalar(side);
      return n.lengthSq() > 1e-10 ? n.normalize() : V(0, 0, i ? 1 : -1);
    };
    const ns = grid.map((r, i) => r.map((_, j) => normal(i, j)));
    for (let i = 0; i < N; i++) for (let j = 0; j + 1 < R; j++) {
      const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]] as const;
      const k = side > 0 ? q : ([q[0], q[3], q[2], q[1]] as const);
      out.quad(grid[k[0][0]]![k[0][1]]!, grid[k[1][0]]![k[1][1]]!, grid[k[2][0]]![k[2][1]]!, grid[k[3][0]]![k[3][1]]!, paint(i, j), k.map(([a, b]) => ns[a]![b]!));
    }
  }
  // The stem bar and the sternpost: the two sides meet a hand apart, closed by a flat.
  for (const [i, dir] of [[0, -1], [N, 1]] as const) {
    const ys = rows(ts[i]!);
    for (let j = 0; j + 1 < R; j++) {
      const [a, b, c, d] = [point(ts[i]!, ys[j]!, -1), point(ts[i]!, ys[j]!, 1), point(ts[i]!, ys[j + 1]!, 1), point(ts[i]!, ys[j + 1]!, -1)];
      if (dir > 0) out.quad(a, b, c, d, paint(i, j));
      else out.quad(b, a, d, c, paint(i, j));
    }
  }
  out.into(kit);
  // Near to: her plates' laps along each strake, and the butts between them.
  kit.drawing(() => {
    const seam = new Painted();
    const dark = shade(l.side, l.seam ?? 0.5);
    for (const side of [-1, 1]) {
      const q = (a: THREE.Vector3, b: THREE.Vector3, up: THREE.Vector3) => {
        const [c, d] = [b.clone().add(up), a.clone().add(up)];
        for (const v of [a, b, c, d]) v.x += side * 0.007;
        seam.quad(a, b, c, d, dark);
        seam.quad(d, c, b, a, dark);
      };
      for (let j = 4; j < R - (l.line ? 1 : 0) - 1; j++) for (let i = 1; i + 2 < N; i++) q(point(ts[i]!, rows(ts[i]!)[j]!, side), point(ts[i + 1]!, rows(ts[i + 1]!)[j]!, side), V(0, 0.022, 0));
      for (let j = 3; j < R - (l.line ? 2 : 1); j++) for (let i = 2; i + 2 < N; i++) if ((i + (j % 2) * 1.5) % 3 < 0.6) q(point(ts[i]!, rows(ts[i]!)[j]!, side), point(ts[i]!, rows(ts[i]!)[j + 1]!, side), V(0, 0, 0.022));
    }
    seam.into(kit);
  });
  const tOf = (z: number) => clamp((z + L / 2) / L);
  const yAt = (t: number, u: number) => -l.deep + u * (l.top(zAt(t)) + l.deep);
  return {
    length: L,
    sheer: (z) => l.top(z),
    deck: (z) => l.top(z),
    half: (z) => rail(tOf(z)),
    deckHalf: (z) => rail(tOf(z)) - 0.06,
    along: (u, side, o = 0, from = 0.02, to = 0.98, n = 12) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = from + ((to - from) * i) / Math.max(1, n);
        const p = point(t, yAt(t, u), side);
        p.x += side * o;
        return p;
      }),
    sheerLine: (side, inset = 0, from = 0, to = 1) =>
      Array.from({ length: 25 }, (_, i) => {
        const t = from + ((to - from) * i) / 24;
        const p = point(t, l.top(zAt(t)), side);
        p.x = side * Math.max(0, Math.abs(p.x) - inset);
        return p;
      }),
  };
}

/**
 * The shell's own point at height y nearest to station z: its half-breadth there and its place along (a raked stem and a
 * counter draw in under the rail, so low down she may end before z).
 */
export function shellAt(h: Hull, y: number, z: number): { x: number; z: number } {
  const L = h.length;
  let t = clamp((z + L / 2) / L);
  let p = V(0, 0, 0);
  for (let i = 0; i < 6; i++) {
    let [lo, hi] = [0, 1];
    for (let k = 0; k < 13; k++) {
      const m = (lo + hi) / 2;
      if (h.along(m, 1, 0, t, t, 0)[0]!.y < y) lo = m;
      else hi = m;
    }
    p = h.along((lo + hi) / 2, 1, 0, t, t, 0)[0]!;
    if (Math.abs(p.z - z) < 0.01) break;
    t = clamp(t + (z - p.z) / L);
  }
  return { x: p.x, z: p.z };
}

/** The shell's half-breadth at height y and station z (m). */
export function halfAt(h: Hull, y: number, z: number): number {
  return shellAt(h, y, z).x;
}

/**
 * A deck from z0 to z1 at height y(z) on her middle line, `camber` lower at the shell, out to the shell itself, in
 * planks or plates of its own colours; and the bulwark's inside face from the deck to the rail with a capping on it.
 */
export function decking(kit: Kit, h: Hull, o: { z0: number; z1: number; y(z: number): number; camber?: number; colour: number; planks?: boolean; n?: number; inside?: number; cap?: number; top?(z: number): number }): void {
  const n = o.n ?? 14;
  const out = new Painted();
  const camber = o.camber ?? 0.12;
  const zs = Array.from({ length: n + 1 }, (_, i) => o.z0 + ((o.z1 - o.z0) * i) / n);
  const at0 = zs.map((z) => shellAt(h, o.y(z) - camber, z));
  const edge = at0.map((p) => Math.max(0.03, p.x - 0.05));
  const C = 6;
  const at = (i: number, c: number) => {
    const x = -1 + (2 * c) / C;
    return V(x * edge[i]!, o.y(zs[i]!) - camber * x * x, at0[i]!.z);
  };
  for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) {
    const tone = o.planks ? 0.93 + 0.12 * hash(c, 4) + 0.03 * hash(i, c) : 0.92 + 0.15 * hash(Math.floor(i / 2) + 3, c);
    out.quad(at(i, c), at(i + 1, c), at(i + 1, c + 1), at(i, c + 1), shade(o.colour, tone));
  }
  if (o.inside !== undefined) {
    const top = o.top ?? ((z: number) => h.sheer(z));
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const foot = (k: number) => V(s * edge[k]!, o.y(zs[k]!) - camber, at0[k]!.z);
      const rail = zs.map((z) => shellAt(h, top(z) - 0.01, z));
      const head = (k: number) => V(s * Math.max(0.02, rail[k]!.x - 0.09), top(zs[k]!), rail[k]!.z);
      const lip = (k: number) => V(s * (rail[k]!.x + 0.05), top(zs[k]!) + 0.02, rail[k]!.z);
      const [a, b, c, d] = [foot(i), foot(i + 1), head(i + 1), head(i)];
      const col = shade(o.inside, 0.93 + 0.12 * hash(i, 21));
      if (s > 0) out.quad(a, b, c, d, col);
      else out.quad(a, d, c, b, col);
      const cap = o.cap ?? shade(o.inside, 0.7);
      if (s > 0) out.quad(d, c, lip(i + 1), lip(i), cap);
      else out.quad(d, lip(i), lip(i + 1), c, cap);
    }
  }
  out.into(kit);
}

/** The stays inside a bulwark (a bracket every `every` m) and, on the shell outside, the freeing ports with their bars. */
export function bulwarkGear(kit: Kit, h: Hull, o: { z0: number; z1: number; y(z: number): number; every?: number; ports?: readonly number[]; colour: number }): void {
  const every = o.every ?? 1.6;
  for (let z = o.z0; z <= o.z1; z += every) for (const s of [-1, 1]) {
    const y = o.y(z) - 0.1;
    const top = h.sheer(z);
    const x = halfAt(h, top - 0.02, z) - 0.1;
    // Her side falls in under a flared rail: the stay's foot is inside the plating there too.
    const foot = Math.min(x - 0.02, halfAt(h, y, z) - 0.08);
    if (foot < 0.6) continue;
    faces(kit, [[V(s * x, top, z), V(s * (x - 0.05), top, z), V(s * (foot - 0.36), y, z), V(s * foot, y, z)]], o.colour, true);
  }
  for (const z of o.ports ?? []) for (const s of [-1, 1]) {
    const y = o.y(z) - 0.06;
    const c = (yy: number, zz: number, k = 0.015) => V(s * (halfAt(h, yy, zz) + k), yy, zz);
    faces(kit, [[c(y, z - 0.45), c(y, z + 0.45), c(y + 0.32, z + 0.45), c(y + 0.32, z - 0.45)]], 0x070809, true);
    for (const d of [-0.15, 0.15]) wire(kit, c(y, z + d, 0.03), c(y + 0.32, z + d, 0.03), 0.015, IRON);
    wire(kit, c(y + 0.34, z - 0.5, 0.03), c(y + 0.34, z + 0.5, 0.03), 0.02, IRON);
  }
}

// ------------------------------------------------------------------ houses

/** An opening in a wall: its middle `s` along it, its sill over the wall's foot, its size, and what is in it. */
export interface Opening {
  s: number;
  sill: number;
  w: number;
  h: number;
  /** `glass` a window a hand deep in its frame; `open` one that is seen through; `door` a shut door; `way` an open doorway. */
  kind: 'glass' | 'open' | 'door' | 'way';
  colour?: number;
}

/**
 * A wall from a to b (plan points, x and z; its outside to the right hand going from a to b seen from above with the
 * bow up), y0 to y1, with real openings: the reveals, the glass set back in them, and near to the frames. `inside`
 * gives it an inner face too, for a wheelhouse one can see into.
 */
export function wall(kit: Kit, a: readonly [number, number], b: readonly [number, number], y0: number, y1: number, openings: readonly Opening[], colour: number, o: { deep?: number; inside?: number; frame?: number; lean?: number } = {}): void {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const l = Math.hypot(dx, dz);
  const [ux, uz] = [dx / l, dz / l];
  // Outward: the wall's run turned a quarter to the right (x starboard, z aft: seen from above, the bow up the page).
  const [nx, nz] = [-uz, ux];
  const deep = o.deep ?? 0.09;
  const lean = o.lean ?? 0;
  const at = (s: number, y: number, back = 0) => {
    const k = back + lean * ((y - y0) / (y1 - y0));
    return V(a[0] + ux * s - nx * k, y, a[1] + uz * s - nz * k);
  };
  const out = new Painted();
  const glass: [THREE.Vector3[], number][] = [];
  const face = (s0: number, s1: number, h0: number, h1: number) => {
    if (s1 - s0 < 1e-3 || h1 - h0 < 1e-3) return;
    out.quad(at(s0, h0), at(s1, h0), at(s1, h1), at(s0, h1), colour);
    if (o.inside !== undefined) out.quad(at(s1, h0, deep), at(s0, h0, deep), at(s0, h1, deep), at(s1, h1, deep), o.inside);
  };
  let from = 0;
  for (const w of [...openings].sort((p, q) => p.s - q.s)) {
    const [s0, s1] = [w.s - w.w / 2, w.s + w.w / 2];
    const [h0, h1] = [y0 + w.sill, y0 + w.sill + w.h];
    face(from, s0, y0, y1);
    face(s0, s1, y0, h0);
    face(s0, s1, h1, y1);
    from = s1;
    const rim = w.kind === 'door' ? shade(colour, 0.8) : (o.frame ?? shade(colour, 0.86));
    out.quad(at(s0, h0), at(s0, h0, deep), at(s0, h1, deep), at(s0, h1), rim);
    out.quad(at(s1, h0, deep), at(s1, h0), at(s1, h1), at(s1, h1, deep), rim);
    out.quad(at(s1, h0), at(s1, h0, deep), at(s0, h0, deep), at(s0, h0), shade(rim, 1.05));
    out.quad(at(s0, h1), at(s0, h1, deep), at(s1, h1, deep), at(s1, h1), shade(rim, 0.7));
    const back = [at(s0, h0, deep), at(s1, h0, deep), at(s1, h1, deep), at(s0, h1, deep)];
    if (w.kind === 'glass') glass.push([back, w.colour ?? GLASS]);
    else if (w.kind === 'door') out.quad(back[0]!, back[1]!, back[2]!, back[3]!, w.colour ?? VARNISH);
  }
  face(from, l, y0, y1);
  out.into(kit);
  for (const [q, c] of glass) faces(kit, [q], c, false, VMAT.glass);
  // Near to: the frames round the lights, proud of the wall; a door's panels, clips and knob.
  kit.drawing(() => {
    const yaw = Math.atan2(-uz, ux);
    const bar = (s: number, y: number, w: number, h: number, c: number, proud: number, m: THREE.Material = P) => {
      const p = at(s, y, -proud / 2 + 0.005);
      kit.add(new THREE.BoxGeometry(w, h, proud), m, c, place(p.x, p.y, p.z, yaw));
    };
    for (const w of openings) {
      const c = o.frame ?? shade(colour, 0.8);
      const mid = y0 + w.sill + w.h / 2;
      for (const e of [-1, 1]) bar(w.s + e * (w.w / 2 + 0.03), mid, 0.06, w.h + 0.12, c, 0.05);
      bar(w.s, mid + w.h / 2 + 0.03, w.w + 0.16, 0.06, c, 0.08);
      bar(w.s, mid - w.h / 2 - 0.03, w.w + 0.16, 0.05, c, 0.09);
      if (w.kind !== 'door') continue;
      const d = w.colour ?? VARNISH;
      for (const y of [0.27, 0.7]) {
        const p = at(w.s, y0 + w.sill + w.h * y, deep - 0.012);
        kit.add(new THREE.BoxGeometry(w.w * 0.62, w.h * (y < 0.5 ? 0.34 : 0.26), 0.03), y < 0.5 ? P : VMAT.glass, y < 0.5 ? shade(d, 0.8) : GLASS, place(p.x, p.y, p.z, yaw));
      }
      const k = at(w.s + w.w * 0.38, mid, deep - 0.05);
      kit.add(new THREE.SphereGeometry(0.035, 6, 4), VMAT.gloss, BRASS, place(k.x, k.y, k.z));
    }
  });
}

/** Four walls about the middle line, z0 (forward) to z1, hw out each side: the sides alike (openings counted from forward), a front and a back (counted from port). */
export function house(kit: Kit, o: { z0: number; z1: number; hw: number; y0: number; y1: number; colour: number; side?: readonly Opening[]; front?: readonly Opening[]; back?: readonly Opening[]; inside?: number; frame?: number; lean?: number; deep?: number; ends?: readonly [number, number] }): void {
  const [f, b] = o.ends ?? [o.hw, o.hw];
  const w = { inside: o.inside, frame: o.frame, deep: o.deep };
  const l = o.z1 - o.z0;
  const flip = (a: readonly Opening[] = [], len: number) => a.map((q) => ({ ...q, s: len - q.s }));
  wall(kit, [-f, o.z0], [-b, o.z1], o.y0, o.y1, o.side ?? [], o.colour, w);
  wall(kit, [b, o.z1], [f, o.z0], o.y0, o.y1, flip(o.side, l), o.colour, w);
  // An end drawn in keeps its openings about the middle.
  const within = (a: readonly Opening[], half: number) => a.map((q) => ({ ...q, s: half + (q.s - o.hw) * (half / o.hw) }));
  wall(kit, [f, o.z0], [-f, o.z0], o.y0, o.y1, within(flip(o.front, o.hw * 2), f), o.colour, { ...w, lean: o.lean });
  wall(kit, [-b, o.z1], [b, o.z1], o.y0, o.y1, within(o.back ?? [], b), o.colour, w);
}

/** Points along the shell `drop` m under its rail, at the shell's own stations, `out` m off it square to its plan. */
export function strake(h: Hull, side: number, drop: number, n: number, out: number, deep = 0.8): THREE.Vector3[] {
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n - (0.62 * Math.sin((2 * Math.PI * i) / n)) / (2 * Math.PI);
    const top = h.sheer(-h.length / 2 + t * h.length);
    return h.along((top - drop + deep) / (top + deep), side, 0, t, t, 0)[0]!;
  });
  return pts.map((p, i) => {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n, i + 1)]!];
    const l = Math.hypot(b.z - a.z, b.x - a.x) || 1;
    return V(p.x + (side * out * Math.abs(b.z - a.z)) / l, p.y, p.z - (side * out * (b.x - a.x)) / l);
  });
}

/** A flat polygon at height y, `t` thick, from its outline seen from above (starboard side forward to aft, then port aft to forward). */
export function plate(kit: Kit, outline: readonly (readonly [number, number])[], y: number, t: number, colour: number, edge: number): void {
  const at = (q: readonly [number, number], yy: number) => V(q[0], yy, q[1]);
  const mid = outline.reduce((a, q) => a + q[1], 0) / outline.length;
  const n = outline.length;
  const top: THREE.Vector3[][] = [];
  const rim: THREE.Vector3[][] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [outline[i]!, outline[(i + 1) % n]!];
    top.push([at(b, y), at(a, y), V(0, y, mid)]);
    rim.push([at(a, y - t), at(a, y), at(b, y), at(b, y - t)]);
  }
  faces(kit, top, colour, true);
  faces(kit, rim, edge, true);
}

/** A long house that follows the deck's edge: its plan, starboard side from the front's corner aft (x, z), with the front's corners cut. */
export function longPlan(o: { z0: number; z1: number; n: number; cut: number; edge(z: number): number }): [number, number][] {
  const zs = Array.from({ length: o.n + 1 }, (_, i) => o.z0 + o.cut + ((o.z1 - o.z0 - o.cut) * i) / o.n);
  return [[o.edge(o.z0 + o.cut) * 0.7, o.z0], ...zs.map((z): [number, number] => [o.edge(z), z])];
}

/** The walls of a long house by its plan (`longPlan`), y0 to y1: `side` is what is in each panel of its length (panel 0 the cut corner), and a roof `over` m past them, its top at `roof`. */
export function longHouse(kit: Kit, plan: readonly (readonly [number, number])[], y0: number, y1: number, colour: number, o: { side(l: number, i: number): Opening[]; front: readonly Opening[]; back: readonly Opening[]; frame: number; deep?: number; roof: number; over?: number; t?: number; roofColour: number; edge: number }): void {
  const w = { frame: o.frame, deep: o.deep ?? 0.07 };
  for (let i = 0; i + 1 < plan.length; i++) {
    const [a, b] = [plan[i]!, plan[i + 1]!];
    const open = o.side(Math.hypot(b[0] - a[0], b[1] - a[1]), i);
    wall(kit, b, a, y0, y1, open, colour, w);
    wall(kit, [-a[0], a[1]], [-b[0], b[1]], y0, y1, open, colour, w);
  }
  const [f, k] = [plan[0]!, plan[plan.length - 1]!];
  wall(kit, f, [-f[0], f[1]], y0, y1, o.front, colour, w);
  wall(kit, [-k[0], k[1]], k, y0, y1, o.back, colour, w);
  const r = o.over ?? 0.1;
  const over = plan.map(([x, z], i): [number, number] => [x + r, i === 0 ? z - r : i === plan.length - 1 ? z + r : z]);
  plate(kit, [...over, ...over.map(([x, z]): [number, number] => [-x, z]).reverse()], o.roof, o.t ?? 0.1, o.roofColour, o.edge);
}

/** How wide a house may be at stations z0 and z1 and still stand inside her side at height y: `hw`, or less where she draws in. */
export function drawnIn(h: Hull, hw: number, y: number, z0: number, z1: number): [number, number] {
  return [z0, z1].map((z) => Math.min(hw, halfAt(h, y, z) - 0.1)) as [number, number];
}

/** Points spread evenly: n openings of a size along a wall of length l, `end` m clear at each end. */
export function spread(l: number, n: number, w: number, h: number, sill: number, kind: Opening['kind'] = 'glass', end = 0.45, colour?: number): Opening[] {
  return Array.from({ length: n }, (_, i) => ({ s: end + w / 2 + ((l - 2 * end - w) * (n > 1 ? i : 0.5)) / Math.max(1, n - 1), sill, w, h, kind, colour }));
}

/** A house's roof or a boat deck: a slab from z0 to z1, hw wide each side, its top at y, with a lip under its edge. */
export function slab(kit: Kit, z0: number, z1: number, hw: number, y: number, t: number, colour: number, edge = shade(colour, 0.8), ends: readonly [number, number] = [hw, hw]): void {
  const out = new Painted();
  const at = (z: number) => ends[0] + ((ends[1] - ends[0]) * (z - z0)) / (z1 - z0);
  const [f, k] = ends;
  const n = Math.max(2, Math.round((z1 - z0) / 1.6));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
    const col = shade(colour, 0.94 + 0.12 * hash(i, s + 5));
    if (s > 0) out.quad(V(0, y, a), V(0, y, b), V(at(b), y, b), V(at(a), y, a), col);
    else out.quad(V(-at(a), y, a), V(-at(b), y, b), V(0, y, b), V(0, y, a), col);
  }
  out.quad(V(-k, y - t, z1), V(k, y - t, z1), V(k, y, z1), V(-k, y, z1), edge);
  out.quad(V(f, y - t, z0), V(-f, y - t, z0), V(-f, y, z0), V(f, y, z0), edge);
  out.quad(V(k, y - t, z1), V(f, y - t, z0), V(f, y, z0), V(k, y, z1), edge);
  out.quad(V(-f, y - t, z0), V(-k, y - t, z1), V(-k, y, z1), V(-f, y, z0), edge);
  out.quad(V(-f, y - t, z0), V(f, y - t, z0), V(k, y - t, z1), V(-k, y - t, z1), shade(edge, 0.6));
  out.into(kit);
}

/** What is in a wheelhouse: the sole, the wheel on its pedestal, the binnacle, the telegraph, a locker and the chart shelf. */
export function wheelhouseInside(kit: Kit, z0: number, z1: number, hw: number, y: number, head: number): void {
  kit.box(hw * 2 - 0.2, 0.03, z1 - z0 - 0.2, P, 0x6b4f33, 0, y + 0.03, (z0 + z1) / 2);
  kit.box(hw * 2 - 0.2, 0.03, z1 - z0 - 0.2, P, 0xcfc8b4, 0, head - 0.03, (z0 + z1) / 2);
  const wz = z0 + Math.min(1.5, (z1 - z0) * 0.5);
  kit.box(0.24, 0.95, 0.24, P, VARNISH, 0, y + 0.5, wz - 0.18);
  kit.add(new THREE.TorusGeometry(0.42, 0.035, 5, 16), VMAT.gloss, 0x8a5426, place(0, y + 1.05, wz));
  kit.drawing(() => {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      kit.rod(V(0, y + 1.05, wz), V(Math.cos(a) * 0.56, y + 1.05 + Math.sin(a) * 0.56, wz), 0.018, VMAT.gloss, 0x8a5426, 4);
    }
    kit.box(hw * 2 - 0.5, 0.05, 0.3, P, VARNISH, 0, y + 0.95, z0 + 0.24);
  });
  // The binnacle ahead of the wheel, the telegraph to starboard: brass.
  drum(kit, 0.14, 0.12, 0.95, 8, VARNISH, 0, y + 0.5, wz - 0.72);
  kit.add(new THREE.SphereGeometry(0.17, 8, 5), VMAT.gloss, BRASS, place(0, y + 1.08, wz - 0.72));
  kit.add(new THREE.CylinderGeometry(0.05, 0.08, 0.95, 8), VMAT.gloss, BRASS, place(0.85, y + 0.5, wz - 0.5));
  kit.add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12).rotateX(Math.PI / 2), VMAT.gloss, BRASS, place(0.85, y + 1.08, wz - 0.5));
}

/** Guard rails: stanchions, a capping rail and two rods below. For near to. */
export function guardRail(kit: Kit, pts: readonly THREE.Vector3[], h = 0.95, colour = 0xe6e2d6, o: { every?: number; mid?: number; cap?: number } = {}): void {
  const every = o.every ?? 1.3;
  const mid = o.mid ?? 2;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const n = Math.max(1, Math.round(a.distanceTo(b) / every));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const p = a.clone().lerp(b, k / n);
      wire(kit, p, V(p.x, p.y + h, p.z), 0.022, colour, 4);
    }
    const up = (p: THREE.Vector3, d: number) => V(p.x, p.y + d, p.z);
    wire(kit, up(a, h), up(b, h), 0.034, o.cap ?? colour, 5);
    for (let k = 1; k <= mid; k++) wire(kit, up(a, (h * k) / (mid + 1)), up(b, (h * k) / (mid + 1)), 0.014, colour);
  }
}

// ------------------------------------------------------------------ gear

/** A funnel from y0 to y1 at (x, z), r0 at its foot and r1 at its head, raked aft by `rake` m, `long` its section's length over its breadth: the casing, its bands, the black top with a rim, the uptake's dark inside. */
export function funnel(kit: Kit, x: number, z: number, y0: number, y1: number, r0: number, r1: number, colour: number, o: { rake?: number; long?: number; top?: number; bands?: readonly [number, number, number][]; seg?: number } = {}): (y: number, a: number, out?: number) => THREE.Vector3 {
  const n = o.seg ?? 16;
  const long = o.long ?? 1;
  const rake = o.rake ?? 0;
  const H = y1 - y0;
  const at = (y: number, a: number, k = 0) => {
    const f = (y - y0) / H;
    const r = r0 + (r1 - r0) * f + k;
    return V(x + Math.cos(a) * r, y, z + rake * f + Math.sin(a) * r * long);
  };
  const out = new Painted();
  const top = o.top ?? 0.22;
  const cuts: [number, number, number][] = [[0, 1 - top, colour], [1 - top, 1, 0x17181a]];
  for (const b of o.bands ?? []) {
    for (let i = cuts.length - 1; i >= 0; i--) {
      const c = cuts[i]!;
      if (b[0] >= c[0] && b[1] <= c[1]) cuts.splice(i, 1, [c[0], b[0], c[2]], b, [b[1], c[1], c[2]]);
    }
  }
  const nrm = (a: number) => V(Math.cos(a) * long, 0.03, Math.sin(a)).normalize();
  for (const [f0, f1, c] of cuts) for (let k = 0; k < n; k++) {
    const [a, b] = [(k / n) * Math.PI * 2, ((k + 1) / n) * Math.PI * 2];
    // Soot runs down from the top, and rust up from the foot, on some of the plates.
    const tone = shade(c, 0.95 + 0.09 * hash(k, Math.round(f0 * 9)));
    out.quad(at(y0 + H * f0, b), at(y0 + H * f0, a), at(y0 + H * f1, a), at(y0 + H * f1, b), tone, [nrm(b), nrm(a), nrm(a), nrm(b)]);
  }
  for (let k = 0; k < n; k++) {
    const [a, b] = [(k / n) * Math.PI * 2, ((k + 1) / n) * Math.PI * 2];
    // The rim, and the inside of the casing down to the dark.
    out.quad(at(y1, b, 0.05), at(y1, a, 0.05), at(y1, a, -0.05), at(y1, b, -0.05), 0x2a2b2d);
    out.quad(at(y1 - 0.12, b, 0.05), at(y1 - 0.12, a, 0.05), at(y1, a, 0.05), at(y1, b, 0.05), 0x202123);
    out.quad(at(y1, b, -0.05), at(y1, a, -0.05), at(y1 - 0.5, a, -0.05), at(y1 - 0.5, b, -0.05), 0x0d0d0e);
    out.tri(at(y1 - 0.5, b, -0.05), at(y1 - 0.5, a, -0.05), V(x, y1 - 0.5, z + rake), 0x050505);
  }
  out.into(kit);
  kit.drawing(() => {
    // Her hoops, the rungs up her after side, the whistle and its pipe on the fore side, the guys.
    for (const f of [0.33, 0.62]) {
      const pts = Array.from({ length: n + 1 }, (_, k) => at(y0 + H * f, (k / n) * Math.PI * 2, 0.012));
      for (let k = 0; k < n; k++) wire(kit, pts[k]!, pts[k + 1]!, 0.02, shade(colour, 0.75));
    }
    for (let y = y0 + 0.4; y < y1 - 0.3; y += 0.36) {
      const [p, q] = [at(y, Math.PI / 2 - 0.16, 0.09), at(y, Math.PI / 2 + 0.16, 0.09)];
      wire(kit, p, q, 0.016, IRON);
      wire(kit, p, at(y, Math.PI / 2 - 0.16), 0.014, IRON);
      wire(kit, q, at(y, Math.PI / 2 + 0.16), 0.014, IRON);
    }
    const w = -Math.PI / 2;
    wire(kit, at(y0 + 0.2, w, 0.09), at(y0 + H * 0.8, w, 0.09), 0.035, 0x9a6a3a, 6);
    const wh = at(y0 + H * 0.8, w, 0.09);
    kit.add(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 8), VMAT.gloss, BRASS, place(wh.x, wh.y + 0.14, wh.z));
    kit.add(new THREE.SphereGeometry(0.07, 8, 4), VMAT.gloss, BRASS, place(wh.x, wh.y + 0.27, wh.z));
  });
  return at;
}

/** A clinker boat under davits, her keel at y, middle at (x, z): the boat with its canvas cover, chocks, the two davits, falls. `side` outboard. */
export function davitBoat(kit: Kit, x: number, y: number, z: number, side: number, l: number, deck: number, o: { hull?: number; cover?: number; davit?: number; swung?: number } = {}): void {
  const b = l * 0.36;
  const d = l * 0.17;
  const N = 8;
  const S = 6;
  const hullC = o.hull ?? 0xe9e5d9;
  const wide = (t: number) => (b / 2) * Math.max(0.04, Math.sin(Math.PI * clamp(0.04 + t * 0.92)) ** 0.55);
  const top = (t: number) => d * (1 + 0.32 * (2 * t - 1) ** 2);
  const pt = (i: number, k: number) => {
    const t = i / N;
    const a = (k / S) * Math.PI;
    const ends = 0.35 * d * (2 * t - 1) ** 4;
    return V(x - Math.cos(a) * wide(t), y + top(t) - Math.sin(a) ** 0.65 * (top(t) - ends), z - l / 2 + l * t);
  };
  const out = new Painted();
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < S; k++) out.quad(pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k), shade(hullC, k === 0 || k === S - 1 ? 1 : 0.9 + 0.04 * (k % 2)));
    const ridge = (j: number) => V(x, pt(j, 0).y + 0.03 + 0.26 * Math.sin((Math.PI * j) / N), pt(j, 0).z);
    const cover = shade(o.cover ?? 0x6d7257, 0.94 + 0.12 * hash(i, 2));
    out.quad(pt(i, 0), pt(i + 1, 0), ridge(i + 1), ridge(i), cover);
    out.quad(ridge(i), ridge(i + 1), pt(i + 1, S), pt(i, S), cover);
  }
  out.into(kit);
  const davit = o.davit ?? 0xe0dccf;
  for (const e of [-1, 1]) {
    const dz = z + e * l * 0.44;
    // Swung out she hangs clear of the side from davits that stand inboard of her; stowed, they stand outboard.
    const off = o.swung ? -side : side;
    const foot = V(x + off * (b / 2 + (o.swung ?? 0.12)), deck, dz);
    const head = V(x, y + d + 0.95, dz);
    const bend = [foot, V(foot.x, y + d * 0.9 + 0.35, dz), V(x + off * 0.42, y + d + 0.82, dz), head];
    for (let k = 0; k < 3; k++) kit.rod(bend[k]!, bend[k + 1]!, 0.055, P, davit, 5);
    // The chock she sits in.
    if (!o.swung) kit.box(0.09, y + 0.12 - deck, 0.1, P, 0x5a4632, x, (deck + y + 0.12) / 2, z + e * l * 0.24);
    kit.drawing(() => {
      const hook = V(x, y + top(0.5 + e * 0.44) + 0.05, dz);
      for (const k of [-0.05, 0.05]) wire(kit, V(head.x, head.y, dz + k), V(hook.x, hook.y, dz + k * 0.6), 0.012, ROPE);
      for (const p of [head, hook]) kit.box(0.1, 0.16, 0.12, P, 0x5a4632, p.x, p.y, p.z);
      wire(kit, head, V(foot.x, deck + 0.9, dz), 0.012, ROPE);
      kit.box(0.08, 0.3, 0.16, P, ROPE, foot.x + side * 0.05, deck + 0.85, dz);
      if (!o.swung) kit.box(b * 0.8, 0.1, 0.09, P, 0x5a4632, x, y + 0.1, z + e * l * 0.24);
      drum(kit, 0.1, 0.1, 0.05, 8, IRON, foot.x, deck + 0.03, dz);
    });
  }
  kit.drawing(() => {
    // The grab lines looped along her sides, the strakes' lands, the cover's lacing.
    for (const s of [0, S]) for (let i = 1; i + 1 < N; i++) {
      const [p, q] = [pt(i, s), pt(i + 1, s)];
      const m = p.clone().lerp(q, 0.5);
      const o1 = s ? 0.03 : -0.03;
      wire(kit, V(p.x + o1, p.y - 0.06, p.z), V(m.x + o1, m.y - 0.2, m.z), 0.011, ROPE);
      wire(kit, V(m.x + o1, m.y - 0.2, m.z), V(q.x + o1, q.y - 0.06, q.z), 0.011, ROPE);
    }
    for (const k of [1, S - 1]) for (let i = 0; i < N; i++) wire(kit, pt(i, k), pt(i + 1, k), 0.012, shade(hullC, 0.75));
  });
}

/** A cargo winch on its bed at (x, y, z), its barrel across the ship: bed, barrel, warping ends, gears, and near to its cylinders and levers. */
export function winch(kit: Kit, x: number, y: number, z: number, face: number, colour = 0x4b5a50): void {
  kit.box(1.5, 0.12, 1.2, P, IRON, x, y + 0.06, z);
  for (const s of [-1, 1]) kit.box(0.09, 0.75, 0.9, P, colour, x + s * 0.55, y + 0.48, z);
  const X = V(1, 0, 0);
  drum(kit, 0.24, 0.24, 1.0, 10, 0x6e5b40, x, y + 0.62, z, X);
  for (const s of [-1, 1]) drum(kit, 0.2, 0.26, 0.26, 10, IRON, x + s * 0.76, y + 0.62, z, V(s, 0, 0));
  drum(kit, 0.42, 0.42, 0.08, 14, shade(colour, 0.8), x + 0.44, y + 0.55, z + face * 0.1, X);
  kit.drawing(() => {
    for (const s of [-1, 1]) {
      drum(kit, 0.14, 0.14, 0.45, 8, colour, x + s * 0.68, y + 0.34, z - face * 0.35, V(0, 0.3, 1));
      wire(kit, V(x + s * 0.68, y + 0.36, z - face * 0.12), V(x + s * 0.68, y + 0.6, z + face * 0.02), 0.03, 0xa9adae, 5);
    }
    // Turns of wire on the barrel, the brake's wheel, the driver's levers, the steam pipe.
    for (let k = -4; k <= 3; k++) kit.add(new THREE.TorusGeometry(0.25, 0.014, 3, 10).rotateY(Math.PI / 2), P, 0x5b5044, place(x + k * 0.1, y + 0.62, z));
    for (const d of [0, 0.12]) wire(kit, V(x - 0.3 + d, y + 0.12, z + face * 0.55), V(x - 0.3 + d, y + 0.95, z + face * 0.62), 0.018, 0xa9adae, 4);
    kit.add(new THREE.TorusGeometry(0.17, 0.02, 4, 10), P, 0x8a2a20, place(x + 0.25, y + 0.92, z + face * 0.6));
    kit.box(0.34, 0.03, 0.02, P, 0x8a2a20, x + 0.25, y + 0.92, z + face * 0.6);
    wire(kit, V(x + 0.25, y + 0.92, z + face * 0.62), V(x + 0.25, y + 0.62, z), 0.02, IRON, 4);
    wire(kit, V(x - 0.7, y + 0.16, z - face * 0.6), V(x + 0.7, y + 0.16, z - face * 0.6), 0.045, 0x8f8b80, 6);
  });
}

/** The windlass at (0, y, z): two gypsies and warping ends on one shaft over its bitts, the cables running forward to the hawse pipes. */
export function windlass(kit: Kit, y: number, z: number, w: number, hawse: number): void {
  const X = V(1, 0, 0);
  kit.box(w + 0.3, 0.1, 0.9, P, IRON, 0, y + 0.05, z);
  for (const s of [-1, 0, 1]) kit.box(0.14, 0.75, 0.55, P, 0x4b5a50, (s * w) / 2.6, y + 0.42, z);
  drum(kit, 0.09, 0.09, w + 0.5, 8, 0x6a6d6e, 0, y + 0.55, z, X);
  for (const s of [-1, 1]) {
    drum(kit, 0.32, 0.32, 0.2, 12, IRON, s * w * 0.22, y + 0.55, z, X);
    drum(kit, 0.17, 0.24, 0.3, 10, 0x6a6d6e, s * (w / 2 + 0.24), y + 0.55, z, V(s, 0, 0));
  }
  kit.drawing(() => {
    for (const s of [-1, 1]) {
      for (const d of [-0.11, 0.11]) kit.add(new THREE.TorusGeometry(0.33, 0.035, 4, 12).rotateY(Math.PI / 2), P, 0x3b3f41, place(s * w * 0.22 + d, y + 0.55, z));
      // The cable: up from the pipe, over the gypsy and down to the locker.
      const top = V(s * w * 0.22, y + 0.88, z);
      const pipe = V(s * w * 0.3, y + 0.05, z - hawse);
      const n = Math.round(top.distanceTo(pipe) / 0.17);
      const yaw = Math.atan2(pipe.x - top.x, pipe.z - top.z);
      for (let k = 0; k <= n; k++) {
        const p = top.clone().lerp(pipe, k / n);
        kit.add(new THREE.BoxGeometry(k % 2 ? 0.04 : 0.11, k % 2 ? 0.11 : 0.04, 0.2), P, 0x3a3230, place(p.x, p.y, p.z, yaw));
      }
      drum(kit, 0.2, 0.17, 0.1, 10, IRON, pipe.x, y + 0.05, pipe.z);
    }
    kit.add(new THREE.TorusGeometry(0.2, 0.02, 4, 12), P, 0x8a2a20, place(0, y + 0.9, z + 0.36));
  });
}

/** A cargo hatch whose tarpaulin's top is at y1: the coaming with its stays, the tarpaulin over it, and near to the battens, cleats and wedges round it. */
export function cargoHatch(kit: Kit, x: number, z: number, w: number, l: number, y0: number, y1: number, colour: number, canvas: number): void {
  const lip = y1 - 0.26;
  kit.box(w, lip - y0, l, P, colour, x, (y0 + lip) / 2, z);
  kit.box(w + 0.05, y1 - lip, l + 0.05, P, canvas, x, (lip + y1) / 2, z);
  kit.drawing(() => {
    for (const s of [-1, 1]) {
      kit.box(0.03, 0.09, l + 0.1, P, IRON, x + s * (w / 2 + 0.045), lip + 0.06, z);
      kit.box(w + 0.1, 0.09, 0.03, P, IRON, x, lip + 0.06, z + s * (l / 2 + 0.045));
      for (let d = -l / 2 + 0.35; d < l / 2; d += 0.62) {
        kit.box(0.09, 0.16, 0.05, P, 0x4b4f50, x + s * (w / 2 + 0.07), lip + 0.06, z + d);
        kit.box(0.05, 0.06, 0.16, P, 0xa98c58, x + s * (w / 2 + 0.08), lip + 0.07, z + d + 0.09);
      }
      for (let d = -w / 2 + 0.35; d < w / 2; d += 0.62) kit.box(0.05, 0.16, 0.09, P, 0x4b4f50, x + d, lip + 0.06, z + s * (l / 2 + 0.07));
      for (let d = -l / 2 + 0.7; d < l / 2; d += 1.35) faces(kit, [[V(x + s * w / 2, y0, z + d), V(x + s * (w / 2 + 0.2), y0, z + d), V(x + s * w / 2, lip - 0.05, z + d)]], shade(colour, 0.85), true);
    }
  });
}

/** A stack of sawn timber on deck, its top at y1: packs of planks of several lengths, laid fore and aft, chained down. */
export function timberStack(kit: Kit, x: number, z: number, w: number, l: number, y0: number, y1: number, seed = 1): void {
  const TONES = [0xb99c69, 0xc6ab78, 0xaa8d5b, 0xbfa06a, 0xb28f55];
  const nx = Math.round(w / 1.3);
  const nz = 2;
  const pw = w / nx;
  const pl = l / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const e = 0.18 * (hash(i + seed, k) - 0.5);
    const cx = x - w / 2 + pw * (i + 0.5);
    const cz = z - l / 2 + pl * (k + 0.5) + e;
    const c = TONES[Math.floor(hash(i * 3 + seed, k) * TONES.length)]!;
    kit.box(pw - 0.05, y1 - y0 - 0.03, pl - 0.12, P, c, cx, (y0 + y1) / 2 - 0.015, cz);
    kit.drawing(() => {
      // The planks: their edges on the top, and their ends at the stack's ends, no two of a tone.
      const m = 5;
      for (let j = 0; j < m; j++) {
        const px = cx - (pw - 0.05) / 2 + ((pw - 0.05) * (j + 0.5)) / m;
        const d = 0.22 * (hash(j + i * 7, k + seed) - 0.5);
        kit.box((pw - 0.05) / m - 0.02, 0.035, pl - 0.16 + d, P, shade(TONES[(i + j + k) % 5]!, 0.92 + 0.16 * hash(j, i)), px, y1 - 0.012, cz + d / 2);
        const end = k ? 1 : -1;
        for (let q = 0; q < 4; q++) kit.box((pw - 0.05) / m - 0.02, (y1 - y0) / 4 - 0.025, 0.05, P, shade(0xd0b683, 0.85 + 0.25 * hash(j + q * 5, i + k)), px, y0 + ((y1 - y0) * (q + 0.5)) / 4, cz + end * ((pl - 0.12) / 2 + 0.05 * hash(j, q + i)));
      }
      const outer = i === 0 ? -1 : i === nx - 1 ? 1 : 0;
      if (outer) for (let q = 1; q < 4; q++) kit.box(0.02, 0.018, pl - 0.14, P, 0x6a5433, cx + outer * ((pw - 0.05) / 2 + 0.004), y0 + ((y1 - y0) * q) / 4, cz);
    });
  }
  kit.drawing(() => {
    for (const f of [-0.36, -0.12, 0.12, 0.36]) {
      const zz = z + f * l;
      wire(kit, V(x - w / 2 - 0.02, y1 + 0.015, zz), V(x + w / 2 + 0.02, y1 + 0.015, zz), 0.022, 0x3a3634, 4);
      for (const s of [-1, 1]) {
        wire(kit, V(x + s * (w / 2 + 0.02), y1 + 0.01, zz), V(x + s * (w / 2 + 0.4), y0 - 0.75, zz), 0.022, 0x3a3634, 4);
        kit.box(0.07, 0.24, 0.07, P, 0x7a4a26, x + s * (w / 2 + 0.2), (y0 + y1) / 2 - 0.35, zz);
      }
    }
  });
}

/** A skylight or an engine casing's top with its lids part open: at (x, y, z), w by l by h. */
export function skylight(kit: Kit, x: number, y: number, z: number, w: number, l: number, h: number, colour: number): void {
  kit.box(w, h * 0.55, l, P, colour, x, y + h * 0.275, z);
  const out = new Painted();
  const [a, b] = [y + h * 0.55, y + h];
  for (const s of [-1, 1]) {
    const q = [V(x + (s * w) / 2, a, z - l / 2), V(x + (s * w) / 2, a, z + l / 2), V(x, b, z + l / 2), V(x, b, z - l / 2)];
    if (s > 0) out.quad(q[3]!, q[2]!, q[1]!, q[0]!, colour);
    else out.quad(q[0]!, q[1]!, q[2]!, q[3]!, colour);
  }
  out.tri(V(x - w / 2, a, z + l / 2), V(x + w / 2, a, z + l / 2), V(x, b, z + l / 2), colour);
  out.tri(V(x + w / 2, a, z - l / 2), V(x - w / 2, a, z - l / 2), V(x, b, z - l / 2), colour);
  out.into(kit);
  const n = Math.max(2, Math.round(l / 0.6));
  const tilt = Math.atan2(h * 0.45, w / 2);
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) kit.add(new THREE.BoxGeometry(w * 0.34, 0.03, (l / n) * 0.68), VMAT.glass, GLASS, place(x + s * w * 0.25, (a + b) / 2 + 0.015, z - l / 2 + (l * (k + 0.5)) / n, 0, 0, -s * tilt));
}

/** Shrouds with ratlines from a mast at (0, y1, z) to the rail each side: near to. */
export function shrouds(kit: Kit, y1: number, z: number, x: number, y0: number, spreadZ: readonly number[], colour = IRON, rat = true): void {
  for (const s of [-1, 1]) {
    const top = V(s * 0.1, y1, z);
    const feet = spreadZ.map((d) => V(s * x, y0, z + d));
    for (const f of feet) wire(kit, top, f, 0.014, colour);
    if (rat && feet.length > 1) for (let y = y0 + 0.5; y < y0 + (y1 - y0) * 0.8; y += 0.42) {
      const f = (y - y0) / (y1 - y0);
      wire(kit, feet[0]!.clone().lerp(top, f), feet[feet.length - 1]!.clone().lerp(top, f), 0.009, colour);
    }
    for (const f of feet) kit.box(0.05, 0.3, 0.06, P, DARK, f.x, f.y + 0.15, f.z);
  }
}

/** A lamp screen on a house's side: the board, painted red to port or green to starboard, the lamp in it. */
export function sideLamp(kit: Kit, x: number, y: number, z: number, side: number): void {
  const c = side > 0 ? 0x1f6b3a : 0x9c2a22;
  kit.box(0.05, 0.4, 0.9, P, c, x, y, z);
  kit.box(0.3, 0.4, 0.04, P, shade(c, 0.8), x + side * 0.14, y, z + 0.42);
  kit.add(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 8), VMAT.gloss, BRASS, place(x + side * 0.13, y - 0.02, z + 0.26));
}

// ------------------------------------------------------------------ paddles

export interface PaddleBox {
  /** The axle over the water, the casing's radius, and the height its face comes down to (the wheel is seen under it). */
  hub: number;
  r: number;
  foot: number;
  /** The casing's inner and outer faces from the middle line. */
  xi: number;
  xo: number;
  /** The slots: how many, from this radius to that; and the arc her name is on, between them and the rim. */
  slots: number;
  s0: number;
  s1: number;
  face: number;
  rim: number;
  roof: number;
  boss: number;
}

/**
 * A paddle box: the curved casing in planks, the face with its slots cut through in a fan (the wheel turns behind them),
 * the rim, the boss at the hub. `side` +1 starboard. The angle runs from forward over the top to aft.
 */
export function paddleBox(kit: Kit, side: number, b: PaddleBox): void {
  const { hub, r, foot, xo, xi } = b;
  const out = new Painted();
  const at = (x: number, a: number, k: number) => V(side * x, hub + Math.sin(a) * k, -Math.cos(a) * k);
  const q = (p: THREE.Vector3[], c: number, flip = false) => {
    const f = side > 0 !== flip ? p : [...p].reverse();
    out.quad(f[0]!, f[1]!, f[2]!, f[3]!, c);
  };
  const N = 20;
  for (let i = 0; i < N; i++) {
    const [a, c] = [(Math.PI * i) / N, (Math.PI * (i + 1)) / N];
    // The casing's planks run fore and aft over the wheel; inside it is dark and wet.
    q([at(xi, a, r), at(xi, c, r), at(xo, c, r), at(xo, a, r)], shade(b.roof, 0.9 + 0.16 * hash(i, 31)));
    q([at(xi, a, r - 0.06), at(xo, a, r - 0.06), at(xo, c, r - 0.06), at(xi, c, r - 0.06)], 0x17150f);
    // The rim, proud of the face.
    q([at(xo + 0.05, a, r - 0.15), at(xo + 0.05, a, r + 0.05), at(xo + 0.05, c, r + 0.05), at(xo + 0.05, c, r - 0.15)], b.rim);
    q([at(xo + 0.05, a, r + 0.05), at(xo - 0.12, a, r + 0.05), at(xo - 0.12, c, r + 0.05), at(xo + 0.05, c, r + 0.05)], shade(b.rim, 1.15));
    // The face from the slots out to the rim, and in to the hub.
    q([at(xo, a, b.s1), at(xo, a, r), at(xo, c, r), at(xo, c, b.s1)], b.face);
    q([at(xo, a, 0), at(xo, a, b.s0), at(xo, c, b.s0), at(xo, c, 0)], shade(b.face, 0.97));
  }
  // The fan: a panel, a slot, a panel; each slot with its two cheeks.
  const n = b.slots;
  const step = Math.PI / (n + 0.6);
  const lead = (Math.PI - step * n) / 2;
  const open = step * 0.52;
  let from = 0;
  const panel = (a0: number, a1: number) => {
    const k = Math.max(1, Math.round((a1 - a0) / 0.2));
    for (let i = 0; i < k; i++) {
      const [a, c] = [a0 + ((a1 - a0) * i) / k, a0 + ((a1 - a0) * (i + 1)) / k];
      q([at(xo, a, b.s0), at(xo, a, b.s1), at(xo, c, b.s1), at(xo, c, b.s0)], b.face);
    }
  };
  for (let k = 0; k < n; k++) {
    const mid = lead + step * (k + 0.5);
    const [a, c] = [mid - open / 2, mid + open / 2];
    panel(from, a);
    q([at(xo, a, b.s0), at(xo - 0.09, a, b.s0), at(xo - 0.09, a, b.s1), at(xo, a, b.s1)], shade(b.face, 0.62), true);
    q([at(xo, c, b.s0), at(xo - 0.09, c, b.s0), at(xo - 0.09, c, b.s1), at(xo, c, b.s1)], shade(b.face, 0.62));
    from = c;
  }
  panel(from, Math.PI);
  // Below the hub's level: the face carried straight down, the casing's ends.
  if (hub > foot) {
    q([V(side * xo, foot, r), V(side * xo, foot, -r), V(side * xo, hub, -r), V(side * xo, hub, r)], b.face);
    for (const e of [-1, 1]) q([V(side * xi, foot, e * r), V(side * xo, foot, e * r), V(side * xo, hub, e * r), V(side * xi, hub, e * r)], b.roof, e < 0);
  }
  out.into(kit);
  // The boss: a half-round board, a band and a disc.
  for (const [k, c, o] of [[b.s0 * 0.86, b.boss, 0.05], [b.s0 * 0.5, shade(b.face, 1), 0.08], [b.s0 * 0.36, b.boss, 0.1]] as const) {
    const fan: THREE.Vector3[] = Array.from({ length: 13 }, (_, i) => at(xo + o, (Math.PI * i) / 12, k));
    const run = fan.slice(0, 12).map((p, i) => [p, fan[i + 1]!, fan[i + 1]!.clone().setX(side * (xo - 0.01)), p.clone().setX(side * (xo - 0.01))]);
    faces(kit, run, shade(c, 0.75), true);
    faces(kit, [side > 0 ? fan : [...fan].reverse()], c);
  }
  kit.drawing(() => {
    // Beads round the slots' two ends and up between them, the casing's straps, the step rungs up its after side.
    for (const [k, w] of [[b.s0, 0.03], [b.s1, 0.03], [r - 0.18, 0.02]] as const) for (let i = 0; i < 18; i++) wire(kit, at(xo + 0.02, (Math.PI * i) / 18, k), at(xo + 0.02, (Math.PI * (i + 1)) / 18, k), w, shade(b.face, 0.86), 4);
    for (const x of [xi + 0.1, (xi + xo) / 2]) for (let i = 0; i < 18; i++) wire(kit, at(x, (Math.PI * i) / 18, r + 0.015), at(x, (Math.PI * (i + 1)) / 18, r + 0.015), 0.025, shade(b.roof, 0.7), 4);
    for (let a = Math.PI * 0.62; a < Math.PI * 0.98; a += 0.32 / r) wire(kit, at((xi + xo) / 2 - 0.22, a, r + 0.08), at((xi + xo) / 2 + 0.22, a, r + 0.08), 0.02, IRON, 4);
  });
}

/** A pair of paddle wheels about their axle (the part's own middle), ±x0 to ±x1: the arms, two rims a side and the floats. */
export function paddleWheels(kit: Kit, r: number, x0: number, x1: number, n: number, hub = 0, colour = 0x7a2a22): void {
  for (const s of [-1, 1]) {
    for (const x of [x0 + 0.12, x1 - 0.12]) {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const c = ((k + 1) / n) * Math.PI * 2;
        const p = (b: number, q: number) => V(s * x, hub + Math.sin(b) * q, Math.cos(b) * q);
        kit.rod(p(a, 0.25), p(a, r * 0.95), 0.05, P, colour, 4);
        kit.rod(p(a, r * 0.7), p(c, r * 0.7), 0.045, P, colour, 4);
      }
      drum(kit, 0.34, 0.34, 0.16, 10, IRON, s * x, hub, 0, V(1, 0, 0));
    }
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const g = new THREE.BoxGeometry(x1 - x0, 0.07, r * 0.24);
      g.rotateX(-a + Math.PI / 2 - 0.35);
      kit.add(g, P, shade(0x8a6a48, 0.85 + 0.2 * hash(k, s + 3)), place(s * (x0 + x1) / 2, hub + Math.sin(a) * r * 0.88, Math.cos(a) * r * 0.88));
    }
  }
}

// ------------------------------------------------------------------ letters

/** Capitals as strokes on a grid 4 wide and 6 high. */
const GLYPHS: Record<string, readonly (readonly number[])[]> = {
  A: [[0, 0, 2, 6, 4, 0], [0.8, 2.2, 3.2, 2.2]],
  B: [[0, 0, 0, 6, 2.8, 6, 3.7, 5.2, 3.7, 4, 2.8, 3.2, 0, 3.2], [2.8, 3.2, 4, 2.3, 4, 0.9, 3, 0, 0, 0]],
  C: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1]],
  D: [[0, 0, 0, 6, 2.6, 6, 4, 4.6, 4, 1.4, 2.6, 0, 0, 0]],
  E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3.1, 3, 3.1]],
  F: [[0, 0, 0, 6, 4, 6], [0, 3.1, 3, 3.1]],
  G: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2.7, 2.4, 2.7]],
  H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  I: [[2, 0, 2, 6]],
  K: [[0, 0, 0, 6], [4, 6, 0, 2.6], [1.3, 3.7, 4, 0]],
  L: [[0, 6, 0, 0, 4, 0]],
  M: [[0, 0, 0, 6, 2, 2, 4, 6, 4, 0]],
  N: [[0, 0, 0, 6, 4, 0, 4, 6]],
  O: [[1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0]],
  P: [[0, 0, 0, 6, 3, 6, 4, 5.1, 4, 3.8, 3, 2.9, 0, 2.9]],
  R: [[0, 0, 0, 6, 3, 6, 4, 5.1, 4, 4, 3, 3.1, 0, 3.1], [1.9, 3.1, 4, 0]],
  S: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 4, 1, 3.2, 3, 2.8, 4, 2, 4, 1, 3, 0, 1, 0, 0, 1]],
  T: [[2, 0, 2, 6], [0, 6, 4, 6]],
  U: [[0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 6]],
  V: [[0, 6, 2, 0, 4, 6]],
  W: [[0, 6, 1, 0, 2, 4, 3, 0, 4, 6]],
  Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]],
  // (ships2) Russian capitals: А, В, К and Р are drawn as the letters they look like.
  З: [[0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 3, 3.1, 1.4, 3.1], [3, 3.1, 4, 2.2, 4, 1, 3, 0, 1, 0, 0, 1]],
};
for (const [ru, en] of [['А', 'A'], ['В', 'B'], ['К', 'K'], ['Р', 'P']] as const) GLYPHS[ru] = GLYPHS[en]!;

/**
 * A name in painted capitals, `wide` m from its first letter to its last and `tall` high: `at(u, v)` puts a point u along
 * the line (0 its left end) and v up it on the ship. Cut as paint, so it is sharp at a gull's distance and costs no draw.
 */
export function painted(kit: Kit, text: string, wide: number, tall: number, colour: number, at: (u: number, v: number) => THREE.Vector3): void {
  const cell = wide / (text.length * 5.6 - 1.6);
  // Gull Britannia: (signs) a dark letter has a heavier brush than a light one: on Ultra the edge of a thin dark stroke is
  // joined with the white beside it before the picture is toned, and the paddle box's name went to a faint grey.
  const dark = ((colour >> 16) & 255) + ((colour >> 8) & 255) + (colour & 255) < 240;
  const w = Math.min(cell * (dark ? 1.5 : 0.95), tall * (dark ? 0.2 : 0.13));
  const polys: THREE.Vector3[][] = [];
  [...text].forEach((ch, i) => {
    const x = i * 5.6 * cell;
    for (const line of GLYPHS[ch] ?? []) for (let k = 0; k + 3 < line.length; k += 2) {
      const [ax, ay, bx, by] = [x + line[k]! * cell, (line[k + 1]! / 6) * tall, x + line[k + 2]! * cell, (line[k + 3]! / 6) * tall];
      const l = Math.hypot(bx - ax, by - ay) || 1;
      const [ux, uy] = [(bx - ax) / l, (by - ay) / l];
      const h = w / 2;
      polys.push([at(ax - ux * h - uy * h, ay - uy * h + ux * h), at(ax - ux * h + uy * h, ay - uy * h - ux * h), at(bx + ux * h + uy * h, by + uy * h - ux * h), at(bx + ux * h - uy * h, by + uy * h + ux * h)]);
    }
  });
  faces(kit, polys, colour, true);
}

/** Her name painted on the shell each side: `wide` m about z, its foot `drop` under the rail, or at the height `foot` gives. */
export function nameOnShell(kit: Kit, h: Hull, text: string, z: number, wide: number, tall: number, drop: number, colour: number, foot?: number): void {
  for (const side of [-1, 1]) painted(kit, text, wide, tall, colour, (u, v) => {
    const zz = z - side * (u - wide / 2);
    const y = (foot ?? h.sheer(zz) - drop) + v;
    return V(side * (halfAt(h, y, zz) + 0.02), y, zz);
  });
}

/**
 * (ships2) The larger ships are solid by what is drawn of them, read in slices of this length (m) and not of a metre: at a metre a
 * funnel's height reached up to a metre before it and abaft it (solidShapes.ts reads `userData.solidSlice`).
 */
export const SOLID_SLICE = 0.4;

/** Gear drawn near to only that is solid all the same (a skylight, a windlass): its shape goes in twice, once to be met. */
export function metAndDrawn(kit: Kit, make: () => void): void {
  kit.solid(make);
  make();
}
