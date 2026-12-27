/**
 * The roads audit on the real town (agent roads; the owner, 14 and 15 December 2026: "Some roads are not drawn
 * correctly, with buildings set in the road in places and roads left incomplete in others ... connect and correct all
 * roads and paths"; "every road needs to be checked for completion ... Some are broken, incomplete and have bushes
 * growing in them"). Every road and path of 1967 on Dartmouth's side of the river that a gull can reach, as the game
 * draws it (src/render/roads.ts on tests/fabric/realData.ts), with five lists of faults:
 *
 * - `inBuilding`: a drawn strip (carriageway, and a pavement where one is drawn) inside a drawn building by more than
 *   0.3 m;
 * - `ends`: every end of a road or path that is not a junction, by kind;
 * - `floating` and `buried`: a stretch whose edge stands more than 0.3 m over the drawn ground beside it with no face
 *   drawn down to it, or whose strip has the drawn ground more than 0.3 m over it;
 * - `walls`: a walker's way through a wall: a footpath's walk lane, or a road's footway, inside a building; a footpath
 *   over a quay wall; a footpath up a bank steeper than one in one with no steps;
 * - `growth`: a tree, a bush, a hedge or a flower bed of the plans standing in a drawn carriageway, pavement or path.
 *
 * Read for what each thing is; nothing here changes the town.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { RoadNetwork, type RoadProfile } from '../../src/render/roads';
import { modernRoad } from '../../src/gull/view/era1967';
import { notABuilding, overThePavement } from '../../src/render/landmarks';
import { MOORED_SHIPS } from '../../src/render/period/street';
import { TOWNS } from '../../src/render/population';
import { HILL_BOX, CREEK_BOX, RANGE_BOX, PLAY_BOUNDS } from '../../src/gull/game/playArea';
import { Woodland } from '../../src/render/trees';
import { farGround } from '../../src/render/farGround';
import { planAvenueGardens, onBed } from '../../src/render/green/placeGreen';
import type { RealTown } from './realData';
import type { RoadsData } from '../../src/render/population';

type P = readonly [number, number];
type Ring = readonly P[];

/**
 * The river's channel (m e) by northing, read off the bed (the deepest water every 100 m): Dartmouth's side is west of
 * it. Beyond the harbour's mouth (south of n −600) the channel is held at e 700, between the two castles' cliffs.
 */
const CHANNEL: readonly P[] = [
  [-1600, 700], [-700, 700], [-600, 660], [-500, 590], [-400, 490], [-300, 110], [-200, -50], [-100, -130], [0, -150], [100, -140],
  [200, -120], [300, -60], [400, -20], [500, -20], [600, 30], [800, 10], [900, -20], [1000, -30], [1100, -60], [1200, -140],
  [1300, -200], [1400, -250], [1500, -340], [1600, -390], [1700, -430], [1800, -450], [1900, -480], [2000, -470], [2100, -430],
  [2200, -410], [2300, -390], [2600, -370],
];

export function channelAt(n: number): number {
  if (n <= CHANNEL[0]![0]) return CHANNEL[0]![1];
  for (let i = 1; i < CHANNEL.length; i++) {
    const [n1, e1] = CHANNEL[i]!;
    if (n <= n1) {
      const [n0, e0] = CHANNEL[i - 1]!;
      return e0 + ((e1 - e0) * (n - n0)) / (n1 - n0);
    }
  }
  return CHANNEL[CHANNEL.length - 1]![1];
}

const BOXES = [PLAY_BOUNDS, RANGE_BOX, HILL_BOX, CREEK_BOX];
/** On Dartmouth's side of the river and inside the play area (src/gull/game/playArea.ts). */
export const dartmouthSide = (e: number, n: number): boolean => e < channelAt(n) && BOXES.some((b) => e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax);

const inTown = (e: number, n: number) => TOWNS.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax);

export function inRing(r: Ring, e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ei, ni] = r[i]!;
    const [ej, nj] = r[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}

