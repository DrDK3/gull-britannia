import { listedData, listedHouse } from '../fabric/listed';
import { fitBuilding, perched, type Surfaces } from '../fabric/streetFit';
import { landmarkFor, notABuilding } from '../landmarks';
import { MOORED_SHIPS } from '../period/street';
import type { CutBuilding } from './hillCut';

/**
 * Gull Britannia: the outlines `cutBehindHouses` (./hillCut.ts) leaves alone: a landmark stands on its own ground (the
 * castle's rock, the fort's yard, a church in its churchyard: St Petrox wants its own platform, with File 6's flights
 * in hand), and what is no building (a ship, a pier) has no shelf.
 */
export const hillCutSkips = (b: { r: readonly (readonly [number, number])[]; n?: string | null }): boolean =>
  !!landmarkFor(b.r) || notABuilding(b.r) || MOORED_SHIPS.has(b.n ?? '');

interface Outline {
  r: readonly (readonly [number, number])[];
  b: number;
  t: number;
  e?: number;
  s?: string;
  d?: number;
  w?: string;
  k?: number;
  n?: string | null;
}

/**
 * The houses a shelf is cut for, each with its eaves *as built*: a listed house at its entry's heights
 * (src/render/fabric/listed.ts), a flat-topped outline at its top, and every house raised as the builder raises it
 * where its street front would have its eaves at the pavement (`fitBuilding`'s lift, src/render/fabric/streetFit.ts).
 * On the data's eaves alone a low house on a quay was dug round by the height of its lift: a pit in the hardstanding.
 * Each has its ground floor too (`datum`), where it has a street front or its entry gives one.
 * `s` is the ground as the roads left it, with their surfaces. The builder's own heights are not changed here.
 */
export function housesToCut(buildings: readonly Outline[], s: Surfaces, era1967 = true): CutBuilding[] {
  const out: CutBuilding[] = [];
  buildings.forEach((b0, idx) => {
    if (b0.r.length < 3 || hillCutSkips(b0)) return;
    const own = era1967 ? listedHouse(b0.k ?? idx) : undefined;
    const b = own ? listedData(b0, own) : b0;
    const ring = b.r;
    let area = 0;
    for (let i = 0; i < ring.length; i++) area += ring[i]![0] * ring[(i + 1) % ring.length]![1] - ring[(i + 1) % ring.length]![0] * ring[i]![1];
    const ccw = area >= 0;
    const pts = ccw ? ring : [...ring].reverse();
    const flags = b.w ? (ccw ? [...b.w] : [...b.w].reverse().slice(1).concat([...b.w].reverse()[0]!)) : [];
    const eaves0 = b.s ? (b.e ?? b.t) : b.t;
    const fit = fitBuilding({ ring: pts, b: b.b, eaves: eaves0, t: b.t, party: (i) => flags[i] === '1' }, s, perched(pts));
    // Its ground floor, where it has a street front or its entry gives one (HILL_CUT.guard keeps the ground beside it).
    const datum = own?.datum ?? (fit.main >= 0 ? fit.datum : undefined);
    out.push({ r: ring, b: b.b, t: b.t + fit.lift, e: eaves0 + fit.lift, ...(datum !== undefined ? { datum } : {}) });
  });
  return out;
}
