/**
 * File 5's Higher Ferry: the floating bridge No. 7 of 1960 as she was in 1967 (reports/Dartmouth and the Dart in
 * 1967.md): a flat pontoon hauled across on her guide cables and driven by a paddle wheel each side, with a narrow
 * two-storey control tower and lattice gates at each end. About 42 m by 12 m. The mission owns her (the scenery's
 * modern cable ferry is not drawn in this file), so the game and the picture agree, and her crossing is a timetable.
 *
 * Her frame: `x` metres along her from her middle towards Kingswear, `c` across to the right of that (downriver).
 * The crossing runs on the scenery's own route for the Higher Ferry (public/geo/features.json), slip to slip; `s` is
 * how far along it her middle is, 0 at her Dartmouth berth.
 *
 * DOM-free.
 */
import { Frame } from './enclosure';
import { v3, type V3 } from './world';

/** The crossing: the route's two ends (the slips, from features.json) and its compass heading. */
export const SLIP_D = { e: -223.7, n: 975.0 };
export const SLIP_K = { e: -6.6, n: 1292.3 };
export const ROUTE = new Frame(SLIP_D.e, SLIP_D.n, Math.atan2(SLIP_K.e - SLIP_D.e, SLIP_K.n - SLIP_D.n));
/** Where her middle lies at each berth, along the route (m): her ramp on the slip where the slip meets the water. */
export const BERTH_D = 0;
export const BERTH_K = 385;
export const CROSSING = BERTH_K - BERTH_D;

/** Her size: half her length and half her beam (m); her deck stands this far above the water. */
export const HALF_LEN = 21;
export const HALF_BEAM = 6;
export const FREEBOARD = 1.0;
/** The ramps at each end, raised on the crossing, down on the slip at a berth: from HALF_LEN out to this (m). */
export const RAMP_END = 25.5;
export const RAMP_HALF = 4.2;

/** Her timetable (s of mission time): she leaves Dartmouth, crosses, lies at Kingswear, and goes back. */
export const T_DEPART = 25;
export const ACCEL = 0.05;
export const VMAX = 1.15;
const T_ACC = VMAX / ACCEL;
const D_ACC = 0.5 * ACCEL * T_ACC * T_ACC;
/** One crossing, slip to slip (s). */
export const T_CROSS = 2 * T_ACC + (CROSSING - 2 * D_ACC) / VMAX;
export const T_ARRIVE = T_DEPART + T_CROSS;
/** How long she lies at Kingswear before the return crossing with the skipper (s). */
export const DWELL = 60;
export const T_RETURN = T_ARRIVE + DWELL;
export const T_HOME = T_RETURN + T_CROSS;
/**
 * (lastfiles, V-7) The second chance: if mid-river passes on the way out without the wheel, the protocol puts the
 * exchange mid-river on the return, and she turns round as soon as Krull is off: this long at Kingswear (s). Her
 * return's middle third then runs from T_ARRIVE + SECOND_DWELL + (T_MID0 − T_DEPART) to … + (T_MID1 − T_DEPART).
 */
export const SECOND_DWELL = 30;

/** How far she has gone `tau` seconds into a crossing (m). */
export function profile(tau: number): number {
  if (tau <= 0) return 0;
  if (tau >= T_CROSS) return CROSSING;
  if (tau < T_ACC) return 0.5 * ACCEL * tau * tau;
  if (tau < T_CROSS - T_ACC) return D_ACC + VMAX * (tau - T_ACC);
  const left = T_CROSS - tau;
  return CROSSING - 0.5 * ACCEL * left * left;
}

/** Where her middle is along the route at mission time `t` (m), leaving Kingswear for home at `back`. */
export function sAt(t: number, back = T_RETURN): number {
  if (t <= T_DEPART) return BERTH_D;
  if (t <= T_ARRIVE) return BERTH_D + profile(t - T_DEPART);
  if (t <= back) return BERTH_K;
  return BERTH_K - profile(t - back);
}

/** The middle third of a crossing (s): the way out, or the return leaving Kingswear at `back`. */
export function midThird(back?: number): { t0: number; t1: number } {
  if (back === undefined) return { t0: T_MID0, t1: T_MID1 };
  return { t0: back + (T_MID0 - T_DEPART), t1: back + (T_MID1 - T_DEPART) };
}

/** The middle third of the outbound crossing, where the exchange is made: from and to (m along), and when (s). */
export const MID = { s0: BERTH_D + CROSSING / 3, s1: BERTH_D + (2 * CROSSING) / 3 };
export function timeAtS(s: number): number {
  // Solve the outbound profile for s (it only rises).
  let lo = 0;
  let hi = T_CROSS;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (profile(m) < s - BERTH_D) lo = m;
    else hi = m;
  }
  return T_DEPART + (lo + hi) / 2;
}
export const T_MID0 = timeAtS(MID.s0);
export const T_MID1 = timeAtS(MID.s1);
/**
 * (secondlook, row 20) In the first sitting the exchange is open on the way out from a quarter of the way over, and not a
 * third: nothing could be done with the wheel for 149 s from the start, and now for 120. (The second sitting has two
 * lunches to serve before mid-river, and the return its train: both keep the thirds. The end is the thirds' for all.)
 */
export const MID_OUT = BERTH_D + CROSSING / 4;
export const T_MID_OUT = timeAtS(MID_OUT);

/** A point on her at (x, c) when her middle is `s` along the route, in the town's (e, n). */
export function onFerry(s: number, x: number, c: number): { e: number; n: number } {
  return ROUTE.at(s + x, c);
}

