/**
 * The ways audit (agent ways; the owner, 16 December 2026: "Please check every path in the game ... many seem to be too
 * high above ground, too thick or disconnected"; "Please check every road in the game for graphic fidelity - many seem to
 * have breaks in the road, too high above ground, too thick or disconnected"). Where the roads audit (roadAudit.ts)
 * reads the plan on Dartmouth's side, this one reads what is drawn, over the whole play area (PLAY_BOUNDS and its
 * `also`, both sides of the river): the road meshes are built as the game builds them (`RoadNetwork.mesh`, on the
 * ground the scene hands it), their triangles are walked, and each surface's edge is read against the ground as the
 * terrain draws it (the town grid's triangles snapped to the walls: `feetInput`) and against the other strips.
 *
 * At every half metre of every outer edge of a drawn top (carriageway, pavement, apron, path, a step's tread), what is
 * beside it is the higher of the drawn ground 0.1 m out and any other drawn top just past the edge (or 0.25 m out). The drop from the
 * edge to it is:
 *
 * - **kerb**: up to `KERB_OK` (0.15 m: a kerb is 0.12 m);
 * - **high**: more, with no face drawn down from the edge: a ribbon in the air with the ground seen under it;
 * - **thick**: more, with a face drawn down from it (a wall, a bank, a kerb's stone): the strip's side seen as a slab.
 *   A face is fair where it is a retaining wall a player can read as one; the audit reports every one by its height
 *   (`thick` over `THICK_M`, 0.3 m), and the test holds the metres;
 * - **buried edge**: the drawn ground more than `BURIED_M` (0.05 m) over the edge: the turf over the tar;
 * - **gap**: nothing at 0.25 m but the ground, and another strip's top within a metre beyond it, within half a metre
 *   of the edge's level: a sliver of ground between two strips that should meet (a junction's wedge, a path short of a
 *   road);
 * - **step**: another strip's top at 0.25 m more than `STEP_M` (0.05 m) under the edge, with no face: two strips that
 *   meet at different levels.
 *
 * And along every road's and path's line, every metre, on the middle and 0.3 m inside each edge as planned:
 *
 * - **hole**: no drawn top over the point at all (the strip cut off, a piece left out, a tile's edge);
 * - **buried**: the drawn ground more than 0.05 m over the top drawn there.
 *
 * Read for what each thing is; nothing here changes the town.
 */
import { insideRing } from '../../src/render/landmarks';
import { SOUTH_YARD, rdycFromEN } from '../../src/render/rdyc';
import * as THREE from 'three';
import { PLAY_BOUNDS } from '../../src/gull/game/playArea';
import { TOWNS } from '../../src/render/population';
import { feetInput, type RealTown } from './realData';
import { farGround } from '../../src/render/farGround';
import { along, platform2Road, N_MAX, WALL } from '../../src/render/layout67/kingswearFormation';
import { buildingsOf, channelAt } from './roadAudit';

export const KERB_OK = 0.15;
export const THICK_M = 0.3;
export const BURIED_M = 0.05;
export const STEP_M = 0.05;

const KIND = { carriageway: 0, kerb: 1, pavement: 2, bank: 3, path: 4, wall: 5, zebra: 6, apron: 7 } as const;
const NAME = ['carriageway', 'kerb', 'pavement', 'bank', 'path', 'wall', 'zebra', 'apron'];

const inBox = (b: { eMin: number; eMax: number; nMin: number; nMax: number }, e: number, n: number) => e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax;
/** In the play area (the harbour's box or any box in `also`). */
export const inPlay = (e: number, n: number): boolean => inBox(PLAY_BOUNDS, e, n) || PLAY_BOUNDS.also.some((b) => inBox(b, e, n));
const inTown = (e: number, n: number) => TOWNS.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax);
/** Which side of the river (the roads audit's channel), for the tables. */
export const side = (e: number, n: number): 'Kingswear' | 'Dartmouth' => (e < channelAt(n) ? 'Dartmouth' : 'Kingswear');

interface Tri {
  /** Plan corners (e, n) and heights. */
  e: [number, number, number];
  n: [number, number, number];
  h: [number, number, number];
  kind: number;
}

