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
/** Storey lines this far out of line (m) still read as one line from the street. */
export const ROW_SLACK = 0.28;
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
  /** Gull Britannia: (storeys) the house it is of (`agreeFloors`). */
  of?: Floors;
}

export interface RowEdge {
  a: readonly [number, number];
  b: readonly [number, number];
  /** The ground it faces (m ODN, mean of its two ends). */
  ground: number;
  /** The building's main street front. */
  main: boolean;
}

/**
 * How many rows of sash windows a front shows (src/render/fabric/facade.ts, "openings", in its 2.8 m storey units):
 * a row's sill 0.4 m clear of the ground (0.17 of a storey up), its head (0.85 of a storey, 0.72 on the top floor)
 * 0.25 m under the eaves. `ground` and `eaves` in m ODN, `datum` and `storey` in m.
 */
export function windowRows(ground: number, datum: number, storey: number, eaves: number): number {
  const S = 2.8;
  const k = S / storey;
  const z = (eaves - datum) * k;
  const g = (ground - datum) * k;
  const top = Math.floor((z - 0.25) / S - 0.72);
  const bottom = Math.max(0, Math.ceil((g + 0.4) / S - 0.17));
  return Math.max(0, top - bottom + 1);
}

export class Rows {
  private readonly grid = new Map<number, Front[]>();

  private static key(x: number, y: number): number {
    return Rows.cell(Math.floor(x / 4), Math.floor(y / 4));
  }

  /** A 4 m cell's key: a number, not a string (loadtime: some thousands of fronts, nine cells each). */
  private static cell(i: number, j: number): number {
    return i * 1048576 + j;
  }

