/**
 * Gull Britannia (agent things; the tenth review, B-8: "the street's dog is boxes on box legs"): somebody's dog. A
 * small rough-coated terrier of no particular family, standing on the end of a lead: deep in the chest, tucked up
 * behind, a square muzzle with a beard to it, ears folded over at the tip, the tail carried up. By the means Comrade
 * Coco is drawn (src/gull/view/dachshund.ts: skins lofted through cross-sections, markings in their own colours), but
 * not her: she is a character, black and tan and long; these are four ordinary dogs.
 *
 * It stands still and is one of the crowd's things (./crowdProps.ts), some seven in the town in one merged mesh; the
 * plain form is the lower preset's. The frame is the dog's: −z ahead, y up from the ground, in metres.
 */
import * as THREE from 'three';
import { tube, type Ring } from '../../gull/view/shapes';
import { mix, speck, sweep, tinted, type P3 } from './smallShapes';

/** A coat: the back, the underside and points, and where the second colour comes (0 to 1). */
interface Coat {
  back: number;
  pale: number;
  mark: (x: number, y: number, z: number) => number;
}

const ramp = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Chest, throat, belly, feet and the end of the muzzle. */
const points = (x: number, y: number, z: number) => Math.max(ramp(0.14, 0.07, y), ramp(-0.335, -0.36, z), ramp(-0.2, -0.24, z) * ramp(0.42, 0.34, y), ramp(0.25, 0.215, y) * 0.7);
export const COATS: readonly Coat[] = [
  // Brown, with a pale bib and feet.
  { back: 0x6f4d2d, pale: 0xe2d3b8, mark: points },
  // Black, white below and a blaze up the face.
  { back: 0x262220, pale: 0xeee9de, mark: (x, y, z) => Math.max(points(x, y, z), ramp(0.02, 0.008, Math.abs(x)) * ramp(-0.26, -0.3, z)) },
  // Sandy all over, darker along the back and the ears.
  { back: 0xa87a42, pale: 0xcfa268, mark: (x, y, z) => Math.max(ramp(0.37, 0.3, y), points(x, y, z) * 0.6) },
  // White, with a grey-black saddle, one ear and a patch over one eye.
  { back: 0xe9e4d8, pale: 0x4a4542, mark: (x, y, z) => Math.max(ramp(0.33, 0.37, y) * ramp(-0.06, -0.01, z) * ramp(0.21, 0.17, z), ramp(-0.004, 0.012, x) * ramp(0.475, 0.5, y) * ramp(-0.33, -0.3, z)) },
];

/**
 * (agent fauna, O-112) Four kinds of dog on the one frame, by the holder's own number: a sheepdog, a spaniel, a
 * labrador, and the terrier above in its four coats. Each has its coats, how far its muzzle, legs and girth are from the
 * terrier's, its ears and its tail.
 */
type Kind = 'terrier' | 'collie' | 'spaniel' | 'labrador';
interface Breed {
  kind: Kind;
  coats: readonly Coat[];
  /** Muzzle's length and breadth, the legs' length, the trunk's girth, the neck's coat. */
  muzzle: number;
  jaw: number;
  legs: number;
  girth: number;
  ruff: number;
  tail: readonly P3[];
  tailR: (u: number) => number;
  rough: number;
}
const patches = (x: number, y: number, z: number) => ramp(0.1, 0.25, Math.sin(x * 21 + z * 17 + 1) * Math.sin(z * 15 + y * 12));
export const BREEDS: readonly Breed[] = [
  {
    kind: 'collie', muzzle: 1.3, jaw: 0.82, legs: 1.02, girth: 1.02, ruff: 1.28, rough: 1.6,
    // Black, a white collar, bib, blaze, feet and tail's tip.
    coats: [{ back: 0x1f1c1b, pale: 0xeeeae0, mark: (x, y, z) => Math.max(points(x, y, z), ramp(-0.15, -0.17, z) * ramp(-0.225, -0.205, z) * ramp(0.47, 0.44, y), ramp(0.017, 0.007, Math.abs(x)) * ramp(-0.24, -0.28, z), ramp(0.31, 0.33, z)) }],
    tail: [[0, 0.35, 0.2], [0, 0.32, 0.262], [0, 0.235, 0.3], [0, 0.17, 0.345]], tailR: (u) => 0.02 + 0.022 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)),
  },
  {
    kind: 'spaniel', muzzle: 1, jaw: 1.18, legs: 0.93, girth: 1.06, ruff: 1.06, rough: 1.4,
    // Liver and white, in patches, the head dark with a blaze.
    coats: [{ back: 0x5a2f1c, pale: 0xeee8dc, mark: (x, y, z) => (z < -0.2 && y > 0.42 ? Math.max(ramp(0.014, 0.006, Math.abs(x)), ramp(-0.33, -0.35, z)) : Math.max(patches(x, y, z), ramp(0.24, 0.2, y))) }],
    tail: [[0, 0.345, 0.2], [0, 0.375, 0.245], [0, 0.4, 0.275]], tailR: (u) => 0.02 * (1 - u * 0.35),
  },
  {
    kind: 'labrador', muzzle: 1.02, jaw: 1.24, legs: 1.05, girth: 1.12, ruff: 1.1, rough: 0.25,
    coats: [{ back: 0x1a1918, pale: 0x24211f, mark: points }, { back: 0xc9a468, pale: 0xe0c896, mark: (x, y, z) => Math.max(ramp(0.34, 0.25, y), points(x, y, z) * 0.6) }],
    tail: [[0, 0.35, 0.2], [0, 0.345, 0.27], [0, 0.315, 0.35], [0, 0.305, 0.43]], tailR: (u) => 0.026 * (1 - u * 0.6),
  },
  {
    kind: 'terrier', muzzle: 1, jaw: 1, legs: 1, girth: 1, ruff: 1, rough: 1, coats: COATS,
    tail: [[0, 0.345, 0.2], [0, 0.4, 0.246], [0, 0.468, 0.262], [0, 0.522, 0.244]], tailR: (u) => 0.021 * (1 - u * 0.62),
  },
];
/** The dog of a holder's number. */
export const breedOf = (k: number): Breed => BREEDS[k % BREEDS.length]!;
/** Where the tail turns when it wags (the dog's frame). */
export const TAIL_ROOT: P3 = [0, 0.345, 0.205];

