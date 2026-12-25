import * as THREE from 'three';
import { KIT_FACE, type Kit } from '../landmarks';
import { Bits } from './close'; // Gull Britannia: (fronts)
import { addChurchPost, addTowerCloth } from './churchPosts';

/**
 * Gull Britannia (churches): the churches and chapels of 1967 drawn as themselves (docs/1967/churches.md). Geometry
 * only, in the landmark kit's two meshes (no new draw calls): `kit` is the solid `landmark-details`, which the bake
 * reads; `kit.thin` is `landmark-fine`, drawing only.
 *
 *  - Windows in stone: a dressed surround, dark leaded glass, mullions, a transom, tracery in the head (Perpendicular
 *    mullions run up into it; intersecting tracery is arcs struck from each mullion at the main arch's radius; a
 *    roundel; Y-tracery), the sill and a hood mould with its label stops. Drawn on the wall in geometry, not in the
 *    wall's shader, so that they read from 30 m and from 3 m alike.
 *  - Buttresses in two stages with weathered offsets; a plinth; gable copings with kneelers; apex crosses and crested
 *    ridges (drawing only); doors, a famous one with its ironwork; porches; parapets with merlons a gull can stand
 *    between.
 *  - Towers' furniture: weathervanes and a flagstaff (drawing only, but posts in the collision: churchPosts.ts).
 *  - Churchyards: headstones and chest tombs (drawing only: too small to perch on, and as baked bumps they would
 *    snag a walking gull), a flagged path.
 *
 * Nothing here imports a value from ../landmarks (that module imports ./churchPlan, which imports this one), so the
 * small plan helpers it needs are its own.
 */

type P = [number, number];
const DEG = Math.PI / 180;

export const GLASS = 0x1e252b;
const LEAD_LINE = 0x2f3336;
const OAK = 0x4a3324;
const IRON = 0x17181a;
const GILT = 0xb58f3a;

// ------------------------------------------------------------------ plan helpers (as src/render/landmarks.ts)

/** Outward unit normal (e, n) of a counter-clockwise ring's edge a→b. */
export function outwardOf(a: P, b: P): P {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
}

/** Bearing (deg) of a footprint's long axis (principal axis of its vertices), as landmarks.ts longAxisDeg. */
export function axisDeg(ring: readonly P[]): number {
  const n = ring.length;
  const ce = ring.reduce((a, p) => a + p[0], 0) / n;
  const cn = ring.reduce((a, p) => a + p[1], 0) / n;
  let see = 0;
  let snn = 0;
  let sen = 0;
  for (const [e, nn] of ring) {
    see += (e - ce) ** 2;
    snn += (nn - cn) ** 2;
    sen += (e - ce) * (nn - cn);
  }
  const th = 0.5 * Math.atan2(2 * sen, see - snn);
  return ((((90 - (th * 180) / Math.PI) % 180) + 180) % 180);
}

/** The longest edge whose outward normal is within `tol` of the bearing `deg`. */
export function edgeFacing(ring: readonly P[], deg: number, tol = 45): [P, P] {
  let best: [P, P] = [ring[0]!, ring[1]!];
  let bestLen = -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const [oe, on] = outwardOf(a, b);
    const az = (Math.atan2(oe, on) * 180) / Math.PI;
    const off = Math.abs(((az - deg + 540) % 360) - 180);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (off <= tol && len > bestLen) {
      best = [a, b];
      bestLen = len;
    }
  }
  return best;
}

function insideRing(ring: readonly P[], e: number, n: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!;
    const b = ring[j]!;
    if (a[1] > n !== b[1] > n && e < ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

function distToRing(ring: readonly P[], e: number, n: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const dx = b[0] - a[0];
    const dn = b[1] - a[1];
    const l = dx * dx + dn * dn || 1;
    const t = Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dn) / l));
    best = Math.min(best, Math.hypot(e - a[0] - t * dx, n - a[1] - t * dn));
  }
  return best;
}

/** A small deterministic hash in [0, 1) (no Math.random: the same churchyard on every load and both presets). */
function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** sRGB colour a little lighter or darker (k > 1 lighter). */
export function shade(hex: number, k: number): number {
  const c = (sh: number) => Math.max(0, Math.min(255, Math.round(((hex >> sh) & 255) * k)));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

// ------------------------------------------------------------------ the gabled roof the town draws

/**
 * The roof the town's generator puts on a landmark with `shape: 'g'` (src/render/dart.ts buildBuildings): the ridge on
 * the long axis across the middle of the footprint, the eaves as the landmark's heights give them (else the rule for a
 * church), the ridge no higher than the top; every wall rises to the roof's line. `at` is the roof's height over a
 * point, so that a window, a coping or a cross is placed by the roof that is drawn.
 */
export interface RoofModel {
  brg: number;
  eaves: number;
  ridge: number;
  /** Across the axis (m), as dart.ts measures it, and its middle and half-width. */
  across(q: P): number;
  along(q: P): number;
  mid: number;
  half: number;
  at(q: P): number;
  /** Where the ridge meets the ring (two points), if it does so twice. */
  ridgeEnds?: [P, P];
  /** Unit vector (e, n) towards the east end. */
  east: P;
}

export function roofModel(ring: readonly P[], base: number, top: number, eavesGiven?: number): RoofModel {
  const brg = axisDeg(ring);
  const d = brg * DEG;
  const across = (q: P) => q[0] * Math.cos(d) - q[1] * Math.sin(d);
  const along = (q: P) => q[0] * Math.sin(d) + q[1] * Math.cos(d);
  const vs = ring.map(across);
  const width = Math.max(...vs) - Math.min(...vs);
  const eaves = eavesGiven ?? base + Math.min(8, Math.max(4, 0.45 * (top - base)));
  const ridge = Math.min(top, eaves + 0.35 * width);
  const mid = (Math.min(...vs) + Math.max(...vs)) / 2;
  const half = width / 2 || 1;
  const at = (q: P) => eaves + (ridge - eaves) * Math.max(0, 1 - Math.abs(across(q) - mid) / half);
  const ends: P[] = [];
  for (let i = 0; i < ring.length; i++) {
    const p0 = ring[i]!;
    const p1 = ring[(i + 1) % ring.length]!;
    const a = across(p0) - mid;
    const c = across(p1) - mid;
    if (Math.abs(a) < 1e-6) ends.push(p0);
    else if (a * c < 0) {
      const f = a / (a - c);
      ends.push([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
    }
  }
  const east: P = Math.sin(d) > 0 ? [Math.sin(d), Math.cos(d)] : [-Math.sin(d), -Math.cos(d)];
  return { brg, eaves, ridge, across, along, mid, half, at, ridgeEnds: ends.length === 2 ? [ends[0]!, ends[1]!] : undefined, east };
}

// ------------------------------------------------------------------ a wall's frame

interface Wall {
  a: P;
  b: P;
  len: number;
  ue: number;
  un: number;
  oe: number;
  on: number;
  /** Outward bearing (deg, 0…360). */
  az: number;
}

function wallOf(a: P, b: P): Wall {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ue = (b[0] - a[0]) / len;
  const un = (b[1] - a[1]) / len;
  const az = ((Math.atan2(un, -ue) * 180) / Math.PI + 360) % 360;
  return { a, b, len, ue, un, oe: un, on: -ue, az };
}

/** Local space of a wall: x along a→b from a (m), y up (m ODN), z out of the wall (m). */
function frame(w: Wall, dz = 0): THREE.Matrix4 {
  return new THREE.Matrix4()
    .makeBasis(new THREE.Vector3(w.ue, 0, -w.un), new THREE.Vector3(0, 1, 0), new THREE.Vector3(w.oe, 0, -w.on))
    .setPosition(w.a[0] + w.oe * dz, 0, -(w.a[1] + w.on * dz));
}

function pointOn(w: Wall, u: number, out = 0): P {
  return [w.a[0] + w.ue * u + w.oe * out, w.a[1] + w.un * u + w.on * out];
}

/** A box in a wall's frame: centred at x along, from y0 up h, from z0 to z1 out. */
function wbox(kit: Kit, M: THREE.Matrix4, x: number, y0: number, w: number, h: number, z0: number, z1: number, hex: number): void {
  kit.add(new THREE.BoxGeometry(w, h, z1 - z0).translate(x, y0 + h / 2, (z0 + z1) / 2), M, hex);
}

/** A moulding along a polyline in a wall's frame (x, y), `t` thick, from z0 to z1 out. */
function strip(kit: Kit, M: THREE.Matrix4, pts: readonly P[], t: number, z0: number, z1: number, hex: number): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1e-4) continue;
    const g = new THREE.BoxGeometry(len + t * 0.6, t, z1 - z0).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    kit.add(g, M, hex);
  }
}

/** A closed prism between two triangles (as landmarks.ts prism). */
function prism3(front: [number, number, number][], back: [number, number, number][]): THREE.BufferGeometry {
  const tris: [number, number, number][][] = [
    [front[0]!, front[1]!, front[2]!],
    [back[0]!, back[2]!, back[1]!],
  ];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    tris.push([front[i]!, back[i]!, back[j]!], [front[i]!, back[j]!, front[j]!]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3));
  return g;
}

