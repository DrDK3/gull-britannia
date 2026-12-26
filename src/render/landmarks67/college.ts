import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { BAY_WIDE, baysFor } from '../fabric/bays';
import { COLLEGE, collegeAt } from '../layout67/plan';
import { insideRing } from '../landmarks';
import { Bits } from './close';
import { Front, ccw } from './front';
import { frameOf } from './trim';

/**
 * Gull Britannia: (the lead, O-22) the Britannia Royal Naval College's stone, on the ranges the town's builder draws
 * in brick (src/render/layout67/plan.ts COLLEGE; the walls keep the wall shader's windows). After the list entry
 * (1208626, read on British Listed Buildings for what the building is; no text, plan or picture copied): Flemish-bond
 * brick with Portland ashlar dressings; the ground floor of the river front in stone; an entrance block with engaged
 * porticos of two tiers; a balustraded parapet; tall stacks; the parade ground below a terrace wall with
 * round-headed arches, and a stair of three flights up from it to the entrance.
 *
 *  - The stone ground floor of the fronts towards the river: a plinth, piers between the windows (which are the
 *    wall's own, so the piers follow its bays: src/render/fabric/bays.ts), a keystone over each and a band above.
 *  - String courses at the floors and a cornice at the eaves along the same fronts.
 *  - The entrance: the five bays of the front's middle range with stone piers below, engaged columns in two tiers
 *    above, an entablature to each, a balustraded parapet and a pediment before the clock tower, and the door.
 *  - Brick stacks with stone caps on the front range and the pavilions.
 *  - The terrace: the level before the front carried out on a retaining wall over the bank the survey has there (the
 *    survey's ground is a slope where the wall stands; the wall is drawn 8 m before the bank's head, where the
 *    slope meets the parade ground, so that no ground is cut), with blind arches along its face and a parapet; and
 *    the stair where the map has its three ways: two flights down from the terrace to a landing, either side of a
 *    balcony, and one broad flight from the landing to the parade ground.
 *
 * Solid: the stacks, the terrace, its parapets and the stair, the entrance's piers, entablatures, parapet and
 * pediment. Drawing only (`kit.thin`, nothing more than 0.14 m proud of a wall but the columns): the stone facing,
 * the bands, the keystones, the columns, the arches' recesses. Every size here is an estimate
 * (docs/1967/landmarks-audit.md). Deterministic.
 */

type P = readonly [number, number];

const PORTLAND = 0xe6e0d0;
const PORTLAND_SHADE = 0xcfc8b6;
const WALL_STONE = 0xbdb6a4;
const TREAD = 0xc9c3b3;
const PAVING = 0xa9a294;
const RECESS = 0x7d776b;
const BRICK = 0x9a4d3c;
const POT = 0xb7694f;
const DARK = 0x1a1d20;
const DOOR = 0x2a1c14;
const SASH = 0xebe8de;

/** Which of COLLEGE.parts the stone is hung on: the front's three ranges, the pavilions and the south-west bay. */
export const RANGE = { west: 0, pavilionSW: 1, baySW: 2, pavilionNE: 4, centre: 25, east: 26 } as const;

/** The fronts that have a stone ground floor: a wall from `a` to `b` (outward on its right), the part of it seen. */
interface StoneFront {
  a: P;
  b: P;
  ground: number;
  eaves: number;
  floors: number;
  from?: number;
  to?: number;
}

const part = (i: number) => COLLEGE.parts[i]!;
const groundOf = (i: number) => 55 + (part(i).base ?? 0);
const eavesOf = (i: number) => groundOf(i) + part(i).eaves;

/** The College's stone fronts: each a whole wall of one of its ranges, so that its bays are the wall's own. */
export function collegeFronts(): StoneFront[] {
  const f = (i: number, a: P, b: P, from?: number, to?: number): StoneFront => ({ a, b, ground: groundOf(i), eaves: eavesOf(i), floors: part(i).floors ?? 3, from, to });
  const at = collegeAt;
  return [
    f(RANGE.west, at(0, 0), at(64, 0)),
    f(RANGE.centre, at(ENTRANCE.u0, -ENTRANCE.out), at(ENTRANCE.u1, -ENTRANCE.out)),
    f(RANGE.east, at(86, 0), at(150, 0)),
    // The south-west pavilion: its front beside the bay, its two ends, and the bay's three sides.
    f(RANGE.pavilionSW, at(-48.7, -8.5), at(0, -8.5), 0, 31.7),
    f(RANGE.pavilionSW, at(0, -8.5), at(0, 12.5), 0, 8.5),
    f(RANGE.pavilionSW, at(-48.7, 12.5), at(-48.7, -8.5)),
    f(RANGE.baySW, at(-17, -15.6), at(-0.3, -15.6)),
    f(RANGE.baySW, at(-0.3, -15.6), at(-0.3, 2), 0, 7.1),
    f(RANGE.baySW, at(-17, 2), at(-17, -15.6), 10.5, 17.6),
    // The north-east pavilion: its front and its two sides.
    f(RANGE.pavilionNE, at(150.5, -15), at(170, -15)),
    f(RANGE.pavilionNE, at(150.5, 6), at(150.5, -15), 6, 21),
    f(RANGE.pavilionNE, at(170, -15), at(170, 6)),
  ];
}

