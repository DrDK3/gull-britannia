/**
 * Round "jets": the Air Regiment's aircraft, drawn as themselves (docs/1967/jets.md): each type's plan form, intake,
 * canopy, fin and tanks at its own dimensions (JET_TYPES, src/gull/game/jets.ts), in natural metal with red stars
 * outlined in white on the wings and the fin, and a two-digit number in red on each side of the nose. No unit's badge,
 * no slogan. Built once per type from a handful of shapes (a body of revolution, flat panels), flat-shaded, with
 * vertex colours: one draw an aircraft. Model frame: metres, nose towards −z, right +x, up +y, the fuselage's axis on
 * the z axis and the aircraft's middle (the game's pose) at the origin.
 */
import * as THREE from 'three';
import { JET_TYPES, type JetTypeId } from '../game/jets';

export type RGB = readonly [number, number, number];

const METAL: RGB = [0.42, 0.44, 0.46];
const METAL_DARK: RGB = [0.26, 0.27, 0.29];
const GLASS: RGB = [0.16, 0.22, 0.27];
const DARK: RGB = [0.08, 0.08, 0.09];
const CONE: RGB = [0.32, 0.34, 0.33];
const RED: RGB = [0.78, 0.07, 0.06];
const WHITE: RGB = [0.94, 0.94, 0.92];

/** A heap of flat-shaded triangles with colours. (helicopters) Exported: the helicopters are built from it too (heliModels.ts). */
export class Builder {
  readonly pos: number[] = [];
  readonly col: number[] = [];

  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, rgb: RGB): void {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 0; i < 3; i++) this.col.push(rgb[0], rgb[1], rgb[2]);
  }

  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, rgb: RGB): void {
    this.tri(a, b, c, rgb);
    this.tri(a, c, d, rgb);
  }

  /** A body of revolution about the z axis: `prof` [z, radius, y offset of the axis?] from nose to tail. */
  lathe(prof: readonly (readonly [number, number, number?])[], seg: number, rgb: RGB | ((z: number) => RGB), squash = 1): void {
    const ring = (p: readonly [number, number, number?], k: number) => {
      const a = (k / seg) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * p[1], Math.sin(a) * p[1] * squash + (p[2] ?? 0), p[0]);
    };
    for (let i = 0; i < prof.length - 1; i++) {
      const p = prof[i]!;
      const q = prof[i + 1]!;
      const c = typeof rgb === 'function' ? rgb((p[0] + q[0]) / 2) : rgb;
      for (let k = 0; k < seg; k++) {
        const a = ring(p, k);
        const b = ring(p, k + 1);
        const cc = ring(q, k + 1);
        const d = ring(q, k);
        // Outward faces: wound so that the normal points away from the axis.
        if (p[1] > 1e-4) this.tri(a, d, b, c);
        if (q[1] > 1e-4) this.tri(b, d, cc, c);
      }
    }
  }

  /** A flat panel in plan (x, z) at height y, `t` thick, both faces and its edges: a wing, a tailplane, a fence. */
  panel(poly: readonly (readonly [number, number])[], y: number, t: number, rgb: RGB, mirror = true, dihedral = 0): void {
    for (const side of mirror ? [1, -1] : [1]) {
      const top = poly.map(([x, z]) => new THREE.Vector3(side * x, y + t / 2 + Math.abs(x) * dihedral, z));
      const bot = poly.map(([x, z]) => new THREE.Vector3(side * x, y - t / 2 + Math.abs(x) * dihedral, z));
      const flip = side < 0;
      for (let i = 1; i < poly.length - 1; i++) {
        if (flip) {
          this.tri(top[0]!, top[i]!, top[i + 1]!, rgb);
          this.tri(bot[0]!, bot[i + 1]!, bot[i]!, rgb);
        } else {
          this.tri(top[0]!, top[i + 1]!, top[i]!, rgb);
          this.tri(bot[0]!, bot[i]!, bot[i + 1]!, rgb);
        }
      }
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length;
        if (flip) this.quad(top[i]!, bot[i]!, bot[j]!, top[j]!, rgb);
        else this.quad(top[i]!, top[j]!, bot[j]!, bot[i]!, rgb);
      }
    }
  }

  /** A flat panel standing upright (y, z) at x: a fin. */
  fin(poly: readonly (readonly [number, number])[], x: number, t: number, rgb: RGB): void {
    const l = poly.map(([y, z]) => new THREE.Vector3(x - t / 2, y, z));
    const r = poly.map(([y, z]) => new THREE.Vector3(x + t / 2, y, z));
    for (let i = 1; i < poly.length - 1; i++) {
      this.tri(r[0]!, r[i]!, r[i + 1]!, rgb);
      this.tri(l[0]!, l[i + 1]!, l[i]!, rgb);
    }
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      this.quad(r[i]!, l[i]!, l[j]!, r[j]!, rgb);
    }
  }

  /** A flat shape on a surface: `pts` in its own (u, v), mapped by `at` (u, v) → a point; both faces. */
  decal(pts: readonly (readonly [number, number])[], at: (u: number, v: number) => THREE.Vector3, rgb: RGB): void {
    const c = at(0, 0);
    const ring = pts.map(([u, v]) => at(u, v));
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      this.tri(c, ring[i]!, ring[j]!, rgb);
      this.tri(c, ring[j]!, ring[i]!, rgb);
    }
  }

  /** A red star outlined in white, `r` m from its middle to a point, on a surface. */
  star(r: number, at: (u: number, v: number) => THREE.Vector3, lift: (k: number) => (u: number, v: number) => THREE.Vector3): void {
    this.decal(starPts(r * 1.25), at, WHITE);
    this.decal(starPts(r), lift(1), RED);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** A five-pointed star's outline, point up (+v). */
function starPts(r: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const k = i % 2 === 0 ? r : r * 0.4;
    out.push([Math.sin(a) * k, Math.cos(a) * k]);
  }
  return out;
}

