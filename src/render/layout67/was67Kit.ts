import * as THREE from 'three';
import { KIT_FACE, type Extra, type Kit } from '../landmarks';
import { Front } from '../landmarks67/front';
import { lettering } from '../period/smallShapes';
import { EAST_WAREHOUSE, FARM, GARAGE, HALL, HALL_SIZE, SCHOOL, STORE, STORES, at, type Frame } from './was67';

/**
 * Gull Britannia: (was67) what hangs on the buildings that were something else in 1967 (./was67.ts), and on the two
 * warehouses behind Mayor's Avenue: doors, small windows, boarding, hoists, boards, a parapet, a yard's wall. The lines
 * of src/render/fabric/listed.ts call these. What goes to `kit.thin` is drawing only, a hand proud of its wall; the
 * rest (a parapet, a yard wall, a porch, a petrol pump, a bell turret) is solid, and a change to it is a bake.
 * Every form here is a guess at the plain thing a row of docs/1967/buildings-record.md names (docs/1967/was67.md).
 */

const JOINERY = 0xd9d4c6;
const GLASS = 0x2a343b;
const GREEN = 0x2f4a3a;
const TARRED = 0x33312e;
const BOARDS = 0x4d4840;
const OAK = 0x3a3027;
const IRON = 0x23262a;
const BRICK = 0x8e4a3c;
const STONE = 0x9b9488;
const CONCRETE = 0x9a968d;
const RENDER = 0xd8d2c2;

/** The levels a line's extras are given (src/render/fabric/listed.ts ListedLevels). */
interface Levels {
  datum: number;
  eaves: number;
  top: number;
  roof: number;
}

const kitOf = (build: (kit: Kit) => void): Extra => ({ kind: 'kit', build });
/** The front from (x0, y) to (x1, y) of a frame, or along y: `u` runs from the first point, `v` out to the right. */
const face = (f: Frame, p: readonly [number, number], q: readonly [number, number]): Front => new Front(at(f, ...p), at(f, ...q));

/** A pair of boarded doors `w` by `h` at u, their sill at y, under a timber lintel, hung on strap hinges. */
function doors(kit: Kit, F: Front, u: number, y: number, w: number, h: number, hex = GREEN, lights = false, v = 0): void {
  const K = kit.thin;
  F.box(K, u, y, v + 0.03, w + 0.24, h + 0.12, 0.05, JOINERY);
  F.box(K, u, y + h + 0.1, v + 0.04, w + 0.7, 0.22, 0.1, OAK);
  const leaves = w > 3.6 ? 4 : w > 1.4 ? 2 : 1;
  const lw = w / leaves;
  for (let i = 0; i < leaves; i++) {
    const c = u - w / 2 + lw * (i + 0.5);
    F.box(K, c, y + 0.03, v + 0.07, lw - 0.04, h - 0.05, 0.05, hex);
    for (let q = 1; q * 0.3 < lw - 0.1; q++) F.box(K, c - lw / 2 + q * 0.3, y + 0.05, v + 0.097, 0.02, h - 0.1, 0.012, TARRED);
    for (const f of [0.14, 0.8]) F.box(K, c, y + h * f, v + 0.1, lw - 0.16, 0.09, 0.02, IRON);
    if (lights) {
      F.box(K, c, y + h * 0.56, v + 0.1, lw - 0.26, h * 0.2, 0.02, GLASS);
      F.box(K, c, y + h * 0.56, v + 0.115, 0.04, h * 0.2, 0.015, hex);
    }
  }
}

/** A window `w` by `h` at u, its sill at y, in `cols` by `rows` panes; under a flat arch of brick where `head` says so. */
function light(kit: Kit, F: Front, u: number, y: number, w: number, h: number, cols: number, rows: number, o: { head?: number; bars?: number; sill?: number; v?: number } = {}): void {
  const K = kit.thin;
  const v = o.v ?? 0; // how far its wall's boards stand out
  const bars = o.bars ?? JOINERY;
  F.box(K, u, y - 0.05, v + 0.02, w + 0.12, h + 0.1, 0.04, bars);
  F.box(K, u, y, v + 0.05, w, h, 0.03, GLASS);
  for (let i = 1; i < cols; i++) F.box(K, u - w / 2 + (w * i) / cols, y, v + 0.075, 0.035, h, 0.015, bars);
  for (let j = 1; j < rows; j++) F.box(K, u, y + (h * j) / rows, v + 0.075, w, 0.035, 0.015, bars);
  F.box(K, u, y - 0.12, v + 0.05, w + 0.3, 0.09, 0.1, o.sill ?? CONCRETE);
  if (o.head !== undefined) F.box(K, u, y + h + 0.05, v + 0.03, w + 0.4, 0.26, 0.06, o.head);
}