/** The entrance: the front's middle range, in the front's own u (m from its south-west end), `out` m before the wings. */
export const ENTRANCE = { u0: 64, u1: 86, out: 0.6, bays: 5, proud: 0.55, sill: 0.6 } as const;

function stoneFloor(kit: Kit, w: StoneFront): void {
  const F = new Front(w.a, w.b);
  const L = F.length;
  const { n, w: bw } = baysFor(L, BAY_WIDE);
  const from = w.from ?? 0;
  const to = w.to ?? L;
  const storey = (w.eaves - w.ground) / w.floors;
  const thin = kit.thin;
  const mid = (from + to) / 2;
  const len = to - from;
  // The wall's window in each bay: 1.5 m wide at the bay's middle, 0.3 to 0.8 of the storey (facade.ts, the brick
  // and stone style: a quarter to three-quarters of a 3 m bay, kept in metres whatever the bay).
  const sill = w.ground + 0.3 * storey - 0.08;
  const head = w.ground + 0.8 * storey + 0.08;
  const band = w.ground + storey;
  const half = Math.min(0.75 + 0.08, bw / 2 - 0.3);
  // The plinth to the sills, and the stone over the heads to the band.
  F.box(thin, mid, w.ground - 1.2, 0.07, len, sill - w.ground + 1.2, 0.14, PORTLAND);
  F.box(thin, mid, head, 0.07, len, band - head, 0.14, PORTLAND);
  // The piers between the windows, channelled: a shadow across each at every sixth of its height (a flat strip a
  // hair before the stone: two triangles a channel).
  for (let i = 0; i <= n; i++) {
    const lo = Math.max(from, i === 0 ? 0 : (i - 0.5) * bw + half);
    const hi = Math.min(to, i === n ? L : (i + 0.5) * bw - half);
    // (Bay i's window is centred at (i + 0.5) bays: pier i stands between window i - 1 and window i.)
    if (hi - lo < 0.2) continue;
    F.box(thin, (lo + hi) / 2, sill, 0.07, hi - lo, head - sill, 0.14, PORTLAND);
    for (let k = 1; k < 6; k++) thin.add(new THREE.PlaneGeometry(hi - lo, 0.06), F.m((lo + hi) / 2, sill + ((head - sill) * k) / 6, 0.146), PORTLAND_SHADE);
  }
  // A keystone over each window, the band at the first floor, the string courses above and the cornice.
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * bw;
    if (u < from + 0.3 || u > to - 0.3) continue;
    F.box(thin, u, head - 0.05, 0.09, 0.34, 0.5, 0.18, PORTLAND);
  }
  F.box(thin, mid, band - 0.05, 0.09, len, 0.4, 0.18, PORTLAND);
  for (let k = 2; k < w.floors; k++) F.box(thin, mid, w.ground + k * storey - 0.1, 0.05, len, 0.3, 0.1, PORTLAND);
  F.box(thin, mid, w.eaves - 0.75, 0.07, len, 0.45, 0.14, PORTLAND);
  F.box(thin, mid, w.eaves - 0.3, 0.2, len, 0.3, 0.4, PORTLAND);
}

/** A column: a plain shaft with a base and a capital, standing at (u, v) of a front from y0 to y1. */
function column(kit: Kit, F: Front, u: number, v: number, y0: number, y1: number, r: number): void {
  const h = y1 - y0;
  kit.add(new THREE.CylinderGeometry(r * 0.86, r, h - 0.5, 8).translate(0, 0.25 + (h - 0.5) / 2, 0), F.m(u, y0, v), PORTLAND, true);
  F.box(kit, u, y0, v, r * 2.5, 0.25, r * 2.5, PORTLAND);
  F.box(kit, u, y1 - 0.25, v, r * 2.6, 0.25, r * 2.6, PORTLAND);
}

/** The front as one frame: u from its south-west end, v out towards the river. */
const front = () => new Front(collegeAt(0, 0), collegeAt(150, 0));