function segDist(e: number, n: number, a: P, b: P): number {
  const de = b[0] - a[0];
  const dn = b[1] - a[1];
  const L = de * de + dn * dn;
  const t = L > 0 ? Math.max(0, Math.min(1, ((e - a[0]) * de + (n - a[1]) * dn) / L)) : 0;
  return Math.hypot(e - a[0] - de * t, n - a[1] - dn * t);
}

/** Distance from (e, n) to a ring's edge. */
export function edgeDist(r: Ring, e: number, n: number): number {
  let d = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) d = Math.min(d, segDist(e, n, r[j]!, r[i]!));
  return d;
}

/** Distance from (e, n) to a polyline. */
export function lineDist(l: readonly P[], e: number, n: number): number {
  let d = Infinity;
  for (let i = 1; i < l.length; i++) d = Math.min(d, segDist(e, n, l[i - 1]!, l[i]!));
  return d;
}

/** A 20 m bucket index of things with a box. */
class Buckets<T> {
  private readonly m = new Map<string, T[]>();
  add(t: T, e0: number, n0: number, e1: number, n1: number): void {
    for (let i = Math.floor(e0 / 20); i <= Math.floor(e1 / 20); i++) {
      for (let j = Math.floor(n0 / 20); j <= Math.floor(n1 / 20); j++) {
        const k = `${i},${j}`;
        const l = this.m.get(k);
        if (l) l.push(t);
        else this.m.set(k, [t]);
      }
    }
  }
  near(e: number, n: number, r = 0): Set<T> {
    const out = new Set<T>();
    for (let i = Math.floor((e - r) / 20); i <= Math.floor((e + r) / 20); i++) for (let j = Math.floor((n - r) / 20); j <= Math.floor((n + r) / 20); j++) for (const t of this.m.get(`${i},${j}`) ?? []) out.add(t);
    return out;
  }
}

const box = (l: readonly P[]) => {
  let e0 = Infinity, e1 = -Infinity, n0 = Infinity, n1 = -Infinity;
  for (const [e, n] of l) {
    e0 = Math.min(e0, e);
    e1 = Math.max(e1, e);
    n0 = Math.min(n0, n);
    n1 = Math.max(n1, n);
  }
  return { e0, e1, n0, n1 };
};

export interface Fault {
  kind: string;
  /** The road or path's name ('' for none) and class. */
  road: string;
  c: string;
  e: number;
  n: number;
  /** How much: metres of overlap, metres of gap, metres over or under, metres along. */
  by: number;
  along?: number;
  /** A building's number, a tree's kind, what an end meets. */
  what?: string;
}

const isPath = (c: string) => c === 'f' || c === 'w';
const f1 = (x: number) => Math.round(x * 10) / 10;
const place = (p: RoadProfile, k: number) => ({ e: f1(p.e[k]!), n: f1(p.n[k]!) });

/** Faults of the 1967 roads of Dartmouth's side as the real town draws them. */
export interface RoadAudit {
  roads: number;
  inBuilding: Fault[];
  ends: Fault[];
  floating: Fault[];
  buried: Fault[];
  walls: Fault[];
  growth: Fault[];
}

/** The profiles of the drawn network that lie on Dartmouth's side and in play (by their middle sample). */
export function scoped(net: RoadNetwork): number[] {
  const out: number[] = [];
  net.profiles.forEach((p, i) => {
    const m = p.e.length >> 1;
    if (dartmouthSide(p.e[m]!, p.n[m]!)) out.push(i);
  });
  return out;
}

export function buildingsOf(t: RealTown) {
  const list = t.features.buildings.filter((b) => b.r.length >= 3 && !notABuilding(b.r) && !MOORED_SHIPS.has(b.n ?? '') && !overThePavement(b.r));
  const idx = new Buckets<(typeof list)[number]>();
  for (const b of list) {
    const x = box(b.r);
    idx.add(b, x.e0, x.n0, x.e1, x.n1);
  }
  /** The building whose outline holds (e, n) at least `depth` m inside its edge. */
  const at = (e: number, n: number, depth = 0) => {
    for (const b of idx.near(e, n)) if (inRing(b.r, e, n) && (depth <= 0 || edgeDist(b.r, e, n) >= depth)) return b;
    return undefined;
  };
  return { list, at };
}

