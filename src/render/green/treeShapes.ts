import * as THREE from 'three';
import { BUMP_GLSL, bumpBlock } from '../bump';
import { LEAF_CARD_GLSL, LEAF_UNIFORMS, leafIndex, SPRIG_M } from './leafCards';

/**
 * The trees' shapes and their material. Two unit shapes (height 1, crown about 1 across), a broadleaf and a
 * conifer, each with a near and a far level of detail, drawn instanced. Each tree's kind (treeKinds.ts) reshapes
 * the unit in the vertex shader, so one draw call holds every kind (a domed oak, a tall narrow elm, a rounded
 * sycamore, a small garden tree, a shrub down to the ground; a flat-topped pine on a bare trunk, a dark column of
 * yew or cypress). The far shapes keep the near ones' outline and colour, so nothing pops.
 *
 * Vertex attributes: `color` (bark brown, or a grey shade for leaves: darker underneath and inside, lighter on
 * the sunlit top) and `aPart` (0 wood, 1 leaves). Per instance: `aKind` and the tint in `instanceColor` (the
 * kind's leaf colour times the tree's own variation; bark ignores it). Leaves sway gently with the wind unless
 * motion is reduced (`uSway` 0).
 */

const BARK = 0x2a2018;

/** How far the close form reaches (m from the eye to a tree's foot), and where its leaf sprays are full grown. */
export const CLOSE_M = 60;
export const CLOSE_FULL_M = 46;
/** Gull Britannia (canopy): a tree's depth in its wood (0 … 1) rides on `aShape.w` as this much of a whole number (under a half, or the missing tier is misread). */
export const WOOD_PACK = 0.4;
/** Gull Britannia (canopy): how far a clump of the close form draws in under its sprigs as they come (share of its size). */
const RECEDE = 0.14;