function entrance(kit: Kit): void {
  const w = collegeFronts()[1]!;
  const F = new Front(w.a, w.b);
  const thin = kit.thin;
  const E = { ...ENTRANCE, u0: 0, u1: ENTRANCE.u1 - ENTRANCE.u0 };
  const storey = (w.eaves - w.ground) / w.floors;
  const bw = (E.u1 - E.u0) / E.bays;
  const mid = (E.u0 + E.u1) / 2;
  const len = E.u1 - E.u0;
  const first = w.ground + storey;
  const second = w.ground + 2 * storey;
  // The ground floor: a stone pier before each pier of the wall, and a podium course over them.
  for (let i = 0; i <= E.bays; i++) F.box(kit, E.u0 + i * bw, w.ground - 1.2, E.proud / 2 + 0.14, 0.95, first - w.ground + 1.2 - 0.3, E.proud, PORTLAND);
  F.box(kit, mid, first - 0.3, E.proud / 2 + 0.1, len + 1.6, 0.55, E.proud + 0.2, PORTLAND);
  // Two tiers of engaged columns, in pairs at the ends and either side of the middle bay, each tier under its entablature.
  for (const [y0, y1] of [[first + 0.25, second - 0.45], [second + 0.25, w.eaves - 0.55]] as const) {
    for (let i = 0; i <= E.bays; i++) {
      const u = E.u0 + i * bw;
      const pair = i === 0 || i === E.bays || i === 2 || i === E.bays - 2;
      if (pair) {
        column(thin, F, u - 0.36, 0.42, y0, y1, 0.27);
        column(thin, F, u + 0.36, 0.42, y0, y1, 0.27);
      } else column(thin, F, u, 0.42, y0, y1, 0.3);
    }
    F.box(kit, mid, y1, E.proud / 2 + 0.1, len + 1.5, 0.7, E.proud + 0.2, PORTLAND);
  }
  // The balustraded parapet over the upper entablature, a pediment before the tower at its middle.
  const top = w.eaves + 0.15;
  F.box(kit, mid, top, 0.25, len + 1.5, 0.25, 0.5, PORTLAND);
  F.box(kit, mid, top + 1.0, 0.25, len + 1.5, 0.22, 0.5, PORTLAND);
  for (let i = 0; i <= E.bays; i++) F.box(kit, E.u0 + i * bw, top + 0.25, 0.25, 0.5, 0.75, 0.44, PORTLAND);
  for (let u = E.u0 + 0.6; u < E.u1 - 0.4; u += 0.6) F.box(thin, u, top + 0.25, 0.25, 0.18, 0.75, 0.18, PORTLAND_SHADE);
  const pw = 2 * bw + 1.2;
  F.box(kit, mid, top, 0.3, pw, 1.5, 0.6, PORTLAND);
  F.gable(kit, mid, top + 1.5, 0, 0.62, pw + 0.5, 2.1, PORTLAND);
  F.box(thin, mid, top + 0.35, 0.61, pw - 1.4, 0.8, 0.02, PORTLAND_SHADE);
  // The door in the middle bay: a round-headed opening in the stone, the doors dark within it, steps before it.
  const dw = 1.8;
  const dh = 3.0;
  const y = w.ground + E.sill;
  F.box(thin, mid, w.ground, 0.16, dw + 0.36, E.sill + dh + dw / 2 + 0.3, 0.06, PORTLAND);
  F.box(thin, mid, y, 0.2, dw, dh, 0.03, DOOR);
  thin.add(new THREE.CircleGeometry(dw / 2, 14, 0, Math.PI), F.m(mid, y + dh, 0.216), DARK);
  F.box(thin, mid, y + dh - 0.05, 0.22, dw, 0.1, 0.02, PORTLAND);
  for (let s = 0; s < 3; s++) F.box(kit, mid, w.ground - 1.2, E.proud + 0.45 + s * 0.34, 4.2 + s * 0.5, 1.2 + E.sill - s * 0.17, 0.34, PORTLAND);
}

function stacks(kit: Kit): void {
  // On the front range's ridge, either side of the entrance, and on the pavilions' roofs.
  const p0 = part(RANGE.west);
  const ridge = eavesOf(RANGE.west) + Math.tan((p0.pitch * Math.PI) / 180) * (p0.w / 2);
  const F = front();
  const stack = (u: number, v: number, top: number, tall = 4.2, along = 1.9) => {
    F.box(kit, u, top - tall, -v, along, tall, 0.95, BRICK);
    F.box(kit, u, top, -v, along + 0.3, 0.22, 1.25, PORTLAND);
    for (let k = -1; k <= 1; k++) F.box(kit.thin, u + k * 0.55, top + 0.22, -v, 0.32, 0.5, 0.32, POT);
  };
  for (const u of [12, 27, 42, 54, 96, 108, 123, 138]) stack(u, 6.25, ridge + 2.6);
  for (const u of [-40, -24]) stack(u, 2, 80.3);
  for (const u of [153.6, 166.9]) stack(u, -4.5, 76.4, 5, 0.95);
}

