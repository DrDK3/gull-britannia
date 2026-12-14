import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { baysFor } from '../fabric/bays';
import { COLLEGE, collegeAt } from '../layout67/plan';
import { Front } from './front';

/**
 * Gull Britannia: (the lead, O-22) the Britannia Royal Naval College's stone, on the ranges the town's builder draws
 * in brick (src/render/layout67/plan.ts COLLEGE; the walls keep the wall shader's windows). After the list entry
 * (1208626, read on British Listed Buildings for what the building is; no text, plan or picture copied): Flemish-bond
 * brick with Portland ashlar dressings; the ground floor of the river front in stone; a five-bay entrance block with
 * engaged porticos of two tiers; a balustraded parapet; tall stacks; the parade ground's terrace wall with
 * round-headed arches.
 *
 *  - The stone ground floor of the fronts towards the river: a plinth, piers between the windows (which are the
 *    wall's own, so the piers follow its bays: src/render/fabric/bays.ts), a keystone over each and a band above.
 *  - String courses at the floors and a cornice at the eaves along the same fronts.
 *  - The entrance: seven bays of the front range's middle (the builder's bays are 3 m, the College's are wider: seven
 *    of them make the entrance block's width) with stone piers below, engaged columns in two tiers above, an
 *    entablature to each, a balustraded parapet and a pediment before the clock tower, and the door.
 *  - Brick stacks with stone caps on the front range and the pavilions.
 *  - The terrace wall along the parade ground, with its blind arches, steps down at the middle and a parapet.
 *
 * Solid: the stacks, the terrace and its wall, the entrance's piers, entablatures, parapet and pediment. Drawing only
 * (`kit.thin`, nothing more than 0.14 m proud of a wall but the columns): the stone facing, the bands, the keystones,
 * the columns, the arches' recesses. Every size here is an estimate (docs/1967/landmarks-audit.md). Deterministic.
 */

type P = readonly [number, number];

const PORTLAND = 0xe6e0d0;
const PORTLAND_SHADE = 0xcfc8b6;
const BRICK = 0x9a4d3c;
const DARK = 0x1a1d20;
const DOOR = 0x2a1c14;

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

/** The College's stone fronts, from its ranges (COLLEGE.parts: 0 the front range, 1 to 3 the south-west pavilion, 4 the north-east). */
export function collegeFronts(): StoneFront[] {
  const f = (i: number, a: P, b: P, from?: number, to?: number): StoneFront => ({ a, b, ground: groundOf(i), eaves: eavesOf(i), floors: part(i).floors ?? 3, from, to });
  return [
    f(0, collegeAt(0, 0), collegeAt(150, 0)),
    // The south-west pavilion: its front beside the bay, its two ends, and the bay's three sides.
    f(1, collegeAt(-48.7, -8.5), collegeAt(0, -8.5), 0, 31.7),
    f(1, collegeAt(0, -8.5), collegeAt(0, 12.5), 0, 8.5),
    f(1, collegeAt(-48.7, 12.5), collegeAt(-48.7, -8.5)),
    f(2, collegeAt(-17, -15.6), collegeAt(0, -15.6)),
    f(2, collegeAt(0, -15.6), collegeAt(0, -8.5)),
    f(2, collegeAt(-17, -8.5), collegeAt(-17, -15.6)),
    // The north-east pavilion: its front and the two sides before the front range's line.
    f(4, collegeAt(151.8, -15), collegeAt(170, -15)),
    f(4, collegeAt(151.8, 19), collegeAt(151.8, -15), 19, 34),
    f(4, collegeAt(170, -15), collegeAt(170, 19)),
  ];
}

/** The entrance: the bays of the front range it takes (of fifty: the 22nd to the 28th), in the front's own u. */
export const ENTRANCE = { u0: 64.5, u1: 85.5, bays: 7, proud: 0.55 } as const;

