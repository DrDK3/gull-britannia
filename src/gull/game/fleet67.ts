/**
 * The moored fleet of June 1967 as a plan (agent afloat2): which boat lies on which mooring, how long she is, which
 * moorings stand empty and which boats lie rafted in pairs. Pure and deterministic (no three.js, no DOM, no
 * Math.random): the boats are solid movers (src/gull/game/moorings.ts, through the bake's lists), so the same boats lie
 * in the same places on both presets and for every player. The drawing of each type is src/render/afloat/fleet1967.ts
 * (VARIANTS_1967, in the same order as FLEET_67).
 *
 * The aim (third fresh-eyes review, T-9; docs/1967/moorings.md): from a gull's height the moorings read as a West
 * Country river in 1967: mixed colours, rigs and sizes, mostly wooden and darker; working boats and launches towards
 * the town and the Lower Ferry, yachts off Kingswear and above the ferry, small craft in the shallows; no two
 * neighbours alike; gaps in a row, a few rafted in pairs, a dinghy on a mooring by herself.
 */
import { Rng } from './rng';

/** What sort of boat a type is, for where she is likely to lie. */
export type Family = 'yacht' | 'work' | 'launch' | 'small' | 'naval' | 'garrison';

export interface BoatType {
  /** A short name (the drawing's key in src/render/afloat/fleet1967.ts). */
  id: string;
  family: Family;
  /** Yacht (a mast and a burgee) or motor, as the old by-kind picker and the berths take them. */
  kind: 'yacht' | 'motor';
  /** Her length overall (m), shortest and longest. */
  len: readonly [number, number];
  /** She lies with a dinghy astern on her painter. */
  tender: boolean;
  /** How far aft of her middle her last part is (tender included), in the 10 m model's metres. */
  aft: number;
  /** May be drawn in a berth by kind (the berths' old picker): the period's ordinary boats, not the odd ones. */
  berth: boolean;
}

/** The tender's last part (model metres aft of the middle): her middle at 8.2, 1.4 m to her transom. */
const TENDER_AFT = 9.6;
const T = (id: string, family: Family, kind: 'yacht' | 'motor', len: [number, number], tender = false, berth = true): BoatType => ({ id, family, kind, len, tender, aft: tender ? TENDER_AFT : 5, berth });

/**
 * The types, in VARIANTS_1967's order. Lengths: a 12 ft dinghy (3.7 m) to a 45 ft ketch (13.7 m). Colours are the
 * drawing's; here only what matters to where she lies and how far she swings.
 */
export const FLEET_67: readonly BoatType[] = [
  // Yachts: pre-war cutters (bowsprit, counter), 1950s sloops, a yawl and a ketch.
  T('cutter-black', 'yacht', 'yacht', [8.5, 12.5], true),
  T('cutter-green', 'yacht', 'yacht', [8, 11.5]),
  T('cutter-white', 'yacht', 'yacht', [8, 11], true),
  T('sloop-blue', 'yacht', 'yacht', [7, 9.5]),
  T('sloop-varnish', 'yacht', 'yacht', [6.5, 9], true),
  T('sloop-grey', 'yacht', 'yacht', [7, 9.5]),
  T('yawl-cream', 'yacht', 'yacht', [9.5, 12.5]),
  T('ketch-red', 'yacht', 'yacht', [11, 13.7]),
  T('sloop-white', 'yacht', 'yacht', [6.5, 9]),
  // Launches and a motor-sailer.
  T('launch-varnish', 'launch', 'motor', [6.5, 9.5], true),
  T('launch-green', 'launch', 'motor', [6.5, 9.5]),
  T('motor-sailer', 'launch', 'motor', [9, 11.5]),
  // Working boats: crabbers with a wheelhouse aft and a mizzen.
  T('crabber-blue', 'work', 'motor', [8, 11]),
  T('crabber-red', 'work', 'motor', [8, 11]),
  T('crabber-green', 'work', 'motor', [8, 10.5]),
  // Small craft: clinker dinghies on moorings by themselves, an open day boat with a cuddy.
  T('dinghy-varnish', 'small', 'motor', [3.6, 4.4], false, false),
  T('dinghy-white', 'small', 'motor', [3.6, 4.2], false, false),
  T('dayboat-blue', 'small', 'motor', [5, 6.5], false, false),
  // The college's grey pinnace (naval craft of the river in 1967).
  T('pinnace-grey', 'naval', 'motor', [9, 10.5], false, false),
  // The garrison afloat: its grey harbour launch and a requisitioned yacht with a number on her bow and washing out.
  T('garrison-launch', 'garrison', 'motor', [10.5, 11.5], false, false),
  T('requisitioned', 'garrison', 'yacht', [9, 10], false, false),
];