/**
 * (a) Strips inside buildings: each sample's cross-section, at 0.5 m steps, kept 0.3 m inside the strip's edge, read
 * against every drawn outline. One fault per road and building, with the overlap (from the strip's edge in) and length.
 */
function stripsInBuildings(t: RealTown, ids: number[], at: ReturnType<typeof buildingsOf>['at']): Fault[] {
  const net = t.net;
  const hits = new Map<string, Fault & { ks: Set<number>; pi: number }>();
  for (const pi of ids) {
    const p = net.profiles[pi]!;
    if (isPath(p.c)) continue;
    const N = p.e.length;
    for (let k = 0; k < N; k++) {
      for (const side of [-1, 1]) {
        const R = p.w + (net.pavementDrawn(pi, side, k) ? p.pave : 0);
        for (let lat = 0; lat <= R - 0.3 + 1e-6; lat += 0.5) {
          const off = side * lat;
          const e = p.e[k]! - p.dn[k]! * off;
          const n = p.n[k]! + p.de[k]! * off;
          const b = at(e, n, 0.3);
          if (!b) continue;
          const key = `${pi}:${b.k}`;
          const over = R - lat;
          // Into the carriageway, or into a pavement only.
          const kind = lat < p.w - 0.3 ? 'carriageway' : 'pavement';
          const h = hits.get(key);
          if (h) {
            h.by = Math.max(h.by, f1(over));
            h.ks.add(k);
            if (kind === 'carriageway') h.kind = kind;
          } else hits.set(key, { kind, road: p.name, c: p.c, ...place(p, k), by: f1(over), what: `building ${b.k}`, ks: new Set([k]), pi });
        }
      }
    }
  }
  return [...hits.values()].map(({ ks, pi, ...f }) => ({ ...f, along: f1(ks.size * net.profiles[pi]!.ds) }));
}

