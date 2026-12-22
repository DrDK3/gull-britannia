/**
 * The Old Battery's passages: the inside of the battery of 1861 at Dartmouth Castle, open to the gull (the owner,
 * 16 December 2026: "a discoverable mission related to Dartmouth Castle passages"; backlog O-67; research and every
 * guess in docs/1967/castle-passages.md).
 *
 * The battery (list entry 1297087) is square on plan, its three casemates for 64-pounders facing south-east to the sea,
 * "with magazines behind and some barrack accommodation", and embrasures for two more guns on its roof. Drawn here: the
 * three vaulted casemates behind their embrasures (2.5 by 2.0 m: a gull flies in through one), the communication
 * passage behind them, a magazine off its south-west end with its lamp recess, and the stair up to the guns on the roof
 * at its north-east end, open to the sky. Every way in is a way out: the embrasures and the stair.
 *
 * A height grid holds one height a cell: a roof baked into it is a block to the ground. So the battery is drawn in two
 * kinds of part, as the Pannier Market is (./market.ts):
 *  - What stands from the floor to the roof (the walls, the piers, the solid mass round the rooms), the floor, the
 *    stair's steps and the furniture are drawn in the baked `landmark-details` mesh: the grids hold them, cell by cell,
 *    and a cell that is half wall and half room has the wall's top and the floor below it (the bake's two levels).
 *  - What is over air (the vaults and their cover over each room, the lintels over the embrasures and the doorways, the
 *    gun's muzzle) is drawn in `landmark-fine`, which the bake leaves out, and is solid by this plan: the bake writes it
 *    to `collision.json` as the scenery's list `passages`, tag `roof` (seen from underneath as its undersides).
 * Inside each room the air is still and `{flap}` is a hop (World `Room`, ./enclosure.ts), and the chase camera stays
 * inside the walls (`passageRooms`).
 *
 * Frame: `u` metres along the battery's seaward face from its south-west end (`PASSAGES.origin`, the data's corner) to
 * its north-east end, `i` metres in from that face (north-west, inland); heights are m ODN. `passageAt(u, i)` is (e, n).
 * DOM-free and three.js-free; the drawing (src/render/landmarks67/passages.ts) is made from the same figures.
 */
import type { Room } from './world';
import type { SceneryList, SceneryThing, ShapeData } from './scenery';

const r2 = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** The landmark the battery is (src/render/landmarks.ts LANDMARKS). */
export const OLD_BATTERY_ID = 'dartmouth-castle-battery';

/**
 * The seaward face's two ends, from the data's outline of the battery (its edge (545.3, −696.8) to (557.5, −687.3)),
 * and the heights. TOP is the data's top (19.9 m, kept: File 6's perch is on the parapet over it). The floor is over
 * the survey's ground under every room (15.6 m at most, behind the south-west casemate), so no ground is cut (E).
 */
export const PASSAGES = {
  origin: [545.3, -696.8] as const,
  end: [557.5, -687.3] as const,
  floor: 15.9,
  top: 19.9,
  /** A casemate's vault at its crown, and the passage's and the magazine's ceiling (E). */
  vault: 18.8,
  ceiling: 18.4,
  /** An embrasure's sill and head (2.0 m high, 2.5 m wide: the brief's figure) and a doorway's head (E). */
  sill: 16.2,
  head: 18.2,
  doorHead: 18.0,
  /** The front wall's thickness (E). */
  front: 1.2,
  /** The mass the rooms are built in: u from W to E, i up to BACK; below LOBE the south lobe is solid (E). */
  W: -5.2,
  E: 15.4,
  BACK: 8.9,
  LOBE: 2.4,
} as const;

const P = PASSAGES;
const LEN = Math.hypot(P.end[0] - P.origin[0], P.end[1] - P.origin[1]);
/** The unit along the face (e, n), and the unit inland (to its left). */
const UE = (P.end[0] - P.origin[0]) / LEN;
const UN = (P.end[1] - P.origin[1]) / LEN;
/** The compass bearing of `u` (rad). */
export const PASSAGES_YAW = Math.atan2(UE, UN);