/** Stars on the upper and lower faces of each wing at (x, z), and on both faces of the fin at (y, z). */
function stars(b: Builder, wing: { x: number; z: number; y: number; r: number; dihedral?: number }, fin: { y: number; z: number; r: number; t: number }): void {
  const d = wing.dihedral ?? 0;
  for (const side of [1, -1]) {
    for (const face of [1, -1]) {
      const y0 = wing.y + face * 0.07 + wing.x * d;
      const at = (k: number) => (u: number, v: number) => new THREE.Vector3(side * wing.x + u, y0 + face * 0.005 * k, wing.z - v);
      b.star(wing.r, at(0), at);
    }
    const x0 = side * (fin.t / 2 + 0.01);
    const at = (k: number) => (u: number, v: number) => new THREE.Vector3(x0 + side * 0.005 * k, fin.y + v, fin.z + side * u);
    b.star(fin.r, at(0), at);
  }
}

/** Seven segments of a stencilled digit, in a cell 0.6 wide by 1 high (u right, v up). (airnavy) Exported: the helicopters' numbers are painted from the same stencil (heliModels.ts). */
export const SEGS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd' };
export const SEG_AT: Record<string, [number, number, number, number]> = {
  a: [0, 1, 0.6, 1],
  b: [0.6, 1, 0.6, 0.5],
  c: [0.6, 0.5, 0.6, 0],
  d: [0, 0, 0.6, 0],
  e: [0, 0.5, 0, 0],
  f: [0, 1, 0, 0.5],
  g: [0, 0.5, 0.6, 0.5],
};

/**
 * The nose number in red, on both sides of the nose: `z` the middle of the number along the nose, `r` the nose's radius
 * there. (helicopters) In another paint (`rgb`) and at another height (`y`) for a helicopter's side.
 */