function hash(x: number, y: number, k: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

interface Lobe {
  c: [number, number, number];
  r: number;
  /** Vertical squash of the lobe (1 round). */
  sy?: number;
  /** Agent green3: how much of the clump's normal is its own roundness, the rest the crown's (default BOUGH_ROUND). */
  own?: number;
  /** Agent green3: stretched out along its own direction from the trunk (a pine's clump at a limb's end; 1 none). */
  reach?: number;
}

/**
 * Gull Britannia (farwood): a broadleaf's clump is a bough's worth of leaves, round in its own right as well as part of the
 * crown (0.3 before: a crown took the sun as one ball), and dark where it goes in against the next one. Both are in the
 * shapes, so they cost a frame nothing.
 */
const BOUGH_ROUND = 0.55;
/** How far a place is from the middle of the nearest other clump, in that clump's radii (below 1: inside it). */
function nextBough(v: THREE.Vector3, l: Lobe, others: readonly Lobe[]): number {
  let least = Infinity;
  for (const o of others) if (o !== l) least = Math.min(least, Math.hypot(v.x - o.c[0], (v.y - o.c[1]) / (o.sy ?? 0.88), v.z - o.c[2]) / o.r);
  return least;
}
function betweenBoughs(v: THREE.Vector3, l: Lobe, others: readonly Lobe[]): number {
  const t = Math.min(1, Math.max(0, (nextBough(v, l, others) - 0.95) / 0.75));
  return 0.5 + 0.84 * t * t * (3 - 2 * t);
}

class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  part: number[] = [];
  /** Gull Britannia (agent trees): leaf sprays (close form only): corner (u, v), half size, seed; zero elsewhere. */
  card: number[] = [];
  /**
   * Agent green3: which clump of a pine's crown a vertex belongs to, for the shader's reshaping per tree: the clump's
   * centre (x, y, z) and its tier plus how far along its limb the vertex is (w = tier + 0.99 × along; tier 0 is the
   * trunk). Zero on the broadleaf.
   */
  pad: number[] = [];
  curPad: [number, number, number, number] = [0, 0, 0, 0];

  /**
   * Leaf sprays over a clump (the close form): small camera-facing cards on its surface, each cut into a ragged spray
   * of leaves in the fragment shader. All four corners of a card sit at its centre (so the morph and sway move it as
   * the clump), and the vertex shader spreads them in view space; lit as the clump's surface there.
   */
  sprays(l: Lobe, li: number, crownCentre: THREE.Vector3, count: number, size: number, others: readonly Lobe[] = []): void {
    const own = new THREE.Vector3(...l.c);
    const tone = 0.82 + 0.36 * hash(li, 3, 9);
    for (let k = 0; k < count; k++) {
      // Spread over the sphere (a Fibonacci spiral), turned a little per clump.
      const y = 1 - (2 * (k + 0.5)) / count;
      const rr = Math.sqrt(1 - y * y);
      const a = k * 2.39996 + li * 1.7;
      const dir = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
      const v = own.clone().add(dir.clone().multiplyScalar(l.r * (0.68 + 0.26 * hash(k, li, 4))));
      v.y = own.y + (v.y - own.y) * (l.sy ?? 0.88);
      // None buried in the middle of the crown, where the clumps hide them.
      const fromCrown = v.clone().sub(crownCentre);
      if (fromCrown.length() < 0.16) continue;
      // (farwood) Nor in the next clump, which stands before them.
      const skin = own.clone().add(dir.clone().multiplyScalar(l.r).multiply(new THREE.Vector3(1, l.sy ?? 0.88, 1)));
      if (l.own === undefined && nextBough(skin, l, others) < 0.4) continue;
      const open = l.own === undefined ? Math.max(0.8, betweenBoughs(skin, l, others)) : 1;
      const crownDir = fromCrown.clone().normalize();
      const n = dir.clone().multiplyScalar(0.35).add(crownDir.clone().multiplyScalar(0.65)).normalize();
      const up = 0.5 + 0.5 * n.y;
      const outer = Math.min(1, fromCrown.length() / 0.45);
      const shade = (0.32 + 0.44 * up + 0.2 * outer) * tone * open;
      const warm = up - 0.5;
      const c: [number, number, number] = [shade * (1 + 0.08 * warm), shade, shade * (1 - 0.16 * warm)];
      const half = size * l.r * (0.85 + 0.3 * hash(k, li, 6));
      const seed = hash(k, li, 8) * 50;
      for (const [cu, cv] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) {
        this.card.push(cu, cv, half, seed);
        this.push(v, n, c, 1);
      }
    }
  }

  /** A clump of leaves: an icosahedron, roughened, its normals part its own and part the crown's (soft clumps). */
  lobe(l: Lobe, li: number, crownCentre: THREE.Vector3, far = false, others: readonly Lobe[] = [], inside = 0.95): void {
    // Far clumps are octahedra (8 faces): a few pixels across by then, and there are many of them.
    const ico = (far ? new THREE.OctahedronGeometry(l.r * 1.12, 0) : new THREE.IcosahedronGeometry(l.r, 0)).toNonIndexed();
    const p = ico.getAttribute('position');
    const own = new THREE.Vector3(...l.c);
    // Lower and inner clumps are darker (leaves shade each other); clumps vary a little in tone.
    const tone = 0.82 + 0.36 * hash(li, 3, 9);
    // Gull Britannia (canopy): a face whose three corners all lie well inside other clumps is never seen: it is left out.
    const buried = (v: THREE.Vector3) => others.some((o) => o !== l && Math.hypot(v.x - o.c[0], (v.y - o.c[1]) / (o.sy ?? 0.88), v.z - o.c[2]) < o.r * inside);
    const face: (() => void)[] = [];
    let hidden = 0;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const local = v.clone().normalize();
      const bump = 1 + 0.42 * (hash(Math.round(v.x * 60) + li * 7, Math.round(v.y * 60), Math.round(v.z * 60)) - 0.5);
      v.multiplyScalar(bump);
      v.y *= l.sy ?? 0.88;
      if (l.reach && l.reach !== 1) {
        const dl = Math.hypot(l.c[0], l.c[2]);
        if (dl > 1e-3) {
          const dx = l.c[0] / dl;
          const dz = l.c[2] / dl;
          const al = (v.x * dx + v.z * dz) * (l.reach - 1);
          v.x += dx * al;
          v.z += dz * al;
        }
      }
      // Agent green3: a pine's clump is flat underneath (the shade under a plate of needles), domed above.
      if (l.own && l.own > 0.5 && v.y < 0) v.y *= 0.6;
      v.add(own);
      const crownDir = v.clone().sub(crownCentre).normalize();
      const own_ = l.own ?? BOUGH_ROUND;
      const n = local.multiplyScalar(own_).add(crownDir.multiplyScalar(1 - own_)).normalize();
      const up = 0.5 + 0.5 * n.y;
      const outer = Math.min(1, v.clone().sub(crownCentre).length() / 0.45);
      let shade = (0.32 + 0.44 * up + 0.2 * outer) * tone;
      if (l.own === undefined) shade *= betweenBoughs(v, l, others);
      // Sunlit tops a little yellower, the shaded underside a little bluer (leaves lit through and in shade).
      const warm = up - 0.5;
      if (buried(v)) hidden++;
      face.push(() => this.push(v, n, [shade * (1 + 0.08 * warm), shade, shade * (1 - 0.16 * warm)], 1));
      if (i % 3 !== 2) continue;
      if (hidden < 3) for (const put of face) put();
      face.length = hidden = 0;
    }
  }

  /** A tapered limb or trunk from a to b, `sides` around, open ends. */
  limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, sides: number, barkHex = BARK, pad?: { c: THREE.Vector3; tier: number }): void {
    const axis = b.clone().sub(a).normalize();
    const side = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = side.clone().cross(axis).normalize();
    const w = axis.clone().cross(u).normalize();
    const bark = new THREE.Color().setHex(barkHex, THREE.SRGBColorSpace);
    // A pine's limb follows its clump in the shader: its far end all the way, its root not at all.
    const along = (q: THREE.Vector3) => (pad ? Math.min(1, Math.max(0, q.clone().sub(a).dot(axis) / Math.max(1e-6, b.distanceTo(a)))) : 0);
    const setPad = (q: THREE.Vector3) => {
      this.curPad = pad ? [pad.c.x, pad.c.y, pad.c.z, pad.tier + 0.99 * along(q)] : [0, 0, 0, 0];
    };
    const ring = (c: THREE.Vector3, r: number, k: number) => {
      const t = (k / sides) * Math.PI * 2;
      const d = u.clone().multiplyScalar(Math.cos(t)).add(w.clone().multiplyScalar(Math.sin(t)));
      return { p: c.clone().add(d.clone().multiplyScalar(r)), n: d };
    };
    for (let k = 0; k < sides; k++) {
      const a0 = ring(a, ra, k);
      const a1 = ring(a, ra, k + 1);
      const b0 = ring(b, rb, k);
      const b1 = ring(b, rb, k + 1);
      for (const q of [a0, b0, a1, a1, b0, b1]) {
        const s = 0.8 + 0.25 * (0.5 + 0.5 * q.n.x);
        setPad(q.p);
        this.push(q.p, q.n, [bark.r * s, bark.g * s, bark.b * s], 0);
      }
    }
    this.curPad = [0, 0, 0, 0];
  }

  /** Agent green3: a pine shaped here, once, instead of in the shader (pineMorph). */
  xf?: (p: THREE.Vector3, pad: readonly [number, number, number, number], part: number) => THREE.Vector3;

  push(p: THREE.Vector3, n: THREE.Vector3, c: [number, number, number], part: number): void {
    if (this.xf) p = this.xf(p, this.curPad, part);
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.col.push(c[0], c[1], c[2]);
    this.part.push(part);
    if (this.card.length < this.part.length * 4) this.card.push(0, 0, 0, 0);
    this.pad.push(...this.curPad);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 1));
    if (this.card.some((x) => x !== 0)) g.setAttribute('aCard', new THREE.Float32BufferAttribute(this.card, 4));
    if (this.pad.some((x) => x !== 0)) g.setAttribute('aPad', new THREE.Float32BufferAttribute(this.pad, 4));
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * A unit broadleaf: a trunk that forks into main limbs, and a crown of clustered clumps (a ring of five low
 * clumps and three above) rather than one ball. Far: three coarser clumps over the same outline.
 */