/** (e, n) of the battery's (u, i). */
export function passageAt(u: number, i: number): [number, number] {
  return [P.origin[0] + UE * u - UN * i, P.origin[1] + UN * u + UE * i];
}

/** The battery's (u, i) of (e, n). */
export function passageUI(e: number, n: number): [number, number] {
  const de = e - P.origin[0];
  const dn = n - P.origin[1];
  return [de * UE + dn * UN, -de * UN + dn * UE];
}

/** A rectangle of the plan, from u0 to u1 and i0 to i1, and from h0 to h1 (m ODN). */
export interface PassageBox {
  what: string;
  u0: number;
  u1: number;
  i0: number;
  i1: number;
  h0: number;
  h1: number;
}

/** A room of the battery: its rectangle and its ceiling. */
export interface PassageRoom {
  id: string;
  name: string;
  u0: number;
  u1: number;
  i0: number;
  i1: number;
  ceiling: number;
}

/** The three casemates, the passage behind them and the magazine off its south-west end (E: every size). */
export const PASSAGE_ROOMS: readonly PassageRoom[] = [
  { id: 'casemate-1', name: 'the south-west casemate', u0: 0.8, u1: 4.0, i0: P.front, i1: 4.4, ceiling: P.vault },
  { id: 'casemate-2', name: 'the middle casemate', u0: 4.8, u1: 8.0, i0: P.front, i1: 4.4, ceiling: P.vault },
  { id: 'casemate-3', name: 'the north-east casemate', u0: 8.8, u1: 12.0, i0: P.front, i1: 4.4, ceiling: P.vault },
  { id: 'passage', name: 'the passage', u0: -3.0, u1: 12.6, i0: 6.6, i1: 8.3, ceiling: P.ceiling },
  { id: 'magazine', name: 'the magazine', u0: -4.6, u1: -0.4, i0: 3.0, i1: 6.0, ceiling: P.ceiling },
];

/**
 * The doorways: each casemate's into the passage, through the 2.2 m of wall between (a door that keeps 1.8 m from
 * (549, −687), where File 6's Mrs Wimbush stands on the battery's top: that cell stays wall to the top), and the
 * magazine's. Each is a room of its own, so that the air is still all the way through.
 */
export const PASSAGE_DOORS: readonly PassageRoom[] = [
  { id: 'door-1', name: 'a doorway', u0: 1.8, u1: 3.0, i0: 4.4, i1: 6.6, ceiling: P.doorHead },
  { id: 'door-2', name: 'a doorway', u0: 5.0, u1: 6.2, i0: 4.4, i1: 6.6, ceiling: P.doorHead },
  { id: 'door-3', name: 'a doorway', u0: 9.8, u1: 11.0, i0: 4.4, i1: 6.6, ceiling: P.doorHead },
  { id: 'door-magazine', name: 'the magazine door', u0: -2.8, u1: -1.6, i0: 6.0, i1: 6.6, ceiling: P.doorHead },
];

/** The embrasures in the front wall, one before each casemate (u0..u1; i from the face to the front wall's back). */
export const EMBRASURES: readonly { id: string; u0: number; u1: number }[] = [
  { id: 'embrasure-1', u0: 1.15, u1: 3.65 },
  { id: 'embrasure-2', u0: 5.15, u1: 7.65 },
  { id: 'embrasure-3', u0: 9.15, u1: 11.65 },
];

/**
 * The stair up to the roof's guns: a bay at the passage's north-east end, open to the sky, its steps rising from the
 * passage towards the seaward face (12 steps of 0.35 m on treads of 0.45 m: a gull walks up them).
 */
export const STAIR = { u0: 12.6, u1: 14.8, i0: P.front, i1: 6.6, landing: 8.3, steps: 12 } as const;

/** A step's rise and tread (m). */
export const STEP_RISE = (P.top - P.floor) / STAIR.steps;
export const STEP_TREAD = (STAIR.i1 - STAIR.i0) / STAIR.steps;

