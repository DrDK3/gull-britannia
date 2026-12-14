/**
 * A passenger vehicle with an inside (the owner, 14 December 2026: "It should also be able to access the interior of
 * the train. If it leaves with the gull on board, it should lead to an end game and the need for the player to start
 * again").
 *
 * A measured shape (moverShapes.json) is columns from the rail up, so a coach was a block. This is the plan of what a
 * passenger vehicle is instead: a floor on its underframe, two side walls with a doorway at every door, end walls (and
 * a unit's cab, which stays shut), a roof, and seats in the bays between the doors. The driver (./trains.ts) makes each
 * vehicle's mover from it and hangs two more on it, the door leaves of each side, which are solid while that side's
 * doors are shut; the drawing (src/gull/view/trainModels.ts) is made from the same figures.
 *
 * Frame, as every vehicle's shape: x across (+x to the right of the way its nose points), y up from the rail top, z
 * along, the nose at −z, centred on the vehicle's middle. `zn` below is measured from the nose instead (0 to len), as
 * the drawing counts it. The engine and the parcels van have no inside: they keep their measured shapes.
 */
import type { Shape } from './scenery';

export type CarKind = 'dmu-motor' | 'dmu-trailer' | 'coach-maroon' | 'coach-bg';

/** The body's section and fittings (m; heights above the rail top). E: the classes' figures as generally quoted. */
export const CAR = {
  width: 2.82,
  wall: 0.08,
  /** The body's bottom edge, the floor, the ceiling and the roof's top. */
  sole: 1.0,
  floor: 1.25,
  ceiling: 3.5,
  roof: 3.8,
  /** The body's end from the vehicle's (the buffers stand beyond it), and an end wall's thickness. */
  end: 0.38,
  endWall: 0.1,
  /** The roof comes down at each end: this far along, to this height. */
  crown: 0.35,
  crownTop: 3.6,
  /**
   * A doorway's width and its head. A slam door of the time was some 0.7 m wide, which a gull 0.6 m across cannot be
   * steered through: the game's doorways are 1.2 m, a pair of leaves each, and there are fewer of them (a choice for
   * play, not a record).
   */
  door: 1.2,
  doorHead: 3.2,
  /** Seats: the gangway between them, a cushion's top, a back's top and thickness, a cushion's depth at most. */
  aisle: 0.9,
  seat: 1.75,
  back: 2.3,
  backThick: 0.1,
  cushion: 0.45,
  /** A door's leaf keeps this far from a seat. */
  doorClear: 0.08,
} as const;

/** Each kind's length, where its inside begins and ends (zn), and its doors' middles (zn), the same on both sides. */
export interface CarPlan {
  len: number;
  /** The inside: from the cab's bulkhead or the end wall to the far end wall. */
  from: number;
  to: number;
  doors: readonly number[];
  /** Its windows, the same on both sides: each one's middle (zn) and length. */
  windows: readonly (readonly [number, number])[];
  /** A unit's cab: a closed block from the body's end to here (zn), its front raked. */
  cab?: number;
}

const LEN = 20.4;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
/**
 * A side as a row of `n` equal bays from `from` to `to`: a doorway in each bay named in `doors`, a window `w` long in
 * each of the others.
 */
function bays(from: number, to: number, n: number, doors: readonly number[], w: number): Pick<CarPlan, 'doors' | 'windows'> {
  const mid = (i: number) => r3(from + ((to - from) / n) * (i + 0.5));
  return { doors: doors.map(mid), windows: Array.from({ length: n }, (_, i) => i).filter((i) => !doors.includes(i)).map((i) => [mid(i), w] as const) };
}

export const CARS: Readonly<Record<CarKind, CarPlan>> = {
  // A unit's driving motor car: the cab, then eight bays, three of them doorways.
  'dmu-motor': { len: LEN, cab: 2.9, from: 3.0, to: LEN - CAR.end - CAR.endWall, ...bays(3.0, LEN - 0.8, 8, [1, 4, 6], 1.4) },
  // Its trailer: ten bays, three of them doorways.
  'dmu-trailer': { len: LEN, from: CAR.end + CAR.endWall, to: LEN - CAR.end - CAR.endWall, ...bays(0.9, LEN - 0.9, 10, [1, 4, 8], 1.2) },
  // A Mark 1 coach: a doorway at each end and one in the middle, three windows between each pair.
  'coach-maroon': coach(),
  'coach-bg': coach(),
};