// ------------------------------------------------------------------ windows and doors

export type Arch = 'pointed' | 'lancet' | 'drop' | 'round' | 'tudor' | 'square';
export type Tracery = 'none' | 'perp' | 'intersecting' | 'roundel' | 'y';

/** A window: its width, lights, head and tracery; sill above the ground (m); a hood mould. */
export interface Win {
  w: number;
  lights: number;
  arch: Arch;
  tracery?: Tracery;
  transom?: boolean;
  hood?: boolean;
  sill?: number;
  /** At most this high from sill to apex (m). */
  maxH?: number;
}

function archRadius(arch: Arch, w: number): number {
  return arch === 'lancet' ? 1.3 * w : arch === 'pointed' ? w : arch === 'drop' ? 0.64 * w : 0.5 * w;
}

/** The head's height over the springing at x (|x| ≤ w / 2). */
function headY(arch: Arch, w: number, x: number): number {
  if (arch === 'square') return 0;
  if (arch === 'tudor') {
    const rise = 0.2 * w;
    const R = (w * w * 0.25 + rise * rise) / (2 * rise);
    return Math.sqrt(Math.max(0, R * R - x * x)) - (R - rise);
  }
  const r = archRadius(arch, w);
  const dx = -Math.abs(x) + w / 2 - r;
  return Math.sqrt(Math.max(0, r * r - dx * dx));
}

export function archRise(arch: Arch, w: number): number {
  return headY(arch, w, 0);
}

/** The outline of an opening, sill to apex, in a wall's (x, y). */
function outline(arch: Arch, w: number, x: number, sill: number, spring: number, n = 12): P[] {
  const pts: P[] = [[x - w / 2, sill], [x + w / 2, sill], [x + w / 2, spring]];
  for (let k = 1; k < n; k++) {
    const lx = w / 2 - (k * w) / n;
    pts.push([x + lx, spring + headY(arch, w, lx)]);
  }
  pts.push([x - w / 2, spring]);
  return pts;
}

/** Just the head of an opening, springing to springing. */
function headLine(arch: Arch, w: number, x: number, spring: number, n = 12): P[] {
  const pts: P[] = [];
  for (let k = 0; k <= n; k++) {
    const lx = -w / 2 + (k * w) / n;
    pts.push([x + lx, spring + headY(arch, w, lx)]);
  }
  return pts;
}

function flat(kit: Kit, M: THREE.Matrix4, pts: readonly P[], z: number, hex: number): void {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  kit.add(new THREE.ShapeGeometry(shape).translate(0, 0, z), M, hex);
}

/** A window in a wall's frame, centred at x, from `sill` to `spring` and its head. */
function drawWindow(kit: Kit, M: THREE.Matrix4, x: number, sill: number, spring: number, win: Win, stone: number, zb = 0): void {
  const { w, arch } = win;
  const s = 0.17;
  flat(kit, M, outline(arch, w + 2 * s, x, sill - 0.08, spring), zb + 0.02, stone);
  flat(kit, M, outline(arch, w, x, sill, spring), zb + 0.035, GLASS);
  const T = Math.min(0.1, w * 0.05);
  const z0 = zb + 0.03;
  const z1 = zb + 0.1;
  const inside = (px: number, py: number) => Math.abs(px - x) <= w / 2 + 1e-3 && py <= spring + headY(arch, w, px - x) + 1e-3;
  // Mullions: to the springing, or up into the head (Perpendicular).
  const tr = win.tracery ?? 'none';
  for (let i = 1; i < win.lights; i++) {
    const xi = x - w / 2 + (i * w) / win.lights;
    const topY = tr === 'perp' ? spring + headY(arch, w, xi - x) : spring;
    strip(kit, M, [[xi, sill], [xi, topY]], T, z0, z1, stone);
  }
  if (win.transom) {
    const ty = sill + (spring - sill) * 0.56;
    strip(kit, M, [[x - w / 2, ty], [x + w / 2, ty]], T, z0, z1, stone);
  }
  // The lights' own heads: a small arch at the top of each light, under the springing (cusping, simplified).
  if (win.lights > 1 && tr !== 'perp' && arch !== 'square' && arch !== 'tudor') {
    const lw = w / win.lights;
    for (let i = 0; i < win.lights; i++) {
      const cx = x - w / 2 + lw * (i + 0.5);
      strip(kit, M, headLine('pointed', lw, cx, spring - archRise('pointed', lw) * 0.9, 6), T * 0.8, z0, z1, stone);
    }
  }
  if (arch !== 'square' && arch !== 'tudor' && win.lights > 1 && (tr === 'intersecting' || tr === 'y' || tr === 'roundel')) {
    // Arcs struck from each mullion's head at the main arch's radius, leaning both ways, cut at the arch.
    const r = archRadius(arch, w);
    for (let i = 1; i < win.lights; i++) {
      if (tr !== 'intersecting' && i * 2 !== win.lights) continue;
      const xi = x - w / 2 + (i * w) / win.lights;
      for (const side of [-1, 1]) {
        const cx = xi + side * r * (tr === 'intersecting' ? 1 : 0.5);
        const rr = tr === 'intersecting' ? r : r * 0.5;
        const pts: P[] = [];
        for (let k = 0; k <= 24; k++) {
          const th = side > 0 ? Math.PI - (k / 24) * (Math.PI / 2) : (k / 24) * (Math.PI / 2);
          const px = cx + rr * Math.cos(th);
          const py = spring + rr * Math.sin(th);
          if (!inside(px, py)) break;
          pts.push([px, py]);
        }
        if (pts.length > 1) strip(kit, M, pts, T, z0, z1, stone);
      }
    }
  }
  if (tr === 'roundel' || (tr === 'y' && win.lights === 1)) {
    const rise = archRise(arch, w);
    const rr = Math.min(0.24 * w, rise * 0.3);
    const cy = spring + rise * 0.55;
    if (rr > 0.12) {
      kit.add(new THREE.RingGeometry(rr - T, rr, 18).translate(x, cy, z1 - 0.01), M, stone);
      for (let k = 0; k < 4; k++) kit.add(new THREE.CircleGeometry(rr * 0.42, 10).translate(x + Math.cos((k * Math.PI) / 2) * rr * 0.45, cy + Math.sin((k * Math.PI) / 2) * rr * 0.45, z1 - 0.005), M, LEAD_LINE);
    }
  }
  // Gull Britannia: (fronts) near: the jambs and arch in two orders, so that the glass lies back in them, the mullions
  // proud, iron saddle bars across the lights, a weathered sill, and the hood's label stops.
  if (kit.close) {
    const head = headLine(arch, w + s, x, spring, arch === 'square' ? 1 : 10);
    const inner = headLine(arch, w + 0.06, x, spring, arch === 'square' ? 1 : 10);
    const b = new Bits();
    for (const sd of [-1, 1]) b.box(x + sd * (w / 2 + s / 2) - s / 2, x + sd * (w / 2 + s / 2) + s / 2, sill - 0.02, spring, zb, zb + 0.17).box(x + sd * (w / 2 + 0.03) - 0.035, x + sd * (w / 2 + 0.03) + 0.035, sill, spring, zb, zb + 0.12);
    b.run(head, s, zb, zb + 0.17).run(inner, 0.07, zb, zb + 0.12);
    for (let i = 1; i < win.lights; i++) {
      const xi = x - w / 2 + (i * w) / win.lights;
      b.box(xi - T * 0.32, xi + T * 0.32, sill, tr === 'perp' ? spring + headY(arch, w, xi - x) : spring, z1, z1 + 0.05);
    }
    b.quad([x - w / 2 - s, sill - 0.05, zb + 0.24], [x + w / 2 + s, sill - 0.05, zb + 0.24], [x + w / 2 + s, sill + 0.09, zb + 0.04], [x - w / 2 - s, sill + 0.09, zb + 0.04]);
    if (win.hood) for (const sd of [-1, 1]) b.ball(x + sd * (w / 2 + s + 0.32), spring + 0.03, zb + 0.13, 0.13);
    b.add(kit.close, M, stone);
    const iron = new Bits();
    for (let y = sill + 0.55; y < spring - 0.1; y += 0.62) iron.box(x - w / 2, x + w / 2, y - 0.012, y + 0.012, zb + 0.036, zb + 0.06);
    iron.add(kit.close, M, IRON);
  }
  // The sill, and a hood mould with label stops.
  wbox(kit, M, x, sill - 0.16, w + 2 * s + 0.12, 0.14, zb, zb + 0.2, stone);
  if (win.hood) {
    const hw = w + 2 * s + 0.24;
    const line = headLine(arch, hw, x, spring + 0.05);
    strip(kit, M, [[line[0]![0] - 0.28, spring + 0.05], ...line, [line[line.length - 1]![0] + 0.28, spring + 0.05]], 0.12, zb, zb + 0.17, stone);
  }
}

