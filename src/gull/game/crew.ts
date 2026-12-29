/**
 * Who works the river's vessels and who is carried in them (the owner, December 2026: "The steam ferries need crew"):
 * the paddle steamer, the Higher Ferry, the Lower Ferry and her tugs, the passenger ferry and the two river boats.
 *
 * Each person has a place in their vessel's own frame (x to starboard, y up from her waterline, z aft: the frame her
 * model is drawn in) and something to do there, worked afresh whenever it is asked for from the vessel's state in the
 * game (the steamer's place on her round, a ferry's time at her slip or since she left it) and the mission's clock:
 * no state of their own, no stream, no wall clock, the same on both presets. `src/gull/view/crewView.ts` draws them, with
 * the street's own figures, wherever the vessel is drawn.
 *
 * They are drawing only. Nobody here is a mover, is met by the gull, hides anything from a guard, sees or speaks: her
 * measured shape (moverShapes.json) is as it was. A gull that lands beside one is looked at, and given room.
 *
 * File 5's steamer and ferry are that file's own props, not these vessels, and carry nobody from here. The steamer is
 * manned in the files she sails in; laid up in the others, she has nobody aboard.
 *
 * That each vessel carried these hands, and where they stood, is a guess from how such vessels are worked
 * (reports/agents/crew.md says what was read).
 */
import { CRUISER } from './cruiser';
import { steamerRound, steamerWay, type SteamerRun } from './steamer';
import type { FloatNow } from './floatCrew'; // handoff: (floats)
import type { VesselState } from '../../sim/env/traffic';

/** A looks' number (src/render/people.ts LOOKS): a jacket, a dress, shirtsleeves or a jersey, a uniform, the garrison off duty. */
export const CREW_LOOK = { jacket: 0, dress: 1, jersey: 2, uniform: 3, garrison: 4 } as const;
export type CrewAct = 'idle' | 'chat' | 'lean' | 'sit' | 'hold' | 'point';
export type CrewKind = 'stand' | 'chat' | 'hold' | 'lean' | 'sit' | 'guard';
/** What goes with somebody (drawn in src/render/period/handThings.ts). The first two are worn, the rest are in the right hand. */
export type CrewThing = 'satchel' | 'greatcoat' | 'tickets' | 'heavingline' | 'clipboard';
export const WORN: ReadonlySet<CrewThing> = new Set<CrewThing>(['satchel', 'greatcoat']);

export interface CrewMember {
  id: string;
  /** Their number: what they do of their own accord, and when, comes from it (src/render/idle.ts). */
  key: number;
  /** On the vessel herself or on the Lower Ferry's tug. */
  on: 'body' | 'tug';
  look: number;
  /** Their coat, dress or jersey (sRGB), trousers, skin and hair (indices of people.ts), hat (its option), stature. */
  colour: number;
  tone: [number, number, number];
  hat: 1 | 2 | 3;
  scale: number;
  child: boolean;
  /** What they do where they stand, and the act they are drawn in for it. */
  kind: CrewKind;
  act: CrewAct;
  things: readonly CrewThing[];
  /** Aboard on an evening's rounds too. */
  late: boolean;
  /** The one who points at a gull that comes near. */
  points: boolean;
  /** How far they can give way to a gull at their feet (m): nought for somebody sitting. */
  room: number;
  /** A working hand (their place is the work's), a passenger, or a foot passenger who comes and goes. */
  role: 'crew' | 'passenger' | 'foot';
  /** Two who talk: the turn of the head to the other (rad, to the left positive), and which of the two they are. */
  talk?: { place: 0 | 1; toward: number };
  at(v: VesselNow, o: CrewPose): void;
}

/** A vessel as her people have her at a moment. */
export interface VesselNow {
  /** The mission's clock (s). */
  t: number;
  /** Reduced motion: everybody stands where they belong. */
  calm: boolean;
  /** The file begins in the evening (`EVENING_UTC_H`): fewer are out for the trip. */
  evening: boolean;
  /** The steamer: metres run since she cast off, the whole round's metres (0 when she lies at her buoy), going astern. */
  log: number;
  total: number;
  astern: boolean;
  /** Where the cruiser lies off her bow (rad, clockwise) if she can be seen from here. */
  cruiser: number | undefined;
  /** A ferry: at a slip or landing; s since she came there or left it; s until she leaves (Infinity: not known). */
  berthed: boolean;
  since: number;
  left: number;
  /** Which of her ends is at the slip (−1 her bow, +1 her stern), or, away, which goes first. */
  end: 1 | -1;
  /** Which side the tug is on (+1 starboard). */
  tugSide: 1 | -1;
  /** handoff: (floats) the courier seaplane's moment, aboard her and her launch (floatCrew.ts). */
  float?: FloatNow;
  /** The set of foot passengers she carries, or, at a slip, that goes ashore; none: nobody is aboard overnight. */
  set: 0 | 1 | undefined;
}

