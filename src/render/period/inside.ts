import * as THREE from 'three';
import { HAIR_COLUMNS, SET, SHORT, STREET_HEAD, evenly, hairOver, hatter, headAt, headSurface, setThick, shortThick, through, wrap, type P3, type Section } from '../bodyShape';
import { extrudeSide, polyShape, type Part, type Role } from './geom';

/**
 * Gull Britannia: (windscreen) what is behind a road vehicle's glass, and what holds the glass. A near model's panes are
 * let through (geom.ts, the panes' rule), so there is a real inside: the body's top is cut open under the glasshouse, and
 * in it are the door tops, the dash with its dials, the wheel on the side its country drives from, the seats, the shelf and
 * the headlining; and whoever is driving, sitting beside them or waiting. All of it is drawing only (never measured, never
 * baked), inside the vehicle's own skin, and drawn only near to: the fleet keeps each inside and each sitter as an instance
 * of its own in the same one draw (fleet.ts), so that a paint is the car's, a trim colour the inside's and a coat the
 * sitter's. Frame: the Kit's (x across, y up, z along with the nose at -L/2); a plan's z is from the nose.
 */

/** Where things are in one vehicle's cab. */
export interface Cab {
  L: number;
  /** The glass's foot, front and back (z from the nose), and the deck's height there: the hole is `lip` inside them. */
  z0: number;
  z1: number;
  /** Half the hole's width. */
  half: number;
  /** The body's own top (m up) at a place along it. */
  deck: (z: number) => number;
  floor: number;
  /** The roof's underside, in the middle. */
  roof: number;
  /** Where the screen's head meets the roof (z from the nose, m up): the visors and the mirror hang behind it. */
  head: readonly [z: number, y: number];
  /** +1: the driver sits on the right (Britain); -1: on the left (the garrison's). */
  drive: 1 | -1;
  /** A back seat, and a shelf behind it; a bench in front in place of two seats. */
  rear?: boolean;
  bench?: boolean;
  /** A van's or a lorry's: a wall behind the seats up to the roof; the skin is all there is outside, so the door tops are wide. */
  bulkhead?: boolean;
  /** Where the back seat's back is, when it is not the shelf's front (an estate car's). */
  rearZ?: number;
}

/** How far inside the glass's foot the body's top is cut (m): the lip left is the door's painted top and the scuttle. */
export const LIP = 0.1;
/** The hub of the wheel from a driver's hip: every sitter is made once, to these figures. */
export const HUB = { up: 0.37, ahead: 0.36, r: 0.19, tilt: 0.49 } as const;
/** A sitter's crown over their hip (m). */
export const CROWN = 0.86;

export interface Seat {
  x: number;
  y: number;
  /** From the nose. */
  z: number;
}
export interface Seats {
  driver: Seat;
  front: Seat;
  back?: Seat;
  dashZ: number;
}