/** What stands from the floor to the roof inside the mass, row by row (u0, u1 at i0..i1). Baked (drawn solid). */
const WALL_ROWS: readonly [number, number, readonly (readonly [number, number])[]][] = [
  // The front wall, between the embrasures.
  [0, P.front, [[0, 1.15], [3.65, 5.15], [7.65, 9.15], [11.65, P.E]]],
  // The piers between the casemates, the stair's walls.
  [P.front, 4.4, [[0, 0.8], [4.0, 4.8], [8.0, 8.8], [12.0, 12.6], [14.8, P.E]]],
  // The wall between the casemates and the passage, its doorways.
  [4.4, 6.6, [[0, 1.8], [3.0, 5.0], [6.2, 9.8], [11.0, 12.6], [14.8, P.E]]],
  // Beside the stair's landing.
  [6.6, 8.3, [[14.8, P.E]]],
  // The back wall.
  [8.3, P.BACK, [[0, P.E]]],
  // The south-west end, round the magazine (u under 0).
  [P.LOBE, 3.0, [[P.W, 0]]],
  [3.0, 6.0, [[P.W, -4.6], [-0.4, 0]]],
  [6.0, 6.6, [[P.W, -2.8], [-1.6, 0]]],
  [6.6, 8.3, [[P.W, -3.0]]],
  [8.3, P.BACK, [[P.W, 0]]],
];

/** The things in the rooms (E; A: what the garrison keeps there). Baked: each stands on the floor with air above. */
export const PASSAGE_PROPS: readonly PassageBox[] = [
  // The south-west casemate: a 64-pounder of 1861 on its traversing platform, left by the Ministry as an exhibit.
  { what: 'racer', u0: 1.4, u1: 3.4, i0: 2.4, i1: 3.6, h0: P.floor, h1: P.floor + 0.15 },
  { what: 'carriage', u0: 2.0, u1: 2.8, i0: 2.7, i1: 3.3, h0: P.floor + 0.15, h1: P.floor + 0.6 },
  // The middle casemate: the garrison's archive, a rack of box files and a clerk's table.
  { what: 'shelves', u0: 7.45, u1: 8.0, i0: 1.5, i1: 4.2, h0: P.floor, h1: P.floor + 2.0 },
  { what: 'table', u0: 4.8, u1: 5.8, i0: 2.4, i1: 3.1, h0: P.floor, h1: P.floor + 0.75 },
  // The north-east casemate: crates of forms not yet filled in.
  { what: 'crates', u0: 8.8, u1: 9.6, i0: 3.3, i1: 4.4, h0: P.floor, h1: P.floor + 0.9 },
  { what: 'crates', u0: 11.4, u1: 12.0, i0: 3.4, i1: 4.4, h0: P.floor, h1: P.floor + 0.9 },
  // The magazine: shelves of ledgers where the powder was.
  { what: 'shelves', u0: -4.6, u1: -4.1, i0: 3.2, i1: 5.8, h0: P.floor, h1: P.floor + 1.8 },
];

/**
 * (finder, Y-4) The archivist's in-tray: a pile of box files on the doorway's side of his table, the file on top of it,
 * so that a gull on the floor beside the table, and the chase camera behind it, see the file (on the bare table it was
 * under the camera's eye line). Drawing only (src/render/landmarks67/passages.ts); the file is laid on its top (m8.ts).
 */
export const ARCHIVE_PILE = { u: 5.3, i: 2.8, w: 0.36, d: 0.28, top: P.floor + 0.75 + 0.33 } as const;