export function noseNumber(b: Builder, num: string, z: number, r: number, h: number, rgb: RGB = RED, y = 0): void {
  const w = 0.11 * h;
  for (const side of [1, -1]) {
    // Reading left to right on each side: seen from the right (+x) the reader's right is the nose (−z); seen from the
    // left, the tail (+z).
    const dir = -side;
    num.split('').forEach((ch, i) => {
      const u0 = (i - num.length / 2) * 0.85 * h + 0.1 * h;
      for (const s of SEGS[ch] ?? '') {
        const [u1, v1, u2, v2] = SEG_AT[s]!;
        const p = (u: number, v: number) => new THREE.Vector3(side * (r + 0.015), y + (v - 0.5) * h, z + dir * (u0 + u * h));
        const a = p(u1, v1);
        const c = p(u2, v2);
        const along = new THREE.Vector3().subVectors(c, a);
        const n = new THREE.Vector3(side, 0, 0);
        const across = new THREE.Vector3().crossVectors(along, n).normalize().multiplyScalar(w / 2);
        const q1 = a.clone().add(across);
        const q2 = c.clone().add(across);
        const q3 = c.clone().sub(across);
        const q4 = a.clone().sub(across);
        b.quad(q1, q2, q3, q4, rgb);
        b.quad(q4, q3, q2, q1, rgb);
      }
    });
  }
}

/** A drop tank (a body of revolution, `prof` [z, r]) with its axis at (x, y). */
function tank(b: Builder, prof: readonly (readonly [number, number])[], x: number, y: number): void {
  const t = new Builder();
  t.lathe(prof, 8, METAL_DARK);
  for (let i = 0; i < t.pos.length; i += 3) b.pos.push(t.pos[i]! + x, t.pos[i + 1]! + y, t.pos[i + 2]!);
  b.col.push(...t.col);
}

/** The delta fighter: a slim body, a cone in a round nose intake, a delta wing with a tail, a bubble canopy. */
function mig21(b: Builder, num: string): void {
  const t = JET_TYPES.mig21;
  const L = t.length;
  const z0 = -L / 2;
  b.lathe([[z0 - 0.5, 0.0], [z0, 0.12], [z0 + 0.4, 0.3]], 8, CONE);
  b.lathe([[z0 + 0.35, 0.45], [z0 + 1.2, 0.52], [z0 + 3.5, 0.62], [z0 + 9, 0.66], [z0 + 12.6, 0.6], [z0 + L - 0.3, 0.5]], 10, (z) => (z > z0 + 11 ? METAL_DARK : METAL));
  b.lathe([[z0 + L - 0.3, 0.5], [z0 + L, 0.46], [z0 + L, 0.0]], 10, DARK);
  b.lathe([[z0 + 0.3, 0.46], [z0 + 0.36, 0.45]], 10, DARK);
  // The pitot probe, up and to the right of the intake.
  b.lathe([[z0 - 1.6, 0.0], [z0 - 1.5, 0.03, 0.45], [z0 + 0.4, 0.04, 0.45]], 4, METAL_DARK);
  // Canopy and the spine behind it.
  b.lathe([[z0 + 2.9, 0.0, 0.5], [z0 + 3.4, 0.32, 0.55], [z0 + 4.6, 0.36, 0.55], [z0 + 5.0, 0.2, 0.6]], 8, GLASS, 0.9);
  b.lathe([[z0 + 5.0, 0.2, 0.6], [z0 + 9.5, 0.16, 0.55], [z0 + 11, 0.0, 0.5]], 6, METAL);
  // The delta: 57° on the leading edge, the tips clipped.
  const wing: [number, number][] = [[0.6, -1.0], [3.57, 3.6], [3.57, 4.1], [0.6, 4.5]];
  b.panel(wing, -0.25, 0.12, METAL, true, -0.03);
  // Tailplane, swept, low on the body; fin, swept, tall.
  b.panel([[0.4, 5.0], [1.6, 6.3], [1.6, 6.6], [0.4, 6.7]], -0.1, 0.08, METAL);
  b.fin([[0.4, 3.3], [3.3, 5.9], [3.3, 6.5], [0.4, 6.8]], 0, 0.12, METAL);
  // The ventral fin, and a tank on the centreline.
  b.fin([[-0.4, 5.0], [-1.0, 6.2], [-0.4, 6.4]], 0, 0.06, METAL);
  tank(b, [[-1.6, 0.0], [-1.2, 0.22], [1.6, 0.25], [2.6, 0.0]], 0, -0.85);
  stars(b, { x: 2.6, z: 3.0, y: -0.25, r: 0.42, dihedral: -0.03 }, { y: 1.9, z: 5.6, r: 0.4, t: 0.12 });
  noseNumber(b, num, z0 + 2.0, 0.58, 0.42);
}