/** (b) The ends of every road and path that meet no other drawn road or path, by kind. */
function endsOf(t: RealTown, ids: number[], drawnRoads: RoadsData['roads'], allToday: RoadsData['roads'], at: ReturnType<typeof buildingsOf>['at']): Fault[] {
  const net = t.net;
  const lines = new Buckets<{ i: number; r: RoadsData['roads'][number]; w: number }>();
  // A line's profile by its place in the lines (`src`), or, on a network without it, by its first point.
  const bySrc = new Map<number, RoadProfile>();
  for (const q of [...net.profiles, ...net.flights.map((f) => f.p)]) if ((q as { src?: number }).src !== undefined) bySrc.set((q as { src: number }).src, q);
  const profileOf = (r: RoadsData['roads'][number], i: number, flight: boolean) =>
    bySrc.size ? bySrc.get(i) : (flight ? net.flights.map((f) => f.p) : net.profiles).find((q) => q.e[0] === r.l[0]![0] && q.n[0] === r.l[0]![1]);
  const flightAt = (r: RoadsData['roads'][number], i: number) => (profileOf(r, i, true)?.c === 'x' ? profileOf(r, i, true) : undefined);
  drawnRoads.forEach((r, i) => {
    if (r.l.length < 2) return;
    if (r.c === 'x') {
      const f = flightAt(r, i);
      if (!f) return;
      const x = box(r.l as P[]);
      lines.add({ i, r, w: f.w }, x.e0, x.n0, x.e1, x.n1);
      return;
    }
    const x = box(r.l as P[]);
    const p = profileOf(r, i, false);
    lines.add({ i, r, w: (p?.w ?? 1) + (p?.pave ?? 0) }, x.e0, x.n0, x.e1, x.n1);
  });
  const steps = new Buckets<RoadsData['roads'][number]>();
  for (const [i, r] of drawnRoads.entries()) if (r.c === 'x' && r.l.length >= 2 && !flightAt(r, i)) {
    const x = box(r.l as P[]);
    steps.add(r, x.e0, x.n0, x.e1, x.n1);
  }
  const gone = new Buckets<RoadsData['roads'][number]>();
  for (const r of allToday) if (r.l.length >= 2 && modernRoad(r)) {
    const x = box(r.l as P[]);
    gone.add(r, x.e0, x.n0, x.e1, x.n1);
  }
  const all = box(allToday.flatMap((r) => r.l as P[]));
  const out: Fault[] = [];
  for (const pi of ids) {
    const p = net.profiles[pi]!;
    const N = p.e.length;
    for (const k of [0, N - 1]) {
      const e = p.e[k]!;
      const n = p.n[k]!;
      // Joined: on another road's or path's strip, or within 0.5 m of its line; or on its own line further along (a loop).
      let joined = false;
      let gap = Infinity;
      let gapTo = '';
      for (const o of lines.near(e, n, 20)) {
        const self = o.r.l[0]![0] === p.e[0] && o.r.l[0]![1] === p.n[0] && o.r.l[o.r.l.length - 1]![0] === p.e[N - 1] && o.r.l[o.r.l.length - 1]![1] === p.n[N - 1];
        const l = o.r.l as P[];
        let d: number;
        if (self) {
          // Its own line, away from this end (a loop back onto itself).
          const far = l.filter((q) => Math.hypot(q[0] - e, q[1] - n) > 6);
          d = far.length >= 2 ? lineDist(far, e, n) : Infinity;
        } else d = lineDist(l, e, n);
        if (d <= Math.max(0.5, o.w)) {
          joined = true;
          break;
        }
        if (d - o.w < gap) {
          gap = d - o.w;
          gapTo = o.r.n ?? o.r.c;
        }
      }
      if (joined) continue;
      const base = { road: p.name, c: p.c, e: f1(e), n: f1(n) };
      if ([...steps.near(e, n, 2)].some((s) => lineDist(s.l as P[], e, n) < 1.5)) {
        out.push({ ...base, kind: 'steps', by: 0, what: 'steps not drawn' });
        continue;
      }
      if ([...gone.near(e, n, 2)].some((s) => lineDist(s.l as P[], e, n) < 1.5)) {
        out.push({ ...base, kind: 'stub', by: 0, what: 'a road taken out for 1967' });
        continue;
      }
      const b = at(e, n, 0.3);
      if (b) {
        out.push({ ...base, kind: 'building', by: 0, what: `building ${b.k}` });
        continue;
      }
      if (t.groundAt(e, n) < 1.2) {
        out.push({ ...base, kind: 'water', by: f1(t.groundAt(e, n)), what: /slip|hard|steps/i.test(p.name) ? 'a slip' : 'the foreshore' });
        continue;
      }
      if (gap <= 8) {
        out.push({ ...base, kind: 'gap', by: f1(Math.max(0, gap)), what: gapTo });
        continue;
      }
      if (e - all.e0 < 30 || all.e1 - e < 30 || n - all.n0 < 30 || all.n1 - n < 30) {
        out.push({ ...base, kind: 'edge', by: 0 });
        continue;
      }
      out.push({ ...base, kind: 'dead end', by: f1(gap), what: gapTo });
    }
  }
  return out;
}

/**
 * (c) Floating and buried stretches. Buried: the drawn ground more than 0.3 m over the strip, at its middle or 0.2 m
 * inside either edge. Floating: an edge with no face drawn down from it (a footpath's; a carved road's carriageway
 * where no pavement is drawn) more than 0.3 m over what is drawn 0.25 m beyond it (the ground, or another road).
 * Consecutive samples are one stretch.
 */