function stoneFloor(kit: Kit, w: StoneFront): void {
  const F = new Front(w.a, w.b);
  const L = F.length;
  const { n, w: bw } = baysFor(L);
  const from = w.from ?? 0;
  const to = w.to ?? L;
  const storey = (w.eaves - w.ground) / w.floors;
  const thin = kit.thin;
  const mid = (from + to) / 2;
  const len = to - from;
  // The wall's window in each bay: 0.3 to 0.7 of the bay, 0.3 to 0.8 of the storey (facade.ts, the brick and stone style).
  const sill = w.ground + 0.3 * storey - 0.12;
  const head = w.ground + 0.8 * storey + 0.12;
  const band = w.ground + storey;
  const half = Math.min(0.2 * bw + 0.12, bw / 2 - 0.3);
  // The plinth to the sills, and the stone over the heads to the band.
  F.box(thin, mid, w.ground - 1.2, 0.07, len, sill - w.ground + 1.2, 0.14, PORTLAND);
  F.box(thin, mid, head, 0.07, len, band - head, 0.14, PORTLAND);
  // The piers between the windows, with a channel's shadow across each every half metre.
  for (let i = 0; i <= n; i++) {
    const lo = Math.max(from, i === 0 ? 0 : (i - 0.5) * bw + half);
    const hi = Math.min(to, i === n ? L : (i + 0.5) * bw - half);
    if (hi - lo < 0.2) continue;
    F.box(thin, (lo + hi) / 2, sill, 0.07, hi - lo, head - sill, 0.14, PORTLAND);
    for (let y = sill + 0.5; y < head - 0.2; y += 0.55) F.box(thin, (lo + hi) / 2, y, 0.142, hi - lo, 0.05, 0.004, PORTLAND_SHADE);
  }
  // A keystone over each window, the band at the first floor, the string courses above and the cornice.
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * bw;
    if (u < from + 0.3 || u > to - 0.3) continue;
    F.box(thin, u, head - 0.05, 0.1, 0.34, 0.5, 0.2, PORTLAND);
  }
  F.box(thin, mid, band - 0.05, 0.1, len, 0.4, 0.2, PORTLAND);
  for (let k = 2; k < w.floors; k++) F.box(thin, mid, w.ground + k * storey - 0.1, 0.07, len, 0.3, 0.14, PORTLAND);
  F.box(thin, mid, w.eaves - 0.75, 0.07, len, 0.45, 0.14, PORTLAND);
  F.box(thin, mid, w.eaves - 0.3, 0.2, len, 0.3, 0.4, PORTLAND);
}

/** A column: a plain shaft with a base and a capital, standing at (u, v) of a front from y0 to y1. */
function column(kit: Kit, F: Front, u: number, v: number, y0: number, y1: number, r: number): void {
  const h = y1 - y0;
  kit.add(new THREE.CylinderGeometry(r * 0.86, r, h - 0.5, 10).translate(0, 0.25 + (h - 0.5) / 2, 0), F.m(u, y0, v), PORTLAND, true);
  F.box(kit, u, y0, v, r * 2.5, 0.25, r * 2.5, PORTLAND);
  F.box(kit, u, y1 - 0.25, v, r * 2.6, 0.25, r * 2.6, PORTLAND);
}

function entrance(kit: Kit): void {
  const w = collegeFronts()[0]!;
  const F = new Front(w.a, w.b);
  const thin = kit.thin;
  const E = ENTRANCE;
  const storey = (w.eaves - w.ground) / w.floors;
  const bw = (E.u1 - E.u0) / E.bays;
  const mid = (E.u0 + E.u1) / 2;
  const len = E.u1 - E.u0;
  const first = w.ground + storey;
  const second = w.ground + 2 * storey;
  // The ground floor: a stone pier before each pier of the wall, and a podium course over them.
  for (let i = 0; i <= E.bays; i++) F.box(kit, E.u0 + i * bw, w.ground - 1.2, E.proud / 2 + 0.14, 1.25, first - w.ground + 1.2 - 0.3, E.proud, PORTLAND);
  F.box(kit, mid, first - 0.3, E.proud / 2 + 0.1, len + 1.6, 0.55, E.proud + 0.2, PORTLAND);
  // Two tiers of engaged columns, in pairs at the ends and one between the bays, each tier under its entablature.
  for (const [y0, y1] of [[first + 0.25, second - 0.45], [second + 0.25, w.eaves - 0.55]] as const) {
    for (let i = 0; i <= E.bays; i++) {
      const u = E.u0 + i * bw;
      const pair = i === 0 || i === E.bays || i === 2 || i === E.bays - 2;
      if (pair) {
        column(thin, F, u - 0.42, 0.42, y0, y1, 0.3);
        column(thin, F, u + 0.42, 0.42, y0, y1, 0.3);
      } else column(thin, F, u, 0.42, y0, y1, 0.3);
    }
    F.box(kit, mid, y1, E.proud / 2 + 0.1, len + 1.5, 0.7, E.proud + 0.2, PORTLAND);
  }
  // The balustraded parapet over the upper entablature, a pediment before the tower at its middle.
  const top = w.eaves + 0.15;
  F.box(kit, mid, top, 0.25, len + 1.5, 0.25, 0.5, PORTLAND);
  F.box(kit, mid, top + 1.0, 0.25, len + 1.5, 0.22, 0.5, PORTLAND);
  for (let u = E.u0 - 0.6; u <= E.u1 + 0.61; u += bw / 2) F.box(kit, u, top + 0.25, 0.25, 0.5, 0.75, 0.44, PORTLAND);
  for (let u = E.u0 - 0.35; u < E.u1 + 0.5; u += 0.42) F.box(thin, u, top + 0.25, 0.25, 0.16, 0.75, 0.16, PORTLAND_SHADE);
  const pw = 3 * bw + 1.2;
  F.box(kit, mid, top, 0.3, pw, 1.5, 0.6, PORTLAND);
  F.gable(kit, mid, top + 1.5, 0, 0.62, pw + 0.5, 2.1, PORTLAND);
  F.box(thin, mid, top + 0.35, 0.61, pw - 1.4, 0.8, 0.02, PORTLAND_SHADE);
  // The door at the middle bay: a round-headed opening in the stone, the doors dark within it, steps before it.
  const dw = 2.3;
  const dh = 3.3;
  F.box(thin, mid, w.ground, 0.16, dw + 0.9, dh + dw / 2 + 0.6, 0.06, PORTLAND);
  F.box(thin, mid, w.ground, 0.2, dw, dh, 0.03, DOOR);
  const arch = new THREE.CircleGeometry(dw / 2, 14, 0, Math.PI);
  thin.add(arch, F.m(mid, w.ground + dh, 0.215), DARK);
  F.box(thin, mid, w.ground + dh - 0.05, 0.215, dw, 0.1, 0.02, PORTLAND);
  for (let s = 0; s < 4; s++) F.box(kit, mid, w.ground - 1.2, E.proud + 0.6 + s * 0.32, dw + 3 - s * 0.1, 1.2 + (3 - s) * 0.16 - 0.48, 0.34, PORTLAND);
}

