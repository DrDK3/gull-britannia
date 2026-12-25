/**
 * File 2's dressing for the occasion (agent parade2; fresh-eyes review R-10, "looks like a rehearsal"): the route as the
 * garrison's Department of Morale would have it.
 *
 *  - Red banners on masts along both sides of the road, each with a star, the hammer and sickle and a slogan in gold
 *    (the owner, 10 December 2026: "I want banners to be clearly Russian"; the words are from the dressing's checked
 *    list, render/dressing/texts.ts RUSSIAN), turn and turn about: GLORY TO LABOUR, and PEACE, LABOUR, TEA;
 *  - strings of bunting across the road, red, gold and white;
 *  - two tall flagstaffs by the stand: the red flag and the naval ensign, each with the Union Flag in its upper hoist
 *    (render/occupationEnsigns.ts; the owner: "Any Flag should be Russian with a Union Jack in the top left
 *    quadrant");
 *  - the rope on posts the town stands behind (src/render/period/crowd.ts OCCASION_M2), a runner of carpet on the deck,
 *    a gold fringe on the stand's skirt, a rug and three chairs for the borough's worthies.
 *
 * Scenery only, and nothing solid: the gull flies through cloth and rope. The cloth answers the wind where it is
 * (render/flagMotion.ts), flutter cut down under "reduce motion". Two meshes: the fixed parts (one draw call, with the
 * props' material) and the cloth (one draw call, its vertices moved on the CPU each frame, about 3,000 of them). The
 * cloth is painted once on a canvas; each piece has two faces of its own, so that a banner's words read the right way
 * round from either side of it.
 * Frame: metres east (e) and north (n), heights in m above datum; the caller lifts the group to the water level.
 */
import * as THREE from 'three';
import { OCCASION_M2 } from '../../render/period/crowd';
import { flagFlutter } from '../../render/flagMotion';
import { flagDroop } from '../../render/vane';
import { ENSIGN_INK, hammerSickle, harbourEnsign, navalEnsign, star5 } from '../../render/occupationEnsigns';
import { M2, RANKS, paradeE } from '../game/m2';
import { Mesher } from './props';

const RED = 0xb3261e;
const GOLD = 0xd9a92e;
const WHITE = 0xf2efe6;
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
/**
 * The white posts at the corners of the saluting base (missionView.ts buildParadeLines draws them): how far out from
 * the column's line they stand, their height, and the red pennant at each head (m).
 */
export const BASE_POSTS = { out: 3.55, height: 4.6, pennant: { l: 0.8, h: 0.5 } } as const;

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
  /** (sitting2) A flag bent on upside down. */
  over?: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);

/** The banners' words, one line to a row, turn and turn about along the route (render/dressing/texts.ts RUSSIAN). */
export const PARADE_BANNERS: readonly (readonly string[])[] = [
  ['СЛАВА', 'ТРУДУ'],
  ['МИР', 'ТРУД', 'ЧАЙ'],
];

/** The cloth's picture: a canvas of this size (px), and where each piece is painted on it. */
const CLOTH_W = 1024;
const CLOTH_H = 512;
interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}
const REGION = {
  red: { x: 0, y: 0, w: 400, h: 250 },
  naval: { x: 0, y: 258, w: 400, h: 250 },
  banners: [
    { x: 410, y: 0, w: 170, h: 500 },
    { x: 590, y: 0, w: 170, h: 500 },
  ],
  pennants: [
    { x: 772, y: 0, w: 40, h: 40 },
    { x: 820, y: 0, w: 40, h: 40 },
    { x: 868, y: 0, w: 40, h: 40 },
  ],
} as const;
const PENNANT_INK = ['#b3261e', '#d9a92e', '#f2efe6'] as const;
const BANNER_FACE = '"Arial Narrow", "Liberation Sans Narrow", "Roboto Condensed", "DejaVu Sans Condensed", Impact, sans-serif';