/** A beam out over a loading door at u, its foot at y, with its block, its rope and its hook. */
function hoist(kit: Kit, F: Front, u: number, y: number, drop: number): void {
  const K = kit.thin;
  F.box(K, u, y, 0.55, 0.2, 0.24, 1.1, OAK);
  F.box(K, u, y - 0.34, 0.95, 0.14, 0.32, 0.18, IRON);
  F.box(K, u, y - drop, 0.95, 0.03, drop - 0.3, 0.03, 0x6d6250);
  F.box(K, u, y - drop - 0.12, 0.95, 0.12, 0.14, 0.05, IRON);
}

/** Weatherboarding over a wall from u0 to u1 and y0 to y1: tarred boards, each lapped over the one below. */
function boarding(kit: Kit, F: Front, u0: number, u1: number, y0: number, y1: number, hex: number): void {
  const K = kit.thin;
  const n = Math.max(1, Math.round((y1 - y0) / 0.28));
  const h = (y1 - y0) / n;
  const lean = new THREE.Euler(-0.09, 0, 0);
  for (let i = 0; i < n; i++) F.box(K, (u0 + u1) / 2, y0 + i * h, 0.06, u1 - u0, h + 0.03, 0.03, hex, lean);
  for (const u of [u0 + 0.06, u1 - 0.06]) F.box(K, u, y0, 0.07, 0.14, y1 - y0, 0.06, hex);
}

/** Words painted on a plain board `w` by `h` at u, its foot at y. Trades only: no firm, no make (docs/signs.md). */
export function board(kit: Kit, F: Front, words: string, u: number, y: number, w: number, h: number, ground: number, ink: number, v = 0.06): void {
  const K = kit.thin;
  F.box(K, u, y, v, w, h, 0.05, ground);
  // A fifth clear above and below, and 0.3 m at each end: letters narrow by no more than the signs' rule lets them.
  K.add(lettering(words, h * 0.58, 0.16, w - 0.6), F.m(u, y + h / 2, v + 0.03), ink);
}

/** A wall `h` high and 0.32 m thick along a line, each piece from the lowest ground under it, with a coping. Solid. */
function yardWall(kit: Kit, a: readonly [number, number], b: readonly [number, number], h: number, foot: number, face: number, hex: number): void {
  const F = new Front(a, b);
  const n = Math.max(1, Math.round(F.length / 6));
  for (let i = 0; i < n; i++) {
    const u0 = (F.length * i) / n;
    const u1 = (F.length * (i + 1)) / n;
    const g = [u0, (u0 + u1) / 2, u1].map((u) => kit.ground?.(...F.en(u, 0)) ?? foot);
    const y0 = Math.min(...g) - 0.4;
    const y1 = Math.max(...g) + h;
    const was = kit.surface;
    kit.surface = face;
    F.box(kit, (u0 + u1) / 2, y0, -0.16, u1 - u0, y1 - y0, 0.32, hex);
    kit.surface = was;
    F.box(kit, (u0 + u1) / 2, y1, -0.16, u1 - u0, 0.09, 0.42, CONCRETE);
  }
}

// ------------------------------------------------------------------ Townstal Farmhouse (R-67)

/** The farmhouse's gabled porch of stone, on the front of the long range beside the wing. */
export function farmPorch(h: Levels): Extra[] {
  return [
    kitOf((kit) => {
      const F = face(FARM, [0.2, 0.9], [28.5, 0.9]);
      const u = 5.0;
      const y = Math.min(...[-1, 1].map((d) => kit.ground?.(...F.en(u + d, 1.6)) ?? h.datum)) - 0.3;
      const top = Math.max(y + 2.5, h.datum + 2.2);
      kit.surface = KIT_FACE.rubble;
      for (const s of [-1, 1]) F.box(kit, u + s * 1.05, y, 0.8, 0.4, top - y, 1.6, STONE);
      F.gable(kit, u, top, 1.3, 1.6, 2.5, 1.1, STONE);
      kit.surface = 0;
      F.roof(kit, u, top, 0, 1.7, 2.5, 1.1, h.roof, 0.15, 0.12);
      doors(kit, F, u, h.datum + 0.05, 1.0, 2.0, 0x4b3a2c);
    }),
  ];
}