/** The big swept fighter-bomber: a long body, a cone in the nose, 60° wings with fences, an all-moving tail, two tanks. */
function su7(b: Builder, num: string): void {
  const t = JET_TYPES.su7;
  const L = t.length;
  const z0 = -L / 2;
  b.lathe([[z0 - 0.45, 0.0], [z0, 0.15], [z0 + 0.45, 0.34]], 8, CONE);
  b.lathe([[z0 + 0.4, 0.5], [z0 + 1.5, 0.62], [z0 + 4.2, 0.78], [z0 + 11, 0.82], [z0 + 15.2, 0.68], [z0 + L - 0.35, 0.6]], 10, (z) => (z > z0 + 13.5 ? METAL_DARK : METAL));
  b.lathe([[z0 + L - 0.35, 0.6], [z0 + L, 0.55], [z0 + L, 0.0]], 10, DARK);
  b.lathe([[z0 + 0.35, 0.5], [z0 + 0.42, 0.49]], 10, DARK);
  b.lathe([[z0 - 1.7, 0.0], [z0 - 1.6, 0.03, -0.3], [z0 + 0.5, 0.04, -0.3]], 4, METAL_DARK);
  b.lathe([[z0 + 3.2, 0.0, 0.62], [z0 + 3.8, 0.36, 0.7], [z0 + 5.0, 0.4, 0.7], [z0 + 5.5, 0.26, 0.75]], 8, GLASS, 0.9);
  b.lathe([[z0 + 5.5, 0.26, 0.75], [z0 + 12.5, 0.2, 0.7], [z0 + 14, 0.0, 0.6]], 6, METAL);
  // 60° on the leading edge.
  const wing: [number, number][] = [[0.8, -0.4], [4.65, 5.1], [4.65, 5.9], [0.8, 3.4]];
  b.panel(wing, -0.2, 0.14, METAL, true, -0.04);
  // Two fences a wing.
  for (const x of [2.0, 3.2]) {
    for (const sd of [1, -1]) {
      const le = -0.4 + (x - 0.8) * 1.45;
      const te = 3.4 + (x - 0.8) * 0.63;
      const y = -0.2 - 0.04 * x;
      b.fin([[y, le - 0.1], [y + 0.2, le + 0.25], [y + 0.2, te], [y, te + 0.05]], sd * x, 0.04, METAL);
    }
  }
  b.panel([[0.5, 5.6], [2.6, 7.4], [2.6, 7.8], [0.5, 7.9]], -0.15, 0.08, METAL);
  b.fin([[0.5, 4.2], [3.9, 7.0], [3.9, 7.8], [0.5, 8.1]], 0, 0.13, METAL);
  // Two tanks side by side under the belly.
  for (const sd of [1, -1]) tank(b, [[-1.4, 0.0], [-1.0, 0.27], [2.0, 0.3], [3.2, 0.0]], sd * 0.5, -0.95);
  stars(b, { x: 3.4, z: 4.4, y: -0.2, r: 0.45, dihedral: -0.04 }, { y: 2.3, z: 6.6, r: 0.45, t: 0.13 });
  noseNumber(b, num, z0 + 2.4, 0.7, 0.5);
}