/** One banner in its region: red, gold hems, a gold-edged star over the hammer and sickle, its words below. */
function paintBanner(g: CanvasRenderingContext2D, r: Region, words: readonly string[]): void {
  const gold = '#f2c14e';
  g.fillStyle = ENSIGN_INK.red;
  g.fillRect(r.x, r.y, r.w, r.h);
  g.fillStyle = gold;
  g.fillRect(r.x, r.y + r.h * 0.018, r.w, r.h * 0.012);
  g.fillRect(r.x, r.y + r.h * 0.955, r.w, r.h * 0.012);
  g.fillRect(r.x, r.y + r.h * 0.975, r.w, r.h * 0.025);
  const cx = r.x + r.w / 2;
  star5(g, cx, r.y + r.h * 0.095, r.w * 0.17);
  g.fillStyle = ENSIGN_INK.red;
  star5(g, cx, r.y + r.h * 0.095, r.w * 0.095);
  g.fillStyle = gold;
  hammerSickle(g, cx, r.y + r.h * 0.3, r.w * 0.36);
  // The words: each row fitted to the cloth's width, the rows shared out over what is left of its length.
  const top = r.y + r.h * 0.5;
  const row = (r.h * 0.43) / words.length;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  words.forEach((word, i) => {
    let px = Math.floor(Math.min(row * 0.82, r.w * 0.6));
    g.font = `700 ${px}px ${BANNER_FACE}`;
    const wide = g.measureText(word).width;
    if (wide > r.w * 0.86) px = Math.floor((px * r.w * 0.86) / wide);
    g.font = `700 ${px}px ${BANNER_FACE}`;
    g.fillText(word, cx, top + row * (i + 0.5));
  });
}

