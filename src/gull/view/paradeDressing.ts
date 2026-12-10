/**
 * File 2's dressing for the occasion (agent parade2; fresh-eyes review R-10, "looks like a rehearsal"): the route as the
 * garrison's Department of Morale would have it.
 *
 *  - Red banners on masts along both sides of the road, each with the garrison's badge under a small gold star and a
 *    teal band at its foot (no lettering: nothing to misspell, and the stand's own banners say enough);
 *  - strings of bunting across the road, red, gold and white;
 *  - two tall flagstaffs by the stand: the garrison's red flag with its ensign in the hoist, and the borough's, quartered blue and white
 *    (no arms: an invented flag, not Dartmouth's, and not any country's);
 *  - the rope on posts the town stands behind (src/render/period/crowd.ts OCCASION_M2), a runner of carpet on the deck,
 *    a gold fringe on the stand's skirt, a rug and three chairs for the borough's worthies.
 *
 * Scenery only, and nothing solid: the gull flies through cloth and rope. The cloth answers the wind where it is
 * (render/flagMotion.ts), flutter cut down under "reduce motion". Two meshes: the fixed parts (one draw call, with the
 * props' material) and the cloth (one draw call, its vertices moved on the CPU each frame, about 3,000 of them).
 * Frame: metres east (e) and north (n), heights in m above datum; the caller lifts the group to the water level.
 */
import * as THREE from 'three';
import { OCCASION_M2 } from '../../render/period/crowd';
import { flagFlutter } from '../../render/flagMotion';
import { flagDroop } from '../../render/vane';
import { M2, RANKS } from '../game/m2';
import { Mesher } from './props';

const RED = 0xb3261e;
const GOLD = 0xd9a92e;
const WHITE = 0xf2efe6;
// Gull Britannia: (the lead) the garrison's teal and its badge's brass (src/render/occupationEnsigns.ts ENSIGN_INK).
const TEAL = 0x1f8f8a;
const BADGE = 0xd8b44a;
const BLUE = 0x24407a;
const MAST = 0xe8e4d8;
const IRON = 0x2b2a28;
const BRASS = 0xc19a3c;
const VELVET = 0x7d1717;
const CARPET = 0x8f1d1d;

/** Banner masts: height (m), the arm's height and reach over the road, the cloth's width and drop. */
const MAST_H = 6.4;
const ARM_H = 5.9;
const ARM = 0.95;
const BANNER_W = 0.85;
const BANNER_H = 2.5;
const STAFF_H = 9.0;
const FLAG_L = 2.4;
const FLAG_H = 1.5;
const BUNTING_AT = 6.0;

type Ground = (e: number, n: number) => number;
type WindFn = (e: number, n: number, h: number) => { e: number; n: number; h: number };

/** A piece of cloth: placed each frame from its kind, its fixing point and the wind. */
interface Patch {
  kind: 'banner' | 'flag' | 'pennant';
  /** Fixing point (scene x, y, z): a banner's and a pennant's top west (or south) corner, a flag's top at the hoist. */
  o: THREE.Vector3;
  /** For a banner or a pennant: the horizontal direction along its top (scene, unit). */
  along: THREE.Vector3;
  w: number;
  h: number;
  phase: number;
  /** This frame's frame: o + a·u + b·v + nrm·wave. */
  a: THREE.Vector3;
  b: THREE.Vector3;
  nrm: THREE.Vector3;
  wave: (u: number, v: number) => number;
}

const UP = new THREE.Vector3(0, 1, 0);

export class ParadeDressing {
  readonly group = new THREE.Group();
  private readonly cloth: THREE.Mesh;
  private readonly patches: Patch[] = [];
  /** Per vertex of the cloth: its patch, (u, v), and how far off the cloth (decoration on either face). */
  private readonly verts: { p: number; u: number; v: number; off: number }[] = [];
  private readonly pos: Float32Array;
  private t = 0;