// ------------------------------------------------------------------ the Flavel church's hall (R-15)

/** Metal windows between brick piers down both sides, a brick front to Flavel Place with a pair of doors under a slab. */
export function hallDetails(h: Levels): Extra[] {
  return [
    kitOf((kit) => {
      const K = kit.thin;
      const y = h.datum;
      const { l, w } = HALL_SIZE;
      for (const F of [face(HALL, [0, 0], [l, 0]), face(HALL, [l, w], [0, w])]) {
        F.box(K, l / 2, y - 0.4, 0.02, l, 1.3, 0.05, BRICK);
        for (let i = 0; i < 5; i++) light(kit, F, (l * (i + 0.5)) / 5, y + 1.25, 1.9, 2.5, 4, 5);
        for (let i = 0; i <= 5; i++) F.box(K, Math.min(l - 0.2, Math.max(0.2, (l * i) / 5)), y - 0.4, 0.05, 0.4, h.eaves - y + 0.35, 0.12, BRICK);
      }
      const G = face(HALL, [l, 0], [l, w]);
      doors(kit, G, w / 2, y, 1.9, 2.3, 0x3d4f5e, true);
      G.box(K, w / 2, y + 2.65, 0.6, 3.0, 0.14, 1.2, CONCRETE);
      light(kit, G, w / 2, y + 3.2, 1.9, 1.7, 4, 3);
      for (const u of [1.5, w - 1.5]) light(kit, G, u, y + 1.25, 1.2, 1.5, 2, 3);
      const B = face(HALL, [0, w], [0, 0]);
      doors(kit, B, 2.2, y, 0.95, 2.05, 0x3d4f5e);
      light(kit, B, w / 2 + 1.4, y + 1.25, 1.9, 2.0, 4, 4);
    }),
  ];
}

// ------------------------------------------------------------------ the school in Higher Street (R-13)

/** The yard's wall to the street with its gate and its board, and the bell turret on the long range's ridge. */
export function schoolDetails(h: Levels): Extra[] {
  return [
    kitOf((kit) => {
      const y = h.datum;
      const GATE: readonly [number, number] = [14.4, 16];
      for (const [p, q] of [[[0.3, 0.2], [GATE[0], 0.2]], [[GATE[1], 0.2], [20.1, 0.2]], [[0.3, 5.7], [0.3, 0.2]]] as const) yardWall(kit, at(SCHOOL, p[0], p[1]), at(SCHOOL, q[0], q[1]), 1.7, y, KIT_FACE.rubble, STONE);
      const F = face(SCHOOL, [0, 0.2], [34, 0.2]);
      // The gate, of iron bars, shut. Its piers are the wall's ends.
      for (let u = GATE[0] + 0.1; u < GATE[1]; u += 0.16) F.box(kit.thin, u, y + 0.1, -0.16, 0.025, 1.55, 0.025, IRON);
      for (const d of [0.25, 1.4]) F.box(kit.thin, (GATE[0] + GATE[1]) / 2, y + d, -0.16, GATE[1] - GATE[0], 0.05, 0.04, IRON);
      board(kit, F, 'COUNTY PRIMARY SCHOOL', 9.4, y + 0.75, 4.6, 0.55, 0x24324a, 0xe9e6dc, 0.0);
      // The turret, on the ridge of the long range, clear of the wing: a louvred box under a small slate pyramid.
      const [e, n] = at(SCHOOL, 9.5, 9.5);
      const turn = (Math.atan2(SCHOOL.x[0], SCHOOL.x[1]) * 180) / Math.PI;
      const ridge = 7.7 + 8 + 3.9 * Math.tan((40 * Math.PI) / 180);
      kit.box(e, ridge - 0.7, n, 1.15, 1.9, 1.15, turn, JOINERY);
      for (let k = 0; k < 4; k++) kit.thin.box(e, ridge + 0.35 + k * 0.2, n, 1.24, 0.07, 1.24, turn, 0x6d6a60);
      kit.add(new THREE.ConeGeometry(1.05, 1.35, 4).rotateY(Math.PI / 4), new THREE.Matrix4().makeTranslation(e, ridge + 1.2 + 0.67, -n).multiply(new THREE.Matrix4().makeRotationY((-turn * Math.PI) / 180)), h.roof);
    }),
  ];
}

// ------------------------------------------------------------------ the removals store on Mayor's Avenue (R-12)