function coach(): CarPlan {
  const row = (a: number, b: number) => Array.from({ length: 3 }, (_, i) => [r3(a + ((b - a) / 3) * (i + 0.5)), 1.5] as const);
  return { len: LEN, from: CAR.end + CAR.endWall, to: LEN - CAR.end - CAR.endWall, doors: [1.2, LEN / 2, LEN - 1.2], windows: [...row(2.0, 9.4), ...row(LEN - 9.4, LEN - 2.0)] };
}

export const isCar = (kind: string): kind is CarKind => kind in CARS;

/** A seat: a back across the vehicle with a cushion each side of it, on one side of the gangway (zn; x0 < x1). */
export interface Seat {
  zn: number;
  /** A cushion's depth along the vehicle. */
  deep: number;
  x0: number;
  x1: number;
}

/** The seats of a kind: back to back in every bay between two doorways (or a doorway and an end) that has the room. */
export function carSeats(kind: CarKind): Seat[] {
  const p = CARS[kind];
  const half = CAR.door / 2 + CAR.doorClear;
  const stops: [number, number][] = [];
  let a = p.from;
  for (const d of p.doors) {
    stops.push([a, d - half]);
    a = d + half;
  }
  stops.push([a, p.to]);
  const out: Seat[] = [];
  const inner = CAR.width / 2 - CAR.wall;
  for (const [z0, z1] of stops) {
    const free = z1 - z0;
    if (free < 0.55) continue;
    // A long bay (a coach's) has a pair of seats every 1.9 m; a short one a single pair, as deep as it has room for.
    const n = Math.max(1, Math.floor(free / 1.9));
    const pitch = free / n;
    const deep = Math.min(CAR.cushion, (Math.min(pitch, free) - CAR.backThick) / 2 - 0.02);
    for (let i = 0; i < n; i++) {
      const zn = z0 + pitch * (i + 0.5);
      out.push({ zn, deep, x0: -inner, x1: -CAR.aisle / 2 });
      out.push({ zn, deep, x0: CAR.aisle / 2, x1: inner });
    }
  }
  return out;
}

type Box = Shape['boxes'][number];