/** Her heading from Dartmouth to Kingswear, and across to her right (rad, compass). */
export const AHEAD = ROUTE.yaw;
export const RIGHT = ROUTE.heading(0, 1);
export const LEFT = ROUTE.heading(0, -1);
export const ASTERN = ROUTE.heading(-1, 0);

/** Her parts, in her frame, heights above her deck (m): what she is made of, for collision and for the picture. */
export interface FerryPart {
  id: string;
  x0: number;
  x1: number;
  c0: number;
  c1: number;
  h0: number;
  h1: number;
  /** Seen through (rails, lattice): does not block sight. */
  see?: boolean;
}

/** The port paddle box (upriver side), the starboard one, the control tower on the port side abaft the paddle box. */
export const PADDLE_PORT = { x0: -3, x1: 3, c0: -7.4, c1: -4.8, top: 2.6 };
export const PADDLE_STBD = { x0: -3, x1: 3, c0: 4.8, c1: 7.4, top: 2.6 };
export const TOWER = { x0: 3.4, x1: 6.2, c0: -6, c1: -3.8, top: 6.2 };
/** The chalk circle on the car deck, beside the port paddle box, and how far it reaches (m). */
export const CIRCLE = { x: 0, c: -3.3, r: 1.25 };
/**
 * Where Kulik stands on the tower's ladder with his net (above the deck, m). (garrison) On its third rung as drawn
 * (src/gull/view/m5props.ts controlTower: rungs every 0.45 m from 0.3, the ladder's middle 0.3 m in from the tower's
 * aft end, its rungs 0.08 m out from the inboard face): he stood before half a metre aft of the ladder, on nothing.
 */
export const KULIK = { x: 3.7, c: -3.55, up: 1.22 };

export const PARTS: FerryPart[] = [
  // The pontoon: its deck, and the hull below it into the water.
  { id: 'deck', x0: -HALF_LEN, x1: HALF_LEN, c0: -HALF_BEAM, c1: HALF_BEAM, h0: -2.2, h1: 0 },
  // The ramps, raised for the crossing (their tops a little below the deck's).
  { id: 'ramp-k', x0: HALF_LEN, x1: RAMP_END, c0: -RAMP_HALF, c1: RAMP_HALF, h0: -0.35, h1: -0.12 },
  { id: 'ramp-d', x0: -RAMP_END, x1: -HALF_LEN, c0: -RAMP_HALF, c1: RAMP_HALF, h0: -0.35, h1: -0.12 },
  // The paddle boxes, over a wheel each side.
  { id: 'paddle-port', x0: PADDLE_PORT.x0, x1: PADDLE_PORT.x1, c0: PADDLE_PORT.c0, c1: PADDLE_PORT.c1, h0: -1.2, h1: PADDLE_PORT.top },
  { id: 'paddle-stbd', x0: PADDLE_STBD.x0, x1: PADDLE_STBD.x1, c0: PADDLE_STBD.c0, c1: PADDLE_STBD.c1, h0: -1.2, h1: PADDLE_STBD.top },
  // The control tower: two storeys, the wheelhouse on top.
  { id: 'tower', x0: TOWER.x0, x1: TOWER.x1, c0: TOWER.c0, c1: TOWER.c1, h0: 0, h1: TOWER.top },
  // The side rails, either side of the paddle boxes, and the lattice gates at each end (seen through).
  { id: 'rail-port-d', x0: -HALF_LEN, x1: PADDLE_PORT.x0, c0: -HALF_BEAM, c1: -HALF_BEAM + 0.12, h0: 0, h1: 1.0, see: true },
  { id: 'rail-port-k', x0: TOWER.x1, x1: HALF_LEN, c0: -HALF_BEAM, c1: -HALF_BEAM + 0.12, h0: 0, h1: 1.0, see: true },
  { id: 'rail-stbd-d', x0: -HALF_LEN, x1: PADDLE_STBD.x0, c0: HALF_BEAM - 0.12, c1: HALF_BEAM, h0: 0, h1: 1.0, see: true },
  { id: 'rail-stbd-k', x0: PADDLE_STBD.x1, x1: HALF_LEN, c0: HALF_BEAM - 0.12, c1: HALF_BEAM, h0: 0, h1: 1.0, see: true },
  { id: 'gate-k', x0: HALF_LEN - 0.5, x1: HALF_LEN - 0.38, c0: -RAMP_HALF, c1: RAMP_HALF, h0: 0, h1: 1.2, see: true },
  { id: 'gate-d', x0: -HALF_LEN + 0.38, x1: -HALF_LEN + 0.5, c0: -RAMP_HALF, c1: RAMP_HALF, h0: 0, h1: 1.2, see: true },
];

/** Somewhere a person or the dog may stand on her car deck: inside the rails, clear of the boxes and the tower. */
export function onCarDeck(x: number, c: number, margin = 0.35): boolean {
  if (Math.abs(x) > HALF_LEN - 0.6 - margin || Math.abs(c) > HALF_BEAM - 0.15 - margin) return false;
  const inside = (r: { x0: number; x1: number; c0: number; c1: number }) => x > r.x0 - margin && x < r.x1 + margin && c > r.c0 - margin && c < r.c1 + margin;
  return !inside(PADDLE_PORT) && !inside(PADDLE_STBD) && !inside(TOWER);
}

/** Her frame now: (e, n) to (x, c) with her middle at `s`. */
export function ferryLocal(s: number, p: { e: number; n: number }): { x: number; c: number } {
  const l = ROUTE.local(p);
  return { x: l.a - s, c: l.c };
}

/** A point on her as a V3 at a height above her deck. */
export function ferryPoint(s: number, deck: number, x: number, c: number, up = 0): V3 {
  const p = onFerry(s, x, c);
  return v3(p.e, p.n, deck + up);
}