/** Wide doors on the street and into the yard, a loading door under a hoist in the gable to the lane, the yard's wall. */
export function storeDetails(h: Levels): Extra[] {
  return [
    kitOf((kit) => {
      const y = h.datum;
      const F = face(STORE, [1.2, 0], [22.9, 0]);
      for (const u of [4.4, 17.3]) doors(kit, F, u, y, 3.5, 2.85);
      doors(kit, F, 10.85, y, 1.0, 2.1);
      for (const u of [8.3, 13.4]) light(kit, F, u, y + 1.0, 1.3, 1.3, 3, 2, { head: CONCRETE });
      // The gable to the lane: the firm's trade, and the loading door over the pair below.
      const G = face(STORE, [22.9, 0], [22.9, 8.7]);
      doors(kit, G, 4.35, y, 2.6, 2.7);
      board(kit, G, 'REMOVALS - STORAGE', 4.35, y + 3.05, 7.2, 0.62, 0x274034, 0xe9e2c8);
      doors(kit, G, 4.35, y + 4.0, 1.7, 2.0);
      hoist(kit, G, 4.35, y + 6.55, 2.2);
      // And into the yard, with a row of small windows over.
      const B = face(STORE, [22.9, 8.7], [1.2, 8.7]);
      for (const u of [6, 13]) doors(kit, B, u, y, 3.2, 2.9);
      for (let i = 0; i < 6; i++) light(kit, B, 2.2 + i * 3.45, y + 4.1, 1.1, 1.0, 2, 2, { head: CONCRETE });
      const W = face(STORE, [1.2, 8.7], [1.2, 0]);
      light(kit, W, 4.35, y + 4.1, 1.1, 1.0, 2, 2, { head: CONCRETE });
      const GATE: readonly [number, number] = [12, 16.6];
      const line = [[22.9, 8.85], [24.3, 8.95], [24.3, GATE[0]]] as const;
      const rest = [[24.3, GATE[1]], [24.3, 28.6], [5.5, 28.6], [5.5, 8.7]] as const;
      for (const run of [line, rest]) for (let i = 1; i < run.length; i++) yardWall(kit, at(STORE, run[i - 1]![0], run[i - 1]![1]), at(STORE, run[i]![0], run[i]![1]), 2.2, y, KIT_FACE.rubble, STONE);
      // Its gates stand open, folded back inside the wall. Drawing only.
      const L = face(STORE, [24.3, 8.95], [24.3, 28.6]);
      for (const u of [GATE[0] - 1.15 - 8.95, GATE[1] + 1.15 - 8.95]) {
        L.box(kit.thin, u, y + 0.1, -0.45, 2.2, 2.1, 0.06, GREEN);
        for (const d of [0.4, 1.7]) L.box(kit.thin, u, y + d, -0.5, 2.1, 0.12, 0.04, JOINERY);
      }
    }),
  ];
}

// ------------------------------------------------------------------ the motor agent's garage (R-11)

/** The pumps, in the outline's own nib at the kerb of Zion Place (frame x, y). */
export const PUMPS: readonly (readonly [number, number])[] = [[-2.5, -1.0], [-1.0, -1.0]];