  constructor(ground: Ground, material: THREE.Material) {
    this.group.name = 'parade-dressing';
    const m = new Mesher();
    const at = (e: number, n: number) => ground(e, n);
    const cols: number[] = [];
    const col = new THREE.Color();
    const tri = (p: number, c: number, off: number, ...uv: number[]) => {
      col.setHex(c, THREE.SRGBColorSpace);
      for (let i = 0; i < 3; i++) {
        this.verts.push({ p, u: uv[i * 2]!, v: uv[i * 2 + 1]!, off });
        cols.push(col.r, col.g, col.b);
      }
    };
    /** A rectangle of the patch's (u, v), gridded, in one colour, on the cloth or just off it (off ≠ 0: both faces). */
    const rect = (p: number, c: number, u0: number, v0: number, u1: number, v1: number, nu: number, nv: number, off = 0) => {
      for (const o of off ? [off, -off] : [0]) {
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) {
            const a0 = u0 + ((u1 - u0) * i) / nu, a1 = u0 + ((u1 - u0) * (i + 1)) / nu;
            const b0 = v0 + ((v1 - v0) * j) / nv, b1 = v0 + ((v1 - v0) * (j + 1)) / nv;
            tri(p, c, o, a0, b0, a1, b0, a1, b1);
            tri(p, c, o, a0, b0, a1, b1, a0, b1);
          }
      }
    };
    /** A five-pointed star, point up, `r` m across its points, centred at (cu, cv), on both faces. */
    const star = (p: number, cu: number, cv: number, r: number, c = GOLD, lift = 0.008) => {
      const P = this.patches[p]!;
      const ru = r / P.w, rv = r / P.h;
      const pt = (k: number) => {
        const rr = k % 2 ? 0.4 : 1;
        const ang = (k * Math.PI) / 5;
        return [cu + Math.sin(ang) * ru * rr, cv - Math.cos(ang) * rv * rr] as const;
      };
      for (const o of [lift, -lift])
        for (let k = 0; k < 10; k++) {
          const [a, b] = pt(k);
          const [e, d] = pt(k + 1);
          tri(p, c, o, cu, cv, a, b, e, d);
        }
    };
    /**
     * Gull Britannia: (the lead) the garrison's badge, a brass lozenge with a teal pip, `r` m from its centre to its
     * upper point, on both faces (the same badge as on the ensigns and the Kommandatura's boards).
     */
    const lozenge = (p: number, cu: number, cv: number, r: number) => {
      const P = this.patches[p]!;
      const ru = (r * 0.72) / P.w, rv = r / P.h;
      for (const [c, k, lift] of [[BADGE, 1, 0.008], [TEAL, 0.3, 0.012]] as const)
        for (const o of [lift, -lift]) {
          tri(p, c, o, cu, cv - rv * k, cu + ru * k, cv, cu, cv + rv * k);
          tri(p, c, o, cu, cv - rv * k, cu, cv + rv * k, cu - ru * k, cv);
        }
    };
    const patch = (kind: Patch['kind'], o: THREE.Vector3, along: THREE.Vector3, w: number, h: number, phase: number) => {
      this.patches.push({ kind, o, along, w, h, phase, a: new THREE.Vector3(), b: new THREE.Vector3(), nrm: new THREE.Vector3(), wave: () => 0 });
      return this.patches.length - 1;
    };