function levels(t: RealTown, ids: number[]): { floating: Fault[]; buried: Fault[] } {
  const net = t.net;
  const floating: Fault[] = [];
  const buried: Fault[] = [];
  // (ways) Beyond the towns' grid, the ground as the terrain draws it (its 8 m triangles), on which a strip there is draped.
  const farTri = farGround(t.geo.elevation);
  const far = (e: number, n: number) => t.noss.drawnAt(e, n) ?? farTri(e, n); // (noss2) Noss has a patch of its own
  const g = t.town.spec;
  const groundAt = (e: number, n: number) => (e >= g.e0 && n >= g.n0 && e < g.e0 + g.nx * g.cell && n < g.n0 + g.ny * g.cell ? t.groundAt(e, n) : far(e, n));
  const beside = (e: number, n: number) => Math.max(groundAt(e, n), net.surfaceAt(e, n, true) ?? -Infinity, net.pathTop(e, n) ?? -Infinity);
  for (const pi of ids) {
    const p = net.profiles[pi]!;
    const N = p.e.length;
    const path = isPath(p.c);
    let fl: Fault | undefined;
    let bu: Fault | undefined;
    for (let k = 0; k < N; k++) {
      const le = -p.dn[k]!;
      const ln = p.de[k]!;
      const at = (off: number) => [p.e[k]! + le * off, p.n[k]! + ln * off] as const;
      let under = -Infinity;
      let over = -Infinity;
      for (const side of [-1, 1]) {
        const paved = !path && net.pavementDrawn(pi, side, k);
        const top = p.h[k]!;
        // (ways) the top as drawn: a strip draped beyond the grid follows the ground's cross-fall (RoadNetwork.cross).
        for (const off of [0, side * Math.max(0, p.w - 0.2)]) under = Math.max(under, groundAt(...at(off)) - top - net.cross(p, k, off));
        if (paved) under = Math.max(under, groundAt(...at(side * (p.w + p.pave - 0.2))) - (top + 0.12 + net.cross(p, k, side * (p.w + p.pave - 0.2))));
        // A face is drawn down from a pavement's back, from a parking apron's edge, and from any other edge of a road or
        // a path that stands over the ground beside it (src/render/roads.ts, FACE_DROP_M): where it is drawn the edge
        // does not float. Read where it is not: a path's edge across another road's carriageway, a lone sample.
        // (platforms) A draped lane's bank as src/render/roads.ts draws it: read 0.1 m past the edge too, from 0.03 m.
        const drop = (q: number) => {
          if (q < 0 || q >= N) return false;
          let foot = groundAt(p.e[q]! - p.dn[q]! * side * p.w * 1.15, p.n[q]! + p.de[q]! * side * p.w * 1.15);
          const draped = !!p.drape?.[q];
          if (draped) foot = Math.min(foot, groundAt(p.e[q]! - p.dn[q]! * side * (p.w + 0.1), p.n[q]! + p.de[q]! * side * (p.w + 0.1)));
          return p.h[q]! + net.cross(p, q, side * p.w) - foot > (draped ? 0.03 : 0.12);
        };
        const face = paved || p.apron[k] !== 0 || (drop(k) && (drop(k - 1) || drop(k + 1)));
        if (!face) over = Math.max(over, top + net.cross(p, k, side * p.w) - beside(...at(side * (p.w + 0.25))));
      }
      if (under > 0.3) {
        if (bu) {
          bu.by = Math.max(bu.by, f1(under));
          bu.along = f1((bu.along ?? 0) + p.ds);
        } else buried.push((bu = { kind: 'buried', road: p.name, c: p.c, ...place(p, k), by: f1(under), along: f1(p.ds) }));
      } else bu = undefined;
      if (over > 0.3) {
        if (fl) {
          fl.by = Math.max(fl.by, f1(over));
          fl.along = f1((fl.along ?? 0) + p.ds);
        } else floating.push((fl = { kind: 'floating', road: p.name, c: p.c, ...place(p, k), by: f1(over), along: f1(p.ds) }));
      } else fl = undefined;
    }
  }
  return { floating, buried };
}