/** What is solid of a passenger vehicle but its doors: underframe, floor, walls between the doorways, ends, roof, seats. */
export function carShape(kind: CarKind): Shape {
  const p = CARS[kind];
  const L = p.len;
  const hw = CAR.width / 2;
  const boxes: Box[] = [];
  const put = (x0: number, x1: number, zn0: number, zn1: number, y0: number, y1: number) => {
    if (zn1 - zn0 < 0.01 || x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    boxes.push({ x0, x1, z0: zn0 - L / 2, z1: zn1 - L / 2, y0, y1 });
  };
  const z0 = CAR.end;
  const z1 = L - CAR.end;
  // Buffers and drawgear beyond the body, the bogies and what hangs under the floor, the floor itself.
  put(-1.05, 1.05, 0, z0, 0.85, CAR.floor);
  put(-1.05, 1.05, z1, L, 0.85, CAR.floor);
  put(-1.15, 1.15, z0 + 0.6, z1 - 0.6, 0, CAR.sole);
  put(-hw, hw, z0, z1, CAR.sole, CAR.floor);
  // The roof, lower over each end.
  put(-hw, hw, z0, z0 + CAR.crown, CAR.ceiling - 0.1, CAR.crownTop);
  put(-hw, hw, z0 + CAR.crown, z1 - CAR.crown, CAR.ceiling, CAR.roof);
  put(-hw, hw, z1 - CAR.crown, z1, CAR.ceiling - 0.1, CAR.crownTop);
  // The ends: a unit's cab is a closed block; an end wall otherwise.
  if (p.cab) put(-hw, hw, z0, p.from, CAR.floor, CAR.ceiling);
  else put(-hw, hw, z0, p.from, CAR.floor, CAR.ceiling);
  put(-hw, hw, p.to, z1, CAR.floor, CAR.ceiling);
  // The side walls between the doorways, and over each doorway's head.
  for (const sx of [-1, 1] as const) {
    const x0 = sx > 0 ? hw - CAR.wall : -hw;
    const x1 = sx > 0 ? hw : -hw + CAR.wall;
    let a = p.from;
    for (const d of p.doors) {
      put(x0, x1, a, d - CAR.door / 2, CAR.floor, CAR.ceiling);
      put(x0, x1, d - CAR.door / 2, d + CAR.door / 2, CAR.doorHead, CAR.ceiling);
      a = d + CAR.door / 2;
    }
    put(x0, x1, a, p.to, CAR.floor, CAR.ceiling);
  }
  // The seats: a back, and one block for the two cushions under it.
  for (const s of carSeats(kind)) {
    put(s.x0, s.x1, s.zn - CAR.backThick / 2 - s.deep, s.zn + CAR.backThick / 2 + s.deep, CAR.floor, CAR.seat);
    put(s.x0, s.x1, s.zn - CAR.backThick / 2, s.zn + CAR.backThick / 2, CAR.seat, CAR.back);
  }
  return { boxes, posts: [] };
}

/** One side's door leaves, shut: what fills its doorways (`side` +1 is the vehicle's +x). */
export function doorShape(kind: CarKind, side: 1 | -1): Shape {
  const p = CARS[kind];
  const hw = CAR.width / 2;
  const x0 = side > 0 ? hw - CAR.wall : -hw;
  const x1 = side > 0 ? hw : -hw + CAR.wall;
  return { boxes: p.doors.map((d) => ({ x0, x1, z0: d - CAR.door / 2 - p.len / 2, z1: d + CAR.door / 2 - p.len / 2, y0: CAR.floor, y1: CAR.doorHead })), posts: [] };
}

/**
 * Where a point is in a vehicle's own frame, given the vehicle's pose: x across (+x to the right of its nose's way),
 * y above the rail under its middle, zn from its nose.
 */
export function inCar(kind: CarKind, pose: { e: number; n: number; h: number; heading: number }, p: { e: number; n: number; h: number }): { x: number; y: number; zn: number } {
  const de = p.e - pose.e;
  const dn = p.n - pose.n;
  const c = Math.cos(pose.heading);
  const s = Math.sin(pose.heading);
  return { x: de * c - dn * s, y: p.h - pose.h, zn: CARS[kind].len / 2 - (de * s + dn * c) };
}

/** Is the point inside the vehicle: between its walls, over its floor, under its roof (a body's width of slack `r`)? */
export function aboard(kind: CarKind, pose: { e: number; n: number; h: number; heading: number }, p: { e: number; n: number; h: number }, r = 0): boolean {
  const q = inCar(kind, pose, p);
  const c = CARS[kind];
  return Math.abs(q.x) < CAR.width / 2 - r && q.zn > c.from - r && q.zn < c.to + r && q.y > CAR.floor - 0.2 && q.y < CAR.ceiling + 0.1;
}

/**
 * The inside of a vehicle as a box in the world: its middle, the way it lies, half its length and width, its floor and
 * its ceiling. The mission keeps one room of the world on the carriage the gull is in (still air, a hop for a take-off,
 * the chase camera inside the walls).
 */
export function carRoom(kind: CarKind, pose: { e: number; n: number; h: number; heading: number }): { e: number; n: number; yaw: number; halfLen: number; halfWid: number; h0: number; h1: number } {
  const p = CARS[kind];
  const z = (p.from + p.to) / 2 - p.len / 2;
  return {
    e: pose.e - z * Math.sin(pose.heading),
    n: pose.n - z * Math.cos(pose.heading),
    yaw: pose.heading,
    halfLen: (p.to - p.from) / 2,
    halfWid: CAR.width / 2,
    h0: pose.h + CAR.floor - 0.2,
    h1: pose.h + CAR.ceiling + 0.1,
  };
}