export function broadleafShape(near: boolean, close = false): THREE.BufferGeometry {
  const b = new Builder();
  const centre = new THREE.Vector3(0, 0.62, 0);
  if (near) {
    const fork = new THREE.Vector3(0, 0.36, 0);
    if (close) {
      // Gull Britannia (agent trees): close to, a rounder trunk (seven sides, smooth normals) that flares into its
      // roots at the ground, and four-sided limbs (a five-sided prism showed at 5 m). The near form keeps the old,
      // cheaper ones: there are thousands of them, and from 50 m the difference is under a pixel.
      const foot = new THREE.Vector3(0, 0.08, 0);
      b.limb(new THREE.Vector3(0, -0.05, 0), foot, 0.085, 0.046, 7);
      b.limb(foot, fork, 0.046, 0.034, 7);
    } else b.limb(new THREE.Vector3(0, -0.05, 0), fork, 0.045, 0.034, 5);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      b.limb(fork, new THREE.Vector3(Math.sin(a) * 0.2, 0.6, Math.cos(a) * 0.2), 0.03, 0.012, close ? 4 : 3);
    }
    const lobes: Lobe[] = [];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3 * hash(k, 1, 2);
      lobes.push({ c: [Math.sin(a) * 0.25, 0.47 + 0.06 * hash(k, 2, 3), Math.cos(a) * 0.25], r: 0.22 + 0.04 * hash(k, 4, 5), sy: 0.82 });
    }
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 1.0;
      lobes.push({ c: [Math.sin(a) * 0.13, 0.72, Math.cos(a) * 0.13], r: 0.24, sy: 0.9 });
    }
    if (close) {
      // Gull Britannia (agent closeup): boughs that branch. Under the crown, from below, the three limbs ran up into
      // the clumps as bare poles. Each low clump now has a bough off the nearest limb, and each bough two twigs
      // reaching into the leaves, so a gull on the grass sees a branching tree. Close form only (a few trees at once).
      for (let k = 0; k < 5; k++) {
        const l = lobes[k]!;
        const la = Math.atan2(l.c[0], l.c[2]);
        let best = 0;
        let bestD = Infinity;
        for (let j = 0; j < 3; j++) {
          const a = (j / 3) * Math.PI * 2 + 0.4;
          const d = Math.abs(Math.atan2(Math.sin(la - a), Math.cos(la - a)));
          if (d < bestD) {
            bestD = d;
            best = j;
          }
        }
        const a = (best / 3) * Math.PI * 2 + 0.4;
        const t = 0.35 + 0.2 * hash(k, 7, 1);
        const from = fork.clone().lerp(new THREE.Vector3(Math.sin(a) * 0.2, 0.6, Math.cos(a) * 0.2), t);
        const to = new THREE.Vector3(l.c[0] * 0.95, l.c[1] - 0.02, l.c[2] * 0.95);
        b.limb(from, to, 0.017, 0.008, 4);
        for (const s of [-1, 1]) {
          const tw = to.clone().add(new THREE.Vector3(Math.cos(la) * s * 0.11, 0.06 + 0.04 * hash(k, s, 3), -Math.sin(la) * s * 0.11));
          b.limb(to, tw, 0.007, 0.003, 3);
        }
      }
    }
    lobes.forEach((l, i) => {
      // Gull Britannia (canopy): the close form's clumps draw in under their sprigs (RECEDE), so each has its own middle, and
      // fewer of its faces are out of sight.
      if (close) b.curPad = [l.c[0], l.c[1], l.c[2], 0];
      b.lobe(l, i, centre, false, lobes, close ? 0.95 - RECEDE : 0.95);
    });
    b.curPad = [0, 0, 0, 0];
    // Gull Britannia (agent trees): the close form is the near form with leaf sprays over its clumps.
    if (close) lobes.forEach((l, i) => b.sprays(l, i, centre, 14, 0.5, lobes));
  } else {
    // The same outline in three clumps (the trunk is under a pixel by then).
    const lobes: Lobe[] = [
      { c: [0.15, 0.55, 0.09], r: 0.3, sy: 0.82 },
      { c: [-0.15, 0.56, 0.1], r: 0.3, sy: 0.82 },
      { c: [0.0, 0.66, -0.15], r: 0.31, sy: 0.85 },
    ];
    lobes.forEach((l, i) => b.lobe(l, i, centre, true, lobes, 0));
    b.limb(new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0, 0.36, 0), 0.05, 0.035, 3);
  }
  return b.geometry();
}

/** Agent green3: a pine's bark, grey and furrowed below, red-brown in the upper third; its limbs; its dead stubs. */
const PINE_BARK_LOW = 0x4a443f;
const PINE_BARK_HIGH = 0x6e4229;
const PINE_LIMB = 0x5c3b27;
const PINE_STUB = 0x57514b;

/**
 * Agent green3: a pine's crown in tiers of flattened clumps, each on its own limb (the unit tree: the crown's tiers
 * between 0.6 and 0.9 of the height, the shader moves them per tree; see MORPH). [height, distance out, clump radius,
 * clumps]: wider and fuller below, a narrow head on top.
 */
const PINE_TIERS: readonly (readonly [number, number, number, number])[] = [
  [0.6, 0.21, 0.145, 3],
  [0.69, 0.19, 0.15, 3],
  [0.78, 0.15, 0.145, 2],
  [0.86, 0.09, 0.135, 2],
];
/** The top of the trunk, and the crown's own head over it (tier 4). */
const PINE_TOP = 0.9;

/**
 * A unit conifer (agent green3): a Scots or Monterey pine. A straight trunk, grey below and red-brown in its upper
 * third, with a few dead stubs of lower limbs; a deep crown of flattened clumps in four tiers, each clump on a limb of
 * its own, so that the sky shows between the tiers. The shader moves the tiers per tree (where the first live limb is,
 * a missing tier, a heavy side, a lean), so no two pines are alike. The yew and cypress kind squeezes the same clumps
 * into a dark column (in the shader). Far: one clump fewer in each tier, on the same tiers, so nothing pops.
 */