/** Every box of the battery's rooms: walls and steps (baked), over-air parts (`plan`), the furniture (baked). */
export function passageBoxes(): { baked: PassageBox[]; plan: PassageBox[] } {
  const baked: PassageBox[] = [];
  const plan: PassageBox[] = [];
  for (const [i0, i1, runs] of WALL_ROWS) for (const [u0, u1] of runs) baked.push({ what: 'wall', u0, u1, i0, i1, h0: P.floor, h1: P.top });
  // Under each embrasure, the front wall to the sill; over it, the wall to the top (over air).
  for (const x of EMBRASURES) {
    baked.push({ what: 'sill', u0: x.u0, u1: x.u1, i0: 0, i1: P.front, h0: P.floor, h1: P.sill });
    plan.push({ what: 'lintel', u0: x.u0, u1: x.u1, i0: 0, i1: P.front, h0: P.head, h1: P.top });
  }
  // The vaults and their cover over each room, the lintels over the doorways.
  for (const r of PASSAGE_ROOMS) plan.push({ what: 'vault', u0: r.u0, u1: r.u1, i0: r.i0, i1: r.i1, h0: r.ceiling, h1: P.top });
  for (const d of PASSAGE_DOORS) plan.push({ what: 'lintel', u0: d.u0, u1: d.u1, i0: d.i0, i1: d.i1, h0: d.ceiling, h1: P.top });
  // The stair's steps, from the landing up to the front wall's head.
  for (let k = 1; k <= STAIR.steps; k++) {
    baked.push({ what: 'step', u0: STAIR.u0, u1: STAIR.u1, i0: STAIR.i1 - STEP_TREAD * k, i1: STAIR.i1 - STEP_TREAD * (k - 1), h0: P.floor, h1: P.floor + STEP_RISE * k });
  }
  baked.push(...PASSAGE_PROPS);
  // The parapet along the seaward face, over the embrasures' heads: a height grid would make each of its stones a column
  // to the ground, and the embrasures would be shut. The town's `battlements` for this edge, box for box, but solid by
  // the plan (the render draws the same boxes in the fine kit).
  plan.push(...seawardParapet());
  // The gun's barrel from its muzzle to its breech (E-31: it was solid only where it reaches out over the floor towards
  // the embrasure, and a gull walked through the breech behind the carriage). A box about the tube as drawn
  // (src/render/landmarks67/passages.ts GUN_64: 2.0 m long about i 3.1, its axis 0.77 m up, 0.18 to 0.235 m in radius).
  plan.push({ what: 'barrel', u0: 2.2, u1: 2.6, i0: 2.1, i1: 4.1, h0: P.floor + 0.6, h1: P.floor + 0.97 });
  return { baked, plan };
}

/**
 * The parapet of the seaward face as `battlements` (src/render/landmarks.ts) draws an edge with a coping: the wall 0.5 m
 * thick and 0.9 m high, 0.25 m in from the face, and a merlon every 1.6 m or so, 0.8 m long and 0.65 m high; the
 * copings 0.06 m proud each side.
 */
export function seawardParapet(): PassageBox[] {
  const t = P.top;
  const out: PassageBox[] = [{ what: 'parapet', u0: -0.28, u1: LEN + 0.28, i0: -0.06, i1: 0.56, h0: t, h1: t + 0.9 }];
  const count = Math.max(1, Math.floor(LEN / 1.6));
  for (let k = 0; k < count; k++) {
    const u = (LEN * (k + 0.5)) / count;
    out.push({ what: 'merlon', u0: u - 0.45, u1: u + 0.45, i0: -0.05, i1: 0.55, h0: t + 0.9, h1: t + 1.55 });
  }
  return out;
}

/** A box of the plan as a solid's middle, heading (rad: `u`), half sizes (hz along u, hx along i) and heights. */
export function boxPose(b: PassageBox): { e: number; n: number; heading: number; hx: number; hz: number; h0: number; h1: number } {
  const [e, n] = passageAt((b.u0 + b.u1) / 2, (b.i0 + b.i1) / 2);
  return { e, n, heading: PASSAGES_YAW, hz: (b.u1 - b.u0) / 2, hx: (b.i1 - b.i0) / 2, h0: b.h0, h1: b.h1 };
}

/** The scenery list of the battery's over-air parts (src/gull/view/heightCapture.ts sceneryLists): `passages`, tag `roof`. */
export function passagesList(): SceneryList {
  const shapes: ShapeData[] = [];
  const byKey = new Map<string, number>();
  const things: SceneryThing[] = [];
  for (const b of passageBoxes().plan) {
    const p = boxPose(b);
    const dims = [r2(p.hx), r2(p.hz), r2(p.h1 - p.h0)] as const;
    const key = dims.join(':');
    let k = byKey.get(key);
    if (k === undefined) {
      k = shapes.length;
      byKey.set(key, k);
      shapes.push({ b: [[-dims[0], dims[0], -dims[1], dims[1], 0, dims[2]]], p: [] });
    }
    things.push({ shape: k, at: [r2(p.e), r2(p.n), r4(p.heading), r2(p.h0)], group: 'passages' });
  }
  return { kind: 'passages', tag: 'roof', sight: true, afloat: false, shapes, things };
}

