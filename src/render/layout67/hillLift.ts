/**
 * Gull Britannia: (platforms, D134; owner, 16 Dec 2026: "Please check for 'sunken houses' and correct") a house beyond
 * the towns' 4 m grid stands on its hill, not in it.
 *
 * Inside the grid a house on a hillside stands on a shelf cut for it (src/render/layout67/hillCut.ts). Beyond it the
 * ground is the 8 m terrain, which nothing cuts (a cell of 8 m lowered for one bungalow is a quarry), and the data's
 * heights there were not taken on the same ground: at Townstal and up the A379 a third of the houses had the turf at
 * their eaves on their uphill side, and some stood wholly under it, their roofs in the grass.
 *
 * So such a house, where less than `low` of wall shows, is raised until a storey's window and its head show over the
 * highest ground along its walls (the same `show` as the shelves'), by at most `most`; its walls still reach down to the lowest ground round it, so on a
 * slope it has a taller front downhill, as the houses on these hills do. Only its heights move: the outline, its
 * number and everything the plans read from the data are as they were. Drawing, and the bake reads its roofs: a change
 * here is a bake of the grids beyond the town's (`hill`, `creek`, `harbour`, `range`). Every figure is an estimate (E).
 *
 * Pure arithmetic: the renderer (src/render/dart.ts) calls it with the town grid's spec and its surfaces.
 */
import { HILL_CUT } from './hillCut';

export interface LiftGrid {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

export const HILL_LIFT = {
  /** Wall to show over the highest ground along the walls (m): HILL_CUT's. */
  show: HILL_CUT.show,
  /** Raised by at most this (m) beyond the grid: deeper, the house is truly below its ground, or not a house (E). */
  most: 6,
  /**
   * Inside the grid, where the shelf could not be cut deep enough (a road's corridor, a neighbour's ground floor, a
   * point the cut may not reach), by at most this (m): the street fit's own limit (MAX_LIFT_M, streetFit.ts).
   */
  mostInGrid: 3.5,
  /**
   * Only a house with less than this (m) of wall over the highest ground along it is raised (the audit's "low",
   * tests/fabric/sunkenAudit.ts): one that shows a storey already keeps its heights, and its roof in the grids.
   */
  low: 2.2,
  /** The ground is read this far out from each wall (m), every metre along it. */
  out: 0.5,
} as const;

/**
 * True where `cutBehindHouses` leaves the house alone because a wall runs off the grid's samples (its `off`): beyond
 * the grid, or within half a cell of its edge.
 */
export function offTheGrid(g: LiftGrid | undefined, ring: readonly (readonly [number, number])[]): boolean {
  if (!g) return true;
  for (let i = 0; i < ring.length; i++) {
    const [ae, an] = ring[i]!;
    const [be, bn] = ring[(i + 1) % ring.length]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(be - ae, bn - an)));
    for (let s = 0; s <= steps; s++) {
      const x = (ae + ((be - ae) * s) / steps - g.e0) / g.cell - 0.5;
      const y = (an + ((bn - an) * s) / steps - g.n0) / g.cell - 0.5;
      if (!(x >= 0 && y >= 0 && x < g.nx - 1 && y < g.ny - 1)) return true;
    }
  }
  return false;
}

/**
 * How far to raise a house (m, 0 or more) whose eaves are `eaves`: so that HILL_LIFT.show of wall stands over the
 * highest ground (`ground`: a road's or a pavement's top where there is one) just outside any of its walls. `ring` is
 * counter-clockwise (e, n); `party(i)` is true for a wall with a neighbour against it, which is not read.
 */
export function hillLift(ring: readonly (readonly [number, number])[], eaves: number, ground: (e: number, n: number) => number, party: (i: number) => boolean = () => false, most: number = HILL_LIFT.most): number {
  let high = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    if (party(i)) continue;
    const [ae, an] = ring[i]!;
    const [be, bn] = ring[(i + 1) % ring.length]!;
    const len = Math.hypot(be - ae, bn - an);
    if (len < 1e-6) continue;
    const oe = (bn - an) / len;
    const on = -(be - ae) / len;
    const steps = Math.max(1, Math.ceil(len));
    for (let s = 0; s <= steps; s++) {
      const e = ae + ((be - ae) * s) / steps + oe * HILL_LIFT.out;
      const n = an + ((bn - an) * s) / steps + on * HILL_LIFT.out;
      high = Math.max(high, ground(e, n));
    }
  }
  if (!Number.isFinite(high) || high + HILL_LIFT.low <= eaves) return 0;
  return Math.min(most, Math.max(0, high + HILL_LIFT.show - eaves));
}

/**
 * The lift of every outline in `items` (undefined: left alone), as `hillLift` would give it, but the same for every
 * outline of a group that touch, and none for a group with a member `fixed` (a corner within `touch` m of another's): a pair of semis or a row raised house by
 * house had its storeys out of line at every party wall (tests/fabric/facadeAudit.test.ts, "lines up the storeys").
 */
export function groupLifts(items: readonly ({ ring: readonly (readonly [number, number])[]; eaves: number; most?: number; fixed?: boolean } | undefined)[], ground: (e: number, n: number) => number, touch = 0.5): (number | undefined)[] {
  const own = items.map((x) => (x && !x.fixed ? hillLift(x.ring, x.eaves, ground, undefined, x.most) : undefined));
  const parent = items.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const cells = new Map<string, number[]>();
  const key = (e: number, n: number) => `${Math.floor(e / touch)},${Math.floor(n / touch)}`;
  items.forEach((x, i) => {
    if (!x) return;
    for (const [e, n] of x.ring) {
      for (let de = -1; de <= 1; de++)
        for (let dn = -1; dn <= 1; dn++) {
          for (const j of cells.get(key(e + de * touch, n + dn * touch)) ?? []) {
            if (j === i) continue;
            if (items[j]!.ring.some(([e2, n2]) => Math.hypot(e2 - e, n2 - n) <= touch)) parent[find(i)] = find(j);
          }
        }
      const k = key(e, n);
      const l = cells.get(k) ?? [];
      if (!l.includes(i)) l.push(i);
      cells.set(k, l);
    }
  });
  const most = new Map<number, number>();
  // A group with a member that keeps its heights (`fixed`: a landmark, a listed house, a perch) is not raised at all.
  const held = new Set<number>();
  items.forEach((x, i) => {
    if (x?.fixed) held.add(find(i));
  });
  own.forEach((v, i) => {
    if (held.has(find(i))) return;
    if (v === undefined) return;
    const r = find(i);
    most.set(r, Math.max(most.get(r) ?? 0, v));
  });
  return own.map((v, i) => (v === undefined || held.has(find(i)) ? undefined : most.get(find(i))!));
}