/** A doorway: a stone surround, a boarded door, a hood; with `iron`, St Saviour's ironwork (a tree and two lions). */
function drawDoor(kit: Kit, M: THREE.Matrix4, x: number, y0: number, w: number, h: number, arch: Arch, stone: number, iron = false, zb = 0): void {
  const spring = y0 + h - archRise(arch, w);
  flat(kit, M, outline(arch, w + 0.5, x, y0, spring), zb + 0.02, stone);
  flat(kit, M, outline(arch, w, x, y0, spring), zb + 0.035, OAK);
  const z0 = zb + 0.04;
  const z1 = zb + 0.07;
  for (let k = 1; k < 5; k++) strip(kit, M, [[x - w / 2 + (k * w) / 5, y0 + 0.05], [x - w / 2 + (k * w) / 5, spring]], 0.025, z0, z0 + 0.01, shade(OAK, 0.7));
  if (iron) {
    // The tree: a stem up the middle, three pairs of boughs, leaves; a lion either side of it (listing: "2 lions
    // across a tree with large leaves"). Drawn in iron straps; the shapes are an impression, not a copy.
    const top = spring + archRise(arch, w) * 0.6;
    strip(kit, M, [[x, y0 + 0.2], [x, top]], 0.06, z0, z1, IRON);
    for (let k = 0; k < 3; k++) {
      const y = y0 + 0.9 + k * 0.45;
      for (const sd of [-1, 1]) {
        strip(kit, M, [[x, y], [x + sd * w * 0.32, y + 0.28]], 0.045, z0, z1, IRON);
        kit.add(new THREE.CircleGeometry(0.12, 6).scale(1, 0.6, 1).translate(x + sd * w * 0.34, y + 0.3, z1), M, IRON);
      }
    }
    for (const sd of [-1, 1]) {
      const lx = x + sd * w * 0.27;
      const ly = y0 + 0.55;
      strip(kit, M, [[lx - sd * 0.2, ly], [lx + sd * 0.15, ly + 0.05]], 0.14, z0, z1, IRON);
      kit.add(new THREE.CircleGeometry(0.1, 8).translate(lx + sd * 0.2, ly + 0.15, z1), M, IRON);
      for (const fx of [-0.15, 0.1]) strip(kit, M, [[lx + sd * fx, ly], [lx + sd * fx, ly - 0.25]], 0.04, z0, z1, IRON);
    }
    // The strap hinges.
    for (const y of [y0 + 0.4, spring - 0.3]) strip(kit, M, [[x - w / 2 + 0.05, y], [x + w / 2 - 0.05, y]], 0.05, z0, z1, IRON);
  } else {
    for (const y of [y0 + 0.45, spring - 0.25]) strip(kit, M, [[x - w / 2 + 0.05, y], [x - w * 0.05, y]], 0.05, z0, z1, IRON);
  }
  // Gull Britannia: (fronts) near: a moulded arch in two orders, the boards proud in their joints, studs, a ring, a step.
  if (kit.close) {
    const b = new Bits();
    for (const sd of [-1, 1]) b.box(x + sd * (w / 2 + 0.17) - 0.08, x + sd * (w / 2 + 0.17) + 0.08, y0, spring, zb, zb + 0.2).box(x + sd * (w / 2 + 0.045) - 0.045, x + sd * (w / 2 + 0.045) + 0.045, y0, spring, zb, zb + 0.13);
    b.run(headLine(arch, w + 0.34, x, spring, 10), 0.16, zb, zb + 0.2).run(headLine(arch, w + 0.09, x, spring, 10), 0.09, zb, zb + 0.13);
    b.box(x - w / 2 - 0.25, x + w / 2 + 0.25, y0 - 0.12, y0 + 0.02, zb, zb + 0.36);
    b.add(kit.close, M, stone);
    const leaf = new Bits();
    for (let k = 0; k < 5; k++) leaf.box(x - w / 2 + ((k + 0.06) * w) / 5, x - w / 2 + ((k + 0.94) * w) / 5, y0 + 0.03, spring, zb + 0.035, zb + 0.055);
    leaf.add(kit.close, M, OAK);
    const f = new Bits();
    for (const y of [y0 + 0.45, spring - 0.25]) {
      f.box(x - w / 2 + 0.03, x + w * 0.3, y - 0.035, y + 0.035, zb + 0.05, zb + 0.085, true);
      for (let k = 0; k < 4; k++) f.ball(x - w / 2 + 0.12 + k * w * 0.2, y, zb + 0.085, 0.028);
    }
    const rx = x + w * 0.32;
    const ry = y0 + 1.05;
    f.ball(rx, ry + 0.1, zb + 0.08, 0.05).run(Array.from({ length: 9 }, (_, k) => [rx + 0.1 * Math.sin((k * Math.PI) / 4), ry + 0.1 * Math.cos((k * Math.PI) / 4)] as P), 0.024, zb + 0.06, zb + 0.09);
    f.add(kit.close, M, IRON);
  }
  const line = headLine(arch, w + 0.8, x, spring + 0.05);
  strip(kit, M, [[line[0]![0] - 0.25, spring + 0.05], ...line, [line[line.length - 1]![0] + 0.25, spring + 0.05]], 0.12, zb, zb + 0.16, stone);
}

// ------------------------------------------------------------------ parapets, crosses, vanes, flags

/** Battlements along a polyline (e, n) at `y` (m ODN): a parapet wall and merlons a gull can stand between. */
export function battlementLine(kit: Kit, line: readonly P[], y: number, hex: number, coping: number): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.6) continue;
    const brg = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
    const [oe, on] = outwardOf(a, b);
    const me = (a[0] + b[0]) / 2 - oe * 0.2;
    const mn = (a[1] + b[1]) / 2 - on * 0.2;
    kit.box(me, y, mn, 0.45, 0.72, len + 0.45, brg, hex);
    kit.box(me, y + 0.72, mn, 0.55, 0.1, len + 0.5, brg, coping);
    const count = Math.max(1, Math.round(len / 1.3));
    for (let k = 0; k < count; k++) {
      const f = (k + 0.5) / count;
      kit.box(a[0] + (b[0] - a[0]) * f - oe * 0.2, y + 0.82, a[1] + (b[1] - a[1]) * f - on * 0.2, 0.45, 0.55, Math.min(0.75, len / count - 0.45), brg, hex);
      kit.box(a[0] + (b[0] - a[0]) * f - oe * 0.2, y + 1.37, a[1] + (b[1] - a[1]) * f - on * 0.2, 0.55, 0.08, Math.min(0.85, len / count - 0.35), brg, coping);
    }
  }
}

/** A stone cross on a gable's apex (drawing only), its arms along `brg`. */
export function apexCross(kit: Kit, e: number, n: number, y: number, brg: number, hex: number): void {
  const t = kit.thin;
  t.box(e, y, n, 0.3, 0.22, 0.32, brg, hex);
  t.box(e, y + 0.22, n, 0.13, 1.0, 0.13, brg, hex);
  t.box(e, y + 0.82, n, 0.13, 0.13, 0.62, brg, hex);
}

/** A weathervane: an iron rod, the four arms, a gilt cock (drawing only; a post for the collision). */
export function weathervane(kit: Kit, e: number, n: number, y: number, what: string): void {
  const t = kit.thin;
  t.add(new THREE.CylinderGeometry(0.035, 0.05, 2.3, 6), new THREE.Matrix4().makeTranslation(e, y + 1.15, -n), IRON);
  t.box(e, y + 1.15, n, 0.04, 0.04, 1.1, 0, IRON);
  t.box(e, y + 1.15, n, 0.04, 0.04, 1.1, 90, IRON);
  t.add(new THREE.SphereGeometry(0.09, 8, 6), new THREE.Matrix4().makeTranslation(e, y + 1.5, -n), GILT, true);
  // The cock, side on to the prevailing south-westerly (E): body, tail, comb.
  t.box(e, y + 1.75, n, 0.05, 0.32, 0.6, 60, GILT);
  t.box(e - Math.sin(60 * DEG) * 0.38, y + 1.8, n - Math.cos(60 * DEG) * 0.38, 0.04, 0.5, 0.28, 60, GILT);
  t.box(e + Math.sin(60 * DEG) * 0.3, y + 2.04, n + Math.cos(60 * DEG) * 0.3, 0.04, 0.14, 0.12, 60, 0xb0322a);
  addChurchPost({ what, e, n, ground: y, height: 2.3, radius: 0.08 });
}

/** A tower flag's fly and hoist (m): the size of the garrison's own on its staffs (src/render/dressing/build.ts). */
export const TOWER_FLAG = { w: 2.7, h: 1.8 } as const;

/**
 * A flagstaff on a tower roof with the red flag of the occupation flying (the owner's ruling of 10 December: any flag
 * is the red flag, the Union Flag in its upper hoist; src/render/occupationEnsigns.ts). The staff and its ball are
 * drawn here, and the staff is a post; the cloth is flown by the dressing's flags in the true wind (./churchPosts.ts
 * addTowerCloth; the owner, 14 December: every flag turns with the wind. Until then it was thin boxes fixed on one
 * bearing, with a star where every other flag has the hammer and sickle).
 */