export function coniferShape(near: boolean, close = false, shape?: readonly [number, number, number, number]): THREE.BufferGeometry {
  const b = new Builder();
  if (shape) b.xf = pineMorph(shape);
  const centre = new THREE.Vector3(0, 0.76, 0);
  const base = new THREE.Vector3(0, -0.05, 0);
  const mid = new THREE.Vector3(0, 0.6, 0);
  const top = new THREE.Vector3(0, PINE_TOP, 0);
  const sides = close ? 6 : near ? 5 : 3;
  if (close) {
    const foot = new THREE.Vector3(0, 0.07, 0);
    b.limb(base, foot, 0.062, 0.034, sides, PINE_BARK_LOW);
    b.limb(foot, mid, 0.034, 0.024, sides, PINE_BARK_LOW);
  } else b.limb(base, mid, 0.036, 0.024, sides, PINE_BARK_LOW);
  b.limb(mid, top, 0.024, 0.01, near ? sides : 3, PINE_BARK_HIGH);
  if (near) {
    // Dead stubs of the lower limbs, short and drooping, on the shaded trunk.
    for (let k = 0; k < 3; k++) {
      const y = 0.27 + 0.09 * k + 0.02 * hash(k, 5, 1);
      const a = k * 2.4 + 0.9;
      const len = 0.045 + 0.03 * hash(k, 5, 2);
      const from = new THREE.Vector3(0, y, 0);
      b.limb(from, new THREE.Vector3(Math.sin(a) * len, y - 0.015, Math.cos(a) * len), 0.007, 0.003, 3, PINE_STUB);
    }
  }
  const lobes: Lobe[] = [];
  const pads: { c: THREE.Vector3; tier: number }[] = [];
  PINE_TIERS.forEach(([y, out, r, count], t) => {
    const n = near ? count : Math.max(1, count - 1);
    for (let k = 0; k < n; k++) {
      // The tiers turn by the golden angle, so a tier's clumps stand between the ones below.
      const a = t * 2.39996 + (k / n) * Math.PI * 2 + 0.35 * (hash(t, k, 3) - 0.5);
      const d = out * (0.85 + 0.3 * hash(t, k, 4)) * (near ? 1 : 0.8);
      const rr = r * (0.9 + 0.2 * hash(t, k, 5)) * (near ? 1 : 1.25);
      const c = new THREE.Vector3(Math.sin(a) * d, y + 0.02 * (hash(t, k, 6) - 0.5), Math.cos(a) * d);
      lobes.push({ c: [c.x, c.y, c.z], r: rr, sy: 0.34 + 0.06 * hash(t, k, 7), own: 0.6, reach: 1.45 });
      pads.push({ c, tier: t + 1 });
    }
  });
  // The head: one rounded clump on the trunk's top, in the top tier.
  const head = new THREE.Vector3(0.02, PINE_TOP - 0.01, -0.01);
  lobes.push({ c: [head.x, head.y, head.z], r: near ? 0.105 : 0.125, sy: 0.55, own: 0.6 });
  pads.push({ c: head, tier: 4 });
  if (near) {
    // Each clump on its own limb, from the trunk a little below it, rising out to the clump's underside.
    pads.forEach((p, i) => {
      if (i === pads.length - 1) return;
      const from = new THREE.Vector3(0, p.c.y - 0.045, 0);
      const to = new THREE.Vector3(p.c.x * 0.85, p.c.y - 0.02, p.c.z * 0.85);
      b.limb(from, to, 0.011, 0.005, 3, PINE_LIMB, p);
    });
  }
  lobes.forEach((l, i) => {
    b.curPad = [pads[i]!.c.x, pads[i]!.c.y, pads[i]!.c.z, pads[i]!.tier + 0.99];
    b.lobe(l, i, centre, !near);
  });
  if (near && close) {
    lobes.forEach((l, i) => {
      b.curPad = [pads[i]!.c.x, pads[i]!.c.y, pads[i]!.c.z, pads[i]!.tier + 0.99];
      b.sprays(l, i, centre, 9, 0.62);
    });
  }
  b.curPad = [0, 0, 0, 0];
  return b.geometry();
}

/**
 * Agent green3: the pine's reshaping per tree (MORPH's pine, done once on the CPU): for a pine drawn by itself, whose
 * drawn shape the collision bake must see as it is (the bake draws the scenery without the trees' shader). `shape` is
 * crownShape's four numbers. The clumps' own small turns and sizes come from a hash of the clump here, as in the shader.
 */
export function pineMorph(shape: readonly [number, number, number, number]): (p: THREE.Vector3, pad: readonly [number, number, number, number], part: number) => THREE.Vector3 {
  const [base, lean, heavy, missing] = shape;
  const span = PINE_TOP - PINE_TIERS[0]![0];
  return (p0, pad, part) => {
    const p = p0.clone();
    const tier = Math.floor(pad[3] + 0.001);
    if (tier > 0) {
      const along = Math.min(1, ((pad[3] + 0.001) % 1) / 0.99);
      const c = new THREE.Vector3(pad[0], pad[1], pad[2]);
      const cn = c.clone();
      const pj = hash(c.x * 10 + base * 7, c.y * 10, c.z * 10 + heavy * 5);
      const pk = hash(pj * 31, base, heavy * 3 + 1);
      cn.y = PINE_TOP - ((PINE_TOP - c.y) * (PINE_TOP - base)) / span;
      let sc = 0.85 + 0.3 * pk;
      if (Math.abs(tier - missing) < 0.5) {
        cn.y += 0.06 + 0.03 * pj;
        sc *= 0.75;
      }
      const ta = (pj - 0.5) * 0.9;
      const k = 0.85 + 0.3 * pk;
      const x = (Math.cos(ta) * cn.x + Math.sin(ta) * cn.z) * k;
      const z = (-Math.sin(ta) * cn.x + Math.cos(ta) * cn.z) * k;
      cn.x = x;
      cn.z = z;
      const len = Math.hypot(c.x, c.z);
      const hs = len > 0.02 ? c.z / len : 0;
      cn.x *= 1 + heavy * hs;
      cn.z *= 1 + heavy * hs;
      sc *= 1 + 0.4 * heavy * hs;
      if (part > 0.5) p.copy(cn).add(p0.clone().sub(c).multiplyScalar(sc));
      else p.add(cn.clone().sub(c).multiplyScalar(along));
    }
    p.x += lean * Math.max(p.y, 0);
    return p;
  };
}

/**
 * The vertex shader's reshaping by kind, in the unit tree's frame (before the instance matrix). Shared by the
 * colour material and the shadow (depth) material, so shadows match the shapes.
 */