export interface Reach {
  /** The hand, in their own frame at stature 1: to their right, up from their feet, ahead (negative); how much of it. */
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface CrewPose {
  shown: boolean;
  x: number;
  y: number;
  z: number;
  /** Which way they face: rad clockwise from her bow. */
  yaw: number;
  act: CrewAct;
  /** How much of a point (0 to 1). */
  phase: number;
  /** On their way from one place to another. */
  walking: boolean;
  /** Past her deck's end on the way up a slip (m): the height is the slip's there. */
  past: number;
  right: Reach;
  left: Reach;
  /** The trunk forward (rad). */
  lean: number;
  /** The eyes: rad to the left, up; how much of it. */
  gazeYaw: number;
  gazeNod: number;
  gaze: number;
}

export const crewPose = (): CrewPose => ({
  shown: true, x: 0, y: 0, z: 0, yaw: 0, act: 'idle', phase: 0, walking: false, past: 0, right: { x: 0, y: 0, z: 0, w: 0 }, left: { x: 0, y: 0, z: 0, w: 0 }, lean: 0, gazeYaw: 0, gazeNod: 0, gaze: 0,
});

const { sin, cos, abs, min, max, hypot, atan2, PI } = Math;
const unit = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const soft = (x: number) => {
  const u = unit(x);
  return u * u * (3 - 2 * u);
};
const wrap = (a: number) => atan2(sin(a), cos(a));
const hash = (key: number, k: number) => {
  let h = (key ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const keyOf = (id: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return h;
};

// ------------------------------------------------------------------ getting about

/** A place somebody keeps until `until` (s, or metres of the ship's run), then walks on from to the next. */
interface Stand {
  until: number;
  x: number;
  z: number;
  yaw: number;
}

/**
 * Where somebody is at `u` on their beat, walking straight from each stand to the next at `pace` (m for each s or metre
 * of `u`). They turn on the spot over the first and the last of the way.
 */
function beat(stands: readonly Stand[], u: number, pace: number, o: CrewPose): number {
  let i = 0;
  while (i < stands.length - 1 && u >= stands[i + 1]!.until) i++;
  // The stand whose time it is: before its end, or on the way from it to the next.
  while (i > 0 && u < stands[i]!.until && u < stands[i - 1]!.until) i--;
  let k = 0;
  while (k < stands.length - 1 && u >= stands[k]!.until + legOf(stands, k) / pace) k++;
  const a = stands[k]!;
  const b = stands[k + 1];
  o.walking = false;
  if (!b || u <= a.until) {
    o.x = a.x;
    o.z = a.z;
    o.yaw = a.yaw;
    return k;
  }
  const len = legOf(stands, k);
  const gone = (u - a.until) * pace;
  const f = len > 0 ? gone / len : 1;
  o.x = a.x + (b.x - a.x) * f;
  o.z = a.z + (b.z - a.z) * f;
  const way = atan2(b.x - a.x, -(b.z - a.z));
  const turn = 0.45;
  o.yaw = gone < turn ? a.yaw + wrap(way - a.yaw) * soft(gone / turn) : len - gone < turn ? way + wrap(b.yaw - way) * soft(1 - (len - gone) / turn) : way;
  o.walking = true;
  return k;
}
const legOf = (s: readonly Stand[], k: number) => (s[k + 1] ? hypot(s[k + 1]!.x - s[k]!.x, s[k + 1]!.z - s[k]!.z) : Infinity);

/** Put a hand to a thing at (x, y, z) of the vessel's frame, by where they stand; none of it for a thing behind them. */
function handTo(o: CrewPose, side: 'right' | 'left', scale: number, x: number, y: number, z: number, w = 1): void {
  const [dx, dz] = [x - o.x, z - o.z];
  const c = cos(o.yaw), s = sin(o.yaw);
  const h = o[side];
  h.x = (dx * c + dz * s) / scale;
  h.z = (-dx * s + dz * c) / scale;
  h.y = (y - o.y) / scale;
  h.w = w * soft((-h.z - 0.02) / 0.12);
}
/** Put a hand somewhere of their own frame. */
function hand(o: CrewPose, side: 'right' | 'left', x: number, y: number, z: number, w = 1): void {
  Object.assign(o[side], { x, y, z, w });
}
function look(o: CrewPose, yaw: number, nod: number, w = 1): void {
  o.gazeYaw = max(-1.3, min(1.3, yaw));
  o.gazeNod = nod;
  o.gaze = w;
}
/** One thing done now and then: how much of it at `t` (0 to 1), for `lasts` s in every `every`. */
const spell = (key: number, t: number, every: number, lasts: number) => {
  const x = t / every + hash(key, 40) * 9;
  const s = (x - Math.floor(x)) * every;
  return soft(s / 0.7) * soft((lasts - s) / 0.7);
};
/** Wiping the hands on a rag: both before the belt, one over the other. */
function wipe(o: CrewPose, t: number, w: number): void {
  const a = t * 5.2;
  hand(o, 'right', 0.03 + 0.035 * sin(a), 1.08 + 0.02 * cos(a), -0.3, w);
  hand(o, 'left', -0.03 - 0.035 * sin(a), 1.05 - 0.02 * cos(a), -0.29, w);
  o.lean = 0.05 * w;
}
/** Hauling hand over hand on a rope that comes from ahead and below. */
function haul(o: CrewPose, t: number, w: number): void {
  const a = t * 2.6;
  hand(o, 'right', 0.06, 1.05 + 0.12 * sin(a), -0.34 - 0.13 * cos(a), w);
  hand(o, 'left', -0.06, 1.05 - 0.12 * sin(a), -0.34 + 0.13 * cos(a), w);
  o.lean = (0.13 - 0.07 * cos(a)) * w;
}

// ------------------------------------------------------------------ who they are

type Draft = Omit<CrewMember, 'id' | 'key' | 'at'>;
const NAVY = 0x26304a;
const REEFER = 0x23304a;
const BOILER = 0x34486a;
const GARRISON_COAT = 0x6f6b47;
// handoff: (floats) these three are exported for floatCrew.ts.
export const crewman = (d: Partial<Draft>): Draft => ({
  on: 'body', look: CREW_LOOK.jersey, colour: NAVY, tone: [5, 1, 1], hat: 2, scale: 1.0, child: false, kind: 'stand', act: 'idle', things: [], late: true, points: false, room: 0.25, role: 'crew', ...d,
});
const DRESSES = [0x8fb1cf, 0xd8775f, 0xe7dcc2, 0xc9a23a, 0x9cbf9a, 0xd99aa5, 0xa697c2, 0xb0302a];
const SHIRTS = [0xeeeeea, 0xbcd2e4, 0x2f4a36, 0x5a2428, 0xe6dcc4, 0xd8e4ec, 0xf0d890];
const JACKETS = [0x7a7a74, 0x4f5a44, 0xa88f64, 0xc8b896, 0x3a3c40];
/** A passenger in 1967's summer clothes, by their number. */
function passenger(id: string, act: CrewAct, d: Partial<Draft> = {}): Draft {
  const k = keyOf(id);
  const r = hash(k, 1);
  const lk = d.look ?? (r < 0.42 ? CREW_LOOK.dress : r < 0.75 ? CREW_LOOK.jersey : CREW_LOOK.jacket);
  const list = lk === CREW_LOOK.dress ? DRESSES : lk === CREW_LOOK.jersey ? SHIRTS : lk === CREW_LOOK.garrison ? [GARRISON_COAT] : JACKETS;
  return {
    on: 'body', look: lk, colour: list[Math.floor(hash(k, 2) * list.length)]!, tone: [Math.floor(hash(k, 3) * 8), Math.floor(hash(k, 4) * 6), Math.floor(hash(k, 5) * 6)],
    hat: (1 + Math.floor(hash(k, 6) * (lk === CREW_LOOK.jersey ? 2 : 3))) as 1 | 2 | 3, scale: 0.94 + 0.13 * hash(k, 7) - (lk === CREW_LOOK.dress ? 0.03 : 0), child: false,
    kind: act === 'sit' ? 'sit' : act === 'lean' ? 'lean' : act === 'chat' ? 'chat' : 'stand', act, things: [], late: hash(k, 8) < 0.45, points: false, room: act === 'sit' ? 0 : 0.3, role: 'passenger', ...d,
  };
}
export const member = (id: string, d: Draft, at: (v: VesselNow, o: CrewPose, me: CrewMember) => void): CrewMember => {
  const me: CrewMember = { id, key: keyOf(id), ...d, at: (v, o) => at(v, o, me) };
  return me;
};
/** Somebody who keeps one place. */
export const fixed = (id: string, d: Draft, x: number, y: number, z: number, yaw: number, also?: (v: VesselNow, o: CrewPose, me: CrewMember) => void) =>
  member(id, d, (v, o, me) => {
    Object.assign(o, { x, y, z, yaw });
    also?.(v, o, me);
  });

// ------------------------------------------------------------------ PS Duke of Devonshire

/** Her main deck's height where somebody stands (the planks' camber), her bridge's and her saloon roof's. */
export const dukeDeck = (x: number) => 1.622 - 0.0047 * min(3.6, abs(x)) ** 2;
export const DUKE_BRIDGE = 4.27;
export const DUKE_ROOF = 3.925;
const DUKE_WAY = () => steamerWay()[steamerWay().length - 1]!.s;
/** The whole of a round (m): out astern, about the harbour, and in again. */
export const dukeRound = () => 2 * DUKE_WAY() + steamerRound()[steamerRound().length - 1]!.s;
/** How far through her round she is (m run). */
export function dukeLog(run: Pick<SteamerRun, 'phase' | 's' | 'v'>, alpha = 1): number {
  const s = max(0, run.s - (1 - alpha) * (run.v / 60));
  const [way, all] = [DUKE_WAY(), dukeRound()];
  return run.phase === 'astern' ? s : run.phase === 'checked' ? way : run.phase === 'round' ? way + s : run.phase === 'in' ? all - way + s : 0;
}
/** Walked for each metre she runs: 1.3 m/s at her cruise, 0.75 going astern. */
const DECK_PACE = 0.43;
/** She takes in her line over this much of the way out, and has it ready over this much of the way in (m). */
export const LINE_OUT_M = 40;
export const LINE_IN_M = 55;

/** Up and down a beat for as much of a round as there is between `from` and `to` (m), `rest` m of it at each end, and back at the first by then. */
function upAndDown(from: number, to: number, rest: number, a: Omit<Stand, 'until'>, via: readonly Omit<Stand, 'until'>[]): Stand[] {
  const way = [a, ...via];
  let one = 0;
  for (let i = 1; i < way.length; i++) one += hypot(way[i]!.x - way[i - 1]!.x, way[i]!.z - way[i - 1]!.z);
  const lap = 2 * (one / DECK_PACE + rest * (way.length - 1)) + rest;
  const out: Stand[] = [{ until: from, ...a }];
  let u = from;
  while (u + lap < to) {
    for (const q of [...way.slice(1), ...way.slice(0, -1).reverse()]) {
      const p = out[out.length - 1]!;
      u += hypot(q.x - p.x, q.z - p.z) / DECK_PACE + rest;
      out.push({ until: u, ...q });
    }
  }
  out[out.length - 1]!.until = Infinity;
  return out;
}

function dukeCrew(): CrewMember[] {
  const [way, all] = [DUKE_WAY(), dukeRound()];
  const D = dukeDeck;
  const AFT = PI;
  const [PORT, STBD] = [-PI / 2, PI / 2];
  const walker = (stands: readonly Stand[], v: VesselNow, o: CrewPose) => {
    const k = beat(stands, v.calm || !v.total ? 0 : v.log, DECK_PACE, o);
    o.y = D(o.x);
    return k;
  };
  // The master goes out to the bridge's wing to see her astern and to bring her in, and is at the telegraph for the rest.
  const [TELE, WING] = [{ x: 1.62, z: 0.52, yaw: 0 }, { x: 5.7, z: 0.3, yaw: AFT - 0.5 }];
  const master: Stand[] = [{ until: 4, ...TELE }, { until: way - 14, ...WING }, { until: all - 70, ...TELE }, { until: all - 12, ...WING, yaw: 0.35 }, { until: Infinity, ...TELE }];
  const hand2: Stand[] = upAndDown(LINE_OUT_M + 45, all - LINE_IN_M - 6, 26, { x: -1.55, z: -19.8, yaw: -0.8 }, [{ x: -1.95, z: -17, yaw: PORT }, { x: -1.95, z: -5.4, yaw: AFT }]);
  // The purser: at the gangway until she is off, then aft among the passengers and back.
  const purser: Stand[] = upAndDown(60, all - 40, 60, { x: 3.0, z: 4.45, yaw: STBD }, [{ x: 3.0, z: 14.35, yaw: AFT }, { x: 1.35, z: 14.95, yaw: AFT }, { x: 1.2, z: 18.2, yaw: STBD }]);
  const stoker: Stand[] = upAndDown(120, all - 60, 110, { x: -1.5, z: 1.42, yaw: 0 }, [{ x: -3.05, z: 3.95, yaw: PORT }]);

  const sit = (id: string, x: number, z: number, d: Partial<Draft> = {}) => fixed(id, passenger(id, 'sit', d), x, D(x), z, x > 0 ? PORT : STBD);
  const rail = (id: string, x: number, y: number, z: number, yaw: number, d: Partial<Draft> = {}, also?: (v: VesselNow, o: CrewPose, me: CrewMember) => void) => fixed(id, passenger(id, 'lean', d), x, y, z, yaw, also);
  return [
    member('duke:master', crewman({ look: CREW_LOOK.uniform, colour: REEFER, hat: 3, scale: 1.02, tone: [5, 1, 4] }), (v, o, me) => {
      const k = beat(master, v.calm || !v.total ? 0 : v.log, DECK_PACE, o);
      o.y = DUKE_BRIDGE;
      if (o.walking) return;
      if (k !== 1 && k !== 3) {
        // The left hand to the telegraph's lever; it goes over as she is rung off and on.
        const rung = !v.calm && v.total > 0 ? soft((v.log - way + 13) / 3) * soft((way + 12 - v.log) / 3) : 0;
        handTo(o, 'left', me.scale, 1.5, DUKE_BRIDGE + 1.24, 0.1 + 0.12 * sin(rung * PI), v.total ? 1 : 0.6);
      }
      // He looks the way she goes: over the wing astern, ahead down the river.
      if (v.total && !v.calm) look(o, 0.35 * sin(v.t * 0.33) * (k === 1 ? 1 : 0.8), -0.06, 0.85);
    }),
    fixed('duke:helm', crewman({ hat: 2, scale: 0.99, tone: [1, 3, 0], room: 0 }), 0, DUKE_BRIDGE, 0.5, 0, (v, o, me) => {
      const a = v.total && !v.calm ? 0.55 * sin(v.log * 0.045) + 0.22 * sin(v.log * 0.19) : 0;
      for (const [side, at] of [['right', 0.35], ['left', PI - 0.35]] as const) handTo(o, side, me.scale, 0.48 * cos(at + a), DUKE_BRIDGE + 1.1 + 0.48 * sin(at + a), 0.05);
      if (v.total && !v.calm) look(o, v.astern ? 1.25 * soft(sin(v.t * 0.4) * 3) : 0.25 * sin(v.t * 0.27), v.astern ? 0 : -0.1 - 0.2 * soft(sin(v.t * 0.6) * 4 - 3), 0.9);
    }),
    // The mate, forward to starboard: he watches the line and the buoy, and stands by the windlass between.
    fixed('duke:mate', crewman({ look: CREW_LOOK.jacket, colour: REEFER, hat: 2, scale: 1.03, tone: [0, 0, 1] }), 1.55, D(1.55), -19.7, 0.55, (v, o) => {
      const work = v.total ? max(1 - soft((v.log - LINE_OUT_M) / 6), soft((v.log - all + LINE_IN_M) / 6)) : 0;
      if (work > 0) look(o, 0.35, -0.42, work * (v.calm ? 0 : 1));
    }),
    member('duke:hand', crewman({ colour: 0x1f2a3a, hat: 1, scale: 0.97, tone: [1, 3, 2], things: ['heavingline'], kind: 'hold', act: 'hold' }), (v, o) => {
      walker(hand2, v, o);
      if (v.calm || o.walking) return;
      if (v.total && v.log < LINE_OUT_M + 45) {
        // The buoy rope comes home hand over hand; then it is coiled down.
        const hauls = 1 - soft((v.log - LINE_OUT_M) / 4);
        haul(o, v.t, hauls);
        look(o, 0.1, -0.5, 1);
        if (hauls < 1) coilDown(o, v.t, 1 - hauls);
      } else if (v.total && v.log > all - LINE_IN_M) {
        // The heaving line ready: swung, thrown at the last, and the turns taken.
        const thrown = soft((v.log - all + 10) / 2);
        const a = v.t * 4.2;
        if (thrown < 1) hand(o, 'right', -0.12 - 0.05 * sin(a), 0.98 + 0.12 * sin(a), -0.1 + 0.26 * cos(a), 1 - thrown);
        else haul(o, v.t, 1);
        look(o, 0.1, -0.35, 1);
      } else if (o.z < -19) coilDown(o, v.t, 1);
    }),
    fixed('duke:engineer', crewman({ colour: BOILER, hat: 2, tone: [1, 0, 4], scale: 0.98 }), 1.5, D(1.5), 2.75, PORT, (v, o, me) => {
      const w = v.calm ? 0 : spell(me.key, v.t, 21, 12);
      if (w > 0) wipe(o, v.t, w);
      else if (!v.calm) look(o, 0, -0.5, spell(me.key + 1, v.t, 13, 5));
    }),
    member('duke:stoker', crewman({ colour: 0x2f3b4e, hat: 1, tone: [5, 2, 3], scale: 1.01 }), (v, o, me) => {
      walker(stoker, v, o);
      const w = v.calm || o.walking ? 0 : spell(me.key, v.t, 17, 6);
      // The back of the wrist across the brow.
      if (w > 0 && abs(o.x) > 2.5) hand(o, 'right', -0.12, 1.64, -0.14, w);
      else if (w > 0) wipe(o, v.t, w);
    }),
    member('duke:purser', crewman({ look: CREW_LOOK.jacket, colour: 0x2b3447, hat: 2, scale: 0.98, things: ['tickets', 'satchel'], kind: 'hold', act: 'hold', tone: [0, 5, 1] }), (v, o, me) => {
      walker(purser, v, o);
      ticket(o, v, me.key);
    }),
    // He counts the passengers. The number is never the same twice.
    fixed('duke:officer', crewman({ look: CREW_LOOK.uniform, colour: GARRISON_COAT, hat: 2, scale: 1.04, things: ['clipboard', 'greatcoat'], kind: 'hold', act: 'hold', tone: [7, 0, 3], late: true, room: 0.3 }), -0.75, D(0.75), 15.1, AFT, (v, o, me) => {
      if (v.calm) return;
      const s = (v.t / 14 + hash(me.key, 1)) % 1;
      // Along one side, along the other, and then the sheet.
      if (s < 0.72) {
        const step = Math.floor(s * 25);
        look(o, (s < 0.36 ? -1 : 1) * (0.2 + 0.09 * (step % 9)), -0.18 + 0.1 * soft((s * 25 - step) * 3), 1);
      } else look(o, 0, -0.55, 1);
    }),
    sit('duke:p1', 2.72, -12.1, { look: CREW_LOOK.jacket, late: true }),
    sit('duke:p2', 2.72, -11.35, { look: CREW_LOOK.dress, late: true }),
    sit('duke:p3', -2.72, -11.7, { look: CREW_LOOK.jersey }),
    // One hand to her hat while there is way on the ship.
    rail('duke:hat', 2.92, D(2.92), -8.7, STBD, { look: CREW_LOOK.dress, hat: 3, colour: 0xe7dcc2, late: false }, (v, o) => {
      if (v.total) hand(o, 'right', -0.12, 1.69, 0.01, v.calm ? 1 : 0.6 + 0.4 * soft(sin(v.t * 0.35) * 2 + 1.2));
    }),
    fixed('duke:boy', passenger('duke:boy', 'idle', { look: CREW_LOOK.jersey, child: true, scale: 0.8, hat: 3, points: true, late: false }), 2.95, D(2.95), -7.75, STBD),
    sit('duke:p4', 2.6, 15.9, { look: CREW_LOOK.dress }),
    sit('duke:p5', 2.6, 16.65, { look: CREW_LOOK.dress, late: true }),
    sit('duke:p6', 2.6, 19.1, { look: CREW_LOOK.jacket }),
    sit('duke:p7', -2.6, 16.2, { look: CREW_LOOK.jacket, late: true }),
    sit('duke:p8', -2.6, 17.0, { look: CREW_LOOK.dress }),
    sit('duke:p9', -2.6, 18.9, { look: CREW_LOOK.jersey }),
    ...pair('duke:off', [-0.75, 20.75], [0.1, 21.15], D(0.4), { look: CREW_LOOK.garrison, colour: GARRISON_COAT, late: true, tone: [6, 0, 1] }),
    rail('duke:roof1', 2.22, DUKE_ROOF, 5.05, STBD, { look: CREW_LOOK.jersey, late: false }),
    rail('duke:roof2', 2.22, DUKE_ROOF, 5.85, STBD, { look: CREW_LOOK.dress, late: false }),
    fixed('duke:roof3', passenger('duke:roof3', 'idle', { look: CREW_LOOK.jacket, points: true, late: true }), 2.0, DUKE_ROOF, 12.9, STBD, (v, o, me) => {
      // "That's her." At the river's end of the round, now and then, he points out the cruiser in the Range.
      if (v.cruiser === undefined || v.calm) return;
      const w = spell(me.key, v.t, 23, 9);
      o.yaw += wrap(v.cruiser - o.yaw) * soft(w * 2);
      if (w > 0.5) {
        o.act = 'point';
        o.phase = (w - 0.5) * 2;
      }
    }),
  ];
}

/** Coiling a rope down: the right hand goes round, the left pays it in. */
function coilDown(o: CrewPose, t: number, w: number): void {
  const a = t * 2.1;
  hand(o, 'right', -0.02 + 0.09 * cos(a), 0.98 + 0.05 * sin(a), -0.36 + 0.09 * sin(a), w);
  hand(o, 'left', 0.02, 1.02 + 0.08 * sin(a + 1), -0.3, w);
  o.lean = 0.16 * w;
  if (w > 0.5) look(o, 0, -0.55, w);
}
/** The left hand to the tickets, a turn of the machine, one held out. */
function ticket(o: CrewPose, v: VesselNow, key: number): void {
  if (v.calm || o.walking) return;
  const w = spell(key, v.t, 9, 6);
  if (w <= 0) return;
  const a = v.t * 6;
  hand(o, 'left', 0.03 + 0.03 * cos(a), 1.06 + 0.03 * sin(a), -0.33, w);
  look(o, 0, -0.45, w);
}
/** Two who stand and talk. */
function pair(id: string, a: readonly [number, number], b: readonly [number, number], y: number, d: Partial<Draft>): CrewMember[] {
  const to = atan2(b[0] - a[0], -(b[1] - a[1]));
  const one = (n: 0 | 1, p: readonly [number, number], yaw: number, face: number) =>
    fixed(`${id}${n + 1}`, { ...passenger(`${id}${n + 1}`, 'chat', d), hat: n ? 2 : 1, talk: { place: n, toward: wrap(yaw - face) } }, p[0], y, p[1], yaw);
  // Each a little turned out from the other, to the water.
  return [one(0, a, to + 0.5, to), one(1, b, to + PI - 0.5, to + PI)];
}

// ------------------------------------------------------------------ the car ferries

/** The ramp takes this long to come down and is lifted over the last of the stop (src/sim/env/traffic.ts). */
const RAMP_S = 8;
const LIFT_S = 6;
/** The Higher Ferry's lattice gate at the slip runs back while her prow comes down, and across again while it lifts (s since she berthed; s left). */
const GATE_BACK = [2.2, 7.6] as const;
const GATE_ACROSS = [5.6, 1.2] as const;

/**
 * (edge) How far back the gate at the Higher Ferry's landing end is: 0 across her prow, 1 folded clear of it, by how long
 * she has lain there and how long she has left. It is clear before anything goes ashore and shut before she leaves; the
 * other end's never opens. `calm`: under reduced motion it is one or the other.
 */
export function gateOpen(v: Pick<VesselNow, 'berthed' | 'since' | 'left' | 'calm'>): number {
  if (!v.berthed) return 0;
  const back = soft((v.since - GATE_BACK[0]) / (GATE_BACK[1] - GATE_BACK[0]));
  const across = soft((v.left - GATE_ACROSS[1]) / (GATE_ACROSS[0] - GATE_ACROSS[1]));
  const k = back < across ? back : across;
  return v.calm ? (k > 0.99 ? 1 : 0) : k;
}
/** Foot passengers' pace, how far past her deck they are followed, and when the others come down (s). */
const FOOT = 1.35;
const FOOT_AWAY = 30;

/**
 * A foot passenger of one of a car ferry's two sets (as her cars': src/render/deckLoad.ts). `half` is her deck's half
 * length; `flips`: she leaves a slip with her other end first (the Lower Ferry's float), so whoever comes aboard goes to
 * the place that will be theirs once she has. `before`: how many go aboard before them at each of her ends.
 */
function foot(id: string, set: 0 | 1, x: number, y: number, z: number, half: number, before: (e: 1 | -1) => number, comes: number, flips: boolean): CrewMember {
  return member(id, passenger(id, 'idle', { role: 'foot', late: true, room: 0.2 }), (v, o) => {
    const out = x > 0 ? PI / 2 : -PI / 2;
    Object.assign(o, { x, y, z, yaw: out });
    if (v.set === undefined) {
      o.shown = false;
      return;
    }
    if (!v.berthed) {
      o.shown = v.set === set;
      return;
    }
    const e = v.end;
    // Towards the slip along the deck, from her middle.
    const along = (w: number, off: number) => {
      o.z = e * w;
      o.past = max(0, w - half);
      // In off the kerb before the deck's end, clear of the prow's gear, and to the middle of the slip after it.
      const s = Math.sign(o.x);
      o.x = s * (abs(o.x) - max(0, abs(o.x) - 3.95) * soft((w - half + 2.2) / 1.6) - off * soft(o.past / 5));
    };
    if (v.set === set) {
      // Off: whoever is nearest the slip goes first.
      const near = z * e;
      const t = v.since - RAMP_S - 1 - max(0, (half - near) * 0.12);
      if (t <= 0) return;
      const w = near + t * FOOT;
      along(w, 0);
      o.yaw = out + wrap((e < 0 ? 0 : PI) - out) * soft(t / 0.6);
      o.walking = true;
      o.shown = o.past < FOOT_AWAY;
      return;
    }
    if (flips) {
      o.x = -x;
      o.z = -z;
      o.yaw = -out;
    }
    const to = o.z * e;
    const own = o.yaw;
    const w = half + FOOT_AWAY - (v.since - comes - before(e) * 1.6) * FOOT;
    o.shown = w < half + FOOT_AWAY || v.left < LIFT_S;
    if (w <= to || v.left < LIFT_S) return;
    along(w, 1.1);
    o.yaw = own + wrap((e < 0 ? PI : 0) - own) * soft((w - to) / 0.6);
    o.walking = true;
  });
}

/** How many of a set go aboard before its `i`th, at each end: whoever has furthest to go is first. */
function boardsAfter(sets: readonly (readonly [0 | 1, number, number])[], i: number, flips: boolean): (e: 1 | -1) => number {
  const f = flips ? -1 : 1;
  const [set, , z] = sets[i]!;
  return (e) => sets.filter((q) => q[0] === set && q[2] * e * f < z * e * f).length;
}

/** Waving the cars down: the right arm comes up and over, again and again. */
function beckon(o: CrewPose, t: number, w: number): void {
  const a = t * 3.6;
  hand(o, 'right', 0.06, 1.42 + 0.16 * sin(a), -0.3 - 0.14 * cos(a), w);
}

/** No. 7's deck (m over the water: src/gull/view/m5props.ts, lifted by her freeboard) and her control room's sole. */
export const BRIDGE_DECK = 1.02;
export const BRIDGE_CAB = 3.78;
const BRIDGE_HALF = 20.5;

function higherCrew(): CrewMember[] {
  const Y = BRIDGE_DECK;
  const prow = (e: 1 | -1) =>
    fixed(`higher:prow${e < 0 ? 'A' : 'B'}`, crewman(e < 0 ? { colour: 0x2f4a36, hat: 2, tone: [4, 3, 0] } : { colour: NAVY, hat: 1, tone: [0, 0, 4], scale: 0.97 }), 4.95, Y, e * 19.4, e < 0 ? 0 : PI, (v, o) => {
      // The one at the slip lowers his prow, sees the cars off and on, and lifts it; the other has a smoke's worth of peace.
      if (v.calm || v.set === undefined || !v.berthed || v.end !== e) return;
      const moves = max(1 - soft((v.since - RAMP_S) / 0.8), soft((LIFT_S - v.left) / 0.8));
      if (moves > 0) {
        // (edge) The gate, hand over hand: he turns to it as it runs back, and as it comes across.
        const gate = moves * max(soft((v.since - 1.4) / 0.8) * (v.since < RAMP_S + 1 ? 1 : 0), soft((LIFT_S - v.left) / 0.4) * soft((v.left - 0.4) / 0.8));
        o.yaw += (e < 0 ? -0.88 : 0.88) * gate;
        haul(o, v.t, moves);
        look(o, (e < 0 ? 0.6 : -0.6) * (1 - gate), -0.35, moves);
        return;
      }
      // Off, then on: he stands half turned to the lanes.
      const lanes = e < 0 ? -1.0 : 1.0;
      o.yaw += lanes * soft((v.since - RAMP_S - 0.8) / 0.8) * soft((v.left - LIFT_S - 0.8) / 0.8);
      const wave = spell(e + 2, v.t, 7, 4.2) * soft((v.left - LIFT_S - 1) / 1) * soft((v.since - RAMP_S - 1) / 1);
      beckon(o, v.t, wave);
      look(o, 0.25 * sin(v.t * 0.7), -0.05, 0.8);
    });
  const B = { x: -3.95, z: 0.4, yaw: PI / 2 };
  const [far, a1, a2] = [20.3, -0.8, 1.6];
  const rows = [-17.5, -12.5, -7.5, 7.5, 12.5, 17.5];
  const round: Stand[] = [{ until: 14, ...B }, { until: 0, x: -3.6, z: 2.2, yaw: PI }, { until: 0, x: -3.6, z: far, yaw: PI }, { until: 0, x: a1, z: far, yaw: 0 }];
  rows.slice().reverse().forEach((z, i) => round.push({ until: 0, x: a1, z: z + 0.4, yaw: i % 2 ? PI / 2 : -PI / 2 }));
  round.push({ until: 0, x: a1, z: -far, yaw: 0 }, { until: 0, x: a2, z: -far, yaw: 0 });
  rows.forEach((z, i) => round.push({ until: 0, x: a2, z: z + 0.4, yaw: i % 2 ? PI / 2 : -PI / 2 }));
  round.push({ until: 0, x: a2, z: far, yaw: PI }, { until: 0, x: -3.6, z: far, yaw: PI }, { until: 0, x: -3.6, z: 2.2, yaw: 0 }, { until: Infinity, ...B });
  const pauses = round.map((s) => (abs(s.x - a1) < 0.01 || abs(s.x - a2) < 0.01) && abs(s.z) < 18.5);
  let u = 14;
  const PACE = 1.05;
  for (let i = 1; i < round.length - 1; i++) {
    u += legOf(round, i - 1) / PACE + (pauses[i] ? 6.5 : 0);
    round[i]!.until = u;
  }
  // By the starboard kerb: the engine house is in the way of the other.
  const sets: [0 | 1, number, number][] = [[0, 4.2, -10.9], [0, 4.2, -9.3], [0, 4.2, -8.5], [0, 4.2, 5.2], [0, 4.2, 7.4], [1, 4.2, -8.1], [1, 4.2, 6.1], [1, 4.2, 6.9], [1, 4.2, 9.6]];
  return [
    prow(-1),
    prow(1),
    fixed('higher:controls', crewman({ look: CREW_LOOK.jacket, colour: 0x3a3c40, hat: 2, tone: [0, 3, 4], room: 0 }), -4.86, BRIDGE_CAB, -4.8, PI / 2, (v, o, me) => {
      // A hand to each of his two controllers, his eyes on the end that goes first.
      const s = v.berthed || v.calm ? 0 : 0.05 * sin(v.t * 0.5);
      handTo(o, 'left', me.scale, -4.44, BRIDGE_CAB + 1.27, -5.17, 1);
      handTo(o, 'right', me.scale, -4.44, BRIDGE_CAB + 1.27 + s, -4.27, 1);
      if (!v.calm) look(o, (v.end < 0 ? 1 : -1) * (v.berthed ? 0.9 : 1.15) + 0.2 * sin(v.t * 0.31), -0.12, 0.9);
    }),
    member('higher:collector', crewman({ look: CREW_LOOK.jacket, colour: 0x2b3447, hat: 2, scale: 0.97, things: ['satchel'], tone: [0, 1, 1] }), (v, o, me) => {
      beat(round, v.calm || v.berthed ? Infinity : v.since, PACE, o);
      o.y = Y;
      if (!v.calm && !o.walking && abs(o.x) < 2) ticketMachine(o, v.t, 1);
      else if (!v.calm && !o.walking) ticketMachine(o, v.t, spell(me.key, v.t, 19, 5));
    }),
    ...sets.map(([set, x, z], i) => foot(`higher:foot${i + 1}`, set, x, Y, z, BRIDGE_HALF, boardsAfter(sets, i, false), 40, false)),
  ];
}
/** The ticket machine at his chest: one hand under it, the other turns its handle. */
function ticketMachine(o: CrewPose, t: number, w: number): void {
  if (w <= 0) return;
  const a = t * 6.5;
  hand(o, 'left', 0.02, 1.02, -0.27, w);
  hand(o, 'right', -0.02, 1.12 + 0.05 * sin(a), -0.27 + 0.05 * cos(a), w);
  look(o, 0, -0.5, w);
}

/** The float's car deck and her walkways, and the tug's wheelhouse sole (m over the water). */
export const FLOAT_DECK = 0.85;
export const FLOAT_WALK = 0.9;
export const TUG_SOLE = 0.63;
const FLOAT_HALF = 11.25;
/** The hand winch on the walkway by each ramp (src/render/afloat/lowerFerry1967.ts): off her middle line, and along her. */
const WINCH = { x: 4.36, z: 9.8 } as const;

function lowerCrew(unit: 0 | 1): CrewMember[] {
  const id = (s: string) => `lower${unit}:${s}`;
  const W = 9.24;
  const sets: [0 | 1, number, number][] = [[0, 3.2, -3.2], [0, -3.2, 2.2], [0, 3.2, 5.6], [1, -3.2, -4.6], [1, 3.2, 1.2], [1, -3.2, 5.0]];
  return [
    member(id('hand'), crewman(unit ? { colour: 0x5a2428, hat: 1, tone: [1, 3, 5] } : { colour: NAVY, hat: 2, tone: [1, 0, 0] }), (v, o, me) => {
      // On the walkway by the tug. Leaving: he winds up the ramp, sees to the tug's rope while she turns herself end for
      // end about it, and walks on to the other ramp, which will be the one at the slip.
      const x = v.tugSide * WINCH.x;
      const outboard = (v.tugSide * PI) / 2;
      const stands: Stand[] = [{ until: 7, x, z: W, yaw: PI }, { until: 58, x, z: 0.55, yaw: outboard }, { until: Infinity, x, z: -W, yaw: 0 }];
      const k = beat(stands, v.berthed || v.calm ? Infinity : v.since, 1.1, o);
      o.y = FLOAT_WALK;
      if (v.calm || o.walking || v.set === undefined) return;
      const winds = v.berthed ? max(1 - soft((v.since - RAMP_S) / 0.8), soft((LIFT_S - v.left) / 0.8)) : k === 0 ? 1 - soft((v.since - LIFT_S) / 0.8) : 0;
      if (winds > 0) {
        // Round and round, bent to it.
        const a = v.t * 4.4 * (v.berthed && v.since < RAMP_S + 1 ? -1 : 1);
        o.lean = 0.42 * winds;
        const e = o.z > 0 ? 1 : -1;
        for (const [side, dx] of [['right', 0.07], ['left', -0.07]] as const) handTo(o, side, me.scale, x + dx, FLOAT_WALK + 0.62 + 0.15 * sin(a), e * (WINCH.z - 0.14 - 0.12 * cos(a)), winds);
        look(o, 0, -0.35, winds);
      } else if (k === 1) {
        haul(o, v.t, soft(sin(v.t * 0.45) * 3 + 1.4));
        look(o, 0.2 * sin(v.t * 0.6), -0.4, 1);
      } else if (v.berthed) {
        o.yaw -= v.tugSide * 0.7 * soft((v.since - RAMP_S - 1) / 0.8) * soft((v.left - LIFT_S - 1) / 0.8);
        beckon(o, v.t, spell(me.key, v.t, 8, 4.5) * soft((v.since - RAMP_S - 1) / 1) * soft((v.left - LIFT_S - 1) / 1));
        look(o, v.tugSide * 0.3, 0, 0.8);
      }
    }),
    member(id('collector'), crewman({ look: CREW_LOOK.jacket, colour: unit ? 0x3a3c40 : 0x2b3447, hat: 2, scale: 0.99, things: ['satchel'], tone: [4, 5, 1], room: 0.15 }), (v, o, me) => {
      const N = -PI / 2;
      const walk: Stand[] = [{ until: 60, x: 0, z: 0, yaw: PI }, { until: 84, x: 0, z: -5.2, yaw: N }, { until: 116, x: 0, z: 5.2, yaw: -N }, { until: Infinity, x: 0, z: 0, yaw: 0 }];
      beat(walk, v.berthed ? Infinity : v.calm ? (v.since < 20 ? 0 : Infinity) : v.since, 1, o);
      // At the slip he turns to face those who come aboard; she leaves with that end behind her.
      if (v.berthed) o.yaw = PI * soft((v.since - 20) / 1.2);
      o.y = FLOAT_DECK;
      if (v.calm || o.walking) return;
      ticketMachine(o, v.t, abs(o.z) > 1 ? 1 : spell(me.key, v.t, 17, 5));
    }),
    // The tug's skipper, at her wheel.
    fixed(id('skipper'), crewman({ on: 'tug', look: CREW_LOOK.jacket, colour: unit ? 0x6b5a45 : 0x2b3447, hat: 2, tone: [0, 1, unit ? 4 : 1], room: 0 }), 0, TUG_SOLE, -0.3, 0, (v, o, me) => {
      const turning = !v.berthed && v.since > 18 && v.since < 58;
      const a = v.calm ? 0 : turning ? 2.2 * sin((v.since - 18) * 0.31) : v.berthed ? 0 : 0.3 * sin(v.t * 0.5);
      for (const [side, at] of [['right', 0.4], ['left', PI - 0.4]] as const) handTo(o, side, me.scale, 0.42 * cos(at + 0.5 * sin(a)), TUG_SOLE + 1.03 + 0.42 * sin(at + 0.5 * sin(a)), -0.8);
      if (!v.calm) look(o, turning ? 1.1 * sin(v.since * 0.31) : 0.45 * sin(v.t * 0.24), -0.08, 0.9);
    }),
    ...sets.map(([set, x, z], i) => foot(id(`foot${i + 1}`), set, x, FLOAT_DECK, z, FLOAT_HALF, boardsAfter(sets, i, true), 31, true)),
  ];
}

// ------------------------------------------------------------------ the passenger ferry and the river boats

/** At her wheel, her helmsman: his hands on it, his eyes ahead. */
function helmsman(id: string, d: Draft, x: number, y: number, z: number, wheel: { x: number; y: number; z: number; r: number }): CrewMember {
  return fixed(id, { ...d, room: 0 }, x, y, z, 0, (v, o, me) => {
    const a = v.berthed || v.calm ? 0 : 0.35 * sin(v.t * 0.43) + 0.15 * sin(v.t * 1.1);
    for (const [side, at] of [['right', 0.45], ['left', PI - 0.45]] as const) handTo(o, side, me.scale, wheel.x + wheel.r * cos(at + a), wheel.y + wheel.r * sin(at + a), wheel.z, v.berthed ? 0.999 : 1);
    if (!v.calm && !v.berthed) look(o, 0.4 * sin(v.t * 0.23), -0.05, 0.85);
  });
}
/** The boy with the bow rope: coils it down as she goes, hauls on it as she lies to her landing. */
function bowRope(id: string, x: number, y: number, z: number, yaw: number, d: Partial<Draft> = {}): CrewMember {
  return fixed(id, crewman({ colour: 0x1f2a3a, hat: 1, scale: 0.9, tone: [1, 3, 2], things: ['heavingline'], kind: 'hold', act: 'hold', room: 0.15, ...d }), x, y, z, yaw, (v, o, me) => {
    if (v.calm) return;
    if (v.berthed) haul(o, v.t, max(1 - soft((v.since - 14) / 1.5), 0));
    else coilDown(o, v.t, max(1 - soft((v.since - 25) / 1.5), spell(me.key, v.t, 31, 12)));
  });
}

/** The passenger ferry (src/render/afloat/gilbert1967.ts gilbertPlaces): her people sit and stand where the gull meets them. */
export const GILBERT = {
  seats: [[-0.784, 0.931, 6.756], [-0.784, 0.931, 7.852], [0.784, 0.931, 6.756], [0.784, 0.931, 7.852]],
  stands: [[-0.7, 1.107, -6.336], [0, 1.107, -5.836], [0.7, 1.107, -6.336]],
  wheel: [0, 2.253, -3.584],
} as const;
/** The Totnes boat (riverboats1967.ts rdsSeats). */
export const TOTNES = { seat: [0, 0.497, -1.67], every: 1.3, seats: 12, wheel: [0, 2.687, -8.213] } as const;
/** Six more on her benches beside those twelve: the bench, and how far off her middle line. */
const TOTNES_BESIDE = [[1, 0.62], [2, -0.66], [4, 0.6], [4, -0.64], [7, -0.6], [9, 0.66]] as const;
/** The Dittisham launch (src/render/traffic.ts launchPlaces). */
export const DITTISHAM = {
  seats: [[-0.579, 0.302, -0.667], [-0.579, 0.302, 0.24], [-0.579, 0.302, 1.147], [0.579, 0.302, -0.667], [0.579, 0.302, 0.24], [0.579, 0.302, 1.147]],
  wheel: [0.5, 0.36, 2.6],
} as const;

function gilbertCrew(): CrewMember[] {
  const G = GILBERT;
  const [boy, a, b] = G.stands;
  return [
    helmsman('gilbert:skipper', crewman({ look: CREW_LOOK.uniform, colour: REEFER, hat: 2, tone: [5, 1, 4] }), G.wheel[0], G.wheel[1], G.wheel[2], { x: 0, y: 3.7, z: -4.0, r: 0.42 }),
    bowRope('gilbert:boy', boy[0], boy[1], boy[2], -0.6),
    fixed('gilbert:p1', passenger('gilbert:p1', 'idle', { late: true, points: true, room: 0.12 }), a[0], a[1], a[2], 0.3),
    fixed('gilbert:p2', passenger('gilbert:p2', 'idle', { late: true, room: 0.12 }), b[0], b[1], b[2], 0.9),
    ...G.seats.map(([x, y, z], i) => fixed(`gilbert:s${i + 1}`, passenger(`gilbert:s${i + 1}`, 'sit', { late: true }), x, y, z, x > 0 ? -PI / 2 : PI / 2)),
  ];
}

function totnesCrew(): CrewMember[] {
  const { seat: [sx, sy, sz], every, wheel: W } = TOTNES;
  const sitter = (n: number, x: number, z: number) => fixed(`totnes:s${n}`, passenger(`totnes:s${n}`, 'sit', { late: true }), x, sy, z, 0);
  return [
    helmsman('totnes:skipper', crewman({ look: CREW_LOOK.uniform, colour: REEFER, hat: 3, scale: 0.94, tone: [5, 0, 4] }), W[0], W[1], W[2], { x: 0, y: 3.707, z: -8.833, r: 0.42 }),
    bowRope('totnes:boy', 0.72, 0.93, -12.75, 0.5, { colour: 0xeeeeea, tone: [1, 0, 5] }),
    ...Array.from({ length: TOTNES.seats }, (_, i) => sitter(i + 1, sx, sz + i * every)),
    ...TOTNES_BESIDE.map(([row, x], i) => sitter(TOTNES.seats + i + 1, x, sz + row * every)),
  ];
}

function dittishamCrew(): CrewMember[] {
  const W = DITTISHAM.wheel;
  return [
    fixed('dittisham:skipper', crewman({ colour: 0x26304a, hat: 2, tone: [2, 3, 4], room: 0 }), W[0], W[1], W[2], 0, (v, o, me) => {
      // One hand on the box, the other to the wheel on its face.
      handTo(o, 'right', me.scale, W[0] + 0.16, W[1] + 0.98, W[2] - 0.34);
      handTo(o, 'left', me.scale, W[0] - 0.16, W[1] + 0.98, W[2] - 0.34);
      if (!v.calm && !v.berthed) look(o, 0.5 * sin(v.t * 0.25), -0.05, 0.85);
    }),
    bowRope('dittisham:boy', 0, 0.5, -2.1, 0, { colour: 0x2f4a36, scale: 0.86, hat: 1 }),
    ...DITTISHAM.seats.map(([x, y, z], i) => fixed(`dittisham:s${i + 1}`, passenger(`dittisham:s${i + 1}`, 'sit', { late: true }), x, y, z, x > 0 ? -PI / 2 : PI / 2)),
  ];
}

// ------------------------------------------------------------------ the whole list

export interface CrewVessel {
  /** Her mover's id ('steamer:duke', 'river:Dartmouth Higher Ferry#0'), and in the timetable ('' for the steamer). */
  mover: string;
  id: string;
  /** Her length (m): how far off she is looked at from. */
  length: number;
  people: readonly CrewMember[];
}
let made: CrewVessel[] | undefined;
/** Everybody afloat, vessel by vessel: the same list in every file and on both presets. */
export function crews(): readonly CrewVessel[] {
  return (made ??= [
    { mover: 'steamer:duke', id: '', length: 52, people: dukeCrew() },
    ...([['Dartmouth Higher Ferry#0', 42, higherCrew()], ['Dartmouth Lower Ferry#0', 25, lowerCrew(0)], ['Dartmouth Lower Ferry#1', 25, lowerCrew(1)], ['Dartmouth Pedestrian Ferry#0', 18, gilbertCrew()], ['Totnes to Dartmouth Ferry#0', 31, totnesCrew()], ['Dittisham Ferry#0', 6, dittishamCrew()]] as const)
      .map(([id, length, people]) => ({ mover: `river:${id}`, id, length, people })),
  ]);
}

/** Beyond this from the eye nobody aboard is drawn (m). */
export const CREW_SEEN_M = 250;

const blank = (): VesselNow => ({ t: 0, calm: false, evening: false, log: 0, total: 0, astern: false, cruiser: undefined, berthed: true, since: 3600, left: Infinity, end: -1, tugSide: 1, set: 0 });

/** She can be pointed at from this far (m), once the ship is out of the harbour's bends: from the lower end of the round. */
const CRUISER_FROM_N = 640;

/** The steamer as her people have her, `alpha` of a step ago. */
export function steamerNow(run: SteamerRun, t: number, calm: boolean, alpha = 1, evening = false): VesselNow {
  const v = blank();
  v.evening = evening;
  v.t = t;
  v.calm = calm;
  if (run.underWay) {
    v.log = dukeLog(run, alpha);
    v.total = dukeRound();
    v.astern = run.astern;
    v.berthed = false;
    const p = run.ship.pose;
    if (p.n < CRUISER_FROM_N) v.cruiser = wrap(atan2(CRUISER.e - p.e, CRUISER.n - p.n) - p.heading);
  }
  return v;
}

/**
 * A timetabled vessel as her people have her. `since`: s since she came to her slip or left it (RiverMovers.phaseFor);
 * `heading`: the way her hull is drawn, which for a cable ferry is along her cables whichever way she goes.
 */
export function riverNow(s: VesselState, since: number, heading: number, t: number, calm: boolean): VesselNow {
  const v = blank();
  v.t = t;
  v.calm = calm;
  v.berthed = s.phase === 'berthed';
  v.since = since;
  v.end = cos(s.heading - heading) > 0 ? -1 : 1;
  v.set = s.deck ? s.deck.set : 0;
  if (v.berthed && s.deck) {
    v.left = s.deck.left ?? Infinity;
    if (s.deck.since === undefined || !Number.isFinite(s.deck.since)) v.set = undefined;
    else v.since = s.deck.since;
  }
  if (s.tug) v.tugSide = (s.tug.e - s.e) * cos(heading) - (s.tug.n - s.n) * sin(heading) >= 0 ? 1 : -1;
  return v;
}

/** A file that begins at this hour (UTC; six by the summer clock) or later has the steamer on her last rounds. */
export const EVENING_UTC_H = 17;

/** A gull this near is looked at, and pointed out (m); one nearer than `ROOM_M` is given room. */
export const LOOK_M = 15;
export const ROOM_M = 0.9;

/**
 * What somebody does at this moment, into `o`. `gull`: where the gull is, in the frame of what they stand on. The head
 * follows it, one of them points at it, and whoever it lands beside steps back or leans away.
 */
export function poseOf(m: CrewMember, v: VesselNow, gull: { x: number; y: number; z: number } | undefined, o: CrewPose): CrewPose {
  o.shown = true;
  o.act = m.act;
  o.phase = o.past = o.lean = o.gaze = o.gazeYaw = o.gazeNod = 0;
  o.walking = false;
  o.right.w = o.left.w = 0;
  if (v.evening && !m.late) {
    o.shown = false;
    return o;
  }
  m.at(v, o);
  if (!gull || !o.shown || v.calm) return o;
  const [dx, dz] = [gull.x - o.x, gull.z - o.z];
  const d = hypot(dx, dz);
  const up = gull.y - (o.y + 1.5 * m.scale);
  const far = hypot(d, up);
  if (far > LOOK_M || d < 1e-3) return o;
  const near = soft((LOOK_M - far) / 3);
  const to = atan2(dx, -dz);
  const off = wrap(to - o.yaw);
  if (m.points && far > 3) {
    o.yaw += off * near;
    if (near > 0.5) {
      o.act = 'point';
      o.phase = (near - 0.5) * 2;
      o.right.w = o.left.w = 0;
    }
  }
  // The head is turned to the left for a gull to the left, and no further than a neck goes.
  const w = near * soft((2.3 - abs(wrap(to - o.yaw))) / 0.5) * (o.walking ? 0.5 : 1);
  const yaw = max(-1.25, min(1.25, -wrap(to - o.yaw)));
  o.gazeYaw = (o.gazeYaw * o.gaze + (yaw - o.gazeYaw * o.gaze) * w) / max(o.gaze, w, 1e-6);
  o.gazeNod = (o.gazeNod * o.gaze + (max(-0.55, min(0.6, atan2(up, d))) - o.gazeNod * o.gaze) * w) / max(o.gaze, w, 1e-6);
  o.gaze = max(o.gaze, w);
  if (d < ROOM_M && gull.y < o.y + 2 && gull.y > o.y - 0.5) {
    const give = soft((ROOM_M - d) / 0.45);
    if (m.room > 0 && !o.walking) {
      o.x -= (dx / d) * m.room * give;
      o.z -= (dz / d) * m.room * give;
    }
    // Back from it if it is before them, forward if it is behind.
    o.lean -= 0.22 * give * cos(off);
  }
  return o;
}