/** The hips of those who sit in it. */
export function seatsOf(c: Cab): Seats {
  const dashZ = c.z0 + 0.3;
  const y = Math.max(c.floor + 0.1, Math.min(c.roof - CROWN - 0.05, c.deck(dashZ) - 0.3));
  const z = dashZ + 0.09 + HUB.ahead;
  const x = c.half * 0.5;
  const shelf = c.rearZ ?? c.z1 - LIP - 0.2;
  return {
    driver: { x: c.drive * x, y, z },
    front: { x: -c.drive * x, y, z },
    back: c.rear ? { x: -c.drive * x * 0.95, y: y + 0.02, z: shelf - 0.17 } : undefined,
    dashZ,
  };
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A bar between two points, `w` wide and `t` thick. */
function bar(a: THREE.Vector3, b: THREE.Vector3, w: number, t: number): THREE.BufferGeometry {
  const d = b.clone().sub(a);
  const g = new THREE.BoxGeometry(w, d.length(), t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
/** A round limb between two points. */
function tube(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, seg = 7): THREE.BufferGeometry {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(rb, ra, d.length(), seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** Flat faces from corners (each four, wound as given). */
function quads(list: readonly (readonly [P3, P3, P3, P3])[]): THREE.BufferGeometry {
  const p: number[] = [];
  for (const [a, b, c, d] of list) p.push(...a, ...b, ...c, ...a, ...c, ...d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

const FELT = 0x4a4742;
const HEADLINING = 0xb9b19c;
const DASH = 0x2a2a2b;

/**
 * The inside of a cab. What takes the trim's colour is role 'body' with no colour of its own (the instance's). `lining` is
 * the glasshouse's opaque surface (roof and pillars): its inner face is made from it.
 */
export function insideParts(c: Cab, lining?: THREE.BufferGeometry): Part[] {
  const out: Part[] = [];
  const at = (z: number) => z - c.L / 2;
  const add = (role: Role, geo: THREE.BufferGeometry, colour?: number) => out.push({ role, geo, colour, use: 'draw', inside: true });
  const box = (role: Role, w: number, h: number, l: number, x: number, y: number, z: number, colour?: number) => add(role, new THREE.BoxGeometry(w, h, l).translate(x, y, at(z)), colour);
  const s = seatsOf(c);
  const h = c.half;
  const a = c.z0 + LIP * 0.5;
  const b = c.z1 - LIP * 0.5;
  const ya = c.deck(a) - 0.01;
  const yb = c.deck(b) - 0.01;
  const f = c.floor;
  // The well under the glass: door cards, bulkhead, the back, the floor.
  add('body', quads([
    [[-h, f, at(a)], [-h, f, at(b)], [-h, yb, at(b)], [-h, ya, at(a)]],
    [[h, f, at(b)], [h, f, at(a)], [h, ya, at(a)], [h, yb, at(b)]],
  ]));
  add('black', quads([
    [[h, f, at(a)], [-h, f, at(a)], [-h, ya, at(a)], [h, ya, at(a)]],
    [[-h, f, at(b)], [h, f, at(b)], [h, c.bulkhead ? c.roof + 0.02 : yb, at(b)], [-h, c.bulkhead ? c.roof + 0.02 : yb, at(b)]],
    [[-h, f, at(b)], [-h, f, at(a)], [h, f, at(a)], [h, f, at(b)]],
  ]), FELT);
  // The door tops' cappings.
  const cap = c.bulkhead ? 0.1 : 0.035;
  for (const x of [-h, h]) add('black', bar(V(x, ya + 0.012, at(a)), V(x, yb + 0.012, at(b)), cap, 0.03), DASH);
  // The dash: a padded roll under the screen, its painted face, the cowl with two dials before the driver.
  const yd = c.deck(c.z0 + 0.15) + 0.008;
  const dl = s.dashZ - c.z0 - 0.03;
  box('black', h * 2 + 0.02, 0.03, dl, 0, yd, c.z0 + 0.03 + dl / 2, DASH);
  box('body', h * 2, 0.16, 0.05, 0, yd - 0.09, s.dashZ - 0.03);
  const xd = s.driver.x;
  add('black', extrudeSide(polyShape([[s.dashZ - 0.16, yd], [s.dashZ - 0.1, yd + 0.05], [s.dashZ + 0.01, yd + 0.055], [s.dashZ - 0.005, yd - 0.08], [s.dashZ - 0.16, yd - 0.05]]), 0.3, c.L, 0.012, 2, 1).translate(xd, 0, 0), DASH);
  for (const dx of [-0.065, 0.065]) {
    add('chrome', new THREE.CircleGeometry(0.046, 12).translate(xd + dx, yd - 0.012, at(s.dashZ + 0.0145)));
    add('white', new THREE.CircleGeometry(0.039, 12).translate(xd + dx, yd - 0.012, at(s.dashZ + 0.0165)), 0x16181a);
  }
  box('chrome', h * 1.1, 0.012, 0.01, -xd * 0.55, yd - 0.06, s.dashZ);
  // The wheel, big and thin-rimmed, on its column: a hub, two spokes, a half ring for the horn.
  const hub = V(xd, s.driver.y + HUB.up, at(s.driver.z - HUB.ahead));
  const turn = (g: THREE.BufferGeometry) => g.rotateX(-HUB.tilt).translate(hub.x, hub.y, hub.z);
  add('black', turn(new THREE.TorusGeometry(HUB.r, 0.0115, 5, 22)), 0x1a1a1a);
  add('steel', turn(new THREE.BoxGeometry(HUB.r * 2, 0.016, 0.008)));
  add('steel', turn(new THREE.BoxGeometry(0.016, HUB.r, 0.008).translate(0, -HUB.r / 2, 0)));
  add('black', turn(new THREE.CylinderGeometry(0.036, 0.045, 0.04, 9).rotateX(Math.PI / 2)), 0x1a1a1a);
  add('black', tube(V(hub.x, hub.y - 0.17, hub.z - 0.3), hub, 0.026, 0.024, 6), 0x1a1a1a);
  // The seats: a cushion and a back leaned a little, piped along the top.
  const seat = (x: number, w: number, z: number, y: number, tall: number) => {
    add('body', extrudeSide(polyShape([[z - 0.38, y - 0.04], [z - 0.36, y + 0.015], [z + 0.12, y - 0.02], [z + 0.12, y - 0.14], [z - 0.36, y - 0.14]], 0.02), w, c.L, 0.03, 2, 1).translate(x, 0, 0));
    add('body', extrudeSide(polyShape([[z + 0.085, y - 0.05], [z + 0.115 + tall * 0.2, y + tall - 0.03], [z + 0.15 + tall * 0.2, y + tall], [z + 0.21 + tall * 0.2, y + tall - 0.04], [z + 0.22, y - 0.06]]), w, c.L, 0.035, 2, 1).translate(x, 0, 0));
    add('cream', bar(V(x - w / 2 + 0.05, y + tall + 0.002, at(z + 0.155 + tall * 0.2)), V(x + w / 2 - 0.05, y + tall + 0.002, at(z + 0.155 + tall * 0.2)), 0.012, 0.012), 0xcfc6ae);
  };
  const tall = Math.min(0.56, c.roof - s.driver.y - 0.3);
  if (c.bench) seat(0, h * 2 - 0.06, s.driver.z, s.driver.y, tall);
  else for (const p of [s.driver, s.front]) seat(p.x, Math.min(0.54, h - 0.06), p.z, p.y, tall);
  if (s.back) {
    seat(0, h * 2 - 0.05, s.back.z, s.back.y, Math.min(tall, yb - s.back.y + 0.02));
    // The shelf behind it, up to the glass's foot.
    if (c.rearZ === undefined) {
      const z = c.z1 - LIP - 0.2;
      const l = c.z1 - 0.04 - z;
      box('black', h * 2 - 0.02, 0.02, l, 0, Math.max(c.deck(c.z1 - 0.1), c.deck(z)) + 0.006, z + l / 2, FELT);
    }
  }
  // The driver's mirror and the two sun visors, folded up.
  const [hz, hy] = c.head;
  const up = Math.min(c.roof, hy);
  box('black', 0.15, 0.045, 0.014, 0, up - 0.085, hz + 0.05, DASH);
  box('black', 0.012, 0.05, 0.012, 0, up - 0.045, hz + 0.06, DASH);
  for (const x of [-h * 0.45, h * 0.45]) box('cream', h * 0.62, 0.012, 0.11, x, up - 0.035, hz + 0.12, HEADLINING);
  if (lining) add('cream', inner(lining, 0.02), HEADLINING);
  // Dark down in the well, light at the windows: what the sky does in a box with a lid.
  shade(out, c.floor, c.deck((a + b) / 2) + 0.12);
  return out;
}

/** Darker towards the floor (a factor at each vertex). */
function shade(parts: readonly Part[], low: number, high: number): void {
  for (const q of parts) {
    const p = q.geo.getAttribute('position');
    const t = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const u = Math.max(0, Math.min(1, (p.getY(i) - low) / (high - low)));
      t.fill(0.22 + 0.78 * u * u, i * 3, i * 3 + 3);
    }
    q.geo.setAttribute('aTint', new THREE.BufferAttribute(t, 3));
  }
}

/** The inner face of a skin: the same triangles, turned about and `by` m in from it. */
export function inner(g: THREE.BufferGeometry, by: number): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const pos = new Float32Array(p.count * 3);
  const nor = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const j = i - (i % 3) + [0, 2, 1][i % 3]!;
    pos.set([p.getX(j) - n.getX(j) * by, p.getY(j) - n.getY(j) * by, p.getZ(j) - n.getZ(j) * by], i * 3);
    nor.set([-n.getX(j), -n.getY(j), -n.getZ(j)], i * 3);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

/**
 * A skin with a hole in it: every triangle over `y` is cut by the rectangle |x| < half, z0 < z < z1 (the frame's own z),
 * and only what is outside is kept. Any attributes are carried along the cuts.
 */
export function cutOpen(g: THREE.BufferGeometry, half: number, z0: number, z1: number, y: number): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const names = Object.keys(src.attributes);
  const sizes = names.map((n) => src.getAttribute(n).itemSize);
  const width = sizes.reduce((a, b) => a + b, 0);
  const ip = names.indexOf('position');
  const op = sizes.slice(0, ip).reduce((a, b) => a + b, 0);
  type Pt = number[];
  const planes: ((p: Pt) => number)[] = [(p) => p[op]! + half, (p) => half - p[op]!, (p) => p[op + 2]! - z0, (p) => z1 - p[op + 2]!];
  const out: Pt[] = [];
  const fan = (poly: Pt[]) => {
    for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!);
  };
  const n = src.getAttribute('position').count;
  const pa = src.getAttribute('position').array;
  /** Wholly under the hole, or wholly beyond one side of it: left as it is. */
  const clear = (o: number) =>
    (pa[o + 1]! < y && pa[o + 4]! < y && pa[o + 7]! < y) ||
    (pa[o]! + half <= 1e-6 && pa[o + 3]! + half <= 1e-6 && pa[o + 6]! + half <= 1e-6) ||
    (half - pa[o]! <= 1e-6 && half - pa[o + 3]! <= 1e-6 && half - pa[o + 6]! <= 1e-6) ||
    (pa[o + 2]! - z0 <= 1e-6 && pa[o + 5]! - z0 <= 1e-6 && pa[o + 8]! - z0 <= 1e-6) ||
    (z1 - pa[o + 2]! <= 1e-6 && z1 - pa[o + 5]! <= 1e-6 && z1 - pa[o + 8]! <= 1e-6);
  for (let i = 0; i < n; i += 3) {
    let poly: Pt[] = [0, 1, 2].map((k) => {
      const v: Pt = [];
      names.forEach((name, q) => {
        const at = src.getAttribute(name);
        for (let e = 0; e < sizes[q]!; e++) v.push(at.array[(i + k) * sizes[q]! + e]!);
      });
      return v;
    });
    const whole = poly;
    if (clear(i * 3)) {
      out.push(...poly);
      continue;
    }
    // Each side of the rectangle takes off what is beyond it; what is left at the end is the hole.
    const kept: Pt[][] = [];
    for (const f of planes) {
      const inn: Pt[] = [];
      const off: Pt[] = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k]!;
        const b = poly[(k + 1) % poly.length]!;
        const fa = f(a);
        const fb = f(b);
        (fa >= 0 ? inn : off).push(a);
        if (fa >= 0 !== fb >= 0) {
          const t = fa / (fa - fb);
          const m = a.map((v, e) => v + (b[e]! - v) * t);
          inn.push(m);
          off.push(m);
        }
      }
      if (off.length >= 3) kept.push(off);
      poly = inn;
      if (poly.length < 3) break;
    }
    if (poly.length < 3) out.push(...whole);
    else for (const k of kept) fan(k);
  }
  const res = new THREE.BufferGeometry();
  let o = 0;
  names.forEach((name, q) => {
    const arr = new Float32Array(out.length * sizes[q]!);
    out.forEach((p, i) => arr.set(p.slice(o, o + sizes[q]!), i * sizes[q]!));
    res.setAttribute(name, new THREE.BufferAttribute(arr, sizes[q]!));
    o += sizes[q]!;
  });
  if (o !== width) throw new Error('cutOpen: attributes');
  return res;
}

/**
 * A pane's frame: along every free edge of the glass a strip of it is laid over with rubber, `w` m wide and `lift` m proud;
 * with `bright`, a thin plated strip let into the rubber.
 */
export function rubbers(glass: THREE.BufferGeometry, w = 0.017, lift = 0.003, from = 0): THREE.BufferGeometry {
  const p = glass.getAttribute('position');
  const n = glass.getAttribute('normal');
  // Corners in the same place (to a fifth of a millimetre) have one number.
  const places = new Map<string, number>();
  const key = Array.from({ length: p.count }, (_, i) => {
    const at = `${Math.round(p.getX(i) * 5000)},${Math.round(p.getY(i) * 5000)},${Math.round(p.getZ(i) * 5000)}`;
    const known = places.get(at) ?? places.size;
    places.set(at, known);
    return known;
  });
  const seen = new Map<number, number>();
  const each = (fn: (a: number, b: number, c: number, k: number) => void) => {
    for (let i = 0; i < p.count; i += 3) for (let e = 0; e < 3; e++) {
      const a = i + e;
      const b = i + ((e + 1) % 3);
      const [ka, kb] = [key[a]!, key[b]!];
      if (ka !== kb) fn(a, b, i + ((e + 2) % 3), Math.min(ka, kb) * p.count + Math.max(ka, kb));
    }
  };
  each((_a, _b, _c, k) => seen.set(k, (seen.get(k) ?? 0) + 1));
  const pos: number[] = [];
  const nor: number[] = [];
  const [A, B, C, N, D, E] = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  each((a, b, c, k) => {
    if (seen.get(k) !== 1) return;
    A.fromBufferAttribute(p, a);
    B.fromBufferAttribute(p, b);
    C.fromBufferAttribute(p, c);
    N.fromBufferAttribute(n, a).add(E.fromBufferAttribute(n, b)).normalize();
    E.copy(B).sub(A).normalize();
    D.copy(C).sub(A);
    D.addScaledVector(E, -D.dot(E)).normalize();
    // In the glass's own plane, from the edge inwards; the winding is the glass's.
    const q = (v: THREE.Vector3, d: number, along: number) => [v.x + D.x * d + N.x * lift + E.x * along, v.y + D.y * d + N.y * lift + E.y * along, v.z + D.z * d + N.z * lift + E.z * along];
    const [q0, q1, q2, q3] = [q(A, from - (from ? 0 : 0.003), -0.002), q(B, from - (from ? 0 : 0.003), 0.002), q(B, from + w, 0.002), q(A, from + w, -0.002)];
    pos.push(...q0, ...q1, ...q2, ...q0, ...q2, ...q3);
    for (let i = 0; i < 6; i++) nor.push(N.x, N.y, N.z);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/**
 * Mark a pane: where each point of it is (m across from the middle, m up from the foot along the glass) and whether it is
 * the screen the wipers sweep (1). geom.ts carries it in the colour a pane has no use for.
 */
export function markPane(g: THREE.BufferGeometry, L: number, foot: readonly [number, number], screen: boolean): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) a.set([p.getX(i), Math.hypot(p.getY(i) - foot[1], p.getZ(i) + L / 2 - foot[0]), screen ? 1 : 0], i * 3);
  g.setAttribute('aPane', new THREE.BufferAttribute(a, 3));
  return g;
}

/** A skin, with whatever attributes it has, cut in two by a line: where `f` (of a point in the vehicle's frame) is 0 and over, and the rest. `whole`: no triangle is cut, each goes by its middle. */
export function split(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number, whole = false): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const names = ['position', ...Object.keys(g.attributes).filter((a) => a !== 'position')];
  const from = names.map((a) => g.getAttribute(a));
  const p = from[0]!;
  // A cut triangle gives two at the most to either side: arrays of that size, and cut to length at the end.
  const sides = [0, 1].map(() => from.map((a) => new Float32Array(p.count * 2 * a.itemSize)));
  const used = [0, 0];
  type Pt = { v: number[]; f: number };
  const cross = (a: Pt, b: Pt): number[] => {
    // From the same end whichever triangle asks, so that two neighbours meet to the last digit.
    const [q, r] = a.f <= b.f ? [a, b] : [b, a];
    const t = q.f / (q.f - r.f);
    return q.v.map((v, i) => v + (r.v[i]! - v) * t);
  };
  const at = p.array;
  const near0 = (d: number) => (d < 1e-5 && d > -1e-5 ? 0 : d);
  for (let i = 0; i < p.count; i += 3) {
    const o = i * 3;
    const d0 = near0(f(at[o]!, at[o + 1]!, at[o + 2]!));
    const d1 = near0(f(at[o + 3]!, at[o + 4]!, at[o + 5]!));
    const d2 = near0(f(at[o + 6]!, at[o + 7]!, at[o + 8]!));
    // Most triangles lie wholly on one side, and go over as they are.
    const all = whole ? (d0 + d1 + d2 >= 0 ? 0 : 1) : d0 >= 0 && d1 >= 0 && d2 >= 0 ? 0 : d0 <= 0 && d1 <= 0 && d2 <= 0 ? 1 : -1;
    if (all >= 0) {
      for (let j = 0; j < from.length; j++) {
        const a = from[j]!;
        const to = sides[all]![j]!;
        for (let k = 0; k < 3 * a.itemSize; k++) to[used[all]! * a.itemSize + k] = a.array[i * a.itemSize + k]!;
      }
      used[all]! += 3;
      continue;
    }
    const tri = [d0, d1, d2].map((d, k): Pt => {
      const v: number[] = [];
      for (const a of from) for (let e = 0; e < a.itemSize; e++) v.push(a.array[(i + k) * a.itemSize + e]!);
      return { v, f: d };
    });
    for (const [k, s] of [1, -1].entries()) {
      const poly: number[][] = [];
      for (let e = 0; e < 3; e++) {
        const a = tri[e]!;
        const b = tri[(e + 1) % 3]!;
        if (a.f * s >= 0) poly.push(a.v);
        if (a.f * b.f < 0) poly.push(cross(a, b));
      }
      for (let e = 1; e + 1 < poly.length; e++) {
        // A sliver under a tenth of a square millimetre is nothing to look at.
        const [p0, p1, p2] = [poly[0]!, poly[e]!, poly[e + 1]!];
        const [ax, ay, az, bx, by, bz] = [p1[0]! - p0[0]!, p1[1]! - p0[1]!, p1[2]! - p0[2]!, p2[0]! - p0[0]!, p2[1]! - p0[1]!, p2[2]! - p0[2]!];
        if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) < 2e-7) continue;
        for (const v of [p0, p1, p2]) {
          let q = 0;
          for (const [j, a] of from.entries()) for (let n = 0; n < a.itemSize; n++) sides[k]![j]![used[k]! * a.itemSize + n] = v[q++]!;
          used[k]!++;
        }
      }
    }
  }
  return sides.map((side, k) => {
    const q = new THREE.BufferGeometry();
    side.forEach((list, j) => q.setAttribute(names[j]!, new THREE.BufferAttribute(list.slice(0, used[k]! * from[j]!.itemSize), from[j]!.itemSize)));
    return q;
  }) as [THREE.BufferGeometry, THREE.BufferGeometry];
}