/** The old swept fighter: an open round intake, a bubble canopy well forward, 45° wings with three fences, a tall fin. */
function mig17(b: Builder, num: string): void {
  const t = JET_TYPES.mig17;
  const L = t.length;
  const z0 = -L / 2;
  b.lathe([[z0, 0.5], [z0 + 0.05, 0.42], [z0 + 0.4, 0.3], [z0 + 0.4, 0.0]], 10, DARK);
  b.lathe([[z0, 0.5], [z0 + 1.2, 0.66], [z0 + 3.5, 0.74], [z0 + 7, 0.7], [z0 + 9.8, 0.55], [z0 + L - 0.3, 0.48]], 10, (z) => (z > z0 + 9 ? METAL_DARK : METAL));
  b.lathe([[z0 + L - 0.3, 0.48], [z0 + L, 0.44], [z0 + L, 0.0]], 10, DARK);
  b.lathe([[z0 + 1.6, 0.0, 0.55], [z0 + 2.0, 0.34, 0.6], [z0 + 3.2, 0.36, 0.6], [z0 + 3.6, 0.0, 0.62]], 8, GLASS, 0.95);
  b.lathe([[z0 + 3.6, 0.15, 0.62], [z0 + 6.5, 0.12, 0.6], [z0 + 7.2, 0.0, 0.55]], 6, METAL);
  // 45° on the leading edge; three fences a wing; a tank under each.
  b.panel([[0.7, -0.6], [4.8, 3.1], [4.8, 3.9], [0.7, 2.7]], -0.15, 0.14, METAL, true, -0.05);
  for (const x of [1.8, 3.0, 4.1]) {
    for (const s of [1, -1]) {
      const le = -0.6 + (x - 0.7) * 0.9;
      const te = 2.7 + (x - 0.7) * 0.29;
      const y = -0.15 - 0.05 * x;
      b.fin([[y, le - 0.1], [y + 0.18, le + 0.2], [y + 0.18, te], [y, te + 0.05]], s * x, 0.04, METAL);
    }
  }
  for (const s of [1, -1]) tank(b, [[-0.4, 0.0], [0.0, 0.2], [2.2, 0.22], [3.0, 0.0]], s * 2.1, -0.55);
  // The tailplane a third of the way up the fin; the fin tall and swept.
  b.panel([[0.06, 3.9], [1.7, 4.9], [1.7, 5.3], [0.06, 5.1]], 1.0, 0.07, METAL);
  b.fin([[0.4, 2.6], [3.1, 4.9], [3.1, 5.6], [0.4, 5.5]], 0, 0.12, METAL);
  stars(b, { x: 3.6, z: 2.6, y: -0.15, r: 0.45, dihedral: -0.05 }, { y: 2.0, z: 4.6, r: 0.38, t: 0.12 });
  noseNumber(b, num, z0 + 1.9, 0.62, 0.42);
}

/** The aircraft of a type with its nose number, as one geometry with colours. */
export function jetGeometry(type: JetTypeId, num: string): THREE.BufferGeometry {
  const b = new Builder();
  if (type === 'mig21') mig21(b, num);
  else if (type === 'su7') su7(b, num);
  else mig17(b, num);
  return b.geometry();
}

/** Where each type's navigation lights are (model frame): the left wingtip's red, the right's green, the tail's white. */
export function navLights(type: JetTypeId): { red: THREE.Vector3; green: THREE.Vector3; white: THREE.Vector3 } {
  const s = JET_TYPES[type].span / 2;
  const L = JET_TYPES[type].length / 2;
  const tipZ = type === 'mig21' ? 3.9 : type === 'su7' ? 5.3 : 3.5;
  const y = type === 'mig21' ? -0.35 : -0.3;
  return { red: new THREE.Vector3(-s, y, tipZ), green: new THREE.Vector3(s, y, tipZ), white: new THREE.Vector3(0, type === 'mig17' ? 3.1 : 3.4, L - 0.6) };
}