/** Whether segment a–b crosses segment c–d. */
function crosses(a: P, b: P, c: P, d: P): boolean {
  const o = (p: P, q: P, r: P) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

/**
 * (d) Ways through walls: a footpath's walk lane inside a building by more than 0.3 m; a road's footway (where the
 * street's walkers go, `RoadNetwork.footway`) inside one; a footpath over a quay wall; a footpath whose line climbs a
 * bank of more than one in one over 2 m (with no steps drawn: a walker goes up it as up a slope).
 */
function wallsOf(t: RealTown, ids: number[], at: ReturnType<typeof buildingsOf>['at'], drawnRoads: RoadsData['roads']): Fault[] {
  const net = t.net;
  const hits = new Map<string, Fault>();
  const hit = (key: string, f: Fault) => {
    const h = hits.get(key);
    if (h) h.along = f1((h.along ?? 0) + 0.5);
    else hits.set(key, { ...f, along: 0.5 });
  };
  for (const pi of ids) {
    const p = net.profiles[pi]!;
    const N = p.e.length;
    for (let k = 0; k + 1 < N; k++) {
      const L = Math.hypot(p.e[k + 1]! - p.e[k]!, p.n[k + 1]! - p.n[k]!);
      for (let s = 0; s < L; s += 0.5) {
        const f = s / L;
        const e = p.e[k]! + (p.e[k + 1]! - p.e[k]!) * f;
        const n = p.n[k]! + (p.n[k + 1]! - p.n[k]!) * f;
        const le = -(p.dn[k]! * (1 - f) + p.dn[k + 1]! * f);
        const ln = p.de[k]! * (1 - f) + p.de[k + 1]! * f;
        if (isPath(p.c)) {
          const b = at(e, n, 0.3);
          if (b) hit(`${pi}:${b.k}`, { kind: 'path in building', road: p.name, c: p.c, e: f1(e), n: f1(n), by: 0, what: `building ${b.k}` });
          continue;
        }
        for (const side of [-1, 1]) {
          const off = net.footway(e, n, le * side, ln * side);
          if (off === undefined) continue;
          const we = e + le * side * off;
          const wn = n + ln * side * off;
          const b = at(we, wn, 0.3);
          if (b) hit(`${pi}:${side}:${b.k}`, { kind: 'footway in building', road: p.name, c: p.c, e: f1(we), n: f1(wn), by: 0, what: `building ${b.k}` });
        }
      }
    }
  }
  const out = [...hits.values()];
  // Footpaths over a quay wall, and up a bank.
  const quays = t.quays.map((q) => ({ q, x: box(q.line as P[]) }));
  for (const r of drawnRoads) {
    if (!isPath(r.c) || r.l.length < 2) continue;
    const l = r.l as P[];
    const mid = l[l.length >> 1]!;
    if (!dartmouthSide(mid[0], mid[1])) continue;
    for (let i = 1; i < l.length; i++) {
      for (const { q, x } of quays) {
        const ql = q.line as P[];
        if (Math.max(l[i - 1]![0], l[i]![0]) < x.e0 || Math.min(l[i - 1]![0], l[i]![0]) > x.e1 || Math.max(l[i - 1]![1], l[i]![1]) < x.n0 || Math.min(l[i - 1]![1], l[i]![1]) > x.n1) continue;
        for (let j = 1; j < ql.length; j++) if (crosses(l[i - 1]!, l[i]!, ql[j - 1]!, ql[j]!)) out.push({ kind: 'over a quay wall', road: r.n ?? '', c: r.c, e: f1((l[i - 1]![0] + l[i]![0]) / 2), n: f1((l[i - 1]![1] + l[i]![1]) / 2), by: 0 });
      }
    }
    const cum = [0];
    for (let i = 1; i < l.length; i++) cum.push(cum[i - 1]! + Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]));
    const pt = (s: number) => {
      let i = 1;
      while (i < l.length - 1 && cum[i]! < s) i++;
      const f = (s - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
      return [l[i - 1]![0] + (l[i]![0] - l[i - 1]![0]) * f, l[i - 1]![1] + (l[i]![1] - l[i - 1]![1]) * f] as const;
    };
    let bank: Fault | undefined;
    const len = cum[cum.length - 1]!;
    for (let s = 1; s + 1 <= len; s += 1) {
      const a = pt(s - 1);
      const b = pt(s + 1);
      const rise = Math.abs(t.groundAt(...b) - t.groundAt(...a));
      if (rise > 2) {
        if (bank) {
          bank.by = Math.max(bank.by, f1(rise));
          bank.along = f1((bank.along ?? 0) + 1);
        } else out.push((bank = { kind: 'bank with no steps', road: r.n ?? '', c: r.c, e: f1(pt(s)[0]), n: f1(pt(s)[1]), by: f1(rise), along: 1 }));
      } else bank = undefined;
    }
  }
  return out;
}

