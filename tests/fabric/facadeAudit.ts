/**
 * The facades audit (agent facades): the town's buildings built exactly as the game builds them (src/render/dart.ts
 * `buildBuildings`, run headless on the real town), then what the facade shader will draw on every wall read back from
 * the attributes it is given, and the faults counted. No browser.
 *
 * A wall piece is one emitWall call (its quads in a row). Its windows are worked out in TypeScript by the same layout
 * the shader is generated from (src/render/fabric/bays.ts). Faults:
 *   cut        a window that runs past the end of its wall piece, where no piece carries the same grid on
 *   nearEnd    a whole window whose glass is nearer than END_MARGIN to the end of its run
 *   short      a wall too short for a window (under bays.MIN_WALL) that is given one
 *   restart    a straight front of one building whose window grid starts again at a vertex on it
 *   row        neighbouring fronts in a row, on level ground, whose storey lines differ by a part of a storey
 *   gap        an edge of a building's outline with a hole in it: no wall (its own or a neighbour's body) somewhere
 *              between the ground in front of it and its roof
 */
import * as THREE from 'three';
import { DartScene, buildingCover } from '../../src/render/dart';
import { landmarkFor, notABuilding } from '../../src/render/landmarks';
import { withKingswearHall } from '../../src/render/landmarks67/kingswearHall'; // handoff: (hall)
import { TOWNS } from '../../src/render/population';
import { BUILDINGS_1967, kingswearParts } from '../../src/render/layout67/plan'; // handoff: (kingswear5) kingswearParts
import { SANDQUAY_BUILDINGS } from '../../src/render/sandquay67/plan';
import type { Terrace } from '../../src/render/fabric/terrace';
import type { Surfaces } from '../../src/render/fabric/streetFit';
import { RUN_TURN_DEG } from '../../src/render/fabric/bays';
import { realTownData } from './realData';

export type Layout = (w: Piece) => { a: number; b: number; shop?: boolean; clipped?: boolean }[];

export interface Piece {
  p0: [number, number];
  p1: [number, number];
  /** u at the two ends (m). */
  u0: number;
  u1: number;
  /** aWall.z (wall top in storey units · 2.8), aWall.w (style + seed / 100). */
  zTop: number;
  flag: number;
  /** aFace. */
  finish: number;
  flags: number;
  len: number;
  trade: number;
  doors: number;
  /** Storeys counted from here (m ODN), storey height (m). */
  datum: number;
  storeyH: number;
  /** Bottom and top of the wall (m ODN) at its two ends. */
  bot0: number;
  bot1: number;
  top0: number;
  top1: number;
  /** The ground it faces at its ends (m ODN). */
  g0: number;
  g1: number;
  /** Quads: plan ends and bottom/top at each end (m ODN). */
  quads: { a: [number, number]; b: [number, number]; ba: number; bb: number; ta: number; tb: number; ga?: number; gb?: number }[];
}

export interface Built {
  pieces: Piece[];
  roofs: { a: number[]; b: number[]; c: number[] }[];
  jobs: { ring: [number, number][]; num: number; town: boolean }[];
  rings: { r: [number, number][]; drawn: boolean }[];
  /** The shops as dart.ts built them (src/render/fabric/shops.ts). */
  shops: NonNullable<DartScene['shopsBuilt']>;
  /** The numbers of the buildings drawn on a river wall (src/render/fabric/streetFit.ts, "at the tide"). */
  tidal: number[];
  /** (hollows) The houses with a door on a ramp, and the steps up to it (m). */
  rampDoors: DartScene['rampDoors'];
  /** Everything the pass added to the scene (the walls' tiles, `landmark-details`, `landmark-fine`, the roofscape). */
  fixed: THREE.Group;
  /** handoff: (houses2) the ordinary houses' walls as told to the small real things (src/render/fabric/nearThings.ts). */
  nearWalls: DartScene['nearWalls'];
  /** (trades) The record's fronts on houses that are no shop by rule. */
  tradeFronts: DartScene['tradeFronts'];
  /** (storeys) Every house as built, with its street's line (src/render/fabric/streets67.ts). */
  houses: DartScene['housesBuilt'];
  /** (sides) The ordinary houses' blank side walls as built (src/render/fabric/sideWalls.ts). */
  sideWalls: DartScene['sideWalls'];
}