    // ------------------------------------------------------------ banner masts
    const masts = OCCASION_M2.masts;
    masts.forEach((mt, i) => {
      const y = at(mt.e, mt.n);
      const x = mt.e, z = -mt.n;
      m.post(MAST, 0.07, 0.055, y, y + MAST_H, x, z, 8);
      m.post(MAST, 0.11, 0.11, y, y + 0.35, x, z, 8);
      m.add(new THREE.SphereGeometry(0.1, 8, 6).translate(x, y + MAST_H + 0.08, z), GOLD);
      // The arm, over the road (east from the west kerb, west from the east).
      const tip = x - mt.side * ARM;
      m.rod(MAST, 0.03, [x, y + ARM_H, z], [tip, y + ARM_H, z], 5);
      const p = patch('banner', new THREE.Vector3(Math.min(x, tip) + (ARM - BANNER_W) / 2, y + ARM_H - 0.04, z), new THREE.Vector3(1, 0, 0), BANNER_W, BANNER_H, i * 1.37);
      rect(p, RED, 0, 0, 1, 1, 3, 9);
      // Gull Britannia: (the lead) a red cloth with one gold star read at a glance as a real state's flag (review
      // T-12). The banner now carries the garrison's own marks, as its ensigns do: its badge under a small star, and
      // a broad teal band at the foot between gold bars. No state's flag looks like that at any range.
      rect(p, GOLD, 0, 0.7, 1, 0.73, 3, 1, 0.006);
      rect(p, TEAL, 0, 0.73, 1, 0.93, 3, 2, 0.006);
      rect(p, GOLD, 0, 0.93, 1, 1, 3, 1, 0.006);
      star(p, 0.5, 0.11, 0.3);
      lozenge(p, 0.5, 0.41, 0.42);
    });

    // ------------------------------------------------------------ bunting across the road, between masts that face
    const pairs: [typeof masts[number], typeof masts[number]][] = [];
    for (const w of masts) if (w.side < 0) for (const e of masts) if (e.side > 0 && Math.abs(e.n - w.n) < 1) pairs.push([w, e]);
    for (const [wm, em] of pairs) {
      const ya = at(wm.e, wm.n) + BUNTING_AT, yb = at(em.e, em.n) + BUNTING_AT;
      const A = new THREE.Vector3(wm.e, ya, -wm.n), B = new THREE.Vector3(em.e, yb, -em.n);
      const span = A.distanceTo(B);
      const count = Math.round(span / 0.62);
      const line = (t: number) => new THREE.Vector3().lerpVectors(A, B, t).add(new THREE.Vector3(0, -0.9 * (1 - (2 * t - 1) ** 2), 0));
      for (let k = 0; k < 8; k++) m.rod(WHITE, 0.012, line(k / 8).toArray() as [number, number, number], line((k + 1) / 8).toArray() as [number, number, number], 4);
      const along = new THREE.Vector3().subVectors(B, A).setY(0).normalize();
      for (let k = 0; k < count; k++) {
        const t = (k + 0.2) / count;
        const p = patch('pennant', line(t), along, 0.38, 0.5, k * 0.9 + wm.n);
        const c = [RED, GOLD, WHITE][k % 3]!;
        for (const o of [0.003, -0.003]) tri(p, c, o, 0, 0, 1, 0, 0.5, 1);
      }
    }

    // ------------------------------------------------------------ the flagstaffs by the stand
    OCCASION_M2.staffs.forEach((s, i) => {
      const y = at(s.e, s.n);
      m.post(MAST, 0.085, 0.05, y, y + STAFF_H, s.e, -s.n, 8);
      m.post(IRON, 0.16, 0.16, y, y + 0.3, s.e, -s.n, 8);
      m.add(new THREE.SphereGeometry(0.11, 8, 6).translate(s.e, y + STAFF_H + 0.1, -s.n), GOLD);
      const p = patch('flag', new THREE.Vector3(s.e, y + STAFF_H - 0.15, -s.n), new THREE.Vector3(1, 0, 0), FLAG_L, FLAG_H, 2.1 + i * 2.9);
      if (s.flag === 'garrison') {
        rect(p, RED, 0, 0, 1, 1, 10, 5);
        // Gull Britannia: (the lead) the harbour ensign's cut (occupationEnsigns.ts): the garrison's white ensign in
        // the upper hoist, teal along its foot, its red star and its badge. It was a red flag with one gold star.
        rect(p, WHITE, 0, 0, 0.5, 0.5, 5, 3, 0.004);
        rect(p, TEAL, 0, 0.38, 0.5, 0.5, 5, 1, 0.006);
        star(p, 0.15, 0.19, 0.42, RED, 0.008);
        lozenge(p, 0.35, 0.19, 0.24);
      } else {
        // Blue and white, not blue and gold (lead): beside a red flag with a star, blue and gold reads as a real
        // country's colours, and this file has no quarrel with any country.
        rect(p, BLUE, 0, 0, 0.5, 0.5, 5, 3);
        rect(p, WHITE, 0.5, 0, 1, 0.5, 5, 3);
        rect(p, WHITE, 0, 0.5, 0.5, 1, 5, 2);
        rect(p, BLUE, 0.5, 0.5, 1, 1, 5, 2);
      }
    });