const TRUNK: readonly Ring[] = [
  [0.232, 0.022, 0.02, 0, 0.315, 0.02],
  [0.212, 0.058, 0.052, 0, 0.312, 0.06],
  [0.15, 0.076, 0.066, 0, 0.312, 0.076],
  [0.06, 0.073, 0.066, 0, 0.312, 0.074],
  [-0.03, 0.08, 0.068, 0, 0.312, 0.096],
  [-0.12, 0.087, 0.073, 0, 0.312, 0.118],
  [-0.185, 0.078, 0.072, 0, 0.315, 0.112],
  [-0.226, 0.052, 0.055, 0, 0.322, 0.08],
  [-0.244, 0.018, 0.02, 0, 0.322, 0.03],
];
const NECK: readonly Ring[] = [
  [0.31, 0.066, 0.066, 0, -0.165, 0.062],
  [0.385, 0.058, 0.056, 0, -0.188, 0.056],
  [0.45, 0.05, 0.048, 0, -0.215, 0.048],
  [0.5, 0.044, 0.044, 0, -0.236, 0.04],
];
const HEAD: readonly Ring[] = [
  [-0.182, 0.018, 0.018, 0, 0.508, 0.018],
  [-0.196, 0.046, 0.04, 0, 0.507, 0.042],
  [-0.235, 0.057, 0.048, 0, 0.506, 0.052],
  [-0.28, 0.053, 0.043, 0, 0.5, 0.052],
  [-0.31, 0.037, 0.03, 0, 0.49, 0.042],
  [-0.342, 0.035, 0.025, 0, 0.483, 0.046],
  [-0.378, 0.031, 0.022, 0, 0.481, 0.044],
  [-0.398, 0.017, 0.014, 0, 0.482, 0.022],
];
const FORE: readonly Ring[] = [
  [0.31, 0.032, 0.046, 0, -0.158, 0.04],
  [0.22, 0.029, 0.034, 0, -0.158, 0.03],
  [0.13, 0.023, 0.025, 0, -0.166, 0.023],
  [0.05, 0.022, 0.022, 0, -0.17, 0.022],
  [0.02, 0.025, 0.022, 0, -0.176, 0.028],
];
const HIND: readonly Ring[] = [
  [0.335, 0.034, 0.055, 0, 0.142, 0.058],
  [0.245, 0.034, 0.046, 0, 0.138, 0.05],
  [0.175, 0.024, 0.027, 0, 0.168, 0.028],
  [0.115, 0.018, 0.02, 0, 0.196, 0.018],
  [0.05, 0.019, 0.019, 0, 0.188, 0.019],
  [0.02, 0.024, 0.02, 0, 0.18, 0.028],
];
/** Where the lead is clipped: the ring at the nape (the dog's frame). */
export const LEAD_RING: P3 = [0, 0.452, -0.158];

/** A coloured piece of a dog, and whether it is wet (its eyes and nose). */
export interface DogPart {
  geo: THREE.BufferGeometry;
  wet?: boolean;
}