/** The index of a type by its id. */
export function typeIndex(id: string): number {
  const i = FLEET_67.findIndex((t) => t.id === id);
  if (i < 0) throw new Error(`no boat type ${id}`);
  return i;
}

/** The types a berth may take by kind (the berths' picker: seed modulo the list), as the drawing and the bake share it. */
export function berthType(kind: 'yacht' | 'motor', seed: number): number {
  const list = FLEET_67.flatMap((t, i) => (t.berth && t.kind === kind ? [i] : []));
  return list[seed % list.length]!;
}

/** Where on the river a mooring is, for the mix of boats on it. */
export type Zone = 'town' | 'mid' | 'kingswear' | 'upper';

/**
 * The share of each family by zone (relative weights; each family's weight is shared among its types). Towards the
 * town and the Lower Ferry: working boats and launches as many as the yachts; off Kingswear and above the Higher
 * Ferry: mostly yachts. In the shallows, small craft (×3) and launches (×1.5). Judgement (E), from the period's
 * photographs as docs/1967/moorings.md reads them.
 */
const WEIGHTS: Record<Zone, Record<Family, number>> = {
  town: { yacht: 3, work: 3, launch: 3, small: 1.6, naval: 0.6, garrison: 0 },
  mid: { yacht: 4.5, work: 2, launch: 2, small: 1.2, naval: 0.5, garrison: 0 },
  kingswear: { yacht: 7, work: 1, launch: 1.5, small: 1, naval: 0.2, garrison: 0 },
  upper: { yacht: 7, work: 0.6, launch: 1.2, small: 1.4, naval: 0, garrison: 0 },
};
/** Bed above this (m ODN) is the shallows, where the small craft lie. */
const SHALLOW_ODN = -1.5;

/** The zone of a mooring, by its area (features.json) and its place. */
export function zoneOf(m: { e: number; n: number; a?: string }): Zone {
  if (m.a === 'Mooring area (DHNA)') return 'town';
  if (m.a === 'Kingswear Trots') return m.e < 40 && m.n < 1000 ? 'mid' : 'kingswear';
  return 'upper';
}

/** Two moorings closer than this (m) are neighbours, and are not given the same type. */
export const NEIGHBOUR_M = 24;

/** A mooring as the plan takes it (features.json's, through the 1967 filter) and gives it back. */
export interface PlannedMooring {
  e: number;
  n: number;
  k: 'yacht' | 'motor' | 'keelboat';
  l: number;
  h: number;
  a: string;
  /** The type that lies on her (FLEET_67's index). */
  v?: number;
  /** She swings to a single buoy (set by the swing plan, src/gull/view/river1967.ts chooseSwingers). */
  sw?: boolean;
  /** She lies rafted alongside another boat on its trot (no buoys of her own). */
  rf?: boolean;
}

/** The garrison's moorings: the one nearest each point takes the type (the launch off the town, the yacht off the Embankment). */
export const GARRISON_AFLOAT: readonly { type: string; e: number; n: number }[] = [
  { type: 'garrison-launch', e: -55, n: 345 },
  { type: 'requisitioned', e: -10, n: 760 },
];

/** How many moorings in a trot stand empty (her owner has her away, or she is laid up), about one in this many. */
const GAP_EVERY = 16;
/** How many pairs lie rafted together on the trots. */
const RAFTS = 6;
/** The space between two rafted hulls' drawn sides (m). */
const RAFT_GAP = 0.3;

/** A boat's beam as the footprints take it (src/gull/view/river1967.ts mooredBeam): about a third of her length. */
const beamOf = (l: number) => 0.3 * l + 0.5;

/**
 * The fleet: each mooring given a type and her length, about one in sixteen on the trots left empty, and a few pairs
 * rafted (a second boat alongside a trot boat, to starboard, on her own heading). `bed(e, n)`: the river's bed (m
 * ODN), for the shallows. `trot(m)`: her trot's heading (rad), or undefined if her area swings. Deterministic.
 */
