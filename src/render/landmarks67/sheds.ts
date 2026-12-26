import type { Kit } from '../landmarks';
import { insideRing } from '../landmarks';
import { Bits } from './close';
import { Front, ccw } from './front';
import { IRON, downpipe, flat, frameOf, gutter } from './trim';

/**
 * Gull Britannia: (bays) the working sheds of both banks as sheds: the College's boathouses and the timber sheds at
 * Sandquay, the yard's long, pink and yellow sheds, the upper sheds of Noss and the boatyard at the head of Old Mill
 * Creek were plain slabs under a roof. Each has what such a building had: sliding doors of upright boards hung from a rail
 * that runs past the opening, a wicket in one leaf, a row of high lights under the eaves, louvres in the gables, gutters
 * and downpipes, and sometimes a painted number. Nothing at hand says which doors any of them had: the kinds are the
 * period's, their places and sizes are guesses (E).
 *
 * Drawing only: nothing stands more than 0.2 m off the wall, and the walls, roofs and grids are as they were.
 */
type Ground = (e: number, n: number) => number;
type Ring = readonly (readonly [number, number])[];

interface Door {
  /** The bearing its wall faces, and where along that wall its middle is (0 to 1). */
  faces: number;
  at?: number;
  w: number;
  /** Its height (m): kept under the eaves, or under the gable's slope. */
  h?: number;
  wicket?: boolean;
  /** A number painted beside it. */
  number?: number;
}
export interface Shed {
  id: string;
  door: number;
  trim: number;
  doors: readonly Door[];
  /** Walls (by bearing) that have high lights: every long one when it is not said. */
  lights?: readonly number[];
  /** Along a wall (by bearing), stretches (0 to 1) that something else already stands on. */
  taken?: readonly { faces: number; from: number; to: number }[];
  /** The gable ends, for louvres. */
  gables?: readonly number[];
}

const GREEN = 0x2f4a3c;
const WHITE = 0xe9e6da;
const NAVY = 0x33424f;
const RUST = 0x5a3a30;
const PANE = 0x26313c;
const TAR = 0x2b2e2d;

export const SHEDS: readonly Shed[] = [
  { id: 'sandquay-boathouse-1', door: NAVY, trim: WHITE, gables: [93, 272], doors: [{ faces: 93, w: 6.4, h: 3.9, wicket: true, number: 1 }, { faces: 183, at: 0.8, w: 3.4 }] },
  { id: 'sandquay-boathouse-2', door: NAVY, trim: WHITE, gables: [154, 334], doors: [{ faces: 64, at: 0.18, w: 4.6, number: 2 }, { faces: 64, at: 0.5, w: 4.6, wicket: true, number: 3 }, { faces: 64, at: 0.82, w: 4.6, number: 4 }, { faces: 154, w: 6.4, h: 4.2, wicket: true }] },
  { id: 'sandquay-shed-1', door: 0x24382e, trim: WHITE, doors: [{ faces: 73, at: 0.42, w: 4.6, wicket: true }, { faces: 161, w: 3.2 }] },
  { id: 'sandquay67-long-shed-grey', door: 0x3d4a45, trim: WHITE, gables: [154, 334], doors: [], lights: [64], taken: [{ faces: 64, from: 0.22, to: 0.38 }, { faces: 64, from: 0.67, to: 0.83 }] },
  { id: 'sandquay67-long-shed-cream', door: 0x3d4a45, trim: GREEN, gables: [154, 334], doors: [], lights: [64], taken: [{ faces: 64, from: 0.22, to: 0.38 }, { faces: 64, from: 0.67, to: 0.83 }] },
  { id: 'sandquay67-pink-shed', door: 0x3d4a45, trim: WHITE, doors: [], lights: [154, 334] },
  { id: 'sandquay67-yellow-shed', door: RUST, trim: WHITE, doors: [], lights: [154, 334] },
  { id: 'noss-works-upper-1', door: 0x3a4240, trim: 0x9aa09c, gables: [43, 217], doors: [{ faces: 217, w: 5.4, h: 3.8, wicket: true, number: 7 }, { faces: 128, at: 0.3, w: 4 }] },
  { id: 'noss-works-upper-2', door: 0x3a4240, trim: 0x9aa09c, doors: [{ faces: 39, at: 0.5, w: 5, wicket: true, number: 8 }, { faces: 219, at: 0.5, w: 3.6 }] },
  // (blocks, D372) the brick shed by the hall, its river gable and the yard's side.
  { id: 'noss-shed', door: 0x3a4240, trim: 0xb9b5a6, gables: [285, 104], doors: [{ faces: 285, w: 6.2, h: 4.2, wicket: true, number: 6 }, { faces: 18, at: 0.3, w: 4.4 }], lights: [198, 18] },
  { id: 'creek-yard-boathouse', door: GREEN, trim: 0xb9b5a6, doors: [{ faces: 41, at: 0.5, w: 1.1 }] },
  { id: 'creek-yard-shed-1', door: TAR, trim: 0x8f8a7c, gables: [312, 132], doors: [{ faces: 132, w: 4, h: 3.4, wicket: true }] },
  { id: 'creek-yard-shed-2', door: TAR, trim: 0x8f8a7c, gables: [309, 133], doors: [{ faces: 133, w: 3.8, h: 3 }] },
  { id: 'creek-yard-shed-4', door: TAR, trim: 0x8f8a7c, gables: [323, 143], doors: [{ faces: 143, w: 4, h: 2.6 }] },
];