export function garageDetails(h: Levels): Extra[] {
  return [
    kitOf((kit) => {
      const y = h.datum;
      const F = face(GARAGE, [-3.2, 0.1], [11.5, 0.1]);
      const L = F.length;
      // A stepped parapet hides the roof: solid.
      for (const [w, up] of [[L, 0.85], [8.6, 1.5], [4.6, 2.05]] as const) {
        F.box(kit, L / 2, h.eaves - 0.1, -0.16, w, up + 0.1, 0.36, RENDER);
        F.box(kit, L / 2, h.eaves + up, -0.16, w + 0.12, 0.1, 0.48, CONCRETE);
      }
      for (const u of [3.0, L - 3.0]) {
        doors(kit, F, u, y, 4.1, 3.2, GREEN, true);
        F.box(kit.thin, u, y + 3.3, 0.02, 4.7, 0.3, 0.1, CONCRETE);
      }
      light(kit, F, L / 2 - 0.55, y + 0.75, 1.9, 2.0, 2, 1);
      doors(kit, F, L / 2 + 1.05, y, 0.85, 2.1, GREEN);
      board(kit, F, 'MOTOR ENGINEERS', L / 2, h.eaves + 0.15, 7.6, 0.75, 0x274a6b, 0xe9e6dc, 0.04);
      // The side to Zion Place, and the works' side to the bus yard: metal windows.
      const W = face(GARAGE, [-3.2, 7.6], [-3.2, 0.1]);
      for (const u of [2.0, 5.3]) light(kit, W, u, y + 1.3, 2.2, 1.6, 4, 3);
      const E = face(GARAGE, [11.5, 0.1], [11.5, 7.6]);
      light(kit, E, 3.7, y + 1.3, 2.6, 1.6, 5, 3);
      const E2 = face(GARAGE, [12, 17], [12, 28.4]);
      for (const u of [1.9, 5.7, 9.5]) light(kit, E2, u, y + 2.0, 2.2, 1.5, 4, 3);
      // Glazing on the north slope of each small roof of the works.
      for (const [x0, x1, y0, y1, eaves, pitch] of [[4.1, 9.9, 7.6, 12.3, 6.8, 30], [4.1, 9.9, 12.3, 17, 6.8, 30], [2.9, 12, 17, 20.8, 7.6, 34], [2.9, 12, 20.8, 24.6, 7.6, 34], [2.9, 12, 24.6, 28.4, 7.6, 34]] as const) {
        const t = (pitch * Math.PI) / 180;
        const half = (y1 - y0) / 2;
        const R = face(GARAGE, [x1, (y0 + y1) / 2], [x0, (y0 + y1) / 2]);
        const mid = half / 2;
        const rise = (half - mid) * Math.tan(t);
        const lean = new THREE.Euler(t, 0, 0);
        const run = (half / Math.cos(t)) * 0.62;
        const pane = (u: number, w: number, d: number, up: number, hex: number) => kit.thin.add(new THREE.BoxGeometry(w, 0.05, d), R.m(u, eaves + rise + up, mid, lean), hex);
        pane(R.length / 2, R.length - 1.2, run, 0.09, 0x55626a);
        const bars = Math.round((R.length - 1.2) / 0.75);
        for (let i = 0; i <= bars; i++) pane(0.6 + ((R.length - 1.2) * i) / bars, 0.06, run + 0.1, 0.12, JOINERY);
      }
      // Two pumps on a kerb: solid, but for their globes (blank: no maker's name).
      for (const [px, py] of PUMPS) {
        const [e, n] = at(GARAGE, px, py);
        const g = kit.ground?.(e, n) ?? y;
        const b = (Math.atan2(GARAGE.x[0], GARAGE.x[1]) * 180) / Math.PI;
        kit.box(e, g - 0.3, n, 1.0, 0.45, 1.3, b, CONCRETE);
        kit.box(e, g + 0.1, n, 0.42, 1.5, 0.55, b, 0xa33a2c);
        kit.thin.box(e, g + 0.95, n, 0.46, 0.4, 0.42, b, 0xe4e0d2);
        kit.thin.add(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(e, g + 1.83, -n).multiply(new THREE.Matrix4().makeRotationY((-(b + 90) * Math.PI) / 180)), 0xe9e6dc);
      }
    }),
  ];
}

// ------------------------------------------------------------------ the warehouses behind Mayor's Avenue (R-29, R-30)

/** The east warehouse: brick heads over few and small openings, a loading door under a hoist in each south gable. */
export function eastWarehouse(h: Levels): Extra[] {
  return [
    kitOf((kit) => {
      const y = 2.85;
      const up = y + 2.95;
      for (const [x, y0, y1] of [[25.9, 0.1, 10.3], [21.8, 10.3, 20.2]] as const) {
        const S = face(EAST_WAREHOUSE, [x, y0], [x, y1]);
        const m = S.length / 2;
        doors(kit, S, m, y, 2.6, 2.5);
        doors(kit, S, m, up, 1.5, 2.0);
        hoist(kit, S, m, h.eaves + 1.0, 3.0);
        for (const s of [-1, 1]) for (const z of [y + 0.9, up + 0.2]) light(kit, S, m + s * 3.3, z, 1.0, 1.1, 2, 2, { head: BRICK });
      }
      const N = [face(EAST_WAREHOUSE, [0.2, 10.3], [0.2, 0.1]), face(EAST_WAREHOUSE, [-0.5, 20.2], [-0.5, 10.3])];
      for (const F of N) {
        doors(kit, F, F.length / 2, 3.25, 2.2, 2.3);
        for (const s of [-1, 0, 1]) light(kit, F, F.length / 2 + s * 3.2, up + 0.3, 1.0, 1.0, 2, 2, { head: BRICK });
      }
    }),
  ];
}