/**
 * The terrace before the front, carried out to a retaining wall (`wall` m before the front range) over the survey's
 * bank, and the stair down to the parade ground. In the front's frame: u along it, `out` metres before it.
 */
export const TERRACE = { u0: 19, u1: 137, back: 9.2, wall: 20, top: 55.4, foot: 50.6, show: 51.7 } as const;
/**
 * The stair, about the middle of the map's three ways (two at 71 m and 82 m along the front, down to a landing, and
 * one at 76 m from the landing to the parade ground).
 */
export const STAIR = { mid: 75.75, half: 8, flight: 5.5, back: 12.5, landing: 17.5, front: 21.5, level: 53.7, lower: 9, upperSteps: 10, lowerSteps: 12, going: 0.55, foot: 51.7 } as const;

function terrace(kit: Kit): void {
  const T = TERRACE;
  const S = STAIR;
  const F = front();
  const thin = kit.thin;
  const parapet = (u: number, y: number, out: number, along: number, across: number) => {
    F.box(kit, u, y, out, along, 0.95, across, PORTLAND);
    F.box(kit, u, y + 0.95, out, along + 0.14, 0.14, across + 0.14, PORTLAND);
  };
  // The terrace's two lengths either side of the stair: the fill and its wall as one block, paved on top.
  for (const [a, b] of [[T.u0, S.mid - S.half], [S.mid + S.half, T.u1]] as const) {
    const mid = (a + b) / 2;
    F.box(kit, mid, T.foot, (T.back + T.wall) / 2, b - a, T.top - 0.05 - T.foot, T.wall - T.back, WALL_STONE);
    F.box(kit, mid, T.top - 0.05, (T.back + T.wall - 0.5) / 2, b - a, 0.05, T.wall - 0.5 - T.back, PAVING);
    F.box(kit, mid, T.top - 0.05, T.wall - 0.25, b - a, 0.05, 0.5, PORTLAND);
    parapet(mid, T.top, T.wall - 0.22, b - a, 0.4);
    // The blind arches: a recess every 4.4 m, round-headed, darker within, a pilaster between each two.
    const n = Math.floor((b - a - 1.2) / 4.4);
    const lead = (b - a - n * 4.4) / 2;
    for (let i = 0; i < n; i++) {
      const u = a + lead + (i + 0.5) * 4.4;
      F.box(thin, u, T.show, T.wall + 0.05, 2.4, 1.9, 0.1, RECESS);
      thin.add(new THREE.CircleGeometry(1.2, 12, 0, Math.PI), F.m(u, T.show + 1.9, T.wall + 0.101), RECESS);
    }
    for (let i = 0; i <= n; i++) F.box(thin, a + lead + i * 4.4, T.foot, T.wall + 0.07, 0.8, T.top - T.foot, 0.14, PORTLAND);
    F.box(thin, mid, T.top - 0.45, T.wall + 0.09, b - a, 0.3, 0.18, PORTLAND);
  }
  // The stair's bay: the terrace's parapet returns along its sides.
  for (const s of [-1, 1]) parapet(S.mid + s * (S.half + 0.2), T.top, (S.back + T.wall) / 2, 0.4, T.wall - S.back);
  // The balcony between the two upper flights, over the landing.
  const bal = S.half - S.flight;
  F.box(kit, S.mid, T.foot, (S.back + S.landing) / 2, bal * 2, T.top - 0.05 - T.foot, S.landing - S.back, WALL_STONE);
  F.box(kit, S.mid, T.top - 0.05, (S.back + S.landing) / 2, bal * 2, 0.05, S.landing - S.back, PAVING);
  parapet(S.mid, T.top, S.landing - 0.2, bal * 2, 0.4);
  for (const s of [-1, 1]) parapet(S.mid + s * (bal - 0.2), T.top, (S.back + S.landing - 0.4) / 2, 0.4, S.landing - 0.4 - S.back);
  F.box(thin, S.mid, S.level + 0.2, S.landing + 0.05, 1.6, 0.9, 0.1, RECESS);
  // The two upper flights, from the terrace down to the landing.
  const upGoing = (S.landing - S.back) / S.upperSteps;
  const upRise = (T.top - S.level) / S.upperSteps;
  for (const s of [-1, 1]) {
    const u = S.mid + s * (S.half - S.flight / 2);
    for (let k = 0; k < S.upperSteps; k++) F.box(kit, u, T.foot, S.back + (k + 0.5) * upGoing, S.flight, T.top - (k + 1) * upRise - T.foot, upGoing, k % 2 ? TREAD : PORTLAND_SHADE);
  }
  // The landing, with a parapet at its front either side of the lower flight and at its ends.
  F.box(kit, S.mid, T.foot, (S.landing + S.front) / 2, S.half * 2, S.level - 0.05 - T.foot, S.front - S.landing, WALL_STONE);
  F.box(kit, S.mid, S.level - 0.05, (S.landing + S.front) / 2, S.half * 2, 0.05, S.front - S.landing, PAVING);
  const flank = S.half - S.lower / 2;
  for (const s of [-1, 1]) {
    parapet(S.mid + s * (S.lower / 2 + flank / 2), S.level, S.front - 0.2, flank, 0.4);
    parapet(S.mid + s * (S.half - 0.2), S.level, (T.wall + S.front - 0.4) / 2, 0.4, S.front - 0.4 - T.wall);
  }
  // The lower flight, from the landing to the parade ground.
  const lowRise = (S.level - S.foot) / S.lowerSteps;
  for (let k = 0; k < S.lowerSteps; k++) F.box(kit, S.mid, T.foot, S.front + (k + 0.5) * S.going, S.lower, S.level - (k + 1) * lowRise - T.foot, S.going, k % 2 ? TREAD : PORTLAND_SHADE);
}