/** A skin with windows in it (a window's first condition picks whole triangles by their middles, the rest cut): what is inside every one of the conditions of a window (each 0 and over; each a flat cut, never an |x|, which a triangle can span) is taken out. */
export function windowed(g: THREE.BufferGeometry, windows: readonly (readonly ((x: number, y: number, z: number) => number)[])[]): THREE.BufferGeometry {
  let rest = g.index ? g.toNonIndexed() : g;
  for (const w of windows) {
    const kept: THREE.BufferGeometry[] = [];
    let inn = rest;
    for (const [i, f] of w.entries()) {
      const [a, b] = split(inn, f, i === 0);
      kept.push(b);
      inn = a;
    }
    rest = joined(kept);
  }
  return rest;
}

/** Geometries of the same attributes end to end. */
export function joined(list: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(list[0]!.attributes)) {
    const out = new Float32Array(list.reduce((n, q) => n + q.getAttribute(name).array.length, 0));
    let at = 0;
    for (const q of list) {
      const from = q.getAttribute(name).array;
      out.set(from, at);
      at += from.length;
    }
    g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
  return g;
}

/** A flat pane w by h about (x, y, z) in the vehicle's frame, facing ahead (`to` 0) or out to one side (-1, 1). */
export function flatPane(w: number, h: number, x: number, y: number, z: number, to: -1 | 0 | 1): THREE.BufferGeometry {
  return new THREE.PlaneGeometry(w, h).rotateY(to === 0 ? Math.PI : (to * Math.PI) / 2).translate(x, y, z);
}