const MORPH = /* glsl */ `
  {
    float k = aKind;
    vec3 p = transformed;
    // No two crowns quite alike: each a little wider one way than the other (the drawn crown only).
    float ph = dot(instanceMatrix[3].xz, vec2(0.071, 0.113));
    if (aPart > 0.5 && abs(k - 5.0) > 0.5) p.xz *= 0.9 + 0.2 * vec2(fract(ph * 13.13), fract(ph * 7.77));
    if (k < 0.5) {
      // Oak: broad and domed, the crown a little lower and wider, and (farwood) as deep below as it is wide: it was a flat cap.
      if (aPart > 0.5) { p.xz *= 1.06; p.y = 0.6 + (p.y - 0.6) * (p.y > 0.6 ? 0.86 : 1.16); }
    } else if (k < 1.5) {
      // Elm: tall and narrow, billowing, its crown reaching lower down the trunk.
      if (aPart > 0.5) { p.xz *= 0.8 + 0.08 * sin(p.y * 17.0); p.y = 0.97 - (0.97 - p.y) * 1.18; }
      else p.xz *= 0.8;
    } else if (k < 2.5) {
      // Sycamore, ash: rounded.
      if (aPart > 0.5) p.xz *= 0.97;
    } else if (k < 3.5) {
      // Garden tree: a rounder head on a short stem.
      if (aPart > 0.5) { p.y = 0.62 + (p.y - 0.62) * 1.05; }
    } else if (k < 4.5) {
      // Shrub: leaves to the ground, no stem.
      if (aPart > 0.5) { p.y = max(0.02, 0.03 + (p.y - 0.3) * 1.45); p.xz *= 1.05; }
      else p *= vec3(0.2, 0.15, 0.2);
    } else if (k < 5.5) {
      // Pine (agent green3): the tiers moved per tree (aShape, from crownShape in ./treeKinds.ts). Each clump (aPad: its
      // centre, its tier) is moved as a whole and its limb follows it: the crown begins at the tree's first live limb,
      // one tier may be missing (its clumps closed up under the tier above, leaving sky between), one side is heavier,
      // each clump a little round and out of its place; then the whole tree leans.
      float tier = floor(aPad.w + 0.001);
      // A pine shaped once on the CPU (pineMorph: aShape.w below 0) is drawn as it is.
      if (tier > 0.5 && aShape.w > -0.5) {
        float along = min(1.0, fract(aPad.w + 0.001) / 0.99);
        vec3 c = aPad.xyz;
        vec3 cn = c;
        float pj = fract(dot(c, vec3(37.1, 19.7, 53.3)) + aShape.x * 91.7 + aShape.z * 13.1);
        float pk = fract(pj * 7.31 + aShape.y * 211.0);
        // The crown from the first live limb (aShape.x) up to the head, which stays.
        cn.y = ${PINE_TOP.toFixed(2)} - (${PINE_TOP.toFixed(2)} - c.y) * (${PINE_TOP.toFixed(2)} - aShape.x) / ${(PINE_TOP - PINE_TIERS[0]![0]).toFixed(2)};
        float sc = 0.85 + 0.3 * pk;
        // A missing tier: its clumps close up under the one above, smaller.
        if (abs(tier - aShape.w) < 0.5) { cn.y += 0.06 + 0.03 * pj; sc *= 0.75; }
        // Each clump turned a little round the trunk and set a little in or out.
        float ta = (pj - 0.5) * 0.9;
        cn.xz = mat2(cos(ta), -sin(ta), sin(ta), cos(ta)) * cn.xz * (0.85 + 0.3 * pk);
        // The heavy side (the tree's own +z): further out and fuller there, tucked in on the other.
        float hs = c.z / max(0.02, length(c.xz)) * step(0.02, length(c.xz));
        cn.xz *= 1.0 + aShape.z * hs;
        sc *= 1.0 + 0.4 * aShape.z * hs;
        if (aPart > 0.5) p = cn + (p - c) * sc;
        else p += (cn - c) * along;
      }
      if (aShape.w > -0.5) p.x += aShape.y * max(p.y, 0.0);
    } else {
      // Yew, cypress: the broadleaf's clumps (agent green3: drawn with the broadleaf, so the pines' mesh holds pines
      // only) stretched into a dense, tapering column from the ground.
      if (aPart > 0.5) {
        p.y = 0.02 + (p.y - 0.22) * 1.25;
        p.y = clamp(p.y, 0.02, 0.97);
        p.xz *= 0.62 * (1.15 - 0.6 * p.y);
      } else p *= vec3(0.6, 0.3, 0.6);
    }
    // Agent green3: a broadleaf's own head (aShape, crownShape in ./treeKinds.ts): one side heavier, a little lean, so
    // that a wood's crowns do not repeat and its edge against the sky is ragged.
    if (k < 3.5) {
      if (aPart > 0.5) {
        float side = p.z / max(0.05, length(p.xz));
        p.xz *= 1.0 + 0.4 * (aShape.z - 0.25) * side;
      }
      p.x += aShape.y * 0.7 * max(p.y - 0.1, 0.0);
      // Gull Britannia (farwood): the head domed and its boughs of different heights (a wood's skyline was a row of flat
      // caps), only ever lower than it was.
      if (aPart > 0.5) p.y -= max(p.y - 0.5, 0.0) * (1.5 * dot(p.xz, p.xz) + 0.13 + 0.13 * sin(p.x * 8.0 + ph * 5.0) * sin(p.z * 8.0 + ph * 3.7));
    }
    transformed = p;
    treeRest = p;
    // Sway: the crown's top moves most; each tree in its own time.
    float lift = aPart * max(p.y - 0.25, 0.0);
    float sw = uSway * lift * lift * step(-0.5, aShape.w);
    transformed.x += sw * (sin(uTime * 1.31 + ph) * 0.028 + sin(uTime * 2.9 + ph * 2.0) * 0.009);
    transformed.z += sw * sin(uTime * 1.07 + ph * 1.7) * 0.022;
  }
`;

/**
 * Gull Britannia (canopy): how far the close form's sprigs have grown (0 at its sphere's edge, 1 well inside), and the
 * clumps drawn in under them by as much: at the edge the two forms are the same shape. Which sprig a tree carries is its
 * kind's, and among a wood's sycamores the stand's: sycamore, ash or beech by the 40 m of wood it is in.
 */