/** Seven strokes of a stencil: which are down for each figure (top, right upper, right lower, foot, left lower, left upper, bar). */
const FIGURES = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];

/** A stencilled figure 0.8 m high (times `size`), its foot at (x, y). */
export function figure(b: Bits, x: number, y: number, k: number, z: number, size = 1): void {
  const [w, h, s] = [0.42 * size, 0.8 * size, 0.09 * size];
  const on = FIGURES[k % 10]!;
  const strokes: [number, number, number, number][] = [[0, w, h - s, h], [w - s, w, h / 2, h], [w - s, w, 0, h / 2], [0, w, 0, s], [0, s, 0, h / 2], [0, s, h / 2, h], [0, w, h / 2 - s / 2, h / 2 + s / 2]];
  strokes.forEach(([x0, x1, y0, y1], i) => {
    if (on[i] === '1') b.quad([x + x0, y + y0, z], [x + x1, y + y0, z], [x + x1, y + y1, z], [x + x0, y + y1, z]);
  });
}

const off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

export function dressShed(kit: Kit, s: Shed, ring: Ring, eaves: number, ground: Ground, others: readonly { r: Ring }[]): void {
  const K = kit.thin;
  const pts = ccw(ring as [number, number][]);
  pts.forEach((p, i) => {
    const F = new Front(p, pts[(i + 1) % pts.length]!);
    const L = F.length;
    if (L < 2) return;
    const face = F.bearingDeg + 90;
    const is = (d: number) => off(face, d) < 6;
    const hidden = (u: number) => { const [e, n] = F.en(u, 0.5); return others.some((o) => insideRing(o.r as [number, number][], e, n)); };
    const g = (u: number) => Math.max(ground(...F.en(u, 0.3)), ground(...F.en(u, 0.8)));
    const gable = !!s.gables?.some(is);
    const M = frameOf(F);
    const taken: [number, number][] = (s.taken ?? []).filter((t) => is(t.faces)).map((t) => [t.from * L, t.to * L]);
    for (const d of s.doors) {
      if (!is(d.faces)) continue;
      const u = (d.at ?? 0.5) * L;
      const y = Math.max(g(u - d.w / 2), g(u), g(u + d.w / 2));
      // Under the painted board along the eaves, or in a gable under the slope (three in ten at least).
      const room = eaves - 0.5 - y + (gable ? Math.max(0, L / 2 - d.w / 2 - 0.4) * 0.3 : 0);
      const h = Math.min(d.h ?? 3.2, room);
      if (h < 1.9 || hidden(u)) continue;
      const w = Math.min(d.w, L - 1);
      taken.push([u - w - 0.2, u + w + 0.2]);
      const slides = w > 2;
      // Two leaves, one a hand before the other, on a rail that carries on to where they slide.
      flat(K, F, u, y, 0.03, w + 0.24, h + 0.1, s.trim);
      F.box(K, u - w / 4, y + 0.04, 0.07, w / 2 + (slides ? 0.05 : 0), h - 0.04, 0.05, s.door);
      F.box(K, u + w / 4, y + 0.04, slides ? 0.11 : 0.07, w / 2 + (slides ? 0.05 : 0), h - 0.04, 0.05, s.door);
      if (slides) F.box(K, u, y + h + 0.02, 0.09, Math.min(w * 1.9, 2 * Math.min(u, L - u) - 0.3), 0.13, 0.16, IRON);
      const n = new Bits();
      const iron = new Bits();
      for (const [x0, x1, z] of [[u - w / 2, u, 0.095], [u, u + w / 2, slides ? 0.135 : 0.095]] as const) {
        const boards = Math.max(3, Math.round((x1 - x0) / 0.19));
        for (let k = 0; k < boards; k++) n.box(x0 + ((x1 - x0) * k) / boards + 0.012, x0 + ((x1 - x0) * (k + 1)) / boards - 0.012, y + 0.06, y + h - 0.02, z, z + 0.014);
        for (const q of [0.12, 0.5, 0.88]) n.box(x0 + 0.04, x1 - 0.04, y + h * q - 0.08, y + h * q + 0.08, z, z + 0.035);
        if (slides) for (const q of [0.2, 0.8]) iron.box(x0 + (x1 - x0) * q - 0.05, x0 + (x1 - x0) * q + 0.05, y + h - 0.25, y + h + 0.12, z + 0.02, z + 0.07);
        iron.box(x1 === u ? u - 0.16 : u + 0.1, x1 === u ? u - 0.1 : u + 0.16, y + 1.0, y + 1.3, z + 0.02, z + 0.08);
      }
      if (d.wicket && w > 3) {
        const c = u + w / 4;
        flat(K, F, c, y + 0.18, 0.173, 0.86, Math.min(1.85, h - 0.4), 0x1b1f1e);
        n.box(c - 0.37, c + 0.37, y + 0.22, y + Math.min(1.99, h - 0.26), 0.174, 0.19);
        iron.box(c - 0.31, c - 0.25, y + 1.05, y + 1.2, 0.19, 0.23);
      }
      n.add(K.close, M, s.door);
      iron.add(K.close, M, IRON);
      if (d.number !== undefined && u + w / 2 + 1.3 < L) {
        const b = new Bits();
        figure(b, u + w / 2 + 0.5, y + 1.3, d.number, 0.035);
        b.add(K, M, IRON);
      }
    }
    const lit: [number, number][] = [];
    // High lights under the eaves: every 3.2 m or so, where there is wall for them.
    const long = s.lights ? s.lights.some(is) : !gable && L > 9;
    if (long) {
      const count = Math.floor((L - 0.8) / 3.1);
      for (let k = 0; k < count; k++) {
        const u = (L * (k + 0.5)) / count;
        const top = eaves - 0.5;
        const h = Math.min(0.85, top - g(u) - 1.2);
        const w = 1.7;
        if (h < 0.4 || hidden(u) || taken.some(([a, b]) => u + w / 2 > a && u - w / 2 < b)) continue;
        lit.push([u - w / 2 - 0.25, u + w / 2 + 0.25]);
        flat(K, F, u, top - h - 0.07, 0.045, w + 0.16, h + 0.14, s.trim);
        flat(K, F, u, top - h, 0.062, w, h, PANE);
        new Bits().bars(u - w / 2, u + w / 2, top - h, top, 4, h > 0.6 ? 2 : 1, 0.035, 0.062, 0.085).box(u - w / 2 - 0.12, u + w / 2 + 0.12, top - h - 0.13, top - h - 0.06, 0.03, 0.14, true).add(K.close, M, s.trim);
      }
    }
    if (gable) {
      // Louvres up in the gable, over whatever door there is.
      const w = Math.min(1.3, L * 0.12);
      const y = eaves + Math.min(1.1, (L / 2) * 0.16);
      if (!hidden(L / 2)) {
        flat(K, F, L / 2, y, 0.045, w + 0.16, 0.86, s.trim);
        flat(K, F, L / 2, y + 0.08, 0.062, w, 0.7, 0x23262a);
        const b = new Bits();
        for (let k = 0; k < 6; k++) b.box(L / 2 - w / 2, L / 2 + w / 2, y + 0.1 + k * 0.115, y + 0.16 + k * 0.115, 0.06, 0.1, true);
        b.add(K.close, M, s.trim);
      }
    } else if (L > 4) {
      gutter(K, F, 0.05, L - 0.05, eaves - 0.12, 0.1, IRON);
      const pipes = Math.max(2, Math.round(L / 13) + 1);
      for (let k = 0; k < pipes; k++) {
        let u = 0.3 + ((L - 0.6) * k) / (pipes - 1);
        // Beside a light, not down over it.
        const over = lit.find(([a, b]) => u > a && u < b);
        if (over) u = u - over[0] < over[1] - u ? over[0] : over[1];
        if (u < 0.1 || u > L - 0.1) continue;
        if (!hidden(u) && eaves - g(u) > 1.2 && !taken.some(([a, b]) => u > a && u < b)) downpipe(K, F, u, g(u) + 0.1, eaves - 0.1, IRON);
      }
    }
  });
}