export function towerFlag(kit: Kit, e: number, n: number, y: number, height: number, what: string): void {
  const t = kit.thin;
  t.add(new THREE.CylinderGeometry(0.05, 0.08, height, 8), new THREE.Matrix4().makeTranslation(e, y + height / 2, -n), 0xe9e6dc);
  t.add(new THREE.SphereGeometry(0.1, 8, 6), new THREE.Matrix4().makeTranslation(e, y + height + 0.06, -n), GILT, true);
  addChurchPost({ what, e, n, ground: y, height, radius: 0.08 });
  addTowerCloth({ what, e, n, top: y + height - 0.15, w: TOWER_FLAG.w, h: TOWER_FLAG.h });
}

// ------------------------------------------------------------------ the church's body

/** Where a churchyard's ground is, and what is free of buildings and roads (set by the town; absent in the studio). */
export interface ChurchGround {
  groundAt(e: number, n: number): number;
  free(e: number, n: number): boolean;
}
let groundCtx: ChurchGround | undefined;

/** The town says where the ground is before it draws its buildings (src/render/dart.ts). */
export function setChurchGround(g: ChurchGround | undefined): void {
  groundCtx = g;
}

export interface ChurchOpts {
  /** The eaves (m ODN) when the landmark's heights give them; else the town's rule for a gabled church. */
  eaves?: number;
  /**
   * Gull Britannia: (castleway, D98) the floor (m ODN) of a church whose data base is the foot of its lowest wall, not
   * its floor (St Petrox, on a hillside over the castle): its doors and windows are set from it, not from the ground
   * under each, and the plinth still steps down to the ground where it falls away under the floor.
   */
  floor?: number;
  stone: number;
  walls: number;
  /** Gull Britannia: (groundeye) buttresses and porches in the walls' rubble (landmarks.ts KIT_FACE). */
  masonry?: boolean;
  roof: number;
  /** Windows down the long walls, one to a bay of `bay` m (default 3.8). */
  side?: Win;
  bay?: number;
  /** The east window(s), on the end walls facing east. */
  east?: Win;
  /** The west end's window(s), where no tower is. */
  west?: Win;
  buttress?: boolean;
  /** Places (e, n) and radii where nothing goes on the wall (a tower, a porch already in the footprint). */
  skip?: { at: P; r: number }[];
  /** Doorways on the wall nearest each point. */
  doors?: { at: P; w?: number; h?: number; arch?: Arch; iron?: boolean; plaque?: boolean }[];
  /** Windows on the wall nearest each point, the apex no higher than `apex` (m ODN): a gable of a roof drawn here. */
  gableWins?: { at: P; win: Win; apex: number }[];
  /** Porches built out from the wall nearest each point. */
  porches?: { at: P; w: number; d: number; h: number; roof: 'gable' | 'embattled'; iron?: boolean }[];
  /** Battlements along a line (e, n) at y (m ODN): a porch's parapet, a gable's. */
  parapets?: { line: P[]; y: number }[];
  /** Copings and kneelers on the gables, a cross on each apex, crested ridge tiles. */
  copings?: boolean;
  crosses?: boolean;
  crest?: boolean;
  /** A chapel's gabled front to the street, facing `deg`. */
  front?: { deg: number; win: Win; door?: Win; datestone?: boolean; oculus?: boolean; finials?: boolean };
  /** Headstones round the church, up to `reach` m from its walls. */
  yard?: { count: number; reach: number; from?: number };
  /** A flagged path from a point outwards (e, n) along a bearing, `len` m. */
  path?: { at: P; deg: number; len: number };
}

/** The church's walls and their furniture on its footprint (counter-clockwise ring), its base and the data's top. */
export function churchDetails(kit: Kit, ring: readonly P[], base: number, top: number, o: ChurchOpts): void {
  const roof = roofModel(ring, base, top, o.eaves);
  const ground0 = (q: P) => (groundCtx ? Math.max(base, Math.min(groundCtx.groundAt(q[0], q[1]), base + 3)) : base);
  // Where the doors and windows stand: the floor where one is given, else the ground under each.
  const ground = (q: P) => o.floor ?? ground0(q);
  const skip = (q: P, pad: number) => (o.skip ?? []).some((s) => Math.hypot(q[0] - s.at[0], q[1] - s.at[1]) < s.r + pad);
  const doorPts = [...(o.doors ?? []).map((d) => d.at), ...(o.porches ?? []).map((p) => p.at)];
  const nearDoor = (q: P, pad: number) => doorPts.some((d) => Math.hypot(q[0] - d[0], q[1] - d[1]) < pad);
  const walls = ring.map((a, i) => wallOf(a, ring[(i + 1) % ring.length]!));
  const front = o.front ? walls.reduce((best, w) => (w.len > 2.5 && angDiff(w.az, o.front!.deg) < 50 && (!best || w.len > best.len) ? w : best), undefined as Wall | undefined) : undefined;
  const eastBrg = (Math.atan2(roof.east[0], roof.east[1]) * 180) / Math.PI;

  for (const w of walls) {
    if (w.len < 1.2) continue;
    const M = frame(w);
    const side = Math.abs(Math.sin((w.az - roof.brg) * DEG)) > Math.sin(50 * DEG);
    const hA = roof.at(w.a);
    const hB = roof.at(w.b);
    const g = ground(pointOn(w, w.len / 2));
    // A plinth: a dressed course a little proud along the foot of every wall, in steps of about 2.5 m that go down to
    // the ground where it falls away below the floor (St Barnabas's apse over Newcomen Road), so no wall is on a ledge.
    const steps = Math.max(1, Math.round(w.len / 2.5));
    for (let k = 0; k < steps; k++) {
      const x0 = (k * w.len) / steps;
      const x1 = ((k + 1) * w.len) / steps;
      const raw = groundCtx ? Math.min(...[x0, (x0 + x1) / 2, x1].map((x) => groundCtx!.groundAt(...pointOn(w, x)))) : base;
      const gc = groundCtx ? Math.max(base, Math.min(groundCtx.groundAt(...pointOn(w, (x0 + x1) / 2)), base + 3)) : base;
      const y0 = Math.max(base - 8, Math.min(raw, gc) - 0.6);
      const pad = (k === 0 ? 0.12 : 0) + (k === steps - 1 ? 0.12 : 0);
      wbox(kit, M, (x0 + x1) / 2 + (k === 0 ? -0.06 : 0) + (k === steps - 1 ? 0.06 : 0), y0, x1 - x0 + pad + 0.01, gc + 0.55 - y0, 0, 0.12, o.stone);
    }
    if (o.copings && !side) {
      // The gable's coping on the wall's top, following the roof that is drawn, with kneelers at its feet.
      const line: P[] = [[0, hA]];
      const va = roof.across(w.a) - roof.mid;
      const vb = roof.across(w.b) - roof.mid;
      if (va * vb < 0) line.push([w.len * (va / (va - vb)), roof.ridge]);
      line.push([w.len, hB]);
      if (Math.max(hA, hB, roof.ridge) - Math.min(hA, hB) > 0.6 || line.length === 3) {
        strip(kit, M, line.map(([x, y]) => [x, y + 0.12] as P), 0.3, -0.35, 0.12, o.stone);
        for (const [x, y] of [line[0]!, line[line.length - 1]!]) if (Math.abs(y - roof.eaves) < 0.3) wbox(kit, M, x === 0 ? 0.3 : w.len - 0.3, y - 0.35, 0.6, 0.55, -0.35, 0.16, o.stone);
        if (o.crosses && line.length === 3) {
          const [cx, cy] = line[1]!;
          const p = pointOn(w, cx, -0.1);
          apexCross(kit, p[0], p[1], cy + 0.32, (Math.atan2(w.ue, w.un) * 180) / Math.PI, o.stone);
        }
      }
    }
    if (front && w === front) {
      chapelFront(kit, w, M, roof, g, o);
      continue;
    }
    if (side) {
      if (!o.side) continue;
      const bay = o.bay ?? 3.8;
      const count = Math.floor((w.len - 0.6) / bay) || (w.len >= o.side.w + 1.4 ? 1 : 0);
      const topY = Math.min(hA, hB) - 0.55;
      for (let k = 0; k < count; k++) {
        const u = (w.len * (k + 0.5)) / count;
        const q = pointOn(w, u);
        if (skip(q, o.side.w / 2 + 0.3) || nearDoor(q, o.side.w / 2 + 1.1)) continue;
        placeWindow(kit, M, u, ground(q), topY, o.side, o.stone);
      }
      if (o.buttress && w.len > 5) {
        for (let k = 0; k <= count; k++) {
          const u = k === 0 ? 0.45 : k === count ? w.len - 0.45 : (w.len * k) / count;
          const q = pointOn(w, u);
          if (skip(q, 0.6) || nearDoor(q, 1.4)) continue;
          buttress(kit, M, u, ground0(q) - 0.3, topY + 0.1, o.stone, o.walls, o.masonry);
        }
      }
      continue;
    }
    // An end wall: the east window, or the west, centred where the roof is highest along it.
    const east = angDiff(w.az, eastBrg) < 60;
    const win = east ? o.east : o.west;
    if (!win) continue;
    const va = roof.across(w.a) - roof.mid;
    const vb = roof.across(w.b) - roof.mid;
    const u = va * vb < 0 ? w.len * (va / (va - vb)) : w.len / 2;
    const q = pointOn(w, u);
    if (skip(q, 1) || nearDoor(q, 0.8)) continue;
    const ww = Math.min(win.w, w.len * 0.58);
    if (ww < 0.7) continue;
    const wi = { ...win, w: ww, lights: Math.max(1, Math.min(win.lights, Math.round(ww / 0.6))) };
    const edgeTop = Math.min(roof.at(pointOn(w, u - ww / 2 - 0.2)), roof.at(pointOn(w, u + ww / 2 + 0.2))) - 0.35;
    const g0 = ground(q);
    const sill = g0 + (win.sill ?? 2.0);
    const rise = archRise(win.arch, ww);
    let spring = Math.min(edgeTop, roof.at(q) - 0.9 - rise);
    if (win.maxH !== undefined) spring = Math.min(spring, sill + win.maxH - rise);
    if (spring - sill < 0.8) continue;
    drawWindow(kit, M, u, sill, spring, wi, o.stone);
  }

  for (const d of o.doors ?? []) {
    const w = nearestWall(walls, d.at);
    const M = frame(w);
    const u = projectOn(w, d.at);
    const g0 = ground(d.at);
    drawDoor(kit, M, u, g0, d.w ?? 1.3, d.h ?? 2.6, d.arch ?? 'pointed', o.stone, d.iron);
    // A dated plaque over the door, too weathered to read (St Petrox: only the "41" of 1641 is legible).
    if (d.plaque) wbox(kit, M, u, g0 + (d.h ?? 2.6) + 0.45, 0.9, 0.55, 0.02, 0.08, shade(o.stone, 1.12));
  }
  for (const gw of o.gableWins ?? []) {
    const w = nearestWall(walls, gw.at);
    const g0 = ground(gw.at);
    const sill = g0 + (gw.win.sill ?? 2.0);
    const spring = gw.apex - archRise(gw.win.arch, gw.win.w);
    if (spring - sill > 0.7) drawWindow(kit, frame(w), projectOn(w, gw.at), sill, spring, gw.win, o.stone);
  }
  for (const p of o.porches ?? []) porch(kit, nearestWall(walls, p.at), p, ground(p.at), o);
  for (const p of o.parapets ?? []) battlementLine(kit, p.line, p.y, o.stone, shade(o.stone, 1.15));
  if (o.crest && roof.ridgeEnds) {
    // Pierced crested ridge tiles (the listings): a row of small crests along the ridge, drawing only.
    const [r0, r1] = roof.ridgeEnds;
    const len = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]);
    const brg = (Math.atan2(r1[0] - r0[0], r1[1] - r0[1]) * 180) / Math.PI;
    for (let k = 1, n = Math.floor(len / 0.45); k < n; k++) {
      const f = k / n;
      kit.thin.box(r0[0] + (r1[0] - r0[0]) * f, roof.ridge + 0.08, r0[1] + (r1[1] - r0[1]) * f, 0.06, 0.22, 0.26, brg, shade(o.roof, 0.85));
    }
  }
  if (o.yard) churchyard(kit, ring, base, o.yard);
  if (o.path) flaggedPath(kit, o.path);
}