const ccw = (r: readonly (readonly [number, number])[]): [number, number][] => {
  let a = 0;
  for (let i = 0; i < r.length; i++) a += r[i]![0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * r[i]![1];
  return (a >= 0 ? [...r] : [...r].reverse()) as [number, number][];
};
const inTown = (e: number, n: number) => TOWNS.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax);

/** The buildings pass of src/render/dart.ts on the real town, headless; its meshes read back into wall pieces. */
export function buildTown(Scene: { prototype: object } = DartScene): Built {
  const t = realTownData();
  const fake: Record<string, unknown> = {
    // (platforms) and the towns' grid, as the scene has it: a house beyond it is raised (src/render/layout67/hillLift.ts).
    input: { era: '1967', detail: 'high', features: t.features, roads: t.roads, geo: t.geo, town: t.town, quays: t.quays },
    // (platforms) and what the ground is drawn up to (DartScene.townDrawing): the walls read the ground as drawn.
    features: t.features,
    roadNet: t.net,
    groundAt: t.groundAt,
    streetGroundAt: t.streetGroundAt,
    fixed: new THREE.Group(),
    floating: new THREE.Group(), // (lead, O-98) the scene's own: the additions afloat join it in the buildings pass
    buildingUniforms: { uNight: { value: 0 } },
    ensigns: [],
    burgees: [],
  };
  Object.setPrototypeOf(fake, Scene.prototype);
  const scene = fake as unknown as {
    buildBuildings(f: unknown): void;
    terraceOf(b: unknown, num: number, s: Surfaces, given: unknown): Terrace | undefined;
    fixed: THREE.Group;
    shopsBuilt?: DartScene['shopsBuilt'];
    tidalBuilt?: number[];
    rampDoors?: DartScene['rampDoors'];
    nearWalls?: DartScene['nearWalls'];
    housesBuilt?: DartScene['housesBuilt'];
    tradeFronts?: DartScene['tradeFronts'];
    sideWalls?: DartScene['sideWalls'];
  };
  scene.buildBuildings(t.features);
  const pieces: Piece[] = [];
  const roofs: Built['roofs'] = [];
  for (const mesh of scene.fixed.children) {
    if (mesh.name !== 'buildings') continue;
    const g = (mesh as THREE.Mesh).geometry;
    const P = g.getAttribute('position').array;
    const Wl = g.getAttribute('aWall').array;
    const G = g.getAttribute('aGround').array;
    const F = g.getAttribute('aFace').array;
    const count = g.getAttribute('position').count;
    let last: Piece | undefined;
    for (let i = 0; i < count; ) {
      const zTop = Wl[i * 4 + 2]!;
      if (zTop <= 0) {
        roofs.push({ a: [P[i * 3]!, -P[i * 3 + 2]!, P[i * 3 + 1]!], b: [P[i * 3 + 3]!, -P[i * 3 + 5]!, P[i * 3 + 4]!], c: [P[i * 3 + 6]!, -P[i * 3 + 8]!, P[i * 3 + 7]!] });
        i += 3;
        last = undefined;
        continue;
      }
      const v = (k: number) => ({ e: P[(i + k) * 3]!, n: -P[(i + k) * 3 + 2]!, y: P[(i + k) * 3 + 1]!, u: Wl[(i + k) * 4]!, wy: Wl[(i + k) * 4 + 1]!, g: G[(i + k) * 3]! });
      const v0 = v(0);
      const v1 = v(1);
      const v2 = v(2);
      const v5 = v(5);
      const scale = Math.abs(v5.y - v0.y) > 1e-3 ? (v5.wy - v0.wy) / (v5.y - v0.y) : Math.abs(v2.y - v1.y) > 1e-3 ? (v2.wy - v1.wy) / (v2.y - v1.y) : 1;
      const datum = v0.y - v0.wy / scale;
      // (sides) a blank side wall has its house's seed there, under a half (src/render/fabric/sideWalls.ts): no rows of windows, so 0.
      const flag = Wl[i * 4 + 3]! < 0.5 ? 0 : Wl[i * 4 + 3]!;
      const finish = F[i * 4]!;
      const flags = F[i * 4 + 1]!;
      const len = F[i * 4 + 2]!;
      // (sides) a blank side wall has its few openings in those two places (src/render/fabric/sideWalls.ts).
      const blank = flag === 0;
      const trade = blank ? 0 : F[i * 4 + 3]!;
      const doors = blank ? 0 : G[i * 3 + 2]!;
      // (platforms) and the ground each quad was drawn for at its ends: a run's profile is not straight between its ends.
      const quad = { a: [v0.e, v0.n] as [number, number], b: [v1.e, v1.n] as [number, number], ba: v0.y, bb: v1.y, ta: v5.y, tb: v2.y, ga: datum + v0.g / scale, gb: datum + v1.g / scale };
      const cont =
        last &&
        last.zTop === zTop &&
        last.flag === flag &&
        last.len === len &&
        last.flags === flags &&
        Math.abs(last.u1 - v0.u) < 1e-3 &&
        Math.hypot(last.p1[0] - v0.e, last.p1[1] - v0.n) < 1e-3;
      if (cont) {
        last!.p1 = [v1.e, v1.n];
        last!.doors |= doors; // shopfronts: a door on any of the run's pieces
        last!.u1 = v1.u;
        last!.bot1 = v1.y;
        last!.top1 = v2.y;
        last!.g1 = datum + v1.g / scale;
        last!.quads.push(quad);
      } else {
        last = {
          p0: [v0.e, v0.n], p1: [v1.e, v1.n], u0: v0.u, u1: v1.u, zTop, flag, finish, flags, len, trade, doors, datum, storeyH: 2.8 / scale,
          bot0: v0.y, bot1: v1.y, top0: v5.y, top1: v2.y, g0: datum + v0.g / scale, g1: datum + v1.g / scale, quads: [quad],
        };
        pieces.push(last);
      }
      i += 6;
    }
  }
  // The jobs as dart.ts makes them: outlines whole, or a hillside terrace as its houses.
  const f = t.features;
  const cover = buildingCover(f.buildings);
  // As src/render/dart.ts: the terrace rule reads the ground as the roads left it, before the houses' shelves.
  const streetSurfaces: Surfaces = { surfaceAt: (e, n) => t.net.surfaceAt(e, n, false, 'ground'), groundAt: t.streetGroundAt };
  const given = [...BUILDINGS_1967, ...SANDQUAY_BUILDINGS];
  const jobs: Built['jobs'] = [];
  const rings: Built['rings'] = [];
  f.buildings.forEach((b, idx) => {
    if (b.r.length < 3) return;
    const drawn = !cover.inside(idx) && !notABuilding(b.r) && b.n !== 'Hindostan';
    rings.push({ r: ccw(b.r), drawn });
    if (!drawn) return;
    const num = b.k ?? idx;
    const ce = b.r.reduce((a, p) => a + p[0], 0) / b.r.length;
    const cn = b.r.reduce((a, p) => a + p[1], 0) / b.r.length;
    // handoff: (kingswear5) a flat-topped Kingswear house drawn as its ranges (src/render/layout67/plan.ts KINGSWEAR_HOUSES).
    const parts = kingswearParts(b);
    if (parts) {
      for (const p of parts) jobs.push({ ring: ccw(p.r as [number, number][]), num, town: inTown(ce, cn) && !landmarkFor(b.r) });
      return;
    }
    // handoff: (hall) the west end of Fore Street's row at Kingswear is the parish's hall (src/render/landmarks67/kingswearHall.ts).
    const rule = b.r.length >= 4 ? scene.terraceOf.call(fake, b, num, streetSurfaces, given) : undefined;
    const hall = rule && withKingswearHall(num, rule, t.groundAt);
    if (hall) {
      for (const h of hall.terrace.houses.slice(0, -1)) jobs.push({ ring: ccw(h.ring), num: h.k, town: inTown(ce, cn) });
      for (const x of hall.blocks) jobs.push({ ring: ccw(x.ring), num, town: false });
      return;
    }
    const terrace = rule;
    if (terrace) for (const h of terrace.houses) jobs.push({ ring: ccw(h.ring), num: h.k, town: inTown(ce, cn) });
    else jobs.push({ ring: ccw(b.r), num, town: inTown(ce, cn) && !landmarkFor(b.r) });
  });
  return { pieces, roofs, jobs, rings, shops: scene.shopsBuilt ?? [], tidal: scene.tidalBuilt ?? [], rampDoors: scene.rampDoors ?? [], fixed: scene.fixed, nearWalls: scene.nearWalls ?? [], tradeFronts: scene.tradeFronts, houses: scene.housesBuilt ?? [], sideWalls: scene.sideWalls ?? [] };
}