/** The drape, decoded as the browser decodes it (the JPEG decoder Playwright carries; a few levels may differ). */
function drapePixels(): Uint8ClampedArray {
  const require = createRequire(import.meta.url);
  const { jpegjs } = require('playwright-core/lib/utilsBundle') as { jpegjs: { decode(b: Buffer, o: object): { data: Uint8Array } } };
  const im = jpegjs.decode(readFileSync(new URL('../../public/geo/drape.jpg', import.meta.url)), { useTArray: true, formatAsRGBA: true });
  return new Uint8ClampedArray(im.data.buffer, im.data.byteOffset, im.data.byteLength);
}

/**
 * (e) Growth in a road: the woods' and the gardens' planned trees and shrubs (src/render/trees.ts, as the scene plans
 * them, less the coast's bare rock and the quays' rule, which keep trees off rock and paving, not roads), the town's
 * hedges and Royal Avenue Gardens' beds and palms, standing on a drawn carriageway, pavement or path: a trunk within
 * 0.3 m of the strip, a hedge's line on it, a bed's outline on it.
 */
function growthOf(t: RealTown, ids: number[]): Fault[] {
  const net = t.net;
  const manifest = JSON.parse(readFileSync(new URL('../../public/geo/manifest.json', import.meta.url), 'utf8')) as { drape: { nx: number; ny: number; cell: number; e0: number; n0: number } };
  const onRoad = (e: number, n: number) => net.surfaceAt(e, n) !== undefined || net.stepsTop(e, n) !== undefined;
  const wood = new Woodland({
    pixels: drapePixels(),
    drape: manifest.drape,
    groundAt: t.groundAt,
    planGroundAt: t.streetGroundAt,
    buildings: t.features.buildings.map((b) => b.r as [number, number][]),
    onRoad,
    towns: TOWNS,
    blocks: false,
  });
  /** What is drawn at (e, n): the road's name and class, or undefined. */
  const strip = new Buckets<number>();
  for (const pi of ids) {
    const p = net.profiles[pi]!;
    strip.add(pi, Math.min(...p.e) - 10, Math.min(...p.n) - 10, Math.max(...p.e) + 10, Math.max(...p.n) + 10);
  }
  const drawnAt = (e: number, n: number, margin: number): RoadProfile | undefined => {
    for (const pi of strip.near(e, n)) {
      const p = net.profiles[pi]!;
      for (let k = 0; k < p.e.length; k++) {
        const ve = e - p.e[k]!;
        const vn = n - p.n[k]!;
        if (Math.abs(ve * p.de[k]! + vn * p.dn[k]!) > p.ds * 0.6) continue;
        const side = -ve * p.dn[k]! + vn * p.de[k]!;
        const R = p.w + (!isPath(p.c) && net.pavementDrawn(pi, side < 0 ? -1 : 1, k) ? p.pave : 0);
        if (Math.abs(side) <= R + margin) return p;
      }
    }
    return undefined;
  };
  const out: Fault[] = [];
  const area = [{ e0: -2200, e1: 700, n0: -1500, n1: 2500 }];
  for (const a of area) {
    for (const tr of wood.treesIn(a.e0, a.n0, a.e1, a.n1)) {
      if (!dartmouthSide(tr.e, tr.n)) continue;
      const p = drawnAt(tr.e, tr.n, 0.3);
      if (p) out.push({ kind: tr.h < 4 ? 'bush' : 'tree', road: p.name, c: p.c, e: f1(tr.e), n: f1(tr.n), by: f1(tr.h), what: `${inTown(tr.e, tr.n) ? 'town' : 'country'}${tr.conifer ? ' conifer' : ''}` });
    }
  }
  for (const [e0, n0, e1, n1] of wood.green.hedges) {
    const L = Math.hypot(e1 - e0, n1 - n0);
    for (let s = 0; s <= L; s += 1) {
      const e = e0 + ((e1 - e0) * s) / (L || 1);
      const n = n0 + ((n1 - n0) * s) / (L || 1);
      if (!dartmouthSide(e, n)) continue;
      const p = drawnAt(e, n, 0);
      if (p) {
        out.push({ kind: 'hedge', road: p.name, c: p.c, e: f1(e), n: f1(n), by: 0 });
        break;
      }
    }
  }
  const rag = planAvenueGardens([-307.2, 497.5]);
  for (const b of rag.beds) {
    for (const [de, dn] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const e = b.e + de * 2.3;
      const n = b.n + dn * 2.3;
      if (!onBed(b, e, n)) continue;
      const p = drawnAt(e, n, 0);
      if (p) {
        out.push({ kind: 'bed', road: p.name, c: p.c, e: f1(b.e), n: f1(b.n), by: 0 });
        break;
      }
    }
  }
  for (const s of rag.palms) {
    const p = drawnAt(s.e, s.n, 0.3);
    if (p) out.push({ kind: 'palm', road: p.name, c: p.c, e: f1(s.e), n: f1(s.n), by: 0 });
  }
  return out;
}