    // ------------------------------------------------------------ the rope on posts
    for (const line of OCCASION_M2.ropes) {
      const [[e0, n0], [e1, n1]] = line as [[number, number], [number, number]];
      const len = Math.hypot(e1 - e0, n1 - n0);
      const k = Math.max(1, Math.round(len / 3));
      const tops: [number, number, number][] = [];
      for (let i = 0; i <= k; i++) {
        const e = e0 + ((e1 - e0) * i) / k, n = n0 + ((n1 - n0) * i) / k;
        if (OCCASION_M2.masts.some((mt) => Math.hypot(mt.e - e, mt.n - n) < 0.8)) {
          tops.push([e, at(e, n) + 0.9, -n]);
          continue;
        }
        const y = at(e, n);
        m.post(IRON, 0.12, 0.12, y, y + 0.04, e, -n, 6);
        m.post(BRASS, 0.025, 0.025, y + 0.04, y + 0.92, e, -n, 5);
        m.add(new THREE.SphereGeometry(0.04, 6, 4).translate(e, y + 0.95, -n), BRASS);
        tops.push([e, y + 0.9, -n]);
      }
      for (let i = 0; i < tops.length - 1; i++) {
        const a = tops[i]!, b = tops[i + 1]!;
        const mid: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.16, (a[2] + b[2]) / 2];
        m.rod(VELVET, 0.022, a, mid, 5);
        m.rod(VELVET, 0.022, mid, b, 5);
      }
    }

    // ------------------------------------------------------------ the stand: a runner on the deck, a gold fringe
    const S = M2.stand;
    const g0 = at(S.e, S.n);
    const deck = g0 + S.deck;
    m.box(CARPET, 1.5, 0.012, S.l - 1.0, S.e, deck + 0.007, -S.n);
    m.box(GOLD, 0.05, 0.013, S.l - 1.0, S.e - 0.78, deck + 0.007, -S.n);
    m.box(GOLD, 0.05, 0.013, S.l - 1.0, S.e + 0.78, deck + 0.007, -S.n);
    const front = S.e - S.w / 2 - 0.05;
    m.box(GOLD, 0.02, 0.07, S.l, front, deck - 0.17, -S.n);
    for (let n = S.n - S.l / 2 + 0.25; n < S.n + S.l / 2; n += 0.5) m.box(GOLD, 0.02, 0.14, 0.04, front, deck - 0.27, -n);
    for (const side of [-1, 1]) m.box(GOLD, S.w, 0.07, 0.02, S.e, deck - 0.17, -(S.n + side * (S.l / 2 + 0.05)));

    // ------------------------------------------------------------ the worthies' rug and chairs
    const Wy = RANKS.worthies;
    const wy = at(Wy.e, Wy.n);
    m.box(CARPET, 1.5, 0.012, 2.6, Wy.e - 0.1, wy + 0.007, -Wy.n);
    for (let i = 0; i < 3; i++) {
      const n = Wy.n + (i - 1) * Wy.gap;
      const x = Wy.e + 0.12, z = -n;
      m.box(RED, 0.44, 0.07, 0.44, x, wy + 0.45, z);
      m.box(GOLD, 0.05, 0.62, 0.44, x + 0.22, wy + 0.78, z);
      m.box(RED, 0.02, 0.44, 0.34, x + 0.19, wy + 0.8, z);
      for (const dx of [-0.19, 0.19]) for (const dz of [-0.19, 0.19]) m.box(GOLD, 0.035, 0.42, 0.035, x + dx, wy + 0.21, z + dz);
    }

    const fixed = new THREE.Mesh(m.build(), material);
    fixed.name = 'parade-dressing-fixed';
    fixed.castShadow = true;
    fixed.receiveShadow = true;
    this.group.add(fixed);

    // The cloth: positions each frame, colours once.
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.verts.length * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.verts.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
    this.cloth.name = 'parade-cloth';
    this.cloth.castShadow = true;
    this.cloth.frustumCulled = false;
    this.group.add(this.cloth);
    this.place({ e: 0, n: 0, h: 0 });
  }

  /** How many vertices the cloth has (for the tests and the budget). */
  get clothVertices(): number {
    return this.verts.length;
  }

  /** Move the cloth on by `dt` (s) in the wind (m/s, where it blows to: e, n, h) read where each piece hangs. */
  sync(dt: number, wind: WindFn): void {
    this.t += dt;
    const w = wind(-286, 306, 6);
    this.place(w, (e, n, h) => wind(e, n, h));
  }

  private place(w0: { e: number; n: number; h: number }, wind?: WindFn): void {
    const t = this.t;
    const tmp = new THREE.Vector3();
    for (const P of this.patches) {
      let w = w0;
      if (P.kind === 'flag' && wind) w = wind(P.o.x, -P.o.z, P.o.y);
      const speed = Math.hypot(w.e, w.n);
      const { amp, freq } = flagFlutter(speed);
      const om = 2 * Math.PI * freq;
      // Downwind in the scene (x east, z south).
      const dx = speed > 1e-3 ? w.e / speed : 1;
      const dz = speed > 1e-3 ? -w.n / speed : 0;
      if (P.kind === 'flag') {
        // The fly downwind, drooping in a light air; waves running out to the fly. The hoist stays down its pole:
        // the cloth falls as cloth does, each point by its distance from the hoist (it was turned whole about its
        // head, which swung the hoist's foot off the pole in a light air; the owner, 9 December 2026).
        const droop = flagDroop(speed);
        P.a.set(dx * Math.cos(droop), -Math.sin(droop), dz * Math.cos(droop)).multiplyScalar(P.w);
        P.b.set(0, -P.h, 0);
        P.nrm.set(-dz, 0, dx);
        const L = P.w;
        P.wave = (u) => 0.16 * L * amp * u * Math.sin(om * t - 5.5 * u + P.phase);
      } else {
        // A banner or a pennant hangs from its top; the wind across it pushes its foot out, and it ripples.
        P.a.copy(P.along).multiplyScalar(P.w);
        P.b.set(0, -P.h, 0);
        P.nrm.crossVectors(P.along, UP).normalize();
        const push = (dx * P.nrm.x + dz * P.nrm.z) * Math.min(1, speed / 9);
        const H = P.h;
        const kick = P.kind === 'pennant' ? 0.5 : 0.28;
        P.wave = (u, v) => H * v * (kick * push * v + 0.07 * amp * Math.sin(om * t * 0.8 + 3.1 * v + 1.3 * u + P.phase));
      }
    }
    const pos = this.pos;
    this.verts.forEach((q, i) => {
      const P = this.patches[q.p]!;
      tmp.copy(P.o).addScaledVector(P.a, q.u).addScaledVector(P.b, q.v).addScaledVector(P.nrm, P.wave(q.u, q.v) + q.off);
      pos[i * 3] = tmp.x;
      pos[i * 3 + 1] = tmp.y;
      pos[i * 3 + 2] = tmp.z;
    });
    const geo = this.cloth.geometry;
    geo.getAttribute('position').needsUpdate = true;
    geo.computeVertexNormals();
  }
}