// ------------------------------------------------------------------ who sits in it

/** Those who sit in the street's vehicles: each made once, from their hips, and coloured by the instance (their coat). */
export const SITTERS = ['capDrives', 'bareDrives', 'hatDrives', 'setDrives', 'capWaits', 'bareWaits', 'setRides', 'hatRides', 'child', 'soldierDrives', 'soldierSleeps'] as const;
export type Sitter = (typeof SITTERS)[number];

const SKIN = 0xd9a684;
const HAIRS = { brown: 0x3b2a1c, fair: 0x8a6a40, grey: 0x7d7a74, dark: 0x1f1a17 } as const;
/** Where the street's head goes: its crown over the hip, a little back over the leaned trunk. */
const HEAD_AT = [CROWN - STREET_HEAD.crown, 0.075] as const;

export function sitterParts(who: Sitter): Part[] {
  const out: Part[] = [];
  const add = (role: Role, geo: THREE.BufferGeometry, colour?: number) => out.push({ role, geo, colour, use: 'draw', inside: true });
  const drives = who.endsWith('Drives');
  const soldier = who.startsWith('soldier');
  const woman = who.startsWith('set');
  const w = woman ? 0.9 : 1;
  const ring = evenly(10);
  const trunk: Section[] = [
    [-0.06, 0.165 * w, 0.12, 0.11, 0], [0.08, 0.16 * w, 0.125, 0.105, 0.01], [0.22, 0.162 * w, 0.125, 0.105, 0.035], [0.36, 0.182 * w, 0.125, 0.105, 0.062],
    [0.45, 0.196 * w, 0.112, 0.1, 0.08], [0.515, 0.17 * w, 0.085, 0.088, 0.09], [0.555, 0.08, 0.066, 0.07, 0.088], [0.585, 0.062, 0.062, 0.064, 0.084],
  ];
  add('body', wrap(through(trunk), [-0.06, 0.1, 0.24, 0.36, 0.45, 0.49, 0.52, 0.555, 0.585], ring));
  if (!soldier && !woman) add('white', wrap(through([[0.4, 0.045, 0.128, -0.09, 0.07], [0.56, 0.055, 0.074, -0.03, 0.087]]), [0.42, 0.56], evenly(6)), 0xe4ddca);
  // Head: the street's own, at a lower count. The neck stands in the collar.
  const head: Part[] = [];
  const put = (role: Role, geo: THREE.BufferGeometry, colour?: number) => head.push({ role, geo, colour, use: 'draw', inside: true });
  put('cream', wrap(through([[1.36, 0.054, 0.052, 0.058, 0.012], [1.5, 0.05, 0.048, 0.056, 0.006]]), [1.36, 1.5], evenly(8)), SKIN);
  const face = headSurface(STREET_HEAD);
  const cols = [-Math.PI, -2.4, -1.75, -1.2, -0.75, -0.45, -0.2, 0, 0.2, 0.45, 0.75, 1.2, 1.75, 2.4];
  put('cream', wrap(face, [0, 0.06, 0.16, 0.25, 0.3, 0.36, 0.41, 0.48, 0.565, 0.67, 0.8, 0.92, 1].map((v) => headAt(STREET_HEAD, v)), cols), SKIN);
  // Eyes: two dark strokes under the brow.
  for (const x of [-1, 1]) {
    const e = face(x * 0.42, headAt(STREET_HEAD, 0.565));
    put('black', new THREE.BoxGeometry(0.026, 0.009, 0.01).translate(e[0], e[1], e[2]), 0x241c18);
  }
  const hair = who === 'child' ? HAIRS.fair : who.startsWith('cap') ? HAIRS.grey : who.startsWith('bare') ? HAIRS.brown : who.startsWith('hat') ? HAIRS.dark : HAIRS.brown;
  const thick = woman ? setThick : shortThick;
  put('black', hairOver(STREET_HEAD, { line: woman ? SET : SHORT, thick } as never, HAIR_COLUMNS, [0, 0.2, 0.45, 0.7, 0.9, 1]), hair);
  const hats = hatter(false, 12);
  const pull = who === 'soldierSleeps' ? 0.5 : 0;
  if (who.startsWith('cap')) {
    put('canvas', hats.turned([[1.622, 0.012], [1.65, 0.03, 0.004], [1.684, 0.026, 0.0], [1.7, -0.02, -0.004]], { tilt: -0.06 }), 0x55503f);
    put('canvas', hats.peak(1.632, 0.05, 0.016, 0.014), 0x55503f);
  } else if (who.startsWith('hat')) {
    put('canvas', hats.turned([[1.636, 0.012], [1.7, 0.006], [1.742, -0.004], [1.735, -0.04]]), 0x4a3b2c);
    put('canvas', hats.brim(1.64, 0.055, 0.012), 0x4a3b2c);
  } else if (soldier) {
    for (const g of [hats.turned([[1.624, 0.013], [1.652, 0.014], [1.676, 0.052], [1.7, 0.05], [1.712, 0.0]]), hats.peak(1.63, 0.045, 0.022, 0.014)]) {
      if (pull) g.translate(0, -1.6, 0).rotateX(-pull * 0.55).translate(0, 1.588, -0.02);
      put('canvas', g, 0x4c5136);
    }
  }
  for (const q of head) {
    // Asleep, the chin is on the chest; a driver looks a little up the road.
    if (pull) q.geo.translate(0, -1.44, 0).rotateX(-0.42).translate(0.02, 1.44, 0);
    q.geo.translate(0, HEAD_AT[0], HEAD_AT[1]);
    out.push(q);
  }
  // The arms: to the wheel at ten to two, or into the lap; the thighs.
  const hubY = HUB.up;
  for (const x of [-1, 1]) {
    const sh = V(x * 0.178 * w, 0.455, 0.082);
    const el = drives ? V(x * 0.262, 0.235, -0.13) : V(x * 0.245, 0.2, 0.0);
    const wr = drives
      ? V(x * HUB.r * 0.87, hubY + HUB.r * 0.5 * Math.cos(HUB.tilt), -HUB.ahead - HUB.r * 0.5 * Math.sin(HUB.tilt) + 0.035)
      : V(x * 0.06, 0.135, -0.2);
    add('body', tube(sh, el, 0.062 * w, 0.05 * w));
    add('body', new THREE.SphereGeometry(0.064 * w, 7, 4).translate(sh.x, sh.y, sh.z));
    add('body', new THREE.SphereGeometry(0.05 * w, 6, 4).translate(el.x, el.y, el.z));
    add('body', tube(el, wr, 0.049 * w, 0.036 * w));
    add('cream', new THREE.SphereGeometry(0.043, 7, 5).scale(0.8, 1.05, 1).translate(wr.x, wr.y + 0.008, wr.z - 0.02), SKIN);
    add('black', tube(V(x * 0.09, 0.03, 0.02), V(x * 0.13, 0.09, -0.42), 0.088, 0.066), soldier ? 0x4c5136 : woman ? 0x5b4a4a : 0x35332f);
  }
  if (who === 'child') for (const q of out) q.geo.scale(0.82, 0.82, 0.82);
  // The sky comes in at the windows: the lap is darker than the hat.
  shade(out, -0.35, 0.55);
  return out;
}

