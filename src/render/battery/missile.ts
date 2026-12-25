/**
 * Gull Britannia (agent sams, O-102): the batteries' two missiles, drawn from the plan's figures (V750 and V600,
 * src/gull/game/battery.ts), its nose at the origin and its tail along +z, the rail under it (−y).
 *
 * What each is (docs/1967/sam.md): two stages, the booster wider than the sustainer; on the S-75's four big
 * cropped-delta fins on the booster with small control surfaces in their trailing edges, smaller cropped deltas about
 * the middle of the sustainer, a smaller set of control surfaces at its extreme rear, four small fins at the nose, strip
 * aerials between them and a probe before the nose; on the S-125's the moving canards at the nose, the sustainer's
 * wings with ailerons, and the booster's broad fins. Fins have a section: thick at the root, an edge at the tip.
 *
 * Paint is the skin's own: the bands are the body's own sections, the stock number is cut into it (skin.ts). The number
 * is invented and no unit's mark is on it. A practice round carries three red bands (the game's own mark).
 */
import { V600, V750, type MissileSpec } from '../../gull/game/battery';
import type { Station } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { numberPatches, paint, sideFrame } from '../../gull/view/skin';
import { Body, V, dim, ink, type Fine, type P2, type V3 } from './kit';

const SKIN = ink(0xc6c8c0);
const BOOST = ink(0xb9bbae);
const FIN = ink(0xbfc1b8);
const DARK = ink(0x5b5e58);
const FUZE = ink(0x3f4640);
const SEAM = ink(0x8d8f87);
const BLACK = ink(0x232323);
const BURNT = ink(0x4a3f36);
const BARE = ink(0x7a7a74);
export const PRACTICE_RED = ink(0xa8322a);

/** One fin's plan: along the body (z from the nose) at its root and tip, how far out (m) and how thick at each. */
export interface FinPlan {
  root: readonly [number, number];
  tip: readonly [number, number];
  /** Radius of root and tip from the axis. */
  r: readonly [number, number];
  t: readonly [number, number];
  /** A control surface in its trailing edge: its chord, and from and to what share of the span. */
  flap?: readonly [number, number, number];
}

interface MissilePlan {
  /** [z, radius] from the nose: the body's outline up to the joint, then the booster's. */
  body: readonly P2[];
  joint: number;
  probe: number;
  /** Bands of paint [z0, z1, colour], in the skin. */
  bands: readonly (readonly [number, number, RGB])[];
  fins: { nose: FinPlan; mid: FinPlan; tail?: FinPlan; booster: FinPlan };
  /** Strip aerials along the body, in line with the fins: from, to. */
  strips?: readonly [number, number];
  duct: readonly [number, number];
  number: { z: number; h: number; text: string };
  /** Hatches along the back, where the gull sees them. */
  hatches: readonly number[];
  seams: readonly number[];
}

const [LA, LB] = [V750.length, V600.length];
const half = (d: number) => d / 2;