// ------------------------------------------------------------------------------------------------ the audit

export const END_MARGIN = 0.3;
/** Storey lines of neighbours in a row may differ by this, once the ground's step is taken off (m). */
export const ROW_TOL = 0.3;
const ANG = Math.cos(((RUN_TURN_DEG - 0.01) * Math.PI) / 180);

export interface Counts {
  pieces: number;
  windowed: number;
  columns: number;
  cut: number;
  nearEnd: number;
  short: number;
  restart: number;
  row: number;
  /** Of `row`, both fronts street faces. */
  rowStreet: number;
  rowPairs: number;
}

const dir = (p: Piece) => {
  const l = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]) || 1;
  return [(p.p1[0] - p.p0[0]) / l, (p.p1[1] - p.p0[1]) / l] as const;
};
/** The row faults of the last audit, with the two fronts' datums, storey heights and ground (for the report). */
export const rowInfo: { at: [number, number]; datum: number[]; storey: number[]; ground: number[]; worst: number }[] = [];
const key = (q: readonly [number, number]) => `${Math.round(q[0] * 5)},${Math.round(q[1] * 5)}`;

/** Count the faults (see the file's comment), on the pieces in `keep` (default: all). */
export function audit(b: Built, layout: Layout, keep: (p: Piece) => boolean = () => true): { counts: Counts; where: Record<string, [number, number][]> } {
  const where: Record<string, [number, number][]> = { cut: [], nearEnd: [], short: [], restart: [], row: [], gap: [] };
  rowInfo.length = 0;
  const counts: Counts = { pieces: 0, windowed: 0, columns: 0, cut: 0, nearEnd: 0, short: 0, restart: 0, row: 0, rowStreet: 0, rowPairs: 0 };
  // Piece ends, for neighbours.
  const starts = new Map<string, Piece[]>();
  const ends = new Map<string, Piece[]>();
  const add = (m: Map<string, Piece[]>, q: readonly [number, number], p: Piece) => {
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      const k = `${Math.round(q[0] * 5) + dx},${Math.round(q[1] * 5) + dy}`;
      const l = m.get(k);
      if (l) l.push(p);
      else m.set(k, [p]);
    }
  };
  for (const p of b.pieces) {
    add(starts, p.p0, p);
    add(ends, p.p1, p);
  }
  const collinear = (a: Piece, c: Piece) => {
    const [ax, ay] = dir(a);
    const [cx, cy] = dir(c);
    return ax * cx + ay * cy > ANG;
  };
  /** The piece that follows p in a straight line at its end (or precedes it at its start). */
  const after = (p: Piece) => (starts.get(key(p.p1)) ?? []).filter((q) => q !== p && Math.hypot(q.p0[0] - p.p1[0], q.p0[1] - p.p1[1]) < 0.06 && collinear(p, q));
  const before = (p: Piece) => (ends.get(key(p.p0)) ?? []).filter((q) => q !== p && Math.hypot(q.p1[0] - p.p0[0], q.p1[1] - p.p0[1]) < 0.06 && collinear(p, q));
  const sameGrid = (a: Piece, c: Piece) => a.flag === c.flag && a.len === c.len && a.zTop === c.zTop && Math.abs(a.datum - c.datum) < 0.01;
  const sameBuilding = (a: Piece, c: Piece) => a.flag === c.flag && a.zTop === c.zTop && Math.abs(a.datum - c.datum) < 0.01 && Math.abs(a.storeyH - c.storeyH) < 0.01;
  // handoff: (level12) the corner between two houses of one row is not one building's: two neighbours whose numbers happen to
  // give one seed (one pair in 97) on a level row's one storey line looked like one house with its grid begun again.
  const own = new Map<string, Set<number>>();
  for (const h of b.houses) {
    if (h.house === undefined) continue;
    for (const q of h.ring) {
      const k = key(q as [number, number]);
      own.set(k, (own.get(k) ?? new Set<number>()).add(h.num));
    }
  }
  const between = (p: Piece) => (own.get(key(p.p1))?.size ?? 0) > 1;
  const mid = (p: Piece): [number, number] => [Math.round((p.p0[0] + p.p1[0]) / 2), Math.round((p.p0[1] + p.p1[1]) / 2)];
  for (const p of b.pieces) {
    if (!keep(p)) continue;
    counts.pieces++;
    if (p.flag < 0.5) continue;
    // A window row needs the wall to reach a storey's head.
    if (p.zTop < 2.8 * 0.85 + 0.25) continue;
    const cols = layout(p);
    if (!cols.length) continue;
    counts.windowed++;
    const nextOn = after(p).some((q) => sameGrid(p, q) && Math.abs(q.u0 - p.u1) < 1e-3);
    const prevOn = before(p).some((q) => sameGrid(p, q) && Math.abs(q.u1 - p.u0) < 1e-3);
    const lo = Math.min(p.u0, p.u1);
    const hi = Math.max(p.u0, p.u1);
    let cut = 0;
    let near = 0;
    for (const c of cols) {
      if (c.b <= lo || c.a >= hi) continue;
      counts.columns++;
      if (c.clipped || (c.a < lo - 1e-3 && !prevOn) || (c.b > hi + 1e-3 && !nextOn)) cut++;
      else if (!c.shop && ((!prevOn && c.a - lo < END_MARGIN) || (!nextOn && hi - c.b < END_MARGIN))) near++;
    }
    if (cut) {
      counts.cut += cut;
      where.cut!.push(mid(p));
    }
    if (near) {
      counts.nearEnd += near;
      where.nearEnd!.push(mid(p));
    }
    // A run's length is what decides whether it may have a window.
    let run = hi - lo;
    for (let q = after(p).find((x) => sameGrid(p, x) && Math.abs(x.u0 - p.u1) < 1e-3), k = 0; q && k < 50; q = after(q).find((x) => sameGrid(q!, x) && Math.abs(x.u0 - q!.u1) < 1e-3), k++) run += Math.abs(q.u1 - q.u0);
    for (let q = before(p).find((x) => sameGrid(p, x) && Math.abs(x.u1 - p.u0) < 1e-3), k = 0; q && k < 50; q = before(q).find((x) => sameGrid(q!, x) && Math.abs(x.u1 - q!.u0) < 1e-3), k++) run += Math.abs(q.u1 - q.u0);
    if (run < 2.2 && cols.some((c) => c.b > lo && c.a < hi)) {
      counts.short++;
      where.short!.push(mid(p));
    }
    // A restart: the same building's front goes straight on at p's end with its own grid.
    if (!between(p) && after(p).some((q) => q.flag > 0.5 && sameBuilding(p, q) && !(sameGrid(p, q) && Math.abs(q.u0 - p.u1) < 1e-3))) {
      counts.restart++;
      where.restart!.push([Math.round(p.p1[0]), Math.round(p.p1[1])]);
    }
    // A row: another building's front goes straight on at p's end. Their storey lines should agree, but for the
    // difference in the ground along the two fronts (a street that rises steps its houses' floors with it): a line
    // that is out by more than ROW_TOL once the ground's own step is taken off is a fault.
    for (const q of after(p)) {
      if (q.flag < 0.5 || sameBuilding(p, q) || q.zTop < 2.8) continue;
      // handoff: (kingswear4) the houses of a terrace drawn level (src/render/fabric/terrace.ts House.datum) share
      // one storey line by design: their windows are in line with each other whatever the ground does under them.
      // (walls12) And so do two of them whose ground floors are a whole storey apart: the street climbs past the row, and the
      // upper house's door is a floor up on the same lines (src/render/dart.ts, H-8).
      const floorsApart = (p.datum - q.datum) / p.storeyH;
      if (Math.abs(floorsApart - Math.round(floorsApart)) * p.storeyH < 1e-3 && Math.abs(floorsApart) < 1.5 && Math.abs(p.storeyH - q.storeyH) < 1e-3) continue;
      const step = Math.abs(q.g0 - p.g1);
      if (step > 0.3) continue;
      counts.rowPairs++;
      const groundStep = (q.g0 + q.g1) / 2 - (p.g0 + p.g1) / 2;
      const top = Math.min(p.top1, q.top0) - 0.5;
      let worst = 0;
      for (let k = 1; p.datum + k * p.storeyH < top; k++) {
        const y = p.datum + k * p.storeyH;
        const m = Math.round((y + groundStep - q.datum) / q.storeyH);
        if (m < 1 || q.datum + m * q.storeyH > top) continue;
        worst = Math.max(worst, Math.abs(y + groundStep - (q.datum + m * q.storeyH)));
      }
      if (worst > ROW_TOL) {
        const isStreet = (x: Piece) => Math.floor((x.flags + 0.5) / 32) % 2 === 1;
        if (isStreet(p) && isStreet(q)) counts.rowStreet++;
        counts.row++;
        where.row!.push([Math.round(p.p1[0]), Math.round(p.p1[1])]);
        if (isStreet(p) && isStreet(q)) rowInfo.push({ at: [Math.round(p.p1[0]), Math.round(p.p1[1])], datum: [+p.datum.toFixed(2), +q.datum.toFixed(2)], storey: [+p.storeyH.toFixed(2), +q.storeyH.toFixed(2)], ground: [+((p.g0 + p.g1) / 2).toFixed(2), +((q.g0 + q.g1) / 2).toFixed(2)], worst: +worst.toFixed(2) });
      }
    }
  }
  return { counts, where };
}