/** The trims of the 1960s: leathercloth in red, tan, grey, blue, green and black (estimates: period brochures' names). */
export const TRIMS = [0x7a2620, 0x9a7146, 0x6d6c68, 0x34496a, 0x3f5a48, 0x2a2826, 0x8c7a5c] as const;
/** Coats and dresses a sitter wears (sRGB). */
export const COATS = [0x5b5a50, 0x3a4250, 0x6e5438, 0x7b7d78, 0x2f3a33, 0x4a3040, 0x86765a] as const;
export const FROCKS = [0xa14a44, 0x5d7f9c, 0xc9b98a, 0x4f7a62, 0xb98aa0, 0xd8d2c4] as const;

/** A fixed draw for a vehicle by its own number: the same on both presets, on no stream. */
export const lot = (n: number, k: number): number => {
  let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** Why somebody is in a vehicle: driving it, waiting in it (a ferry's queue), or asleep in it (one of the garrison's). */
export type Manned = 'driven' | 'waiting' | 'asleep';
export interface Aboard {
  who: Sitter;
  seat: 'driver' | 'front' | 'back';
  coat: number;
}
/** Who is in vehicle `n`: a driver always, somebody beside them one time in three (waiting, one in two), a child now and then. */
export function aboard(n: number, why: Manned, garrison: boolean, back: boolean): Aboard[] {
  if (garrison) return [{ who: why === 'asleep' ? 'soldierSleeps' : 'soldierDrives', seat: 'driver', coat: 0x5a5f3e }];
  const of = <T,>(list: readonly T[], k: number): T => list[Math.floor(lot(n, k) * list.length)]!;
  const at = lot(n, 1);
  const kind = at < 0.34 ? 'cap' : at < 0.62 ? 'bare' : at < 0.8 ? 'hat' : 'set';
  const coat = (woman: boolean, k: number) => (woman ? of(FROCKS, k) : of(COATS, k));
  const out: Aboard[] = [];
  if (why === 'driven') out.push({ who: `${kind}Drives` as Sitter, seat: 'driver', coat: coat(kind === 'set', 2) });
  else out.push({ who: kind === 'cap' ? 'capWaits' : kind === 'bare' ? 'bareWaits' : kind === 'hat' ? 'hatRides' : 'setRides', seat: 'driver', coat: coat(kind === 'set', 2) });
  if (lot(n, 3) < (why === 'driven' ? 0.34 : 0.5)) {
    const woman = lot(n, 4) < 0.7 && kind !== 'set';
    out.push({ who: woman ? 'setRides' : lot(n, 4) < 0.85 ? 'bareWaits' : 'hatRides', seat: 'front', coat: coat(woman, 5) });
  }
  if (back && lot(n, 6) < 0.2) out.push({ who: 'child', seat: 'back', coat: of(FROCKS, 7) });
  return out;
}