  private near(p: readonly [number, number]): Front[] {
    const out: Front[] = [];
    const x = Math.floor(p[0] / 4);
    const y = Math.floor(p[1] / 4);
    for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) {
      const cell = this.grid.get(Rows.cell(i, j));
      if (cell) for (const f of cell) out.push(f);
    }
    return out;
  }

  /**
   * The datum and storey height a building should be drawn with, given its own and its windowed edges: those of the
   * first neighbour whose front its own goes straight on from (its main front's neighbour first), else its own.
   */
  align(edges: readonly RowEdge[], datum: number, storey: number, eaves: number): { datum: number; storey: number } {
    const cosT = Math.cos((TURN_DEG * Math.PI) / 180);
    const maxDatum = eaves - 2.4;
    // A change that would cost any front a row of windows (the top row's head pushed over the eaves, the bottom
    // row's sill into the ground) is not made: a front with fewer windows reads worse than one a little out of line.
    const keeps = (d: number, s: number) => edges.every((e) => windowRows(e.ground, d, s, eaves) >= windowRows(e.ground, datum, storey, eaves));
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
          const line = f.datum + (e.ground - f.ground);
          // On the neighbour's line, or as near it as the windows allow (within ROW_SLACK, the eye does not see it).
          const toOwn = Math.sign(datum - line);
          const d = [0, 0.1, 0.2, ROW_SLACK].map((k) => line + toOwn * Math.min(k, Math.abs(datum - line))).find((x) => keeps(x, s)) ?? line;
          if (Math.abs(d - datum) > MAX_DATUM_FIX || d > maxDatum || !keeps(d, s)) {
            if (s !== storey && keeps(datum, s)) return { datum, storey: s };
            continue;
          }
          return { datum: d, storey: s };
        }
      }
    }
    return { datum, storey };
  }

  /**
   * Gull Britannia: (walls12) how many of the fronts a house's own go straight on from (of those already built) its floors would be
   * out of line with, as tests/fabric/facadeAudit.ts counts them.
   */
  outOfLine(edges: readonly RowEdge[], datum: number, storey: number, eaves: number): number {
    const cosT = Math.cos((TURN_DEG * Math.PI) / 180);
    const seen = new Set<Front>();
    let out = 0;
    for (const e of edges) {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      if (len < 1.5) continue;
      for (const p of [e.a, e.b]) for (const f of this.near(p)) {
        if (seen.has(f) || (f.ue * (e.b[0] - e.a[0]) + f.un * (e.b[1] - e.a[1])) / len < cosT) continue;
        if (Math.hypot(f.b[0] - e.a[0], f.b[1] - e.a[1]) >= TOUCH_M && Math.hypot(f.a[0] - e.b[0], f.a[1] - e.b[1]) >= TOUCH_M) continue;
        seen.add(f);
        // (On the same lines, or a whole storey apart on them, a level terrace's houses are in line whatever the ground does.)
        const apart = (datum - f.datum) / storey;
        if (Math.abs(storey - f.storey) < 1e-3 && Math.abs(apart) < 1.5 && Math.abs(apart - Math.round(apart)) * storey < 1e-3) continue;
        for (let k = 1; datum + k * storey < eaves - 0.5; k++) {
          const y = datum + k * storey - (e.ground - f.ground) - f.datum;
          const m = Math.round(y / f.storey);
          if (m >= 1 && Math.abs(y - m * f.storey) > ROW_SLACK) {
            out++;
            break;
          }
        }
      }
    }
    return out;
  }

  /** Gull Britannia: (storeys) the houses whose fronts a house's own go straight on from, each with the ground's step to its own. */
  touching(h: Floors): { of: Floors; step: number; weight: number }[] {
    const cosT = Math.cos((TURN_DEG * Math.PI) / 180);
    const out: { of: Floors; step: number; weight: number }[] = [];
    for (const e of h.edges) {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      if (len < 1.5) continue;
      for (const p of [e.a, e.b]) {
        for (const f of this.near(p)) {
          if (!f.of || f.of === h || (f.ue * (e.b[0] - e.a[0]) + f.un * (e.b[1] - e.a[1])) / len < cosT) continue;
          if (Math.hypot(f.b[0] - e.a[0], f.b[1] - e.a[1]) >= TOUCH_M && Math.hypot(f.a[0] - e.b[0], f.a[1] - e.b[1]) >= TOUCH_M) continue;
          out.push({ of: f.of, step: e.ground - f.ground, weight: f.of.weight * (e.main ? 3 : 1) });
        }
      }
    }
    return out;
  }

  /** Keep a building's windowed fronts for its neighbours to line up with. */
  add(edges: readonly RowEdge[], datum: number, storey: number, of?: Floors): void {
    for (const e of edges) {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      if (len < 1.5) continue;
      const f: Front = { a: e.a, b: e.b, ue: (e.b[0] - e.a[0]) / len, un: (e.b[1] - e.a[1]) / len, len, datum, storey, ground: e.ground, ...(of ? { of } : {}) };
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

/** Gull Britannia: (storeys) a house as `agreeFloors` takes it. */
export interface Floors {
  edges: readonly RowEdge[];
  /** Its floors: its own to begin with, and then those agreed. */
  datum: number;
  storey: number;
  /** Its storeys, if its height is the builder's to give (src/render/fabric/streets67.ts); else its floors stay as they are. */
  raised?: number;
  /** How much it matters to meet its floors. */
  weight: number;
}

/** A raised house's ground floor is at most this from its own (m): a step or so either way from its pavement and no more. */
export const MAX_RAISED_SHIFT = 0.6;
/** What it costs to let a floor down below the house's own pavement, where a neighbour out of line costs one: the front's door may go with it. */
const LET_DOWN_COST = 1.5;

/**
 * Gull Britannia: (storeys) the floors of the houses whose heights are the builder's to give, agreed with their neighbours'
 * before any house is built, whichever of two has the lower number. Each in turn takes, of its own floors, each
 * neighbour's and those half way between two of these, the ones that meet the most neighbours'; and so four times round.
 */
export function agreeFloors(houses: readonly Floors[]): void {
  const rows = new Rows();
  for (const h of houses) rows.add(h.edges, h.datum, h.storey, h);
  const raised = houses.filter((h) => h.raised).map((h) => ({ h, own: { datum: h.datum, storey: h.storey }, by: rows.touching(h) }));
  for (let round = 0; round < 4; round++) for (const { h, own, by } of raised) {
    // (Counted from the neighbour's floor nearest its own ground floor: beside a house let down the hill, an upper one.)
    const lines = [own, ...by.map((x) => ({ datum: x.of.datum + x.step + Math.round((own.datum - x.of.datum - x.step) / x.of.storey) * x.of.storey, storey: x.of.storey }))];
    const tries = [...lines];
    for (let i = 0; i < lines.length; i++) for (let j = 0; j < i; j++) tries.push({ datum: (lines[i]!.datum + lines[j]!.datum) / 2, storey: (lines[i]!.storey + lines[j]!.storey) / 2 });
    // Each of them again from its own pavement: a door stands on the ground only if the floor is not let down below it.
    for (const t of [...tries]) if (t.datum < own.datum) tries.push({ datum: own.datum, storey: t.storey });
    let least = Infinity;
    let best = own;
    for (const t of tries) {
      if (Math.abs(t.datum - own.datum) > MAX_RAISED_SHIFT || Math.abs(t.storey - own.storey) > MAX_STOREY_FIX) continue;
      let cost = 0.05 * Math.abs(t.datum - own.datum) + 0.05 * Math.abs(t.storey - own.storey) + (t.datum < own.datum - 0.001 ? LET_DOWN_COST : 0);
      for (const x of by) {
        let off = 0;
        for (let k = 1; k < h.raised!; k++) {
          const y = t.datum + k * t.storey - x.of.datum - x.step;
          off = Math.max(off, Math.abs(y - Math.round(y / x.of.storey) * x.of.storey));
        }
        cost += x.weight * (off > ROW_SLACK ? 1 + off : 0.2 * off);
      }
      if (cost < least - 1e-9) [least, best] = [cost, t];
    }
    h.datum = best.datum;
    h.storey = best.storey;
  }
}