/** A 2 m bucket index of triangles by their plan box. */
class TriIndex {
  private readonly m = new Map<number, Tri[]>();
  private static key(i: number, j: number) {
    return i * 131071 + j;
  }
  add(t: Tri): void {
    const i0 = Math.floor(Math.min(...t.e) / 2);
    const i1 = Math.floor(Math.max(...t.e) / 2);
    const j0 = Math.floor(Math.min(...t.n) / 2);
    const j1 = Math.floor(Math.max(...t.n) / 2);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = TriIndex.key(i, j);
      const l = this.m.get(k);
      if (l) l.push(t);
      else this.m.set(k, [t]);
    }
  }
  near(e: number, n: number): readonly Tri[] {
    return this.m.get(TriIndex.key(Math.floor(e / 2), Math.floor(n / 2))) ?? [];
  }
}

/** The height of a flat triangle over (e, n), or undefined outside it. */
function heightIn(t: Tri, e: number, n: number): number | undefined {
  const [ae, be, ce] = t.e;
  const [an, bn, cn] = t.n;
  const d = (bn - cn) * (ae - ce) + (ce - be) * (an - cn);
  if (Math.abs(d) < 1e-9) return undefined;
  const wa = ((bn - cn) * (e - ce) + (ce - be) * (n - cn)) / d;
  const wb = ((cn - an) * (e - ce) + (ae - ce) * (n - cn)) / d;
  const wc = 1 - wa - wb;
  if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) return undefined;
  return wa * t.h[0] + wb * t.h[1] + wc * t.h[2];
}

/** Distance in plan from (e, n) to segment a–b. */
function segDist(e: number, n: number, ae: number, an: number, be: number, bn: number): number {
  const de = be - ae;
  const dn = bn - an;
  const L = de * de + dn * dn;
  const t = L > 0 ? Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L)) : 0;
  return Math.hypot(e - ae - de * t, n - an - dn * t);
}

export interface WayFault {
  kind: 'high' | 'thick' | 'buried edge' | 'gap' | 'step' | 'hole' | 'buried';
  /** What the strip is: carriageway, pavement, path, apron, steps. */
  what: string;
  e: number;
  n: number;
  /** Metres: the drop (high, thick, step), the rise (buried), the gap's width. */
  by: number;
  /** Metres of edge or line, as a stretch (consecutive readings together). */
  along: number;
  side: 'Kingswear' | 'Dartmouth';
  town: boolean;
}

export interface WayAudit {
  tops: number;
  faces: number;
  /** Metres of outer edge read, by what the strip is. */
  edgeM: Record<string, number>;
  faults: WayFault[];
  /** (hollows) Every reading the faults were made of, with the metres it stands for and the profile whose line it is on (hole, buried). */
  readings: { kind: WayFault['kind']; what: string; e: number; n: number; by: number; len: number; p?: number }[];
}

const f1 = (x: number) => Math.round(x * 10) / 10;
const f2 = (x: number) => Math.round(x * 100) / 100;

/** The ground as drawn: the town grid's triangles (snapped to the walls), and beyond the grid the 8 m terrain's own. */
export function drawnGroundOf(t: RealTown): (e: number, n: number) => number {
  const feet = feetInput(t).feetAt;
  const farTri = farGround(t.geo.elevation);
  const far = (e: number, n: number) => t.noss.drawnAt(e, n) ?? farTri(e, n); // (noss2) Noss has a patch of its own
  const g = t.town.spec;
  return (e, n) => (e >= g.e0 && n >= g.n0 && e < g.e0 + g.nx * g.cell && n < g.n0 + g.ny * g.cell ? feet(e, n) : far(e, n));
}

/**
 * Builds the road meshes as the scene does and reads them. `detail` as the scene's (the performance preset is 'low':
 * the pavements' back faces are left out where they are low).
 */