export const MISSILE_PLANS: { v750: MissilePlan; v600: MissilePlan } = {
  v750: {
    probe: 0.42,
    body: [[0.36, 0.022], [0.62, 0.078], [0.95, 0.142], [1.3, 0.196], [1.7, 0.234], [2.1, half(V750.bodyD)], [6.72, half(V750.bodyD)], [6.86, half(V750.bodyD)], [7.2, half(V750.boosterD)], [10.28, half(V750.boosterD)], [10.6, 0.3]],
    joint: LA - V750.booster,
    bands: [[0, 0.62, DARK], [0.95, 1.08, FUZE], [1.88, 1.97, FUZE], [2.14, 2.17, BLACK], [4.02, 4.05, SEAM], [6.72, 6.86, BLACK], [6.86, 7.2, DARK], [7.2, 8.62, BOOST], [8.62, 8.66, SEAM], [8.66, 10.28, BOOST], [10.28, 10.6, BURNT]],
    fins: {
      nose: { root: [1.14, 1.52], tip: [1.32, 1.5], r: [0.17, half(V750.noseFins)], t: [0.03, 0.008] },
      mid: { root: [4.2, 5.82], tip: [5.3, 5.76], r: [0.24, half(V750.midFins)], t: [0.06, 0.012] },
      tail: { root: [6.28, 6.68], tip: [6.45, 6.68], r: [0.275, 0.56], t: [0.045, 0.012] },
      booster: { root: [8.5, 10.26], tip: [9.62, 10.26], r: [0.31, half(V750.boosterFins)], t: [0.075, 0.016], flap: [0.2, 0.42, 0.94] },
    },
    strips: [2.3, 4.0],
    duct: [2.3, 6.6],
    number: { z: 7.87, h: 0.21, text: '3067' }, hatches: [2.75, 4.35],
    seams: [2.95, 5.98, 9.5],
  },
  v600: {
    probe: 0.16,
    body: [[0.14, 0.014], [0.34, 0.056], [0.62, 0.105], [0.95, 0.146], [1.3, 0.174], [1.6, half(V600.bodyD)], [3.28, half(V600.bodyD)], [3.4, half(V600.bodyD)], [3.6, half(V600.boosterD)], [5.68, half(V600.boosterD)], [5.9, 0.245]],
    joint: LB - V600.booster,
    bands: [[0, 0.34, DARK], [0.62, 0.7, FUZE], [1.44, 1.5, FUZE], [1.62, 1.64, BLACK], [3.28, 3.4, BLACK], [3.4, 3.6, DARK], [3.6, 4.6, BOOST], [4.6, 4.63, SEAM], [4.63, 5.68, BOOST], [5.68, 5.9, BURNT]],
    fins: {
      nose: { root: [0.92, 1.2], tip: [1.04, 1.19], r: [0.13, half(V600.noseFins)], t: [0.026, 0.008] },
      mid: { root: [2.02, 3.2], tip: [2.74, 3.16], r: [0.18, half(V600.midFins)], t: [0.05, 0.01], flap: [0.15, 0.3, 0.92] },
      booster: { root: [4.42, 5.66], tip: [4.72, 5.6], r: [0.26, half(V600.boosterFins)], t: [0.05, 0.014] },
    },
    duct: [1.7, 3.2],
    number: { z: 4.03, h: 0.15, text: '6112' }, hatches: [1.95],
    seams: [2.3, 5.2],
  },
};

export const planOf = (M: MissileSpec): MissilePlan => (M === V750 ? MISSILE_PLANS.v750 : MISSILE_PLANS.v600);

/** The practice round's bands [z0, z1] from the nose (the game's own mark: where they were when they were hoops). */
export function practiceBands(M: MissileSpec): P2[] {
  const body = M.length - M.booster;
  return [...[0.12, 0.6].map((k) => M.booster + body * k).map((x): P2 => [M.length - x - 0.32, M.length - x]), [M.length - M.booster * 0.5 - 0.3, M.length - M.booster * 0.5]];
}

/** The four bearings about the axis the fins stand on: an X. */
export const FIN_ANGLES = [0, 1, 2, 3].map((k) => Math.PI / 4 + (k * Math.PI) / 2);

/** The body's radius at z by its outline (straight between its points). */
export function radiusAt(P: MissilePlan, z: number): number {
  const b = P.body;
  if (z <= b[0]![0]) return b[0]![1];
  for (let i = 1; i < b.length; i++) if (z <= b[i]![0]) return b[i - 1]![1] + ((b[i]![1] - b[i - 1]![1]) * (z - b[i - 1]![0])) / (b[i]![0] - b[i - 1]![0]);
  return b[b.length - 1]![1];
}