function angDiff(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

function nearestWall(walls: readonly Wall[], q: P): Wall {
  let best = walls[0]!;
  let bd = Infinity;
  for (const w of walls) {
    const u = Math.max(0, Math.min(w.len, projectOn(w, q)));
    const p = pointOn(w, u);
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < bd) {
      bd = d;
      best = w;
    }
  }
  return best;
}

function projectOn(w: Wall, q: P): number {
  return (q[0] - w.a[0]) * w.ue + (q[1] - w.a[1]) * w.un;
}

/** A window under `topY` (the apex no higher), its sill `win.sill` m over the ground. */
function placeWindow(kit: Kit, M: THREE.Matrix4, u: number, g: number, topY: number, win: Win, stone: number): void {
  const sill = g + (win.sill ?? 1.6);
  let apex = topY;
  if (win.maxH !== undefined) apex = Math.min(apex, sill + win.maxH);
  let w = win.w;
  let rise = archRise(win.arch, w);
  if (apex - sill < rise + 0.9) {
    w = Math.max(0.5, Math.min(w, (apex - sill - 0.9) * 1.4));
    rise = archRise(win.arch, w);
  }
  const spring = apex - rise;
  if (spring - sill < 0.7) return;
  drawWindow(kit, M, u, sill, spring, { ...win, w, lights: Math.max(1, Math.min(win.lights, Math.round(w / 0.45))) }, stone);
}

/** A buttress of two stages, each with a weathered offset, from y0 to y1, at x along the wall. */
function buttress(kit: Kit, M: THREE.Matrix4, x: number, y0: number, y1: number, stone: number, walls: number, masonry = false): void {
  const h = y1 - y0;
  if (h < 1.5) return;
  const w = 0.72;
  const yA = y0 + h * 0.55;
  const rubble = masonry ? KIT_FACE.rubble : KIT_FACE.plain; // Gull Britannia: (groundeye) as the wall behind it
  kit.surface = rubble;
  wbox(kit, M, x, y0, w, yA - y0, 0, 0.85, walls);
  kit.surface = KIT_FACE.plain;
  kit.add(prism3([[x - w / 2, yA, 0], [x - w / 2, yA, 0.85], [x - w / 2, yA + 0.5, 0]], [[x + w / 2, yA, 0], [x + w / 2, yA, 0.85], [x + w / 2, yA + 0.5, 0]]), M, stone);
  kit.surface = rubble;
  wbox(kit, M, x, yA, w - 0.1, y1 - yA - 0.45, 0, 0.5, walls);
  kit.surface = KIT_FACE.plain;
  kit.add(prism3([[x - (w - 0.1) / 2, y1 - 0.45, 0], [x - (w - 0.1) / 2, y1 - 0.45, 0.5], [x - (w - 0.1) / 2, y1, 0]], [[x + (w - 0.1) / 2, y1 - 0.45, 0], [x + (w - 0.1) / 2, y1 - 0.45, 0.5], [x + (w - 0.1) / 2, y1, 0]]), M, stone);
  // A string of dressed stone at the offset.
  wbox(kit, M, x, yA - 0.1, w + 0.06, 0.1, 0, 0.9, stone);
}

/** A porch out from a wall: walls, a gabled or embattled top, the outer arch and the door. */
function porch(kit: Kit, w: Wall, p: NonNullable<ChurchOpts['porches']>[number], g: number, o: ChurchOpts): void {
  const M = frame(w);
  const u = projectOn(w, p.at);
  if (o.masonry) kit.surface = KIT_FACE.rubble; // Gull Britannia: (groundeye)
  wbox(kit, M, u, g - 0.4, p.w, p.h + 0.4, 0, p.d, o.walls);
  kit.surface = KIT_FACE.plain;
  wbox(kit, M, u, g - 0.4, p.w + 0.2, 0.8, 0, p.d + 0.1, o.stone);
  const top = g + p.h;
  if (p.roof === 'gable') {
    const rise = p.w * 0.5;
    const zf = p.d + 0.2;
    kit.add(prism3([[u - p.w / 2 - 0.2, top, zf], [u + p.w / 2 + 0.2, top, zf], [u, top + rise + 0.1, zf]], [[u - p.w / 2 - 0.2, top, -0.1], [u + p.w / 2 + 0.2, top, -0.1], [u, top + rise + 0.1, -0.1]]), M, shade(o.roof, 1.3));
    kit.add(prism3([[u - p.w / 2, top, p.d], [u + p.w / 2, top, p.d], [u, top + rise, p.d]], [[u - p.w / 2, top, 0], [u + p.w / 2, top, 0], [u, top + rise, 0]]), M, o.walls);
    strip(kit, M, [[u - p.w / 2 - 0.1, top + 0.05], [u, top + rise + 0.2], [u + p.w / 2 + 0.1, top + 0.05]], 0.24, p.d - 0.05, p.d + 0.25, o.stone);
    if (o.crosses) {
      const c = pointOn(w, u, p.d + 0.1);
      apexCross(kit, c[0], c[1], top + rise + 0.3, (Math.atan2(w.ue, w.un) * 180) / Math.PI, o.stone);
    }
  } else {
    const a = pointOn(w, u - p.w / 2, 0);
    const b = pointOn(w, u - p.w / 2, p.d);
    const c = pointOn(w, u + p.w / 2, p.d);
    const d = pointOn(w, u + p.w / 2, 0);
    battlementLine(kit, [a, b, c, d], top, o.stone, shade(o.stone, 1.15));
  }
  drawDoor(kit, M, u, g, Math.min(1.5, p.w - 1.0), Math.min(2.9, p.h - 0.5), 'pointed', o.stone, p.iron, p.d);
}