export function auditWays(t: RealTown, detail: 'high' | 'low' = 'high', meshGround: 'drawn' | 'grid' = 'drawn'): WayAudit {
  const drawn = drawnGroundOf(t);
  // As src/render/dart.ts: the faces down a strip's edge reach the ground as drawn (`drawnGroundAt`). `meshGround`
  // 'grid' builds them as the game did before (agent ways), on the grid's own slope, for the table's "before".
  const group = t.net.mesh(meshGround === 'grid' ? t.groundAt : feetInput(t).feetAt, detail);
  // Kingswear's retaining wall under Fore Street and the fill behind it (src/render/layout67/kingswearFormation.ts) are
  // drawn as a landmark, not in the road meshes: an edge over them stands on them.
  const p2 = t.features.railway ? platform2Road(t.features.railway.lines) : undefined;
  // An edge tucked under a house front (FRONT_TUCK_M) has the house beside it, not the ground.
  const house = buildingsOf(t).at;
  const onFormationWall = (e: number, n: number) => {
    if (!p2 || n > N_MAX + 10) return false;
    const a = along(p2, e, n);
    return !a.end && Math.abs(a.d) >= WALL.face - 0.8 && Math.abs(a.d) <= WALL.face + WALL.back + WALL.fill + 1;
  };
  // (warfleet) The bridge at Warfleet and its walls (src/render/layout67/warfleetBridge.ts) are drawn as a landmark up to
  // the tar's edges and the steps' landing: an edge of the road there has a parapet beside it, not a drop.
  const bridge = t.net.bridge;
  const onBridge = (e: number, n: number) => {
    if (!bridge) return false;
    for (let k = bridge.k0; k <= bridge.k1; k++) if (Math.hypot(bridge.p.e[k]! - e, bridge.p.n[k]! - n) < 3.2) return true;
    return false;
  };
  // handoff: (kingswear7, O-83) the footway across the Yacht Club's yard runs under the yard's own paving, and the end of
  // Priory Street on the paving at the slip's head (src/render/rdyc.ts, drawn there and not laid in the ground): the
  // cut for the slip beside them is not what their edges stand on.
  const onClubYard = (e: number, n: number) => {
    const [x, y] = rdycFromEN(e, n);
    return (x > -14 && x < 14 && y > -12.4 && y < -9) || insideRing(SOUTH_YARD, e, n);
  };
  const tops = new TriIndex();
  const faces = new TriIndex();
  const topList: { tri: Tri; i: number[]; mesh: number }[] = [];
  let nFaces = 0;
  group.children.forEach((child, mi) => {
    const g = (child as THREE.Mesh).geometry as THREE.BufferGeometry;
    const pos = g.getAttribute('position');
    const kind = g.getAttribute('aKind');
    const idx = g.getIndex()!;
    for (let q = 0; q < idx.count; q += 3) {
      const vi = [idx.getX(q), idx.getX(q + 1), idx.getX(q + 2)];
      const tri: Tri = {
        e: [pos.getX(vi[0]!), pos.getX(vi[1]!), pos.getX(vi[2]!)],
        n: [-pos.getZ(vi[0]!), -pos.getZ(vi[1]!), -pos.getZ(vi[2]!)],
        h: [pos.getY(vi[0]!), pos.getY(vi[1]!), pos.getY(vi[2]!)],
        kind: Math.round(kind.getX(vi[0]!)),
      };
      // Flat (a top) or upright (a face), by the plan area against the slant area.
      const ux = tri.e[1] - tri.e[0], uy = tri.h[1] - tri.h[0], un = tri.n[1] - tri.n[0];
      const vx = tri.e[2] - tri.e[0], vy = tri.h[2] - tri.h[0], vn = tri.n[2] - tri.n[0];
      const nx = uy * vn - un * vy;
      const ny = un * vx - ux * vn;
      const nn = ux * vy - uy * vx;
      const L = Math.hypot(nx, ny, nn);
      if (L < 1e-9) continue;
      if (Math.abs(ny) / L > 0.5) {
        if (!inPlay(tri.e[0], tri.n[0])) continue;
        tops.add(tri);
        topList.push({ tri, i: vi.map((v) => v + mi * 1e7), mesh: mi });
      } else {
        faces.add(tri);
        nFaces++;
      }
    }
  });
  /** The highest drawn top over (e, n) within `reach` m under `h` and anything above it, or undefined. */
  const topAt = (e: number, n: number): number | undefined => {
    let best: number | undefined;
    for (const tr of tops.near(e, n)) {
      const y = heightIn(tr, e, n);
      if (y !== undefined && (best === undefined || y > best)) best = y;
    }
    return best;
  };
  /** Whether a face is drawn down from (e, n, h): an upright triangle whose plan line passes within 0.06 m and whose top is at h. */
  const faceAt = (e: number, n: number, h: number): number | undefined => {
    let low: number | undefined;
    for (const tr of faces.near(e, n)) {
      // The face's plan line: the two corners furthest apart in plan.
      let best = -1;
      let a = 0;
      let b = 1;
      for (const [p, q] of [[0, 1], [1, 2], [0, 2]] as const) {
        const d = Math.hypot(tr.e[p] - tr.e[q], tr.n[p] - tr.n[q]);
        if (d > best) [best, a, b] = [d, p, q];
      }
      if (segDist(e, n, tr.e[a], tr.n[a], tr.e[b], tr.n[b]) > 0.06) continue;
      const top = Math.max(...tr.h);
      if (top < h - 0.06) continue;
      const foot = Math.min(...tr.h);
      if (low === undefined || foot < low) low = foot;
    }
    return low;
  };

  // The outer edges of the tops: an edge used by one top triangle of its mesh.
  const edgeUse = new Map<string, number>();
  const ek = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
  for (const { i } of topList) for (const [p, q] of [[0, 1], [1, 2], [2, 0]] as const) {
    const k = ek(i[p]!, i[q]!);
    edgeUse.set(k, (edgeUse.get(k) ?? 0) + 1);
  }
  const faults: WayFault[] = [];
  const edgeM: Record<string, number> = {};
  /** Stretches: consecutive readings of one kind along one edge chain are one fault (keyed by kind and a 1 m cell). */
  const open = new Map<string, WayFault>();
  const readings: WayAudit['readings'] = [];
  const record = (kind: WayFault['kind'], what: string, e: number, n: number, by: number, step: number, p?: number) => {
    readings.push({ kind, what, e, n, by, len: step, p });
    // Join to a fault of the same kind and strip within 0.8 m (the last reading along the edge).
    const key = `${kind}|${what}|${Math.round(e)}|${Math.round(n)}`;
    for (const [de, dn] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const k = `${kind}|${what}|${Math.round(e) + de!}|${Math.round(n) + dn!}`;
      const f = open.get(k);
      if (f && Math.hypot(f.e - e, f.n - n) < 40) {
        f.by = Math.max(f.by, f2(by));
        f.along = f1(f.along + step);
        open.set(key, f);
        return;
      }
    }
    const f: WayFault = { kind, what, e: f1(e), n: f1(n), by: f2(by), along: step, side: side(e, n), town: inTown(e, n) };
    faults.push(f);
    open.set(key, f);
  };
  const STEP = 0.5;
  for (const { tri, i } of topList) {
    const what = tri.kind === KIND.kerb ? 'steps' : (NAME[tri.kind] ?? '?');
    if (what === 'zebra') continue;
    for (const [p, q, r] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const) {
      if (edgeUse.get(ek(i[p]!, i[q]!)) !== 1) continue;
      const ae = tri.e[p], an = tri.n[p], ah = tri.h[p];
      const be = tri.e[q], bn = tri.n[q], bh = tri.h[q];
      const L = Math.hypot(be - ae, bn - an);
      if (L < 1e-3) continue;
      // Outward: away from the third corner.
      let oe = -(bn - an) / L;
      let on = (be - ae) / L;
      const me = (ae + be) / 2;
      const mn = (an + bn) / 2;
      if ((tri.e[r] - me) * oe + (tri.n[r] - mn) * on > 0) [oe, on] = [-oe, -on];
      edgeM[what] = (edgeM[what] ?? 0) + L;
      const m = Math.max(1, Math.round(L / STEP));
      for (let s = 0; s < m; s++) {
        const f = (s + 0.5) / m;
        const e = ae + (be - ae) * f;
        const n = an + (bn - an) * f;
        if (!inPlay(e, n) || onFormationWall(e, n) || onClubYard(e, n)) continue;
        const h = ah + (bh - ah) * f;
        if (h - drawn(e, n) > 0.4 && onBridge(e, n)) continue;
        if (house(e + oe * 0.25, n + on * 0.25)) continue;
        // The ground just past the edge (0.1 m: further out, a slope across the road reads as a rise or a fall).
        const ge = drawn(e + oe * 0.1, n + on * 0.1);
        // Another top just past the edge (the strip it meets), else at the reading's 0.25 m.
        const other = topAt(e + oe * 0.03, n + on * 0.03) ?? topAt(e + oe * 0.25, n + on * 0.25);
        const len = L / m;
        // Another top beside it, at the edge's level or over it: joined (a strip's own next piece, or the road it meets).
        if (other !== undefined && other >= h - STEP_M) continue;
        const beside = Math.max(ge, other ?? -Infinity);
        const drop = h - beside;
        // (platforms, D136) A bench's battered bank (a top of bank or wall: src/render/roads.ts, DRAPE_BATTER) runs its
        // foot into the ground on purpose: earth over that edge is the bank meeting the turf, not turf on the tar.
        if (other === undefined && ge - h > BURIED_M && (tri.kind === KIND.bank || tri.kind === KIND.wall)) continue;
        if (other === undefined && ge - h > BURIED_M) {
          record('buried edge', what, e, n, ge - h, len);
          continue;
        }
        if (drop <= KERB_OK) {
          // Beside the ground: is there another strip within a metre, near this level (a sliver of ground between)?
          if (other === undefined) {
            for (const d of [0.5, 0.75, 1.0]) {
              const o2 = topAt(e + oe * d, n + on * d);
              if (o2 !== undefined && Math.abs(o2 - h) < 0.5) {
                record('gap', what, e, n, d - 0.25, len);
                break;
              }
            }
          }
          continue;
        }
        const foot = faceAt(e, n, h);
        if (foot !== undefined && foot <= beside + 0.05) {
          if (drop > THICK_M) record('thick', what, e, n, drop, len);
        } else if (other !== undefined && ge < other - 0.01 && drop <= 0.6) record('step', what, e, n, drop, len);
        else record('high', what, e, n, drop, len);
      }
    }
  }
  // Along every line: holes and buried tops.
  for (const [pi, p] of t.net.profiles.entries()) {
    const what = p.c === 'f' || p.c === 'w' ? 'path' : 'carriageway';
    const N = p.e.length;
    for (let k = 0; k + 1 < N; k++) {
      const L = Math.hypot(p.e[k + 1]! - p.e[k]!, p.n[k + 1]! - p.n[k]!);
      const m = Math.max(1, Math.round(L));
      for (let s = 0; s < m; s++) {
        const f = (s + 0.5) / m;
        const e0 = p.e[k]! + (p.e[k + 1]! - p.e[k]!) * f;
        const n0 = p.n[k]! + (p.n[k + 1]! - p.n[k]!) * f;
        if (!inPlay(e0, n0)) continue;
        const le = -(p.dn[k]! * (1 - f) + p.dn[k + 1]! * f);
        const ln = p.de[k]! * (1 - f) + p.de[k + 1]! * f;
        const halfL = f < 0.5 ? p.wl[k]! : p.wl[k + 1]!;
        const halfR = f < 0.5 ? p.wr[k]! : p.wr[k + 1]!;
        let hole = 0;
        let worst = -Infinity;
        let at: [number, number] = [e0, n0];
        for (const off of [0, Math.max(0, halfL - 0.3), -Math.max(0, halfR - 0.3)]) {
          const e = e0 + le * off;
          const n = n0 + ln * off;
          const top = topAt(e, n) ?? t.net.stepsTop(e, n);
          if (top === undefined) {
            hole++;
            continue;
          }
          const over = drawn(e, n) - top;
          if (over > worst) [worst, at] = [over, [e, n]];
        }
        // A hole: the middle and an edge both open (one edge alone is a narrowed side or a road's corner).
        if (hole >= 2) record('hole', what, e0, n0, 0, L / m, pi);
        else if (worst > BURIED_M) record('buried', what, at[0], at[1], worst, L / m, pi);
      }
    }
  }
  return { tops: topList.length, faces: nFaces, edgeM, faults, readings };
}

