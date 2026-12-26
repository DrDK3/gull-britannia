import * as THREE from 'three';
import type { Kit } from '../landmarks';

/**
 * A building's front as a frame for modelling: `u` metres along the wall from `a` towards `b`, `y` metres up (m ODN),
 * `v` metres out from the wall (the right of a→b, which is outward on a counter-clockwise footprint). In three.js
 * space the frame's x is along the wall, y up and z outward (a right-handed basis).
 */
export class Front {
  readonly ue: number;
  readonly un: number;
  readonly oe: number;
  readonly on: number;
  readonly length: number;
  private readonly basis: THREE.Matrix4;

  constructor(readonly a: readonly [number, number], readonly b: readonly [number, number]) {
    const de = b[0] - a[0];
    const dn = b[1] - a[1];
    this.length = Math.hypot(de, dn) || 1;
    this.ue = de / this.length;
    this.un = dn / this.length;
    this.oe = this.un;
    this.on = -this.ue;
    this.basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(this.ue, 0, -this.un), new THREE.Vector3(0, 1, 0), new THREE.Vector3(this.oe, 0, -this.on));
  }

  /** The point (e, n) at u along and v out. */
  en(u: number, v: number): [number, number] {
    return [this.a[0] + this.ue * u + this.oe * v, this.a[1] + this.un * u + this.on * v];
  }

  /** The frame (u, v) of a point (e, n). */
  uv(e: number, n: number): [number, number] {
    const de = e - this.a[0];
    const dn = n - this.a[1];
    return [de * this.ue + dn * this.un, de * this.oe + dn * this.on];
  }

  /** Bearing (deg) of the wall a→b. */
  get bearingDeg(): number {
    return (Math.atan2(this.ue, this.un) * 180) / Math.PI;
  }

  /** A matrix placing local geometry at (u, y, v), turned by `rot` in the frame. */
  m(u: number, y: number, v: number, rot?: THREE.Euler): THREE.Matrix4 {
    const [e, n] = this.en(u, v);
    const t = new THREE.Matrix4().makeTranslation(e, y, -n).multiply(this.basis);
    if (rot) t.multiply(new THREE.Matrix4().makeRotationFromEuler(rot));
    return t;
  }

  /**
   * Gull Britannia: (bays) a box as `box`, whose foot stands in the ground: without the underside, which nobody can see
   * and the bake, which looks from above, never does.
   */
  stand(kit: Kit, u: number, y: number, v: number, w: number, h: number, d: number, hex: number): void {
    if (w <= 0 || h <= 0 || d <= 0) return;
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    const index = [...g.index!.array];
    g.setIndex([...index.slice(0, 18), ...index.slice(24)]);
    kit.add(g, this.m(u, y, v), hex);
  }

  /** A box w (along) × h × d (out), its base centred at (u, y, v). */
  box(kit: Kit, u: number, y: number, v: number, w: number, h: number, d: number, hex: number, rot?: THREE.Euler): void {
    if (w <= 0 || h <= 0 || d <= 0) return;
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    // Gull Britannia: (fronts) a piece fixed to the wall has a back nobody sees: left out of what is drawing only (the
    // solid pieces are in the grids as they are). It pays for what the fronts have gained.
    if (kit.onWall && !rot && v - d / 2 < 0.03) g.setIndex([...g.index!.array].slice(0, 30));
    kit.add(g, this.m(u, y, v, rot), hex);
  }

  /** A gable (triangle) prism: base w wide at y, apex `rise` above, from v0 (back) to v1 (front). */
  gable(kit: Kit, u: number, y: number, v0: number, v1: number, w: number, rise: number, hex: number): void {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: v1 - v0, bevelEnabled: false }).translate(0, 0, v0);
    kit.add(g, this.m(u, y, 0), hex);
  }

  /** A pitched roof over a gable: two slopes from the eaves (w wide, `over` beyond each side) to the ridge. */
  roof(kit: Kit, u: number, y: number, v0: number, v1: number, w: number, rise: number, hex: number, over = 0.3, thick = 0.18): void {
    const hw = w / 2;
    const slope = Math.hypot(hw + over, rise * (1 + over / hw));
    const ang = Math.atan2(rise, hw);
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(slope, thick, v1 - v0).translate((s * slope) / 2, thick / 2, (v0 + v1) / 2);
      // Turn about the ridge so the slope falls to the eaves on side s.
      const r = new THREE.Matrix4().makeRotationZ(s > 0 ? -ang : ang);
      g.applyMatrix4(r).translate(0, rise, 0);
      kit.add(g, this.m(u, y, 0), hex);
    }
  }
}

/** Signed area of a ring (positive: counter-clockwise in e, n). */
export function ringArea(r: readonly (readonly [number, number])[]): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) a += r[i]![0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * r[i]![1];
  return a / 2;
}

/** The ring counter-clockwise. */
export function ccw(r: readonly (readonly [number, number])[]): [number, number][] {
  const c = r.map((p) => [p[0], p[1]] as [number, number]);
  return ringArea(c) >= 0 ? c : c.reverse();
}

/** Walls of a footprint from y0 to y1, as one extruded prism (with its top and bottom faces). */
export function prismOf(ring: readonly (readonly [number, number])[], y0: number, y1: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(ccw(ring).map(([e, n]) => new THREE.Vector2(e, n)));
  // Extruded along +z, then turned so z becomes up: (e, n, z) → (e, z, −n).
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, y0, 0, -1, 0, 0, 0, 0, 0, 1));
  return g;
}