const GROW = /* glsl */ `
  #ifdef TREE_CLOSE
  #ifdef TREE_SPRIGS
  // (farwood) Grown sooner where the sprigs are photographed: no smooth crown stands inside the sphere's edge.
  treeGrow = 1.0 - smoothstep(${(CLOSE_FULL_M - 4).toFixed(1)}, ${(CLOSE_M - 2).toFixed(1)}, length((modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz));
  #else
  treeGrow = 1.0 - smoothstep(32.0, ${(CLOSE_M - 5).toFixed(1)}, length((modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz));
  #endif
  if (aPart > 0.5 && aCard.z <= 0.0) transformed = mix(transformed, aPad.xyz, ${RECEDE.toFixed(2)} * treeGrow);
  float stand = fract(dot(floor(instanceMatrix[3].xz / 40.0), vec2(0.3719, 0.7243)));
  float own = fract(dot(instanceMatrix[3].xz, vec2(0.137, 0.291)));
  vSprig = vec4(aKind < 0.5 ? ${leafIndex('oak')}.0 : aKind < 1.5 ? ${leafIndex('elm')}.0
    : aKind < 2.5 ? (stand < 0.4 ? ${leafIndex('sycamore')}.0 : stand < 0.72 ? ${leafIndex('ash')}.0 : ${leafIndex('beech')}.0)
    : aKind < 3.5 ? (own < 0.5 ? ${leafIndex('beech')}.0 : ${leafIndex('sycamore')}.0)
    : aKind < 4.5 ? (own < 0.4 ? ${leafIndex('hawthorn')}.0 : own < 0.7 ? ${leafIndex('elm')}.0 : ${leafIndex('blackthorn')}.0)
    : aKind < 5.5 ? ${leafIndex('pine')}.0 : own < 0.5 ? ${leafIndex('yew')}.0 : ${leafIndex('cypress')}.0, own, 0.0, 0.0);
  #endif
`;

/**
 * Gull Britannia (farwood): from across the river a wood shows no trunks: its crowns come down behind one another, with the
 * holly and hazel under them. So a wood's far trees carry their leaves lower the further off they are (never near to, where
 * the gull walks under them, nor in their shadows).
 */
const SKIRT = /* glsl */ `
  #ifndef TREE_CLOSE
  if (aPart > 0.5 && aKind < 3.5) {
    float skirt = min(1.0, fract(aShape.w + 0.001) * ${(2 / WOOD_PACK).toFixed(2)}) * smoothstep(70.0, 230.0, length((modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz));
    transformed.y -= skirt * 0.42 * max(0.8 - treeRest.y, 0.0);
  }
  #endif
`;

/**
 * Gull Britannia (canopy): the light in a wood, worked at the corners (it costs a pixel nothing). Under its neighbours'
 * crowns a tree is lit from its head alone: the lower leaves and the trunks stand in the wood's own shade.
 */
const WOOD_LIGHT = /* glsl */ `
  {
    float woodK = aShape.w < 0.0 ? 0.0 : fract(aShape.w + 0.001) * ${(1 / WOOD_PACK).toFixed(2)};
    vColor.xyz *= mix(1.0, mix(0.5, 0.46 + 0.6 * smoothstep(0.36, 0.86, treeRest.y), aPart), min(1.0, woodK * 1.1));
  }
`;

function vertexHead(src: string): string {
  return src.replace('#include <common>', '#include <common>\nattribute float aKind;\nattribute float aPart;\nattribute vec4 aShape;\nattribute vec4 aPad;\nuniform float uTime;\nuniform float uSway;\nvec3 treeRest;');
}

export interface TreeUniforms {
  uTime: { value: number };
  uSway: { value: number };
  /**
   * Gull Britannia (agent trees): the close form's sphere, (x, y, z, radius²) in the woodland's frame; radius² 0 when
   * there is none. Trees whose foot is inside it are drawn by the close form, the rest by the near and far forms.
   */
  uClose: { value: THREE.Vector4 };
}


/**
 * Noise for the leaves and bark, without `sin` (a hash of large numbers through `sin` differs from one graphics card
 * to another): value noise over a multiply-and-fract hash.
 */
export const LEAF_NOISE = /* glsl */ `
  float lHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float lNoise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(lHash(i), lHash(i + vec3(1, 0, 0)), f.x), mix(lHash(i + vec3(0, 1, 0)), lHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(lHash(i + vec3(0, 0, 1)), lHash(i + vec3(1, 0, 1)), f.x), mix(lHash(i + vec3(0, 1, 1)), lHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
`;

/**
 * Leaves and bark: vertex colours, clumps of light and shade (noise in the tree's own frame), and the morph.
 *
 * Gull Britannia (agent trees): close to (under about 100 m) the crown is broken up in the fragment shader so it reads
 * as foliage, not facets: leaf-sized light and shade and a bumped normal in metres (`vLeafW`, the tree's rested
 * place in the world, so the pattern sways with the leaves), the rim of the crown eaten into ragged leaf sprays where
 * the surface turns away from the eye (so the outline against sky or water is leaves, not straight edges), and the
 * sun through the edge of the crown when it is behind the tree. Bark gets furrows running up the trunk. All of it
 * fades out with distance, where the far shapes and the drape take over.
 */