/** A chapel's front to the street: a door, a great window over it, an oculus under the apex, a date stone, finials. */
function chapelFront(kit: Kit, w: Wall, M: THREE.Matrix4, roof: RoofModel, g: number, o: ChurchOpts): void {
  const f = o.front!;
  const va = roof.across(w.a) - roof.mid;
  const vb = roof.across(w.b) - roof.mid;
  const u = va * vb < 0 ? w.len * (va / (va - vb)) : w.len / 2;
  const apex = roof.at(pointOn(w, u));
  let y = g;
  if (f.door) {
    const dw = Math.min(f.door.w, w.len * 0.3);
    const dh = 2.6;
    drawDoor(kit, M, u, g, dw, dh, f.door.arch, o.stone);
    y = g + dh + 0.35;
    if (f.datestone) {
      wbox(kit, M, u, y, 1.1, 0.5, 0.02, 0.09, shade(o.stone, 1.08));
      wbox(kit, M, u, y + 0.08, 0.8, 0.06, 0.09, 0.1, shade(o.stone, 0.75));
      wbox(kit, M, u, y + 0.26, 0.6, 0.06, 0.09, 0.1, shade(o.stone, 0.75));
      y += 0.75;
    }
  }
  const ww = Math.min(f.win.w, w.len * 0.55);
  const rise = archRise(f.win.arch, ww);
  const sill = Math.max(y + 0.3, g + (f.win.sill ?? 1.2));
  const lim = Math.min(roof.at(pointOn(w, u - ww / 2 - 0.2)), roof.at(pointOn(w, u + ww / 2 + 0.2))) - 0.35;
  let spring = Math.min(lim, apex - 1.0 - rise - (f.oculus ? 1.2 : 0));
  if (f.win.maxH !== undefined) spring = Math.min(spring, sill + f.win.maxH - rise);
  if (spring - sill > 0.7) drawWindow(kit, M, u, sill, spring, { ...f.win, w: ww }, o.stone);
  if (f.oculus) {
    const cy = apex - 1.15;
    if (cy - 0.6 > spring + rise) {
      kit.add(new THREE.CircleGeometry(0.62, 20).translate(u, cy, 0.03), M, o.stone);
      kit.add(new THREE.CircleGeometry(0.45, 20).translate(u, cy, 0.045), M, GLASS);
      for (let k = 0; k < 4; k++) kit.add(new THREE.CircleGeometry(0.17, 10).translate(u + Math.cos((k * Math.PI) / 2) * 0.19, cy + Math.sin((k * Math.PI) / 2) * 0.19, 0.055), M, shade(o.stone, 0.9));
    }
  }
  // Two windows flanking the door on a wide front.
  if (w.len > 9 && f.door) {
    for (const sd of [-1, 1]) {
      const x = u + sd * w.len * 0.3;
      placeWindow(kit, M, x, g, Math.min(roof.at(pointOn(w, x - 0.6)), roof.at(pointOn(w, x + 0.6))) - 0.6, { ...f.win, w: Math.min(1.1, f.win.w * 0.5), lights: 2, maxH: 3.6 }, o.stone);
    }
  }
  if (f.finials) {
    for (const x of [0.3, w.len - 0.3]) {
      const p = pointOn(w, x, -0.1);
      const y0 = roof.at(pointOn(w, x)) + 0.2;
      kit.box(p[0], y0, p[1], 0.42, 0.35, 0.42, 0, o.stone);
      kit.thin.add(new THREE.CylinderGeometry(0.04, 0.17, 1.1, 4).rotateY(Math.PI / 4), new THREE.Matrix4().makeTranslation(p[0], y0 + 0.35 + 0.55, -p[1]), o.stone);
    }
  }
}

/** Headstones and a few chest tombs round the church: rows on the church's axis, on free ground (drawing only). */
function churchyard(kit: Kit, ring: readonly P[], base: number, y: { count: number; reach: number; from?: number }): void {
  const G = groundCtx;
  if (!G) return;
  const brg = axisDeg(ring);
  const d = brg * DEG;
  const ce = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const cn = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  const span = Math.max(...ring.map((p) => Math.hypot(p[0] - ce, p[1] - cn))) + y.reach;
  const t = kit.thin;
  let placed = 0;
  const cand: { e: number; n: number; k: number }[] = [];
  for (let a = -span; a <= span; a += 1.5) {
    for (let c = -span; c <= span; c += 2.3) {
      const e = ce + Math.sin(d) * a + Math.cos(d) * c + (hash(a, c) - 0.5) * 0.5;
      const n = cn + Math.cos(d) * a - Math.sin(d) * c + (hash(c, a) - 0.5) * 0.4;
      if (insideRing(ring, e, n)) continue;
      const dist = distToRing(ring, e, n);
      if (dist < (y.from ?? 2.2) || dist > y.reach) continue;
      if (!G.free(e, n) || !G.free(e + 0.6, n) || !G.free(e - 0.6, n) || !G.free(e, n + 0.6) || !G.free(e, n - 0.6)) continue;
      cand.push({ e, n, k: hash(e * 0.37, n * 0.53) });
    }
  }
  cand.sort((p, q) => p.k - q.k);
  for (const { e, n, k } of cand) {
    if (placed >= y.count) break;
    const g = G.groundAt(e, n);
    if (Math.abs(g - base) > 12) continue;
    // Gull Britannia: (castleway) none on a bank's or a retaining wall's face (St Petrox's yard): the ground under a
    // stone falls no more than 0.6 m across its 1.2 m.
    const fall = Math.max(Math.abs(G.groundAt(e + 0.6, n) - G.groundAt(e - 0.6, n)), Math.abs(G.groundAt(e, n + 0.6) - G.groundAt(e, n - 0.6)));
    if (fall > 0.6) continue;
    const tone = shade(0x6f6c66, 0.8 + 0.3 * hash(k, 3));
    const lean = (hash(k, 7) - 0.5) * 0.12;
    if (k < 0.08) {
      // A chest tomb.
      t.box(e, g - 0.1, n, 0.95, 0.85, 1.9, brg, tone);
      t.box(e, g + 0.75, n, 1.1, 0.1, 2.05, brg, shade(tone, 1.1));
    } else {
      const h = 0.7 + 0.5 * hash(k, 11);
      const w = 0.5 + 0.25 * hash(k, 13);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(e, g - 0.15 + h / 2, -n), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, -brg * DEG, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
      t.add(new THREE.BoxGeometry(w, h + 0.15, 0.09), m, tone);
      if (hash(k, 17) < 0.5) t.add(new THREE.CylinderGeometry(w / 2, w / 2, 0.09, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, (h + 0.15) / 2, 0), m, tone);
    }
    placed++;
  }
}

/** A path of flags, a little above the ground, from a point along a bearing while the ground is free. */
function flaggedPath(kit: Kit, p: { at: P; deg: number; len: number }): void {
  const G = groundCtx;
  if (!G) return;
  const ue = Math.sin(p.deg * DEG);
  const un = Math.cos(p.deg * DEG);
  for (let s = 0.4; s < p.len; s += 0.62) {
    const e = p.at[0] + ue * s;
    const n = p.at[1] + un * s;
    if (!G.free(e, n)) break;
    const k = hash(e, n);
    kit.thin.box(e, G.groundAt(e, n) - 0.02, n, 1.3, 0.07, 0.58, p.deg, shade(0x8f8b82, 0.85 + 0.25 * k));
  }
}

// ------------------------------------------------------------------ towers

/** A tower's four faces (counter-clockwise), for drawing on them. */
function towerFaces(at: P, w: number, brg: number): Wall[] {
  const t = brg * DEG;
  const u: P = [Math.sin(t), Math.cos(t)];
  const v: P = [Math.cos(t), -Math.sin(t)];
  const c = (su: number, sv: number): P => [at[0] + (u[0] * su * w) / 2 + (v[0] * sv * w) / 2, at[1] + (u[1] * su * w) / 2 + (v[1] * sv * w) / 2];
  let pts = [c(-1, -1), c(-1, 1), c(1, 1), c(1, -1)];
  let area = 0;
  for (let i = 0; i < 4; i++) area += pts[i]![0] * pts[(i + 1) % 4]![1] - pts[(i + 1) % 4]![0] * pts[i]![1];
  if (area < 0) pts = pts.reverse();
  return pts.map((a, i) => wallOf(a, pts[(i + 1) % 4]!));
}

/** The face of a tower whose outward bearing is nearest `deg`. */
function faceToward(faces: readonly Wall[], deg: number): Wall {
  return faces.reduce((b, f) => (angDiff(f.az, deg) < angDiff(b.az, deg) ? f : b));
}

/**
 * St Clement's tower, Townstal (BLB 1208447: a tall west tower of two stages, diagonal buttresses rising above the
 * embattled parapet to crocketed finials, a semi-octagonal stair turret on the south side, single and double lancets
 * to the belfry, a red sandstone west doorway under a four-light Perpendicular window of granite). Its height E.
 */