function stacks(kit: Kit): void {
  // On the front range's ridge, either side of the entrance, and on the pavilions' ridges.
  const p0 = part(0);
  const ridge = eavesOf(0) + Math.tan((p0.pitch * Math.PI) / 180) * (p0.w / 2);
  const F = new Front(collegeAt(0, 0), collegeAt(150, 0));
  const stack = (u: number, v: number, top: number, along = 1.9) => {
    F.box(kit, u, top - 4.2, -v, along, 4.2, 0.95, BRICK);
    F.box(kit, u, top, -v, along + 0.3, 0.22, 1.25, PORTLAND);
    for (let k = -1; k <= 1; k++) F.box(kit.thin, u + k * 0.55, top + 0.22, -v, 0.32, 0.5, 0.32, 0xb7694f);
  };
  for (const u of [12, 27, 42, 54, 96, 108, 123, 138]) stack(u, 6.25, ridge + 2.6);
  for (const u of [-40, -24, -8]) stack(u, 2, 77.2 + 2.2);
  for (const v of [-6, 10]) F.box(kit, 160.9, 76.1 - 2.4, -v, 0.95, 4.8, 1.9, BRICK);
  for (const v of [-6, 10]) F.box(kit, 160.9, 76.1 + 2.4, -v, 1.25, 0.22, 2.2, PORTLAND);
}

/**
 * The terrace along the parade ground: a level walk on a retaining wall with blind round-headed arches, a parapet on
 * it, and a flight of steps down at the middle. `TERRACE` is in the front's frame: u along, `out` metres before the
 * front range.
 */
export const TERRACE = { u0: 14, u1: 136, out0: 9.5, out1: 15.5, top: 55.35, foot: 50.4, steps: 9 } as const;

function terrace(kit: Kit): void {
  const T = TERRACE;
  const F = new Front(collegeAt(0, 0), collegeAt(150, 0));
  const thin = kit.thin;
  const mid = (T.u0 + T.u1) / 2;
  const len = T.u1 - T.u0;
  // The fill and its wall (one block), a coping, and the parapet in two lengths either side of the steps.
  F.box(kit, mid, T.foot, (T.out0 + T.out1) / 2, len, T.top - T.foot, T.out1 - T.out0, PORTLAND_SHADE);
  for (const s of [-1, 1]) {
    const l = len / 2 - T.steps / 2;
    const u = mid + s * (T.steps / 2 + l / 2);
    F.box(kit, u, T.top, T.out1 - 0.2, l, 0.95, 0.4, PORTLAND);
    F.box(kit, u, T.top + 0.95, T.out1 - 0.2, l, 0.14, 0.56, PORTLAND);
  }
  // The blind arches: a recess every four metres, round-headed, darker within.
  const span = 4;
  for (let u = T.u0 + 3; u < T.u1 - 2; u += span) {
    if (Math.abs(u - mid) < T.steps / 2 + 1.4) continue;
    F.box(thin, u, T.foot + 0.3, T.out1 + 0.01, 2.2, 2.1, 0.02, 0x8f897b);
    thin.add(new THREE.CircleGeometry(1.1, 12, 0, Math.PI), F.m(u, T.foot + 2.4, T.out1 + 0.02), 0x8f897b);
    F.box(thin, u + span / 2, T.foot, T.out1 + 0.06, 0.7, T.top - T.foot, 0.12, PORTLAND);
  }
  // The steps down to the slope before it.
  const rise = (T.top - T.foot) / 14;
  for (let s = 0; s < 14; s++) F.box(kit, mid, T.foot, T.out1 + 0.16 + s * 0.32, T.steps, T.top - T.foot - (s + 1) * rise + rise, 0.32, PORTLAND);
}

/** Everything of the College that is not a range's wall or roof. */
export function collegeDetails(kit: Kit): void {
  for (const w of collegeFronts()) stoneFloor(kit, w);
  entrance(kit);
  stacks(kit);
  terrace(kit);
}