/** The dog of coat `k`; `low` the plain form. Every piece has a `color` a corner. */
export function streetDog(k: number, low: boolean): DogPart[] {
  const breed = breedOf(k);
  const { kind } = breed;
  const coat = breed.coats[Math.floor(k / BREEDS.length) % breed.coats.length]!;
  const thick = (r: readonly Ring[], x: number): Ring[] => r.map((q) => [q[0], q[1] * x, q[2] * x, q[3], q[4], (q[5] ?? q[2]) * x] as unknown as Ring);
  const head = HEAD.map((q) => (q[0] < -0.29 ? ([-0.29 + (q[0] + 0.29) * breed.muzzle, q[1] * breed.jaw, q[2] * breed.jaw, q[3], q[4], (q[5] ?? q[2]) * (kind === 'terrier' ? 1 : 0.88)] as unknown as Ring) : q));
  const out: DogPart[] = [];
  /** A rough coat: each corner out or in by a little, and its shade with it. */
  const fur = (g: THREE.BufferGeometry, rough = 0.004) => {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      const d = (speck(i, p.count) - 0.4) * rough * breed.rough;
      p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
    }
    g.computeVertexNormals();
    let i = 0;
    out.push({ geo: tinted(g, (x, y, z) => mix(mix(coat.back, coat.pale, coat.mark(x, y, z)), 0x1a1512, speck(i++, 5) * 0.16)) });
  };
  const some = (r: readonly Ring[]) => (low ? r.filter((_, i) => i % 2 === 0 || i === r.length - 1) : r);
  fur(tube('z', some(thick(TRUNK, breed.girth)), { seg: low ? 7 : 12 }), 0.007);
  fur(tube('y', thick(low ? [NECK[0]!, NECK[3]!] : NECK, breed.ruff), { seg: low ? 6 : 10, open: 'both' }), 0.005);
  fur(tube('z', low ? head.filter((_, i) => i !== 1 && i !== 5) : head, { seg: low ? 6 : 10 }), 0.003);
  for (const s of [-1, 1]) {
    const at = (r: Ring): Ring => [r[0], r[1], r[2], s * 0.055, r[4] ?? 0, r[5] ?? r[2]];
    // The legs a little out of step, as a dog stands; the feet go down to the ground.
    for (const [rings, back] of [[FORE, false], [HIND, true]] as const) {
      const g = tube('y', some(rings).map(at), { seg: low ? 5 : 7, open: 'start' }).translate(0, 0, s * (back ? 0.018 : -0.014));
      fur(g, 0.003);
      const z = (back ? 0.166 : -0.188) + s * (back ? 0.018 : -0.014);
      if (!low) fur(new THREE.SphereGeometry(1, 7, 4).scale(0.026, 0.02, 0.036).translate(s * 0.055, 0.019, z), 0.002);
    }
    // The ear: up from the head, folded over, its tip by the eye.
    // (A spaniel's hangs to its jaw, a labrador's lies flat to the cheek.)
    if (kind === 'spaniel') fur(sweep([[s * 0.046, 0.532, -0.224], [s * 0.069, 0.5, -0.232], [s * 0.077, 0.44, -0.238], [s * 0.074, 0.385, -0.24]], (u) => 0.02 + 0.017 * Math.sin(Math.PI * u), low ? 4 : 6, { flat: 0.4 }), 0.002);
    else if (kind === 'labrador') fur(sweep([[s * 0.042, 0.54, -0.222], [s * 0.063, 0.525, -0.236], [s * 0.068, 0.468, -0.246]], (u) => 0.029 * (1 - u * 0.6), low ? 4 : 6, { flat: 0.36 }), 0.001);
    else fur(sweep([[s * 0.036, 0.532, -0.222], [s * 0.051, 0.572, -0.226], [s * 0.059, 0.566, -0.256], [s * 0.057, 0.536, -0.274]], (u) => 0.026 * (1 - u * 0.72), low ? 4 : 6, { flat: 0.34 }), 0.001);
    if (!low) {
      out.push({ geo: tinted(new THREE.SphereGeometry(0.0085, 7, 5).translate(s * 0.03, 0.516, -0.303), () => 0x0d0a09), wet: true });
      // A brow over it, and the beard at the jaw.
      fur(new THREE.SphereGeometry(1, 6, 3).scale(0.013, 0.007, 0.012).translate(s * 0.03, 0.5275, -0.3), 0.002);
      if (kind === 'terrier') fur(new THREE.ConeGeometry(0.016, 0.034, 5).rotateX(Math.PI - 0.35).translate(s * 0.012, 0.43, -0.362), 0.003);
    }
  }
  out.push({ geo: tinted(new THREE.SphereGeometry(0.0125, low ? 5 : 8, low ? 3 : 5).translate(0, 0.489, -0.29 - 0.107 * breed.muzzle), () => 0x0d0a09), wet: true });
  fur(sweep(breed.tail, breed.tailR, low ? 4 : 6), 0.004);
  // The collar, on the neck where the neck runs up and forward.
  out.push({ geo: tinted(new THREE.TorusGeometry(1, 0.13, low ? 3 : 4, low ? 8 : 12).scale(0.0565 * breed.ruff, 0.0525 * breed.ruff, 0.09).rotateX(Math.PI / 2 - 0.42).translate(0, 0.43, -0.206), () => [0x8c2a22, 0x2c4a7a, 0x3a2a1c, 0x2f6a44][k % 4]!) });
  // Its legs' length: the ground stays where it is, and the rest goes up or down with them.
  if (breed.legs !== 1) for (const p of out) {
    const a = p.geo.getAttribute('position');
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) < 0.24 ? a.getY(i) * breed.legs : a.getY(i) + 0.24 * (breed.legs - 1));
  }
  return out;
}