function fin(k: Body, F: FinPlan, a: number, rgb: RGB, fine: Fine): void {
  const out = V(Math.cos(a), Math.sin(a), 0);
  const up = V(-Math.sin(a), Math.cos(a), 0);
  const at = (r: number, z: number): V3 => out.clone().multiplyScalar(r).setZ(z);
  const along = (s: number): { le: number; te: number; r: number; t: number } => ({
    le: F.root[0] + (F.tip[0] - F.root[0]) * s,
    te: F.root[1] + (F.tip[1] - F.root[1]) * s,
    r: F.r[0] + (F.r[1] - F.r[0]) * s,
    t: F.t[0] + (F.t[1] - F.t[0]) * s,
  });
  const rib = (s: number, cut = 0) => {
    const q = along(s);
    return { le: at(q.r, q.le), te: at(q.r, q.te - cut), t: q.t };
  };
  if (fine === 0) {
    // A plate with an edge at its tip: four faces and no more.
    const [r, t] = [along(0), along(1)];
    for (const s of [-1, 1]) {
      const n = up.clone().multiplyScalar(s);
      const lift = (q: { le: number; te: number; r: number; t: number }, z: number) => at(q.r, z).addScaledVector(n, q.t / 2);
      k.flat([lift(r, r.le), lift(r, r.te), lift(t, t.te), lift(t, t.le)], n, rgb);
    }
    return;
  }
  const flap = fine === 2 ? F.flap : undefined;
  if (!flap) return k.foil([rib(0), rib(1)], up, rgb, 'thin');
  // The control surface: the fin stops short of it, and it stands in the gap on its own hinge.
  const [chord, s0, s1] = flap;
  k.foil([rib(0), rib(s0 - 0.001)], up, rgb, 'thin');
  k.foil([rib(s0, chord), rib(s1, chord)], up, rgb, 'thin');
  k.foil([rib(s1 + 0.001), rib(1)], up, rgb, 'thin');
  const own = (s: number) => {
    const q = along(s);
    return { le: at(q.r + (s === s0 ? 0.012 : -0.012), q.te - chord + 0.018), te: at(q.r + (s === s0 ? 0.012 : -0.012), q.te), t: q.t * 0.6 };
  };
  k.foil([own(s0), own(s1)], up, dim(rgb, 0.8), 'thin');
}

/** A strip laid along the body at an angle about it, its ends sloped: a cable duct, an aerial on its feet. */
function strip(k: Body, P: MissilePlan, a: number, z0: number, z1: number, w: number, h: number, rgb: RGB): void {
  const out = V(Math.cos(a), Math.sin(a), 0);
  const side = V(-Math.sin(a), Math.cos(a), 0);
  const at = (z: number, r: number, s: number) => out.clone().multiplyScalar(r).addScaledVector(side, s).setZ(z);
  const [ra, rb] = [radiusAt(P, z0) - 0.01, radiusAt(P, z1) - 0.01];
  const [ta, tb] = [z0 + h * 1.6, z1 - h * 1.6];
  const [ha, hb] = [radiusAt(P, ta) + h, radiusAt(P, tb) + h];
  k.flat([at(ta, ha, -w / 2), at(tb, hb, -w / 2), at(tb, hb, w / 2), at(ta, ha, w / 2)], out, rgb);
  for (const s of [-1, 1]) k.flat([at(z0, ra, (s * w) / 2), at(z1, rb, (s * w) / 2), at(tb, hb, (s * w) / 2), at(ta, ha, (s * w) / 2)], side.clone().multiplyScalar(s), rgb);
  k.flat([at(z0, ra, -w / 2), at(z0, ra, w / 2), at(ta, ha, w / 2), at(ta, ha, -w / 2)], V(0, 0, -1), rgb);
  k.flat([at(z1, rb, -w / 2), at(z1, rb, w / 2), at(tb, hb, w / 2), at(tb, hb, -w / 2)], V(0, 0, 1), rgb);
}

/**
 * Where a launcher's two shoes hold it (m from its tail, by the plan's own shares: buildLaunchers), and so where its
 * lugs are; and how far under its axis the lug's foot comes.
 */
export const SHOES_AT = [0.2, 0.55] as const;
export const LUG_DEEP = 0.045;