export function westTower(kit: Kit, o: { at: P; w: number; brg: number; base: number; top: number; walls: number; stone: number; west: number; flag?: boolean; what: string; masonry?: boolean }): void {
  const H = o.top - o.base;
  // Gull Britannia: (the lead, D169) the shaft, the buttresses and the stair turret in the walls' rubble; the dressings plain.
  const rubble = o.masonry ? KIT_FACE.rubble : KIT_FACE.plain;
  kit.surface = rubble;
  kit.box(o.at[0], o.base, o.at[1], o.w, H, o.w, o.brg, o.walls);
  kit.surface = KIT_FACE.plain;
  kit.box(o.at[0], o.base - 0.4, o.at[1], o.w + 0.3, 1.4, o.w + 0.3, o.brg, o.stone);
  kit.box(o.at[0], o.base + H * 0.48, o.at[1], o.w + 0.22, 0.3, o.w + 0.22, o.brg, o.stone);
  kit.box(o.at[0], o.top - 0.5, o.at[1], o.w + 0.3, 0.5, o.w + 0.3, o.brg, o.stone);
  const faces = towerFaces(o.at, o.w, o.brg);
  // Diagonal buttresses at the corners, in three stages, rising above the parapet to finials.
  for (const f of faces) {
    const corner = f.a;
    const dx = corner[0] - o.at[0];
    const dn = corner[1] - o.at[1];
    const L = Math.hypot(dx, dn);
    const ux = dx / L;
    const un = dn / L;
    const brg = (Math.atan2(ux, un) * 180) / Math.PI;
    const stages: [number, number, number][] = [[o.base - 0.3, o.base + H * 0.4, 1.3], [o.base + H * 0.4, o.base + H * 0.78, 0.95], [o.base + H * 0.78, o.top + 1.2, 0.6]];
    kit.surface = rubble;
    for (const [y0, y1, depth] of stages) kit.box(corner[0] + ux * (depth / 2 - 0.1), y0, corner[1] + un * (depth / 2 - 0.1), 0.75, y1 - y0, depth, brg, o.walls);
    kit.surface = KIT_FACE.plain;
    for (const [, y1, depth] of stages.slice(0, 2)) kit.box(corner[0] + ux * (depth / 2 - 0.1), y1 - 0.15, corner[1] + un * (depth / 2 - 0.1), 0.85, 0.15, depth + 0.08, brg, o.stone);
    // The finial: a crocketed spirelet (drawing only, and a post).
    const fe = corner[0] + ux * 0.2;
    const fn = corner[1] + un * 0.2;
    kit.box(fe, o.top + 1.2, fn, 0.7, 0.14, 0.7, brg, o.stone);
    kit.thin.add(new THREE.ConeGeometry(0.3, 1.7, 4).rotateY(Math.PI / 4 - brg * DEG), new THREE.Matrix4().makeTranslation(fe, o.top + 1.34 + 0.85, -fn), o.stone);
    for (const yy of [0.45, 0.95]) kit.thin.box(fe, o.top + 1.34 + yy, fn, 0.5 - yy * 0.25, 0.07, 0.5 - yy * 0.25, brg + 45, o.stone);
    addChurchPost({ what: `${o.what} finial`, e: fe, n: fn, ground: o.top + 1.34, height: 1.8, radius: 0.22 });
  }
  battlementLine(kit, faces.map((f) => f.a).concat([faces[0]!.a]), o.top, o.stone, shade(o.stone, 1.15));
  // The stair turret: half an octagon out of the south face, up past the parapet.
  const south = faceToward(faces, 180);
  const sc = pointOn(south, south.len / 2, 0.35);
  kit.surface = rubble; // the kit gives each of its eight faces its own normal, so the stones lie along a face
  kit.add(new THREE.CylinderGeometry(1.15, 1.2, H + 0.9, 8).rotateY(Math.PI / 8), new THREE.Matrix4().makeTranslation(sc[0], o.base + (H + 0.9) / 2, -sc[1]), o.walls);
  kit.surface = KIT_FACE.plain;
  kit.add(new THREE.CylinderGeometry(1.28, 1.28, 0.3, 8).rotateY(Math.PI / 8), new THREE.Matrix4().makeTranslation(sc[0], o.top + 0.9, -sc[1]), o.stone);
  // Belfry: a double lancet with louvres on each face; a single lancet to the ringing floor.
  for (const f of faces) {
    const M = frame(f);
    const by = o.base + H * 0.73;
    const bh = H * 0.15;
    for (const sd of [-1, 1]) {
      const x = f.len / 2 + sd * 0.55;
      flat(kit, M, outline('lancet', 0.85, x, by - 0.05, by + bh), 0.02, o.stone);
      flat(kit, M, outline('lancet', 0.6, x, by, by + bh), 0.035, 0x202326);
      for (let k = 1; k < 7; k++) strip(kit, M, [[x - 0.3, by + (bh * k) / 7], [x + 0.3, by + (bh * k) / 7 - 0.05]], 0.06, 0.04, 0.07, 0x55524c);
    }
    strip(kit, M, [[f.len / 2 - 1.1, by + bh + 0.1], ...headLine('pointed', 2.2, f.len / 2, by + bh + 0.1, 8), [f.len / 2 + 1.1, by + bh + 0.1]], 0.12, 0, 0.15, o.stone);
    if (f !== south) {
      flat(kit, M, outline('lancet', 0.5, f.len / 2, o.base + H * 0.55, o.base + H * 0.62), 0.02, o.stone);
      flat(kit, M, outline('lancet', 0.3, f.len / 2, o.base + H * 0.55 + 0.05, o.base + H * 0.62), 0.035, 0x202326);
    }
  }
  const west = faceToward(faces, o.west);
  const MW = frame(west);
  drawDoor(kit, MW, west.len / 2, o.base, 1.4, 2.9, 'pointed', 0x8f5a48);
  drawWindow(kit, MW, west.len / 2, o.base + 4.0, o.base + 6.6, { w: 2.4, lights: 4, arch: 'drop', tracery: 'perp', transom: false, hood: true }, o.stone);
  if (o.flag) towerFlag(kit, o.at[0] - 0.6, o.at[1] - 0.6, o.top + 0.05, 7, `${o.what} flagstaff`);
}

/** A stair turret out from a tower's face, up to its parapet, with a vane (St Petrox: BLB 1297086). */
export function stairTurret(kit: Kit, at: P, w: number, brg: number, faceDeg: number, base: number, top: number, walls: number, stone: number, what: string): void {
  const f = faceToward(towerFaces(at, w, brg), faceDeg);
  const c = pointOn(f, f.len * 0.32, 0.45);
  kit.add(new THREE.CylinderGeometry(1.0, 1.05, top - base, 8).rotateY(Math.PI / 8), new THREE.Matrix4().makeTranslation(c[0], (base + top) / 2, -c[1]), walls);
  kit.add(new THREE.CylinderGeometry(1.12, 1.12, 0.22, 8).rotateY(Math.PI / 8), new THREE.Matrix4().makeTranslation(c[0], top + 0.11, -c[1]), stone);
  const M = frame(f);
  for (const fy of [0.3, 0.55, 0.8]) wbox(kit, M, f.len * 0.32, base + (top - base) * fy, 0.14, 0.6, 0.6, 1.47, 0x1c1a17);
  weathervane(kit, c[0], c[1], top + 0.22, what);
}

/** Low offset buttresses at a tower's corners on the faces toward `degs` (St Petrox). */
export function towerButtresses(kit: Kit, at: P, w: number, brg: number, degs: readonly number[], base: number, up: number, walls: number, stone: number, only?: 'start' | 'end'): void {
  const faces = towerFaces(at, w, brg);
  for (const deg of degs) {
    const f = faceToward(faces, deg);
    const M = frame(f);
    // (the lead, O-11) `only`: the one corner of each face, counted as the faces run (anticlockwise from above).
    for (const x of only === 'start' ? [0.4] : only === 'end' ? [f.len - 0.4] : [0.4, f.len - 0.4]) buttress(kit, M, x, base - 0.3, base + up, stone, walls);
  }
}

/** The west window and door of a tower (drawn on its face toward `deg`). */
export function towerWest(kit: Kit, at: P, w: number, brg: number, deg: number, base: number, win: Win, sill: number, spring: number, stone: number, door = true): void {
  const f = faceToward(towerFaces(at, w, brg), deg);
  const M = frame(f);
  if (door) drawDoor(kit, M, f.len / 2, base, 1.25, 2.6, 'tudor', stone);
  drawWindow(kit, M, f.len / 2, sill, spring, win, stone);
}