/**
 * Holes in walls: along every edge of every drawn outline (every 0.5 m), the height from the ground in front of it
 * (or the water) to its own roof just inside must be covered by a wall on that line or by another building's body
 * just outside. What is left uncovered is a hole the eye sees through.
 */
export function gaps(b: Built, keep: (j: Built['jobs'][number]) => boolean = () => true, debug?: unknown[]): { edges: number; holed: number; foot: number; hidden: number; area: number; where: [number, number, number][] } {
  const t = realTownData();
  const CELL = 4;
  const wallGrid = new Map<string, Piece['quads'][number][]>();
  const roofGrid = new Map<string, Built['roofs'][number][]>();
  const put = <T>(m: Map<string, T[]>, x0: number, x1: number, y0: number, y1: number, v: T) => {
    for (let x = Math.floor(Math.min(x0, x1) / CELL); x <= Math.floor(Math.max(x0, x1) / CELL); x++)
      for (let y = Math.floor(Math.min(y0, y1) / CELL); y <= Math.floor(Math.max(y0, y1) / CELL); y++) {
        const k = `${x},${y}`;
        const l = m.get(k);
        if (l) l.push(v);
        else m.set(k, [v]);
      }
  };
  for (const p of b.pieces) for (const q of p.quads) put(wallGrid, q.a[0], q.b[0], q.a[1], q.b[1], q);
  for (const r of b.roofs) put(roofGrid, Math.min(r.a[0]!, r.b[0]!, r.c[0]!), Math.max(r.a[0]!, r.b[0]!, r.c[0]!), Math.min(r.a[1]!, r.b[1]!, r.c[1]!), Math.max(r.a[1]!, r.b[1]!, r.c[1]!), r);
  const roofAt = (e: number, n: number): number => {
    let best = -Infinity;
    for (const r of roofGrid.get(`${Math.floor(e / CELL)},${Math.floor(n / CELL)}`) ?? []) {
      const [ax, ay, ah] = r.a as [number, number, number];
      const [bx, by, bh] = r.b as [number, number, number];
      const [cx, cy, ch] = r.c as [number, number, number];
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((by - cy) * (e - cx) + (cx - bx) * (n - cy)) / d;
      const l2 = ((cy - ay) * (e - cx) + (ax - cx) * (n - cy)) / d;
      const l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      best = Math.max(best, l1 * ah + l2 * bh + l3 * ch);
    }
    return best;
  };
  // Outlines drawn by something else (the modelled landmarks, the 1967 additions): their bodies cover.
  const undrawn = b.rings.filter((r) => !r.drawn || landmarkFor(r.r));
  const inRing = (r: [number, number][], x: number, y: number) => {
    let c = false;
    for (let i = 0, k = r.length - 1; i < r.length; k = i++) {
      const [xi, yi] = r[i]!;
      const [xk, yk] = r[k]!;
      if (yi > y !== yk > y && x < ((xk - xi) * (y - yi)) / (yk - yi) + xi) c = !c;
    }
    return c;
  };
  let edges = 0;
  let holed = 0;
  let foot = 0;
  let area = 0;
  let hidden = 0;
  const where: [number, number, number][] = [];
  for (const job of b.jobs) {
    if (!keep(job)) continue;
    const r = job.ring;
    // Outlines with no roof of their own in the mesh are modelled elsewhere.
    const ce = r.reduce((a, p) => a + p[0], 0) / r.length;
    const cn = r.reduce((a, p) => a + p[1], 0) / r.length;
    for (let i = 0; i < r.length; i++) {
      const p0 = r[i]!;
      const p1 = r[(i + 1) % r.length]!;
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (len < 0.6) continue;
      const ue = (p1[0] - p0[0]) / len;
      const un = (p1[1] - p0[1]) / len;
      const oe = un;
      const on = -ue;
      let holeHere = 0;
      let footHere = false;
      let samples = 0;
      let bare = 0;
      for (let s = 0.25; s < len - 0.2; s += 0.5) {
        const e = p0[0] + ue * s;
        const n = p0[1] + un * s;
        const roofTop = roofAt(e - oe * 0.03, n - on * 0.03);
        if (!Number.isFinite(roofTop)) continue;
        samples++;
        const ground = Math.max(t.groundAt(e + oe * 0.4, n + on * 0.4), 0.5);
        if (roofTop - ground < 0.4) continue;
        const ivs: [number, number][] = [];
        for (const q of wallGrid.get(`${Math.floor(e / CELL)},${Math.floor(n / CELL)}`) ?? []) {
          const qx = q.b[0] - q.a[0];
          const qy = q.b[1] - q.a[1];
          const ql = Math.hypot(qx, qy);
          if (ql < 1e-6) continue;
          const f = ((e - q.a[0]) * qx + (n - q.a[1]) * qy) / (ql * ql);
          if (f < -0.02 || f > 1.02) continue;
          const d = Math.abs((e - q.a[0]) * qy - (n - q.a[1]) * qx) / ql;
          if (d > 0.08) continue;
          const ff = Math.min(1, Math.max(0, f));
          ivs.push([q.ba + (q.bb - q.ba) * ff, q.ta + (q.tb - q.ta) * ff]);
        }
        // Where a wall stands on the line, the roof just inside may be a taller building's whose outline overlaps this
        // one (the data's overlaps): the hole is measured up to this wall's own top.
        let top = roofTop;
        if (ivs.length) top = Math.min(top, Math.max(...ivs.map((x) => x[1])) + 0.1);
        else bare++;
        const xo = e + oe * 0.25;
        const yo = n + on * 0.25;
        const nb = roofAt(xo, yo);
        if (Number.isFinite(nb)) ivs.push([-Infinity, nb]);
        if (undrawn.some((u) => inRing(u.r, xo, yo))) ivs.push([-Infinity, Infinity]);
        ivs.sort((a, c) => a[0] - c[0]);
        let y = ground + 0.15;
        let open = 0;
        for (const [a, c] of ivs) {
          if (a > y) {
            open += Math.min(a, top - 0.15) - y;
            if (y < ground + 0.6) footHere = true;
          }
          y = Math.max(y, c);
          if (y >= top - 0.15) break;
        }
        if (y < top - 0.15) open += top - 0.15 - y;
        if (open > 0.05) {
          holeHere += open * 0.5;
          if (debug && open > 0.5) debug.push({ e: +e.toFixed(1), n: +n.toFixed(1), ground: +ground.toFixed(2), top: +top.toFixed(2), nb: +nb.toFixed(2), ivs: ivs.map((x) => x.map((z) => +z.toFixed(2))), num: job.num, edge: i, len: +len.toFixed(1) });
        }
      }
      if (!samples) continue;
      edges++;
      if (holeHere >= 0.5) {
        holed++;
        area += holeHere;
        if (footHere) foot++;
        if (bare) hidden++;
        where.push([Math.round((p0[0] + p1[0]) / 2), Math.round((p0[1] + p1[1]) / 2), +holeHere.toFixed(1)]);
      }
    }
    void ce;
    void cn;
  }
  return { edges, holed, foot, hidden, area: Math.round(area), where };
}

