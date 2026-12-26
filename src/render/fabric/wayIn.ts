import { doorBaysOn, rampDoorBayOn } from './bays';
import { hash01, profileAt, type P2 } from './streetFit';

/**
 * Gull Britannia: (walls12, H-8, D217, D378) every house has a way in. The doors' own rule (src/render/dart.ts, bays.ts) gives a
 * house's main street front one where the ground is level with its floor, and any other wall one by chance; what was left was
 * more than half the town with no door on any wall. A house the rule leaves without gets one here: on a street wall if any
 * will take it, else on the wall nearest a road or a path. The ground decides: its threshold on the ground or up steps to it,
 * never into a bank, over the water, on the railway or against a neighbour's wall. Where nothing will take a door there is
 * none. A rule, not a record. Drawing only.
 */

/** The most steps up to a door this rule gives (m). */
export const WAY_IN_STEPS_M = 1.5;
/** And on its street, for a house with no other door (Kingswear's terrace over the yard). */
export const STREET_STEPS_M = 1.9;
/** Nothing of a neighbour's stands within this of the door (m). */
export const WAY_IN_CLEAR_M = 0.9;
/** The ground may stand this much over the threshold at most (m): the wall's rule reads the highest point a stride round, not the doormat. */
export const SILL_UNDER_M = 0.08;
/** A shed is let alone (m² on the plan). */
export const WAY_IN_AREA = 20;

/** Houses whose door is drawn by a file of its own, or whose list entry says where it is not: by number, or number and house of a row. */
const DRAWN: ReadonlySet<string> = new Set<string>([
  '3820', '3510', '2838', '2580', '3008', '3177', '3684', '3670', // porches, a Gothic doorway, a carriage entrance (listed.ts)
  '2719', '2569', '2608', '3338', '3139', '3174', '2890', // the inns (ownWalls.ts KIT_DOOR); the Dolphin has a side door besides
  '1909', '5330', '2925', '3092', '2872', '3000', '3539', // was67Kit.ts
]);
export const doorDrawn = (num: number, house?: number): boolean => DRAWN.has(String(num)) || (house !== undefined && DRAWN.has(`${num}:${house}`));

export interface WayInWall {
  edge: number;
  street: boolean;
  p0: P2;
  p1: P2;
  /** Where the wall starts along its run, and the run's length (m). */
  from: number;
  runLen: number;
  gable: boolean;
  /** What the kit hung on the house (nearPlan.ts NearWall.hung): no door behind a bay. */
  hung?: Float32Array;
}

export interface WayInWorld {
  /** The ground along a wall as its door must believe it (streetFit.ts faceProfile). */
  profile(a: P2, b: P2): readonly (readonly [number, number])[];
  /** The ground at a point, the higher of the survey's and the drawn (m ODN). */
  groundAt(e: number, n: number): number;
  /** Does a neighbour stand before this piece of wall, within `m`? */
  beside(a: P2, b: P2, m: number): boolean;
  /** Water, a railway: no door opens on it. */
  barred(e: number, n: number): boolean;
  /** A road, a pavement or a path. */
  way(e: number, n: number): boolean;
}

/** Does anything the kit hung on the house stand before a door at `u` along the wall? */
function standsBefore(w: WayInWall, a: P2, len: number, u: number, datum: number): boolean {
  const T = w.hung!;
  const [de, dn] = [(w.p1[0] - w.p0[0]) / len, (w.p1[1] - w.p0[1]) / len];
  for (let i = 0; i + 8 < T.length; i += 9) {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 9; k += 3) {
      const [e, n] = [T[i + k]! - a[0], -T[i + k + 2]! - a[1]];
      [e * de + n * dn, e * dn - n * de, T[i + k + 1]!].forEach((x, q) => {
        lo[q] = Math.min(lo[q]!, x);
        hi[q] = Math.max(hi[q]!, x);
      });
    }
    if (hi[0]! > u - 0.62 && lo[0]! < u + 0.62 && hi[1]! > 0.05 && lo[1]! < 1.2 && hi[2]! > datum + 0.1 && lo[2]! < datum + 2.2) return true;
  }
  return false;
}