/** One dog's tail in a mesh of many things: the corners behind its root, and where they are at rest. */
interface Tail {
  e: number;
  n: number;
  from: number;
  count: number;
  rest: Float32Array;
  /** How far each corner is carried (0 at the root), and the root in the mesh's frame. */
  give: Float32Array;
  root: P3;
  own: number;
}

/**
 * (agent fauna) The dogs' tails wag: the corners of each tail in the crowd's one mesh are turned about its root, for
 * the dogs near the camera. No mesh, material or draw call of its own.
 */
export class DogTails {
  private readonly tails: Tail[] = [];
  constructor(private readonly geo: THREE.BufferGeometry, dogs: readonly { e: number; n: number; y: number; yaw: number; scale: number }[], ahead: readonly [number, number]) {
    const p = geo.getAttribute('position') as THREE.BufferAttribute;
    for (const d of dogs) {
      const [s, c] = [Math.sin(d.yaw), Math.cos(d.yaw)];
      // The holder's frame: x to the right, −z ahead.
      const world = (x: number, y: number, z: number): P3 => [d.e + (x * c - z * s) * d.scale, d.y + y * d.scale, -d.n + (x * s + z * c) * d.scale];
      const root = world(ahead[0] + TAIL_ROOT[0], TAIL_ROOT[1], ahead[1] + TAIL_ROOT[2]);
      const hit: [number, number][] = [];
      for (let i = 0; i < p.count; i++) {
        const [dx, dy, dz] = [p.getX(i) - root[0], p.getY(i) - root[1], p.getZ(i) - root[2]];
        if (Math.abs(dx) + Math.abs(dz) > 0.6 || Math.abs(dy) > 0.3) continue;
        // Behind the root along the dog's own line, and on that line.
        const back = (-dx * s + dz * c) / d.scale;
        const across = Math.abs(dx * c + dz * s) / d.scale;
        if (back < 0.012 || back > 0.32 || across > 0.05 || dy < -0.22) continue;
        const g = Math.min(1, (back - 0.02) / 0.03);
        if (g > 0) hit.push([i, g]);
      }
      if (!hit.length) continue;
      const from = hit[0]![0];
      const count = hit[hit.length - 1]![0] - from + 1;
      const give = new Float32Array(count);
      for (const [i, g] of hit) give[i - from] = g;
      this.tails.push({ e: d.e, n: d.n, from, count, rest: (p.array as Float32Array).slice(from * 3, (from + count) * 3), give, root, own: Math.abs(Math.sin(d.e * 3.7 + d.n)) * 6 });
    }
    p.setUsage(THREE.DynamicDrawUsage);
  }

  get count(): number {
    return this.tails.length;
  }

  /** Wag those within 45 m of (e, n) at `t` seconds: a spell of it, then a rest. */
  wag(t: number, e: number, n: number): void {
    const p = this.geo.getAttribute('position') as THREE.BufferAttribute;
    const out = p.array as Float32Array;
    for (const d of this.tails) {
      if (Math.hypot(d.e - e, d.n - n) > 45) continue;
      const a = Math.sin(t * 13 + d.own) * 0.5 * Math.min(1, Math.max(0, 0.6 + Math.sin(t * 0.55 + d.own) * 1.6));
      for (let i = 0; i < d.count; i++) {
        const g = d.give[i]!;
        if (!g) continue;
        const [s, c] = [Math.sin(a * g), Math.cos(a * g)];
        const x = d.rest[i * 3]! - d.root[0];
        const z = d.rest[i * 3 + 2]! - d.root[2];
        out[(d.from + i) * 3] = d.root[0] + x * c + z * s;
        out[(d.from + i) * 3 + 2] = d.root[2] - x * s + z * c;
      }
      p.addUpdateRange(d.from * 3, d.count * 3);
      p.needsUpdate = true;
    }
  }
}