export function treeMaterial(u: TreeUniforms, close = false, low = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 });
  // The close form (leaf sprays) is its own program; the near and far forms step aside for it.
  if (close) m.defines = low ? { TREE_CLOSE: '' } : { TREE_CLOSE: '', TREE_SPRIGS: '' };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = u.uTime;
    shader.uniforms.uSway = u.uSway;
    shader.uniforms.uClose = u.uClose;
    if (close && !low) Object.assign(shader.uniforms, LEAF_UNIFORMS);
    shader.vertexShader = vertexHead(shader.vertexShader)
      .replace('#include <common>', '#include <common>\nvarying vec3 vLeafW;\nvarying float vPart;\nuniform vec4 uClose;\nvarying vec4 vCard;\n#ifdef TREE_CLOSE\nattribute vec4 aCard;\nvarying vec4 vSprig;\nvarying vec2 vTrunk;\nfloat treeGrow;\n#endif')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        #ifdef TREE_CLOSE
        // Leaf sprays: the card's corners spread in view space, growing in from nothing as the tree comes near.
        vCard = aCard;
        vec3 dc = instanceMatrix[3].xyz - uClose.xyz;
        if (dot(dc, dc) >= uClose.w) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        // (farwood) A card on the far side of its crown is behind the clumps: not drawn at all.
        else if (aCard.z > 0.0 && dot(normalize(transformedNormal), normalize(mvPosition.xyz)) > 0.75) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        else if (aCard.z > 0.0) {
          // Gull Britannia (canopy): by the tree's foot, as its sphere is, so a crown seen from above does not change at the
          // sphere's edge; and the card turned so that its sprigs reach out of the crown, half its size in metres kept.
          vCard.z = aCard.z * length(instanceMatrix[0].xyz);
          vec2 out2 = normalize(transformedNormal).xy + vec2(0.0, 0.3);
          out2 /= max(length(out2), 0.05);
          mvPosition.xy += (aCard.x * vec2(out2.y, -out2.x) + aCard.y * out2) * vCard.z * treeGrow;
          gl_Position = projectionMatrix * mvPosition;
          // The card's centre is inside its clump, in the crown's own shadow: read the shadow at the clump's surface.
          transformed += objectNormal * 0.24;
        }
        #else
        // The trees inside the close form's sphere are drawn by it: these step aside (degenerate, outside the clip).
        vCard = vec4(0.0);
        if (uClose.w > 0.0) {
          vec3 dc = instanceMatrix[3].xyz - uClose.xyz;
          if (dot(dc, dc) < uClose.w) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        }
        #endif`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvPart = aPart;\n${GROW}\n${MORPH}\n${SKIRT}\nvLeafW = (instanceMatrix * vec4(treeRest, 1.0)).xyz;
      ${WOOD_LIGHT}
      #ifdef TREE_CLOSE
      // Ivy on one tree in three of the woods and hedges, from the ground up the trunk to where it ends that year.
      vTrunk = treeRest.xz * length(instanceMatrix[0].xyz);
      vSprig.z = aPart < 0.5 && aKind < 3.5 && own < 0.34 ? (0.14 + 0.8 * own - treeRest.y) * 9.0 : -9.0;
      vSprig.w = treeGrow;
      #endif`,
      )
      // Bark keeps its own colour; leaves take the kind's tint.
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.xyz = mix(color.xyz, vColor.xyz, aPart);');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vLeafW;
        varying float vPart;
        varying vec4 vCard;
        #ifdef TREE_CLOSE
        varying vec4 vSprig;
        varying vec2 vTrunk;
        #endif
        #ifdef TREE_SPRIGS
        ${LEAF_CARD_GLSL}
        #endif
        vec3 leafTilt = vec3(0.0);
        ${LEAF_NOISE}
        ${BUMP_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float leafDist = length(vViewPosition);
        // Close: leaf sprays about 30 cm across, and finer; and bark furrowed up the trunk.
        float leafNear = 1.0 - smoothstep(40.0, 210.0, leafDist);
        vec3 leafP = vLeafW * 3.3;
        bool sprigs = false;
        // Gull Britannia (proof): each noise is eight hashes, and only what shows it pays for it: a card has its own
        // leaves, a leaf no bark and a bole no leaves. The picture is the same.
        float leafFine = 0.5;
        #ifdef TREE_SPRIGS
        sprigs = uLeavesOn > 0.5;
        // (farwood) Two rows of sprigs from 38 m, and on the clumps under them: what is between is dark there either way.
        if (leafDist > 38.0 || vCard.z <= 0.0) leafRows = 2;
        #endif
        if (leafNear > 0.0 && vPart > 0.0 && vCard.z <= 0.0) leafFine = leafDist < 60.0 ? mix(lNoise(leafP), lNoise(leafP * 2.9 + 7.1), 0.38 - 0.38 * smoothstep(35.0, 60.0, leafDist)) : lNoise(leafP); // (farwood) one of the two further off, and further out
        #ifdef TREE_SPRIGS
        if (sprigs && vCard.z > 0.0) {
          vec2 cp = vCard.xy * vCard.z;
          vec3 tone;
          vec2 tilt;
          if (!leafSpray(cp, vCard.z, vSprig.x, vCard.w, dFdx(cp), dFdy(cp), ${SPRIG_M.toFixed(2)}, tone, tilt)) discard;
          diffuseColor.rgb *= tone * 1.35;
          leafTilt = vec3(tilt, 0.0);
          leafFine = 0.7;
        }
        // Under the cards the clump itself is leaves in its own shade, and dark between them.
        if (sprigs && vCard.z <= 0.0 && vPart > 0.5 && vSprig.w > 0.0) {
          vec3 tone;
          bool on = leafSkin(vLeafW, vSprig.x, vSprig.y * 40.0, ${SPRIG_M.toFixed(2)}, tone);
          diffuseColor.rgb *= mix(vec3(1.0), on ? tone : vec3(0.27, 0.34, 0.22), vSprig.w);
        }
        #endif
        #ifdef TREE_CLOSE
        if (!sprigs) diffuseColor.rgb *= 1.0 + vSprig.w * vPart * (vCard.z > 0.0 ? 0.3 : -0.2);
        #endif
        if (vCard.z > 0.0 && !sprigs) {
          // A leaf spray: a ragged round of leaves. The leaves are small discs on two staggered grids, each a little
          // off its cell's centre and its own size and shade; thinner towards the spray's edge.
          float cr = length(vCard.xy);
          if (cr > 0.6 + 0.4 * lNoise(vec3(vCard.xy * 2.3, vCard.w))) discard;
          float leafA = 0.0;
          float leafS = 0.0;
          for (int g = 0; g < 3; g++) {
            if (g == 2 && leafDist > 30.0) break; // (farwood)
            float fg = float(g);
            vec2 q = vCard.xy * 5.0 + vec2(fg * 0.37 + vCard.w, fg * 0.61);
            vec2 cell = floor(q);
            float h = lHash(vec3(cell, vCard.w + fg * 7.0));
            vec2 f = fract(q) - 0.5 - (vec2(h, fract(h * 13.7)) - 0.5) * 0.36;
            // A leaf: a pointed oval at its own angle and size.
            float an = h * 6.2832;
            vec2 r = vec2(cos(an) * f.x + sin(an) * f.y, cos(an) * f.y - sin(an) * f.x);
            float sz = 0.8 + 0.45 * fract(h * 7.1) - 0.25 * cr;
            float d = length(r / (vec2(0.45, 0.22) * sz)) + 0.3 * abs(r.x) / sz;
            if (d < 1.0 && 1.0 - d > leafA) { leafA = 1.0 - d; leafS = fract(h * 3.3); }
          }
          if (leafA <= 0.0) discard;
          leafFine = 0.2 + 0.46 * leafS + 0.12 * leafA;
        }
        float barkH = vPart < 1.0 && leafNear > 0.0 ? lNoise(vec3(vLeafW.x * 11.0, vLeafW.y * 1.3, vLeafW.z * 11.0)) : 0.5;
        #ifdef TREE_CLOSE
        if (vPart < 0.5) {
          // Gull Britannia (canopy): bark in ridges that run up the trunk, part and meet, dark in the cracks between; and the ivy.
          float ridge = 1.0 - abs(2.0 * lNoise(vec3(vLeafW.x * 19.0, vLeafW.y * 2.6, vLeafW.z * 19.0)) - 1.0);
          barkH = barkH * 0.45 + 0.55 * smoothstep(0.35, 0.95, ridge);
          diffuseColor.rgb *= mix(1.0, 0.45 + 1.0 * barkH, vSprig.w);
          if (vSprig.z > -3.0) {
            float iv = vSprig.z + 3.2 * (lNoise(vLeafW * 1.7) - 0.5) + 1.4 * (lNoise(vLeafW * 7.0) - 0.5);
            vec3 ivyC = vec3(0.012, 0.022, 0.008);
            float leafy = lNoise(vLeafW * 15.0);
            #ifdef TREE_SPRIGS
            if (sprigs) {
              float px = max(length(dFdx(vLeafW)), length(dFdy(vLeafW)));
              vec3 tone;
              vec2 tilt;
              vec2 tp = vec2(atan(vTrunk.y, vTrunk.x) * 0.45, vLeafW.y);
              if (leafSpray(tp, 1e6, ${leafIndex('ivy')}.0, vSprig.y * 40.0, vec2(px, 0.0), vec2(0.0, px), 0.34, tone, tilt)) {
                ivyC = vec3(0.034, 0.062, 0.018) * tone;
                leafTilt = vec3(tilt, 0.0);
              }
            } else
            #endif
            ivyC = mix(ivyC, vec3(0.05, 0.085, 0.026), smoothstep(0.35, 0.75, leafy));
            float on = smoothstep(-0.12, 0.12, iv) * vSprig.w;
            diffuseColor.rgb = mix(diffuseColor.rgb, ivyC * (0.6 + 0.5 * leafy), on);
            barkH = mix(barkH, leafy, on);
          }
        }
        #endif
        // Gull Britannia (farwood): boughs, and the sprays on them, dark between and light on top; far off the sprays are
        // under a pixel and are not worked.
        float leafB = lNoise(vLeafW * 0.62);
        float leafT = leafDist < 700.0 ? mix(lNoise(vLeafW * 1.7 + 3.3), 0.5, smoothstep(300.0, 700.0, leafDist)) : 0.5;
        float clump = leafB * 0.6 + leafT * 0.4;
        diffuseColor.rgb *= mix(1.0, vCard.z > 0.0 ? 0.66 + 0.48 * clump : 0.42 + 1.16 * smoothstep(0.25, 0.75, clump), vPart);
        diffuseColor.rgb *= mix(mix(1.0, 0.7 + 0.55 * barkH, leafNear), mix(1.0, vCard.z > 0.0 ? 0.62 + 0.72 * leafFine * leafFine : 0.46 + 0.8 * smoothstep(0.28, 0.7, leafFine), leafNear), vPart);`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        vec3 leafV = normalize(vViewPosition);
        // A spray's leaves face every way; turned half towards the eye they light as foliage, without the grazing
        // sheen a card on the crown's rim would otherwise catch from the sky.
        if (vCard.z > 0.0) normal = normalize(normal + leafV * 0.7 + leafTilt * 0.9);
        else if (vPart < 0.5) normal = normalize(normal + leafTilt * 0.7);
        #if defined( TREE_CLOSE ) && NUM_DIR_LIGHTS > 0
        // Gull Britannia (canopy): a leaf with the sun behind it is lit through, yellower than it is green, by the same sun and
        // under the same shadow: it is turned to the light, and takes the colour of what comes through.
        if (vCard.z > 0.0) {
          float nl = dot(normal, directionalLights[0].direction);
          if (nl < 0.0) {
            normal -= 2.0 * nl * directionalLights[0].direction;
            diffuseColor.rgb *= vec3(1.0, 0.92, 0.42);
          }
        }
        #endif
        vec3 leafN = normal;
        // The crown's rim (its normals lean to the crown's own roundness) eaten into leaf sprays; none far off.
        if (vPart > 0.5 && vCard.z <= 0.0) {
          float rim = 1.0 - abs(dot(leafN, leafV));
          // (farwood) By the crown's own sprays, which are worked already, out to where the edge is a pixel's breadth.
          float eat = (1.0 - smoothstep(200.0, 420.0, leafDist)) * (rim - 0.3) * 1.5;
          if (eat > 0.0 && 0.5 + (mix(clump, leafFine, 0.45 * leafNear) - 0.5) * 2.2 < eat) discard;
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${bumpBlock('clump', 1.6, 15, 450)}
        ${bumpBlock('mix(barkH * 0.6, leafFine * 0.9, vPart) * step(vCard.z, 0.0)', 0.6, 6, 70)}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        // The sun through the leaves at the crown's edge, when it is behind the tree.
        {
          float back = max(0.0, -dot(directionalLights[0].direction, leafV));
          float edge = 1.0 - abs(dot(leafN, leafV));
          reflectedLight.indirectDiffuse += vPart * diffuseColor.rgb * vec3(1.3, 1.12, 0.45) * RECIPROCAL_PI * directionalLights[0].color * back * back * (0.12 + 0.88 * edge * edge) * 0.75;
        }
        #endif
        // Gull Britannia (the lead): no mirror of the sky on bark or leaves. The environment's reflection is not a
        // matter of albedo, so on a dark trunk in the open it drew a pale lavender post (every wood on the Smooth
        // preset, where no shadow map reaches the trees), and it washed the leaves towards the sky's blue. The sky
        // still lights the tree (the diffuse term); the sun's own glint on a leaf is direct light and stays.
        reflectedLight.indirectSpecular = vec3(0.0);
        // (canopy) Nor any sheen on a sprig's card: towards a low sun the grazing light drew every one of them white.
        // (farwood) Nor on the clumps: it greyed every crown in the sun.
        reflectedLight.directSpecular *= 1.0 - 0.9 * vPart;`,
      );
  };
  return m;
}

/** The shadow caster's material, reshaped and swaying as the drawn tree is. */
export function treeDepthMaterial(u: TreeUniforms): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = u.uTime;
    shader.uniforms.uSway = u.uSway;
    shader.vertexShader = vertexHead(shader.vertexShader).replace('#include <begin_vertex>', `#include <begin_vertex>\n${MORPH}`);
  };
  return m;
}

/** Kinds drawn with the conifer shape (now in ./treeKinds.ts, with the rule that picks the kind). */
export { isConiferKind } from './treeKinds';