/** The metres of each kind of fault, by side (Dartmouth, Kingswear), by what the strip is, and over a metre. */
export function wayCounts(a: WayAudit): Record<string, number> {
  const out: Record<string, number> = {};
  const add = (k: string, v: number) => (out[k] = (out[k] ?? 0) + v);
  for (const f of a.faults) {
    const road = f.what === 'path' || f.what === 'steps' ? 'path' : 'road';
    add(`${f.kind} m`, f.along);
    add(`${f.kind} m, ${road}`, f.along);
    add(`${f.kind} m, ${f.side}`, f.along);
    if ((f.kind === 'high' || f.kind === 'thick' || f.kind === 'buried' || f.kind === 'buried edge') && f.by > 1) add(`${f.kind} over 1 m, m`, f.along);
  }
  for (const k of Object.keys(out)) out[k] = Math.round(out[k]!);
  return out;
}

export const describeWay = (f: WayFault) =>
  `${f.kind.padEnd(12)} ${f.what.padEnd(12)} (${f.e}, ${f.n})  ${f.by} m over ${f.along} m  ${f.side}${f.town ? '' : ' country'}`;

/** The worst `n` of a kind, by height times length (a short high piece ranks below a long one). */
export function worst(a: WayAudit, kind: WayFault['kind'], n = 50): WayFault[] {
  return a.faults.filter((f) => f.kind === kind).sort((x, y) => y.by * Math.sqrt(y.along) - x.by * Math.sqrt(x.along)).slice(0, n);
}