/** Windows on the end wall facing `deg`, one under each of multiGable's gables, the apex a metre under its ridge. */
export function multiGableWindows(ring: readonly P[], deg: number, count: number, pitch: number, eaves: number, wins: readonly Win[]): { at: P; win: Win; apex: number }[] {
  const d = axisDeg(ring) * DEG;
  const across = (q: P) => q[0] * Math.cos(d) - q[1] * Math.sin(d);
  const vs = ring.map(across);
  const v0 = Math.min(...vs);
  const sw = (Math.max(...vs) - v0) / count;
  const rise = (sw / 2) * Math.tan(pitch * DEG);
  const [a, b] = edgeFacing(ring, deg, 40);
  const va = across(a);
  const vb = across(b);
  const out: { at: P; win: Win; apex: number }[] = [];
  for (let k = 0; k < count; k++) {
    const v = v0 + sw * (k + 0.5);
    const f = (v - va) / (vb - va);
    if (!(f > 0.08 && f < 0.92)) continue;
    const win = wins[k % wins.length]!;
    out.push({ at: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], win: { ...win, w: Math.min(win.w, sw * 0.5) }, apex: eaves + rise - 0.9 });
  }
  return out;
}

/**
 * Two (or more) gabled roofs side by side over a footprint, each from the eaves to its own ridge on the long axis:
 * aisles under roofs of their own (St Petrox: nave and aisles). Solid, in the kit; the town draws the footprint flat
 * at the eaves under it. The roof's planes are clipped to the footprint strip by strip, and the gable ends' walls are
 * raised from the eaves to the roof's line.
 */
export function multiGable(kit: Kit, ring: readonly P[], eaves: number, count: number, pitch: number, walls: number, roofHex: number, stone: number, crosses = true): void {
  const brg = axisDeg(ring);
  const d = brg * DEG;
  const across = (q: P) => q[0] * Math.cos(d) - q[1] * Math.sin(d);
  const vs = ring.map(across);
  const v0 = Math.min(...vs);
  const v1 = Math.max(...vs);
  const sw = (v1 - v0) / count;
  const rise = (sw / 2) * Math.tan(pitch * DEG);
  const hAt = (q: P) => {
    const s = (across(q) - v0) / sw;
    const f = s - Math.floor(Math.min(s, count - 1e-6));
    return eaves + rise * (1 - Math.abs(2 * Math.min(Math.max(f, 0), 1) - 1));
  };
  const clip = (poly: P[], v: number, keepAbove: boolean): P[] => {
    const out: P[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      const ia = keepAbove ? across(a) >= v : across(a) <= v;
      const ib = keepAbove ? across(b) >= v : across(b) <= v;
      if (ia) out.push(a);
      if (ia !== ib) {
        const t = (v - across(a)) / (across(b) - across(a));
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  };
  const pos: number[] = [];
  for (let k = 0; k < count * 2; k++) {
    const lo = v0 + (k * sw) / 2;
    const hi = lo + sw / 2;
    const poly = clip(clip([...ring], lo, true), hi, false);
    if (poly.length < 3) continue;
    const tris = THREE.ShapeUtils.triangulateShape(poly.map(([e, n]) => new THREE.Vector2(e, n)), []);
    for (const t of tris) {
      const ps = t.map((i) => poly[i]!);
      // Lift a little over the walls' tops: overhang by none, but a slate's thickness above.
      const a2 = (ps[1]![0] - ps[0]![0]) * (ps[2]![1] - ps[0]![1]) - (ps[2]![0] - ps[0]![0]) * (ps[1]![1] - ps[0]![1]);
      const ord = a2 >= 0 ? [0, 1, 2] : [0, 2, 1];
      for (const i of ord) pos.push(ps[i]![0], hAt(ps[i]!) + 0.06, -ps[i]![1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  kit.add(g, new THREE.Matrix4(), roofHex);
  // The gable walls above the eaves, edge by edge, split where the roof's line turns.
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const w = wallOf(a, b);
    if (w.len < 0.3) continue;
    const cuts = [0, w.len];
    const va = across(a);
    const vb = across(b);
    for (let k = 0; k <= count * 2; k++) {
      const v = v0 + (k * sw) / 2;
      if ((v - va) * (v - vb) < 0) cuts.push((w.len * (v - va)) / (vb - va));
    }
    cuts.sort((x, y) => x - y);
    const M = frame(w);
    const line: P[] = cuts.map((u) => [u, hAt(pointOn(w, u))]);
    if (line.every(([, y]) => y - eaves < 0.15)) continue;
    const verts: number[] = [];
    for (let j = 0; j + 1 < line.length; j++) {
      const [x0, y0] = line[j]!;
      const [x1, y1] = line[j + 1]!;
      verts.push(x0, eaves - 0.05, 0, x1, eaves - 0.05, 0, x1, y1, 0, x0, eaves - 0.05, 0, x1, y1, 0, x0, y0, 0);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    kit.add(wg, M, walls);
    strip(kit, M, line.map(([x, y]) => [x, y + 0.1] as P), 0.26, -0.3, 0.1, stone);
    if (crosses) {
      for (const [x, y] of line) {
        if (y - eaves > rise - 0.05) {
          const p = pointOn(w, x, -0.1);
          apexCross(kit, p[0], p[1], y + 0.25, (Math.atan2(w.ue, w.un) * 180) / Math.PI, stone);
        }
      }
    }
  }
}

/**
 * St Barnabas's east turrets (BLB 1297098: "square twin turrets with open arcades beneath spires"): a square shaft of
 * rubble with dressed quoins, an open arcaded stage (dark arches between stone piers), a cornice and a stone spire.
 * Solid: a gull may stand on the cornice round the spire's foot. Sizes E.
 */
export function arcadedTurret(kit: Kit, at: P, w: number, brg: number, base: number, shaftTop: number, arcadeTop: number, spireTop: number, walls: number, stone: number, masonry = false): void {
  if (masonry) kit.surface = KIT_FACE.rubble; // Gull Britannia: (the lead, D169) the shaft in the walls' rubble
  kit.box(at[0], base, at[1], w, shaftTop - base, w, brg, walls);
  kit.surface = KIT_FACE.plain;
  kit.box(at[0], shaftTop - 0.3, at[1], w + 0.2, 0.3, w + 0.2, brg, stone);
  // The arcade: piers at the corners and mid-faces, a dark core behind, arches over.
  kit.box(at[0], shaftTop, at[1], w * 0.55, arcadeTop - shaftTop, w * 0.55, brg, 0x26282a);
  for (const f of towerFaces(at, w, brg)) {
    const M = frame(f);
    for (const x of [0.18, f.len / 2, f.len - 0.18]) wbox(kit, M, x, shaftTop, 0.32, arcadeTop - shaftTop - 0.5, -0.36, 0, stone);
    for (const x of [f.len * 0.27, f.len * 0.73]) strip(kit, M, headLine('round', f.len * 0.42, x, arcadeTop - 0.75, 8), 0.2, -0.3, 0, stone);
    wbox(kit, M, f.len / 2, arcadeTop - 0.5, f.len, 0.5, -0.36, 0.02, stone);
  }
  kit.box(at[0], arcadeTop, at[1], w + 0.3, 0.25, w + 0.3, brg, stone);
  const h = Math.max(1.5, spireTop - arcadeTop - 0.25);
  kit.add(new THREE.ConeGeometry((w * 0.62) / Math.SQRT2 * 1.41, h, 4).rotateY(Math.PI / 4 - brg * DEG), new THREE.Matrix4().makeTranslation(at[0], arcadeTop + 0.25 + h / 2, -at[1]), stone);
  kit.thin.add(new THREE.SphereGeometry(0.12, 6, 4), new THREE.Matrix4().makeTranslation(at[0], arcadeTop + 0.25 + h + 0.08, -at[1]), stone);
}

/**
 * The town's ground for the churchyards: free where no building's outline is, off the roads and pavements, and above
 * the tide (the buildings indexed by 20 m squares, so that each question asks only its neighbours).
 */
export function makeChurchGround(rings: readonly (readonly (readonly [number, number])[])[], groundAt: (e: number, n: number) => number, onRoad: (e: number, n: number) => boolean): ChurchGround {
  const C = 20;
  const index = new Map<string, number[]>();
  rings.forEach((r, i) => {
    let e0 = Infinity;
    let e1 = -Infinity;
    let n0 = Infinity;
    let n1 = -Infinity;
    for (const [e, n] of r) {
      e0 = Math.min(e0, e);
      e1 = Math.max(e1, e);
      n0 = Math.min(n0, n);
      n1 = Math.max(n1, n);
    }
    if (e1 - e0 > 400 || n1 - n0 > 400) return;
    for (let x = Math.floor(e0 / C); x <= Math.floor(e1 / C); x++) {
      for (let y = Math.floor(n0 / C); y <= Math.floor(n1 / C); y++) {
        const k = `${x},${y}`;
        const l = index.get(k);
        if (l) l.push(i);
        else index.set(k, [i]);
      }
    }
  });
  return {
    groundAt,
    free(e, n) {
      if (groundAt(e, n) < 3 || onRoad(e, n)) return false;
      for (const i of index.get(`${Math.floor(e / C)},${Math.floor(n / C)}`) ?? []) if (insideRing(rings[i]! as P[], e, n)) return false;
      return true;
    },
  };
}