// ------------------------------------------------------------------------------------------------ the shops

/**
 * The shops: how many have no door drawn on any street front (a door bit set on a wall piece along the shop's door
 * edge), and how many pairs of neighbouring shopfronts (fronts within 2.5 m, along one street or round its corner)
 * share their trade (and so their display) or their front's make.
 */
export function shopAudit(b: Built): { shops: number; doorless: number; where: [number, number][]; pairs: number; sameTrade: number; sameLook: number; trades: number } {
  const near = (a: readonly [number, number], p: readonly [number, number], q: readonly [number, number]) => {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((a[0] - p[0]) * dx + (a[1] - p[1]) * dy) / L2));
    return Math.hypot(a[0] - p[0] - t * dx, a[1] - p[1] - t * dy);
  };
  let doorless = 0;
  const where: [number, number][] = [];
  for (const s of b.shops) {
    let drawn = false;
    if (s.door) {
      // A wall piece lying along one of the shop's street fronts with a door bit set.
      drawn = b.pieces.some((p) => p.doors > 0 && p.trade > 0 && s.edges.some(([e0, e1]) => near(p.p0, e0, e1) < 0.05 && near(p.p1, e0, e1) < 0.05));
    }
    if (!drawn) {
      doorless++;
      where.push([Math.round(s.edges[0]![0][0]), Math.round(s.edges[0]![0][1])]);
    }
  }
  let pairs = 0;
  let sameTrade = 0;
  let sameLook = 0;
  for (let i = 0; i < b.shops.length; i++)
    for (let j = i + 1; j < b.shops.length; j++) {
      const A = b.shops[i]!;
      const B = b.shops[j]!;
      const meet = A.edges.some(([a0, a1]) => B.edges.some(([b0, b1]) => near(a0, b0, b1) < 2.5 || near(a1, b0, b1) < 2.5 || near(b0, a0, a1) < 2.5 || near(b1, a0, a1) < 2.5));
      if (!meet) continue;
      pairs++;
      if (A.trade === B.trade) sameTrade++;
      if ((A.look & 31) === (B.look & 31)) sameLook++;
    }
  return { shops: b.shops.length, doorless, where, pairs, sameTrade, sameLook, trades: new Set(b.shops.map((s) => s.trade)).size };
}