export function auditRoads(t: RealTown, today: RoadsData, opts: { growth?: boolean } = {}): RoadAudit {
  const ids = scoped(t.net);
  const { at } = buildingsOf(t);
  // The lines as drawn (the data's, with the ends that stopped short joined: RoadNetwork.lines).
  const drawnRoads = (t.net as { lines?: RoadsData['roads'] }).lines ?? t.roads.roads;
  return {
    roads: ids.length,
    inBuilding: stripsInBuildings(t, ids, at),
    ends: endsOf(t, ids, drawnRoads, today.roads, at),
    ...levels(t, ids),
    walls: wallsOf(t, ids, at, drawnRoads),
    growth: opts.growth === false ? [] : growthOf(t, ids),
  };
}

/** The counts the test holds, by list and kind. */
export function counts(a: RoadAudit): Record<string, number> {
  const by = (l: Fault[]) => l.reduce<Record<string, number>>((o, f) => ((o[f.kind] = (o[f.kind] ?? 0) + 1), o), {});
  const ends = by(a.ends);
  const walls = by(a.walls);
  const growth = by(a.growth);
  const strips = by(a.inBuilding);
  return {
    ...Object.fromEntries(Object.entries(strips).map(([k, v]) => [`building:${k}`, v])),
    ...Object.fromEntries(Object.entries(ends).map(([k, v]) => [`end:${k}`, v])),
    // Metres of road and path, not stretches: a long stretch mended in part is more stretches and fewer metres.
    'floating m': Math.round(a.floating.reduce((x, f) => x + (f.along ?? 0), 0)),
    'buried m': Math.round(a.buried.reduce((x, f) => x + (f.along ?? 0), 0)),
    'floating over 1 m, m': Math.round(a.floating.reduce((x, f) => x + (f.by > 1 ? (f.along ?? 0) : 0), 0)),
    'buried over 1 m, m': Math.round(a.buried.reduce((x, f) => x + (f.by > 1 ? (f.along ?? 0) : 0), 0)),
    ...Object.fromEntries(Object.entries(walls).map(([k, v]) => [`wall:${k}`, v])),
    ...Object.fromEntries(Object.entries(growth).map(([k, v]) => [`growth:${k}`, v])),
  };
}

export const describeFault = (f: Fault) =>
  `${f.kind.padEnd(20)} ${`${f.road || '(unnamed)'} [${f.c}]`.padEnd(34)} (${f.e}, ${f.n})  ${f.by ? `${f.by} m` : ''}${f.along ? ` over ${f.along} m` : ''}${f.what ? `  ${f.what}` : ''}`;

export { RoadNetwork };