/** A range's outline, from its ridge line and width. */
function outline(i: number): [number, number][] {
  const { a, b, w } = part(i);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [x, y] = [((b[1] - a[1]) / L) * (w / 2), (-(b[0] - a[0]) / L) * (w / 2)];
  return ccw([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]);
}

/**
 * Gull Britannia: (bays) the sash bars of every window of the thirty ranges, for the near level alone: the wall's shader
 * draws the brick-and-stone style's glass as one dark sheet in a stone frame. The windows are the shader's own (a quarter
 * to three-quarters of a 3 m bay and 0.3 to 0.8 of a storey, facade.ts), so the bars fall in them. A window that is
 * inside another range, or whose sill the ground covers, has none, as the shader has it. Three panes across is a guess (E).
 */
export function collegeGlazing(K: Kit, ground: (e: number, n: number) => number, built: (range: number) => { datum: number; storey: number } | undefined): void {
  const rings = COLLEGE.parts.map((_, i) => outline(i));
  rings.forEach((ring, i) => {
    const floors = part(i).floors ?? 3;
    // Two ranges' ground floors were lifted to their ground: the lines are those of the walls as built.
    const { datum, storey } = built(i) ?? { datum: groundOf(i), storey: part(i).eaves / floors };
    const inset = 0.042 * storey;
    ring.forEach((p, q) => {
      const F = new Front(p, ring[(q + 1) % ring.length]!);
      const { n, w: bw } = baysFor(F.length, BAY_WIDE);
      const M = frameOf(F);
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) * bw;
        const half = Math.min(0.75, bw / 2 - 0.32) - 0.09;
        const [e, m] = F.en(u, 0.4);
        if (half < 0.3 || rings.some((r, j) => j !== i && insideRing(r, e, m))) continue;
        const g = Math.max(ground(...F.en(u - half, 0.4)), ground(...F.en(u + half, 0.4)));
        for (let f = 0; f < floors; f++) {
          const y0 = datum + (f + 0.3) * storey + inset;
          const y1 = datum + (f + 0.8) * storey - inset;
          // As the shader: the sill clear of the ground, the head under the eaves.
          if (y0 - inset < g + 0.4 || y1 + inset > eavesOf(i) - 0.25) continue;
          const mid = (y0 + y1) / 2;
          const up = Math.max(2, Math.round((y1 - y0) / 2 / 0.58));
          new Bits().bars(u - half, u + half, y0, y1, 3, up * 2, 0.03, 0.004, 0.022).rail(u - half, u + half, mid - 0.035, mid + 0.035, 0.004, 0.034).add(K, M, SASH);
        }
      }
    });
  });
}

/** Everything of the College that is not a range's wall or roof. */
export function collegeDetails(kit: Kit): void {
  for (const w of collegeFronts()) stoneFloor(kit, w);
  entrance(kit);
  stacks(kit);
  terrace(kit);
}