/** Boarding over the ground floor of a warehouse's end (a to b) with its loading doors and its hoist. */
function boardedEnd(kit: Kit, F: Front, y: number, floor: number, floors: number, eaves: number): void {
  boarding(kit, F, 0.05, F.length - 0.05, y + floor, eaves - 0.12, BOARDS);
  const m = F.length / 2;
  for (let k = 1; k < floors; k++) {
    doors(kit, F, m, y + floor * k + 0.12, 1.5, Math.min(2.0, floor - 0.6), 0x6b5842, false, 0.07);
    if (F.length > 7) for (const s of [-1, 1]) light(kit, F, m + s * 2.6, y + floor * k + 0.75, 0.9, 1.0, 2, 2, { v: 0.07, sill: JOINERY });
  }
  hoist(kit, F, m, eaves - 0.35, floor * (floors - 1) - 0.6);
}

/** R-30: the sail loft (three storeys, end on to Mayor's Avenue): its two ends, and its long side to the store's lane. */
export function sailLoftBoarding(h: Levels, ring: readonly (readonly [number, number])[]): Extra[] {
  return [
    kitOf((kit) => {
      const floor = (h.eaves - h.datum) / 3;
      const wall = (e: number, n: number) => nearestWall(ring, e, n);
      boardedEnd(kit, wall(-328.9, 565.2), h.datum, floor, 3, h.eaves);
      const S = wall(-335.6, 580.7);
      boarding(kit, S, 0.05, S.length - 0.05, h.datum + floor, h.eaves - 0.12, BOARDS);
      const n = Math.round(S.length / 4.2);
      for (let k = 1; k < 3; k++) {
        for (let i = 0; i < n; i++) {
          const u = (S.length * (i + 0.5)) / n;
          if (i === 2) doors(kit, S, u, h.datum + floor * k + 0.12, 1.6, 2.0, 0x6b5842, false, 0.07);
          else light(kit, S, u, h.datum + floor * k + 0.75, 1.0, 1.1, 2, 2, { v: 0.07, sill: JOINERY });
        }
      }
      hoist(kit, S, (S.length * 2.5) / n, h.eaves - 0.35, floor * 2 - 0.6);
    }),
  ];
}

/** R-30: the western warehouse (its line's own heights): the end to the avenue and the end to Undercliff, boarded over the ground floor. */
export function westWarehouseBoarding(h: Levels, ring: readonly (readonly [number, number])[]): Extra[] {
  return [
    kitOf((kit) => {
      const floor = (h.eaves - h.datum) / 2;
      for (const [e, n] of [[-358.4, 557.5], [-370, 580.2]] as const) boardedEnd(kit, nearestWall(ring, e, n), h.datum, floor, 2, h.eaves);
    }),
  ];
}

/** The wall of a counter-clockwise ring whose middle is nearest a point. */
function nearestWall(ring: readonly (readonly [number, number])[], e: number, n: number): Front {
  let best = 0;
  let d = Infinity;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    const m = Math.hypot((a[0] + b[0]) / 2 - e, (a[1] + b[1]) / 2 - n);
    if (m < d) [best, d] = [i, m];
  });
  return new Front(ring[best]!, ring[(best + 1) % ring.length]!);
}

// ------------------------------------------------------------------ the pottery's stores at Warfleet (R-54)

/** Cart doors on the track, one small window in three bays, a loading door in the end towards the creek. */
export function potteryStores(): Extra[] {
  return [
    kitOf((kit) => {
      for (const [x0, x1, y] of [[0.1, 22, 13.6], [22, 44, 15.3]] as const) {
        const F = face(STORES, [x0, 0.1], [x1, 0.1]);
        // On the track's own ground, so no door hangs over the bank or stands in it.
        const g = (u: number) => kit.ground?.(...F.en(u, 0.6)) ?? y;
        for (const u of [5.2, 16.4]) doors(kit, F, u, Math.max(g(u - 1.2), g(u + 1.2)) + 0.02, 2.4, 2.4, 0x4a4036);
        for (const u of [2.2, 10.8, 19.6]) light(kit, F, u, (x0 < 1 ? 13.2 : 15.2) + 3.9, 1.0, 1.0, 2, 2, { head: BRICK });
      }
      const E = face(STORES, [0.1, 10.4], [0.1, 0.1]);
      doors(kit, E, 5.15, 13.2 + 3.2, 1.5, 2.0, 0x4a4036);
      hoist(kit, E, 5.15, 13.2 + 6.6, 3.0);
    }),
  ];
}