export function planFleet(moorings: readonly PlannedMooring[], bed?: (e: number, n: number) => number, trot?: (m: PlannedMooring) => number | undefined): PlannedMooring[] {
  const rng = new Rng(1967);
  const forced = new Map<number, number>();
  for (const g of GARRISON_AFLOAT) {
    let best = -1;
    let d = Infinity;
    moorings.forEach((m, i) => {
      const di = Math.hypot(m.e - g.e, m.n - g.n);
      if (di < d && !forced.has(i)) [best, d] = [i, di];
    });
    if (best >= 0 && d < 60) forced.set(best, typeIndex(g.type));
  }
  const out: PlannedMooring[] = [];
  moorings.forEach((m, i) => {
    const r = rng.next();
    const onTrot = trot?.(m) !== undefined;
    if (onTrot && !forced.has(i) && r < 1 / GAP_EVERY) return;
    let v = forced.get(i);
    if (v === undefined) {
      const zone = zoneOf(m);
      const shallow = bed ? bed(m.e, m.n) > SHALLOW_ODN : false;
      const near = out.filter((o) => Math.hypot(o.e - m.e, o.n - m.n) < NEIGHBOUR_M).map((o) => o.v);
      const famCount = new Map<Family, number>();
      for (const t of FLEET_67) famCount.set(t.family, (famCount.get(t.family) ?? 0) + 1);
      const w = FLEET_67.map((t, ti) => {
        if (near.includes(ti)) return 0;
        let x = WEIGHTS[zone][t.family] / famCount.get(t.family)!;
        if (shallow && t.family === 'small') x *= 3;
        if (shallow && t.family === 'launch') x *= 1.5;
        return x;
      });
      v = pickWeighted(w, rng.next());
    } else rng.next();
    const t = FLEET_67[v]!;
    // Her length: where the data's length lies in its range (5.6 to 12 m), on her type's own range.
    const f = Math.max(0, Math.min(1, (m.l - 5.6) / 6.4));
    const l = Math.round((t.len[0] + (t.len[1] - t.len[0]) * f) * 10) / 10;
    out.push({ ...m, v, l, k: t.kind });
  });
  // A few pairs rafted: alongside a trot boat of a middling size, a smaller yacht or launch to her starboard.
  const hosts = out
    .map((m, i) => ({ m, i, h: trot?.(m) }))
    .filter((x) => x.h !== undefined && x.m.l >= 8 && FLEET_67[x.m.v!]!.family !== 'garrison')
    .map((x) => ({ ...x, r: hashOf(x.m.e, x.m.n) }))
    .sort((a, b) => a.r - b.r);
  const rafted: PlannedMooring[] = [];
  const partners = FLEET_67.flatMap((t, ti) => (t.family === 'yacht' || t.family === 'launch' ? [ti] : []));
  for (const x of hosts) {
    if (rafted.length >= RAFTS) break;
    // Not two rafts within a row's length of each other.
    if (rafted.some((p) => Math.hypot(p.e - x.m.e, p.n - x.m.n) < 60)) continue;
    const v = partners.filter((p) => p !== x.m.v)[Math.floor(x.r * 997) % (partners.length - 1)]!;
    const t = FLEET_67[v]!;
    const l = Math.min(x.m.l - 1, t.len[1], Math.max(t.len[0], x.m.l - 1.5));
    const off = (beamOf(x.m.l) + beamOf(l)) / 2 + RAFT_GAP;
    const h = x.h!;
    // To starboard of her heading: (cos h, -sin h) in (e, n).
    rafted.push({ ...x.m, e: Math.round((x.m.e + Math.cos(h) * off) * 100) / 100, n: Math.round((x.m.n - Math.sin(h) * off) * 100) / 100, v, l: Math.round(l * 10) / 10, k: t.kind, rf: true, h: (x.m.h * 7 + 13) % 360 });
  }
  return [...out, ...rafted];
}

/** A number in [0, 1) from a place, the same everywhere. */
function hashOf(e: number, n: number): number {
  const x = Math.sin(e * 12.9898 + n * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function pickWeighted(w: readonly number[], r: number): number {
  const total = w.reduce((s, x) => s + x, 0);
  let acc = 0;
  for (let i = 0; i < w.length; i++) {
    acc += w[i]! / total;
    if (r < acc) return i;
  }
  return w.length - 1;
}

/**
 * How far from her buoy the farthest part of a boat on a swinging mooring can lie (m), her dinghy astern included:
 * her bow lies a chain's length (2 m) from the buoy, and she swings right round it. `l` her length, `v` her type.
 */
export function swingReach(l: number, v: number | undefined): number {
  const t = v === undefined ? undefined : FLEET_67[v];
  const k = l / 10;
  const aft = 2 + k * 5 + k * (t?.aft ?? 5);
  return Math.hypot(aft, beamOf(l) / 2);
}

/**
 * The highest a masthead may stand (m ODN, at the highest water): the Air Regiment's lowest aircraft pass 39 m above
 * the datum over the harbour and are held 10 m clear of everything (src/gull/game/jets.ts, tests/gull/jets.test.ts),
 * so every moored boat's masthead is kept under this (tests/gull/fleet67.test.ts).
 */
export const MAST_CEILING_ODN = 26;