export function missile(M: MissileSpec, fine: Fine, practice: boolean): Body {
  const k = new Body();
  const P = planOf(M);
  const seg = fine === 2 ? 14 : 8;
  // The body's sections: its outline's points and every band's edges, so that a band is a run of the skin's own faces.
  const bands = [...(fine ? P.bands : P.bands.filter(([a, b]) => b - a > 0.13)), ...(practice ? practiceBands(M).map(([a, b]) => [a, b, PRACTICE_RED] as const) : [])];
  const z0 = P.body[0]![0];
  const cuts = new Set<number>(P.body.map(([z]) => z));
  for (const [a, b] of bands) for (const z of [a, b]) if (z > z0) cuts.add(z);
  const st: Station[] = [...cuts].sort((a, b) => a - b).map((z) => {
    const r = radiusAt(P, z);
    return { z, w: r, y0: -r, y1: r };
  });
  const colour = (z: number): RGB => {
    let c: RGB = z > P.joint ? BOOST : SKIN;
    for (const [a, b, rgb] of bands) if (z > a && z < b) c = rgb;
    return c;
  };
  k.loft(st, seg, 1, (p) => colour(p.z), true);
  // The probe before the nose, and the nozzle behind: a lip, the bell's inside, and the dark at the end of it.
  const last = P.body[P.body.length - 1]!;
  if (fine) k.turn(V(0, 0, 0), V(0, 0, 1), [[0, 0.004], [0.05, 0.011], [P.probe - 0.04, 0.016], [P.probe, radiusAt(P, P.probe)]], fine === 2 ? 6 : 4, BARE);
  else k.turn(V(0, 0, 0), V(0, 0, 1), [[0, 0.004], [z0, 0.024]], 4, DARK);
  k.turn(V(0, 0, last[0]), V(0, 0, 1), [[0, last[1]], [0, last[1] * 0.8]], seg, BURNT);
  if (fine) k.turn(V(0, 0, last[0]), V(0, 0, 1), [[0, last[1] * 0.8], [-last[1] * 0.7, last[1] * 0.5], [-last[1] * 1.15, last[1] * 0.42]], seg, dim(BURNT, 0.55));
  k.turn(V(0, 0, last[0]), V(0, 0, 1), fine ? [[-last[1] * 1.15, last[1] * 0.42], [-last[1] * 1.15, 0.001]] : [[0, last[1] * 0.8], [0, 0.001]], seg, dim(BLACK, 0.4));
  for (const a of FIN_ANGLES) {
    fin(k, P.fins.nose, a, DARK, fine);
    fin(k, P.fins.mid, a, FIN, fine);
    if (P.fins.tail && fine) fin(k, P.fins.tail, a, DARK, fine);
    fin(k, P.fins.booster, a, FIN, fine);
  }
  if (!fine) return k;
  if (P.strips && fine === 2) for (const a of FIN_ANGLES) strip(k, P, a, P.strips[0], P.strips[1], 0.05, 0.026, FUZE);
  if (fine === 2) for (const a of [0, Math.PI]) strip(k, P, a, P.duct[0], P.duct[1], 0.075, 0.04, dim(SKIN, 0.86));
  // The lugs it hangs on its rail by.
  for (const f of SHOES_AT) {
    const z = M.length - f * M.length;
    const r = radiusAt(P, z);
    k.box(-0.055, 0.055, -r - LUG_DEEP, -r + 0.02, z - 0.13, z + 0.13, DARK);
  }
  if (fine < 2) return k;
  // The booster's own duct, the joints' rings of bolts as a proud band, and the seams laid on the skin.
  strip(k, P, Math.PI / 2, P.joint + 0.14, P.fins.booster.root[1] - 0.05, 0.06, 0.035, dim(BOOST, 0.86));
  const ring = (z: number, r: number, w: number, rgb: RGB) => k.turn(V(0, 0, z - w / 2), V(0, 0, 1), [[0, r - 0.002], [0.006, r + 0.007], [w - 0.006, r + 0.007], [w, r - 0.002]], seg, rgb, true);
  ring(P.joint, half(M.boosterD), 0.06, DARK);
  ring(last[0] - 0.34, half(M.boosterD), 0.05, DARK);
  for (const z of P.seams) {
    const r = radiusAt(P, z) + 0.002;
    k.turn(V(0, 0, z), V(0, 0, 1), [[0, r], [0.012, r]], seg, SEAM);
  }
  // The stock number on each side of the booster, and hatches along the back, each a plate a millimetre or two proud.
  for (const side of [-1, 1]) paint(k, sideFrame(side, 0, 0), numberPatches(P.number.text, P.number.h, BLACK).map((q) => ({ ...q, over: 0.003, pts: q.pts.map(([u, v]): P2 => [u - side * P.number.z, v]) })), -0.04);
  const box = (v: number, w: number, h: number, rgb: RGB, over: number) => ({ pts: [[-w / 2, v - h / 2], [w / 2, v - h / 2], [w / 2, v + h / 2], [-w / 2, v + h / 2]] as P2[], rgb, over });
  paint(k, { at: V(0, 0, 0), u: V(1, 0, 0), v: V(0, 0, -1) }, P.hatches.flatMap((z) => [box(-z, 0.17, 0.36, SEAM, 0.003), box(-z, 0.145, 0.335, dim(SKIN, 0.94), 0.006)]), -0.04);
  return k;
}