/** A room of the world for a room of the plan (still air, a hop, the chase camera kept inside). */
function worldRoom(r: PassageRoom, view = true): Room {
  // The chase camera is kept inside a room's box (gullScene's clampToRoom): a tall rack of shelves across a room's end
  // is left out of it, or the lens could stand among the box files.
  let { u0, u1 } = r;
  for (const b of PASSAGE_PROPS) {
    if (b.h1 < P.floor + CAMERA_LOW || b.i0 > r.i0 + 0.5 || b.i1 < r.i1 - 0.5 || b.u1 < r.u0 || b.u0 > r.u1) continue;
    if (Math.abs(b.u1 - r.u1) < 0.05) u1 = Math.min(u1, b.u0);
    if (Math.abs(b.u0 - r.u0) < 0.05) u0 = Math.max(u0, b.u1);
  }
  const [e, n] = passageAt((u0 + u1) / 2, (r.i0 + r.i1) / 2);
  return { id: `passages:${r.id}`, name: r.name, e, n, yaw: PASSAGES_YAW, halfLen: (u1 - u0) / 2, halfWid: (r.i1 - r.i0) / 2, h0: P.floor - 0.2, h1: r.ceiling, view };
}

/** The lowest the chase camera's eye stands over a room's floor behind a gull on it (its middle 0.3 m up and the boom 0.87 m over that, less a little: m). */
export const CAMERA_LOW = 1.15;

/** The battery's rooms and doorways as rooms of the world. */
export function passageRooms(): Room[] {
  return [...PASSAGE_ROOMS.map((r) => worldRoom(r)), ...PASSAGE_DOORS.map((d) => worldRoom(d))];
}

/** Whether (e, n, h) is inside one of the battery's rooms or doorways (with `room` m of slack in plan). */
export function inPassages(e: number, n: number, h: number, room = 0): PassageRoom | undefined {
  if (h < P.floor - 0.3 || h > P.vault + 0.3) return undefined;
  const [u, i] = passageUI(e, n);
  for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS]) if (u > r.u0 - room && u < r.u1 + room && i > r.i0 - room && i < r.i1 + room && h < r.ceiling + 0.3) return r;
  return undefined;
}

/**
 * The ways in, as a player sees them: each embrasure's middle on the face (its sill, and the compass bearing a gull
 * flies in along), and the stair's head on the roof.
 */
export interface PassageMouth {
  id: string;
  name: string;
  e: number;
  n: number;
  h: number;
  /** The compass bearing of the way in (rad). */
  inward: number;
}

const INWARD = PASSAGES_YAW - Math.PI / 2;

export const PASSAGE_MOUTHS: readonly PassageMouth[] = [
  ...EMBRASURES.map((x, k) => {
    const [e, n] = passageAt((x.u0 + x.u1) / 2, 0);
    return { id: x.id, name: `Old Battery embrasure ${k + 1}`, e, n, h: P.sill, inward: INWARD };
  }),
  (() => {
    const [e, n] = passageAt((STAIR.u0 + STAIR.u1) / 2, STAIR.i0 + 0.3);
    return { id: 'stair', name: 'Old Battery stair head', e, n, h: P.top, inward: INWARD + Math.PI };
  })(),
];

/** A perch on each casemate's floor, in from its embrasure, where the landing assist brings a gull in (on the floor). */
export function passagePerches(): { id: string; name: string; e: number; n: number; h: number }[] {
  return PASSAGE_ROOMS.filter((r) => r.id.startsWith('casemate')).map((r, k) => {
    // Behind the embrasure, in line with it (the landing assist's look comes in through it), before the gun's muzzle.
    const x = EMBRASURES[k]!;
    const u = (x.u0 + x.u1) / 2;
    const [e, n] = passageAt(u, r.i0 + 0.8);
    return { id: `passages:${r.id}`, name: `Old Battery casemate ${k + 1}`, e, n, h: P.floor };
  });
}