/** The cloth's picture (none outside a browser: the cloth is then plain red). */
function clothTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = CLOTH_W;
  c.height = CLOTH_H;
  const g = c.getContext('2d')!;
  g.fillStyle = ENSIGN_INK.red;
  g.fillRect(0, 0, CLOTH_W, CLOTH_H);
  harbourEnsign(g, REGION.red.x, REGION.red.y, REGION.red.w, REGION.red.h);
  navalEnsign(g, REGION.naval.x, REGION.naval.y, REGION.naval.w, REGION.naval.h);
  REGION.banners.forEach((r, i) => paintBanner(g, r, PARADE_BANNERS[i % PARADE_BANNERS.length]!));
  REGION.pennants.forEach((r, i) => {
    g.fillStyle = PENNANT_INK[i]!;
    g.fillRect(r.x, r.y, r.w, r.h);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class ParadeDressing {
  readonly group = new THREE.Group();
  private readonly cloth: THREE.Mesh;
  private readonly patches: Patch[] = [];
  /** Per vertex of the cloth: its patch and its place on it (u along its top, v down it). */
  private readonly verts: { p: number; u: number; v: number }[] = [];
  private readonly pos: Float32Array;
  private t = 0;
  /** (sitting2) The garrison's flag on the south staff: its patch, and the head of its hoist when it is up. */
  private garrison = { p: -1, head: 0 };

  constructor(ground: Ground, material: THREE.Material) {
    this.group.name = 'parade-dressing';
    const m = new Mesher();
    const at = (e: number, n: number) => ground(e, n);
    /** Where on the cloth's picture each vertex is painted from. */
    const uvs: number[] = [];
    /** A corner: its place on patch `p`, and the point of region `r` painted there. */
    const corner = (p: number, u: number, v: number, r: Region, tu: number, tv: number) => {
      this.verts.push({ p, u, v });
      uvs.push((r.x + 1 + (r.w - 2) * tu) / CLOTH_W, 1 - (r.y + 1 + (r.h - 2) * tv) / CLOTH_H);
    };
    /**
     * A sheet over the whole of patch `p`, gridded, painted from region `r`. Two faces, each drawn from its own side
     * only: one shows the picture as painted (seen with the patch's `along` running to the right), the other shows
     * it turned over, as cloth is, or with `readable` the right way round too (lettering).
     */
    const sheet = (p: number, r: Region, nu: number, nv: number, readable: boolean) => {
      const back = (u: number) => (readable ? 1 - u : u);
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const a0 = i / nu, a1 = (i + 1) / nu;
          const b0 = j / nv, b1 = (j + 1) / nv;
          corner(p, a0, b0, r, a0, b0); corner(p, a1, b1, r, a1, b1); corner(p, a1, b0, r, a1, b0);
          corner(p, a0, b0, r, a0, b0); corner(p, a0, b1, r, a0, b1); corner(p, a1, b1, r, a1, b1);
          corner(p, a0, b0, r, back(a0), b0); corner(p, a1, b0, r, back(a1), b0); corner(p, a1, b1, r, back(a1), b1);
          corner(p, a0, b0, r, back(a0), b0); corner(p, a1, b1, r, back(a1), b1); corner(p, a0, b1, r, back(a0), b1);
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
      // Gull Britannia: (the lead) a star, the hammer and sickle and a slogan (the owner, 10 December 2026: "I want
      // banners to be clearly Russian"), painted on the cloth's picture; the two slogans turn and turn about.
      sheet(p, REGION.banners[i % REGION.banners.length]!, 3, 9, true);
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
        const r = REGION.pennants[k % 3]!;
        corner(p, 0, 0, r, 0.5, 0.5); corner(p, 1, 0, r, 0.5, 0.5); corner(p, 0.5, 1, r, 0.5, 0.5);
        corner(p, 0, 0, r, 0.5, 0.5); corner(p, 0.5, 1, r, 0.5, 0.5); corner(p, 1, 0, r, 0.5, 0.5);
      }
    }

    // ------------------------------------------------------------ the flagstaffs by the stand
    OCCASION_M2.staffs.forEach((s, i) => {
      const y = at(s.e, s.n);
      m.post(MAST, 0.085, 0.05, y, y + STAFF_H, s.e, -s.n, 8);
      m.post(IRON, 0.16, 0.16, y, y + 0.3, s.e, -s.n, 8);
      m.add(new THREE.SphereGeometry(0.11, 8, 6).translate(s.e, y + STAFF_H + 0.1, -s.n), GOLD);
      const p = patch('flag', new THREE.Vector3(s.e, y + STAFF_H - 0.15, -s.n), new THREE.Vector3(1, 0, 0), FLAG_L, FLAG_H, 2.1 + i * 2.9);
      if (s.flag === 'garrison') this.garrison = { p, head: y + STAFF_H - 0.15 };
      // Gull Britannia: (the lead) the south staff flies the red flag and the north the naval ensign, each with the
      // Union Flag in its upper hoist (occupationEnsigns.ts). The north staff's was the borough's, quartered blue and
      // white: the owner's ruling of 10 December 2026 leaves no flag in the town that is not the occupation's.
      sheet(p, s.flag === 'garrison' ? REGION.red : REGION.naval, 10, 5, false);
    });

    // ------------------------------------------------------------ the saluting base's corner pennants
    // (the lead, for the owner, 14 December 2026: "all flags and ensigns … change direction with the wind") the red
    // pennant at the head of each corner post: until then a board fixed pointing along the road.
    for (const n of [M2.zoneSouth, M2.zoneNorth])
      for (const side of [-1, 1]) {
        const e = paradeE(n) + side * BASE_POSTS.out;
        const p = patch('flag', new THREE.Vector3(e, at(e, n) + BASE_POSTS.height - 0.05, -n), new THREE.Vector3(1, 0, 0), BASE_POSTS.pennant.l, BASE_POSTS.pennant.h, n * 0.7 + side);
        sheet(p, REGION.pennants[0]!, 4, 2, false);
      }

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
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    // Each piece has its own two faces (`sheet`), so the material draws one side only.
    const map = clothTexture();
    this.cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : RED, roughness: 0.85 }));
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

  /**
   * (sitting2) The garrison's flag, `down` its staff (0 at the head, 1 as low as it goes), and `over` if it has been run up
   * again the wrong way up: the hoist stays at the staff, and the head of the cloth is at its foot.
   */
  lower(down: number, over: boolean): void {
    const f = this.patches[this.garrison.p]!;
    f.over = over;
    f.o.y = this.garrison.head - down * (STAFF_H - FLAG_H - 1.0) - (over ? FLAG_H : 0);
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
        P.b.set(0, P.over ? P.h : -P.h, 0);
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
      tmp.copy(P.o).addScaledVector(P.a, q.u).addScaledVector(P.b, q.v).addScaledVector(P.nrm, P.wave(q.u, q.v));
      pos[i * 3] = tmp.x;
      pos[i * 3 + 1] = tmp.y;
      pos[i * 3 + 2] = tmp.z;
    });
    const geo = this.cloth.geometry;
    geo.getAttribute('position').needsUpdate = true;
    geo.computeVertexNormals();
  }
}
