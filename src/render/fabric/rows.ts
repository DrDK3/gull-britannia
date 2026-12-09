/**
 * Houses in a row share their storey lines (owner, 9 Dec 2026: windows "misaligned across a row of buildings").
 *
 * Each building counts its storeys from its own datum (src/render/fabric/streetFit.ts: its street's pavement, or its
 * base where it has no street) at its own storey height (the data's floor count). Two houses side by side on one front
 * therefore had sills and string courses out by a part of a storey where nothing in the ground explained it.
 *
 * As the town is built, each ordinary building's fronts are kept here. A building whose front goes straight on from a
 * neighbour's already built takes the neighbour's storey height (when within MAX_STOREY_FIX of its own) and the
 * neighbour's datum moved by the difference in the ground along the two fronts (when within MAX_DATUM_FIX of its own):
 * on a level street their storey lines are one line; where the street rises, the next house's floors rise with it.
 * Only what is drawn changes (no height, no roof, no collision): the windows, doors and courses.
 *
 * Pure: used by src/render/dart.ts, measured by tests/fabric/facadeAudit.test.ts.
 */

/** A datum is moved by at most this to line up with a neighbour's (m): more is a house that truly stands apart. */
export const MAX_DATUM_FIX = 0.9;
/** A storey height is changed by at most this to match a neighbour's (m). */
export const MAX_STOREY_FIX = 0.5;
/** Ends this close (m), edges turning less than this (degrees), are one front. */
const TOUCH_M = 0.15;
const TURN_DEG = 8;

interface Front {
  a: readonly [number, number];
  b: readonly [number, number];
  ue: number;
  un: number;
  len: number;
  /** Datum and storey height of its building (m), the ground in front of it (m ODN, mean of its two ends). */
  datum: number;
  storey: number;
  ground: number;
}

export interface RowEdge {
  a: readonly [number, number];
  b: readonly [number, number];
  /** The ground it faces (m ODN, mean of its two ends). */
  ground: number;
  /** The building's main street front. */
  main: boolean;
}

export class Rows {
  private readonly grid = new Map<string, Front[]>();

  private static key(x: number, y: number): string {
    return `${Math.floor(x / 4)},${Math.floor(y / 4)}`;
  }

  private near(p: readonly [number, number]): Front[] {
    const out: Front[] = [];
    const x = Math.floor(p[0] / 4);
    const y = Math.floor(p[1] / 4);
    for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) out.push(...(this.grid.get(`${i},${j}`) ?? []));
    return out;
  }

  /**
   * The datum and storey height a building should be drawn with, given its own and its windowed edges: those of the
   * first neighbour whose front its own goes straight on from (its main front's neighbour first), else its own.
   */
  align(edges: readonly RowEdge[], datum: number, storey: number, maxDatum: number): { datum: number; storey: number } {
    const cosT = Math.cos((TURN_DEG * Math.PI) / 180);
    const order = [...edges].sort((x, y) => Number(y.main) - Number(x.main) || Math.hypot(y.b[0] - y.a[0], y.b[1] - y.a[1]) - Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]));
    for (const e of order) {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      if (len < 1.5) continue;
      const ue = (e.b[0] - e.a[0]) / len;
      const un = (e.b[1] - e.a[1]) / len;
      for (const p of [e.a, e.b]) {
        for (const f of this.near(p)) {
          if (f.ue * ue + f.un * un < cosT) continue;
          const touches = Math.hypot(f.b[0] - e.a[0], f.b[1] - e.a[1]) < TOUCH_M || Math.hypot(f.a[0] - e.b[0], f.a[1] - e.b[1]) < TOUCH_M;
          if (!touches) continue;
          const s = Math.abs(f.storey - storey) <= MAX_STOREY_FIX ? f.storey : storey;
          const d = f.datum + (e.ground - f.ground);
          if (Math.abs(d - datum) > MAX_DATUM_FIX || d > maxDatum) {
            if (s !== storey) return { datum, storey: s };
            continue;
          }
          return { datum: d, storey: s };
        }
      }
    }
    return { datum, storey };
  }

  /** Keep a building's windowed fronts for its neighbours to line up with. */
  add(edges: readonly RowEdge[], datum: number, storey: number): void {
    for (const e of edges) {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      if (len < 1.5) continue;
      const f: Front = { a: e.a, b: e.b, ue: (e.b[0] - e.a[0]) / len, un: (e.b[1] - e.a[1]) / len, len, datum, storey, ground: e.ground };
      for (const p of [e.a, e.b]) {
        const k = Rows.key(p[0], p[1]);
        const l = this.grid.get(k);
        if (l) {
          if (!l.includes(f)) l.push(f);
        } else this.grid.set(k, [f]);
      }
    }
  }
}