/** The bays of a wall that will take a door, the most fitting first. */
export function baysThatTake(w: WayInWall, datum: number, eaves: number, world: WayInWorld, steps = WAY_IN_STEPS_M): { k: number; steps: number }[] {
  const len = Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]);
  if (len < 1.2) return [];
  const prof = world.profile(w.p0, w.p1);
  const level = doorBaysOn(prof, w.from, len, w.runLen, datum, eaves, -SILL_UNDER_M).map((k) => ({ k, steps: 0 }));
  const ramp = level.length ? undefined : rampDoorBayOn(prof, w.from, len, w.runLen, datum, eaves, steps);
  const n = Math.max(1, Math.floor(w.runLen / 3 + 0.5));
  const bw = w.runLen / n;
  const at = (u: number, out: number): P2 => {
    const [de, dn] = [(w.p1[0] - w.p0[0]) / len, (w.p1[1] - w.p0[1]) / len];
    return [w.p0[0] + de * u + dn * out, w.p0[1] + dn * u - de * out];
  };
  return [...level, ...(ramp ? [ramp] : [])].filter(({ k }) => {
    if (k >= 23) return false;
    const u = (k + 0.5) * bw - w.from;
    if (w.hung && standsBefore(w, at(0, 0), len, u, datum)) return false;
    if (world.beside(at(u - 0.5, 0), at(u + 0.5, 0), WAY_IN_CLEAR_M)) return false;
    // (Read again close under the door and its jambs: the drawn ground by a wall can stand over the profile's straight piece.)
    if ([-0.45, 0, 0.45].some((d) => world.groundAt(...at(u + d, 0.5)) > datum + SILL_UNDER_M)) return false;
    return ![0.4, 1.2, 2].some((d) => world.barred(...at(u, d)));
  });
}

/** A house nobody's street or entry levels has its ground floor let up by this much at most, to the ground at its door (m). */
export const LET_UP_M = 0.9;

/**
 * The lowest level at or over `datum` (m ODN) at which one of these walls takes a door on level ground, within LET_UP_M; `datum`
 * itself where one does already or none will. The data's base is the lowest ground under a house: counted from it, the ground
 * floor of a house on no street stood a step or two under its own grass, with no door and its sills in the turf.
 */
export function doorLevel(walls: readonly { profile: readonly (readonly [number, number])[]; len: number; runLen: number; from: number }[], datum: number, eaves: number): number {
  let best = Infinity;
  for (const w of walls) {
    const n = Math.max(1, Math.floor(w.runLen / 3 + 0.5));
    if (w.runLen < 2.2 || w.len < 1.2) continue;
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) * w.runLen) / n - w.from;
      if (u - 0.5 < 0 || u + 0.5 > w.len) continue;
      const gs = [-0.45, 0, 0.45].map((d) => profileAt(w.profile, (u + d) / w.len));
      const hi = Math.max(...gs);
      if (hi - Math.min(...gs) > 0.3) continue;
      best = Math.min(best, Math.max(datum, hi + 0.1));
    }
  }
  return best - datum <= LET_UP_M && eaves - best >= 2.4 ? best : datum;
}

/** How far a way is from a wall's middle, straight out (m): 40 where there is none in reach. */
export function wayOff(w: WayInWall, world: WayInWorld): number {
  const len = Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]) || 1;
  const [me, mn] = [(w.p0[0] + w.p1[0]) / 2, (w.p0[1] + w.p1[1]) / 2];
  const [oe, on] = [(w.p1[1] - w.p0[1]) / len, -(w.p1[0] - w.p0[0]) / len];
  for (let d = 1.5; d <= 30; d *= 1.35) if (world.way(me + oe * d, mn + on * d)) return d;
  return 40;
}

/**
 * The door for a house that has none (`any` false), or none on its street (`onStreet` false). A house with a street and a
 * door round the back gets one on the street if the ground allows, and is otherwise left as it is.
 */
export function wayIn(key: number, walls: readonly WayInWall[], has: { any: boolean; onStreet: boolean }, datum: number, eaves: number, world: WayInWorld): { edge: number; k: number } | undefined {
  const take = (list: readonly WayInWall[], steps = WAY_IN_STEPS_M) => {
    for (const w of list) {
      const got = baysThatTake(w, datum, eaves, world, steps);
      if (got.length) return { edge: w.edge, k: got[Math.floor(hash01(key, 71 + w.edge) * got.length)]!.k };
    }
    return undefined;
  };
  const long = (w: WayInWall) => Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]);
  if (!has.onStreet) {
    const got = take(walls.filter((w) => w.street).sort((a, b) => long(b) - long(a)), has.any ? WAY_IN_STEPS_M : STREET_STEPS_M);
    if (got) return got;
  }
  if (has.any) return undefined;
  const rest = walls.filter((w) => !w.street).map((w) => ({ w, off: wayOff(w, world) + (w.gable ? 4 : 0) - 0.2 * Math.min(10, long(w)) }));
  return take(rest.sort((a, b) => a.off - b.off).map((x) => x.w));
}
