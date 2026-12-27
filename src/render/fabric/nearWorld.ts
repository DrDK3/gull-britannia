import { ADDITION_PLACES } from '../../gull/game/additions67';
import { M1 } from '../../gull/game/m1';
import type { Piece } from '../dressing/plan';
import { WALL_KINDS } from '../dressing/plan';
import type { RoadNetwork } from '../roads';
import type { NearWorld } from './nearPlan';

/**
 * Gull Britannia: (houses2) what the houses' small things (nearPlan.ts) ask of the town, answered from the roads as drawn, the
 * buildings' outlines and what else stands about: the same for the scene (src/render/dart.ts) and for the tests.
 */
export interface NearTown {
  foot: (e: number, n: number) => number;
  net?: Pick<RoadNetwork, 'surfaceAt' | 'pathLane' | 'stepsTop' | 'onCarriageway' | 'apronAt' | 'wasPavement'>;
  rings: readonly (readonly (readonly [number, number])[])[];
  dressing?: readonly Piece[];
  furniture?: readonly { e: number; n: number }[];
  /** Where the street's people stand. (edge) A function is asked once, at the first question: they settle on what is drawn, and out of the tide, after this is made. */
  standing?: readonly { e: number; n: number }[] | (() => readonly { e: number; n: number }[]);
  trees?: (e0: number, n0: number, e1: number, n1: number) => readonly { e: number; n: number; crown: number }[];
}

/** Off the edge of a footpath's strip, a thing still keeps this far (m). */
const PATH_M = 0.5;

export function nearWorld(t: NearTown): NearWorld {
  const C = 8;
  const key = (e: number, n: number) => (Math.floor(e / C) + 5000) * 100003 + Math.floor(n / C) + 5000;
  const rings = new Map<number, number[]>();
  t.rings.forEach((r, i) => {
    let e0 = Infinity, e1 = -Infinity, n0 = Infinity, n1 = -Infinity;
    for (const [e, n] of r) {
      e0 = Math.min(e0, e); e1 = Math.max(e1, e);
      n0 = Math.min(n0, n); n1 = Math.max(n1, n);
    }
    for (let a = Math.floor((e0 - 1) / C); a <= Math.floor((e1 + 1) / C); a++) for (let b = Math.floor((n0 - 1) / C); b <= Math.floor((n1 + 1) / C); b++) {
      const k = (a + 5000) * 100003 + b + 5000;
      (rings.get(k) ?? rings.set(k, []).get(k)!).push(i);
    }
  });
  const points = new Map<number, [number, number, number][]>();
  const put = (e: number, n: number, r: number) => {
    const k = key(e, n);
    (points.get(k) ?? points.set(k, []).get(k)!).push([e, n, r]);
  };
  for (const p of t.dressing ?? []) if (!WALL_KINDS.has(p.kind) && p.kind !== 'roof') put(p.e, p.n, 1.2);
  for (const p of t.furniture ?? []) put(p.e, p.n, 0.6);
  let standing = t.standing;
  for (const p of Object.values(ADDITION_PLACES)) put(p.e, p.n, 6);
  // File 1 is played in Bayard's Cove, from the sentry's table to the bakery's windowsill: nothing of ours stands on his round.
  for (const p of [M1.table, M1.barrel, M1.corner, M1.sill]) put(p.e, p.n, 7);
  return {
    foot: t.foot,
    // handoff: (plots12) The strip a loose pavement was taken from too, or a front's railings come out to the tar and the parked cars.
    way: (e, n) => !!t.net && (t.net.surfaceAt(e, n, true) !== undefined || t.net.wasPavement(e, n) || t.net.apronAt(e, n) !== undefined || t.net.stepsTop(e, n) !== undefined || t.net.pathLane(e, n, PATH_M) !== undefined),
    carriageway: (e, n) => !!t.net?.onCarriageway(e, n),
    built: (e, n, r) => {
      for (const i of rings.get(key(e, n)) ?? []) {
        const ring = t.rings[i]!;
        let inside = false;
        for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
          const [e0, n0] = ring[b]!;
          const [e1, n1] = ring[a]!;
          if (n0 > n !== n1 > n && e < ((e1 - e0) * (n - n0)) / (n1 - n0) + e0) inside = !inside;
          if (r > 0) {
            const l2 = (e1 - e0) ** 2 + (n1 - n0) ** 2 || 1;
            const f = Math.max(0, Math.min(1, ((e - e0) * (e1 - e0) + (n - n0) * (n1 - n0)) / l2));
            if (Math.hypot(e - e0 - (e1 - e0) * f, n - n0 - (n1 - n0) * f) < r) return true;
          }
        }
        if (inside) return true;
      }
      return false;
    },
    clear: (e, n, r) => {
      if (standing) for (const p of typeof standing === 'function' ? standing() : standing) put(p.e, p.n, 0.5);
      standing = undefined;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [pe, pn, pr] of points.get(key(e + a * C, n + b * C)) ?? []) if (Math.hypot(pe - e, pn - n) < pr + r) return false;
      for (const x of t.trees?.(e - 6, n - 6, e + 6, n + 6) ?? []) if (Math.hypot(x.e - e, x.n - n) < 0.38 * x.crown + r) return false;
      return true;
    },
  };
}
