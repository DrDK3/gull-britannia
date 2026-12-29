/**
 * Who is aboard the courier seaplane and her launch (src/gull/game/seaplanes.ts), as the river's other crews are listed
 * (crew.ts): two in the cockpit, a hand who comes out on a float to pick up the buoy and again to pass the parcels, and
 * the launch's two, one steering and one with the list. Everybody is where the visit has them; nobody is on a float
 * while the engine turns, but for the moment after she casts off. No three.js.
 */
import { CREW_LOOK, crewman, fixed, member, type CrewVessel, type VesselNow } from './crew';
import { FLOAT_LAUNCH, FP, type FloatPhase, type LaunchPhase, type Seaplanes } from './seaplanes';

const FLYING_COAT = 0x3a352c;
const GARRISON = 0x6f6b47;
const JERSEY = 0x26304a;

/** The moment, as those aboard have it (VesselNow.float). */
export interface FloatNow {
  phase: FloatPhase;
  /** s in the phase; m left of the taxi to the buoy (Infinity in any other). */
  t: number;
  left: number;
  engine: number;
  launch: LaunchPhase;
  launchT: number;
}

/** The hand stands on her starboard float with the boathook for the last of the taxi (m), and until she is fast (s). */
export const HOOK_FROM_M = 15;
export const HOOK_TO_S = 7;
/** Is the hand out with the boathook? */
export const hooking = (v: FloatNow): boolean => (v.phase === 'taxi' && v.left < HOOK_FROM_M && v.engine < 0.1) || (v.phase === 'moored' && v.t < HOOK_TO_S);
/** Is the hand on the port float, passing parcels? */
export const passing = (v: FloatNow): boolean => v.phase === 'moored' && v.launch === 'alongside' && v.launchT > 3;

const deck = FP.float.deck + 0.03;
/** The cockpit's floor for somebody sitting: their head and shoulders are in the greenhouse. */
export const COCKPIT_FLOOR = 2.93;
let made: CrewVessel[] | undefined;
export function floatCrews(): readonly CrewVessel[] {
  return (made ??= [
    {
      mover: 'float:plane', id: '', length: 18,
      people: [
        fixed('float:pilot', crewman({ look: CREW_LOOK.garrison, colour: FLYING_COAT, act: 'sit', kind: 'sit', hat: 3, room: 0 }), -0.4, COCKPIT_FLOOR, -3.36, 0),
        fixed('float:second', crewman({ look: CREW_LOOK.garrison, colour: GARRISON, act: 'sit', kind: 'sit', hat: 2, tone: [2, 3, 4], scale: 0.97, room: 0 }), 0.4, COCKPIT_FLOOR, -3.36, 0),
        member('float:hand', crewman({ colour: JERSEY, tone: [3, 2, 1], act: 'hold', kind: 'hold', room: 0 }), (v, o) => {
          const f = v.float;
          o.shown = !!f && (hooking(f) || passing(f));
          if (!f || !o.shown) return;
          if (hooking(f)) {
            Object.assign(o, { x: FP.float.x, y: deck, z: -4.95, yaw: -0.5 });
            Object.assign(o.right, { x: 0.12, y: 1.02, z: -0.42, w: 1 });
            Object.assign(o.left, { x: -0.16, y: 0.95, z: -0.3, w: 1 });
            o.lean = 0.2;
          } else {
            // A parcel down to the launch, and up for the next one.
            const k = v.calm ? 0.5 : 0.5 + 0.5 * Math.sin(v.t * 0.9);
            Object.assign(o, { x: -FP.float.x, y: deck, z: 1.5, yaw: -Math.PI / 2 });
            Object.assign(o.right, { x: 0.15, y: 0.75 + 0.35 * k, z: -0.45, w: 1 });
            Object.assign(o.left, { x: -0.15, y: 0.75 + 0.35 * k, z: -0.45, w: 1 });
            o.lean = 0.35 * (1 - k);
          }
        }),
      ],
    },
    {
      mover: 'float:launch', id: '', length: 7,
      people: [
        fixed('float:cox', crewman({ colour: 0x2b3340, tone: [4, 2, 5], act: 'sit', kind: 'sit', hat: 3, room: 0 }), 0.42, FLOAT_LAUNCH.deck - 0.12, 2.42, -0.15),
        member('float:clerk', crewman({ look: CREW_LOOK.garrison, colour: GARRISON, tone: [6, 1, 3], act: 'hold', kind: 'hold', hat: 2, things: ['clipboard'], points: true }), (v, o) => {
          // With the list; he faces her when he is alongside, and forward under way.
          const by = v.float?.launch === 'alongside';
          Object.assign(o, { x: by ? 0.12 : -0.2, y: FLOAT_LAUNCH.deck + 0.02, z: 0.3, yaw: by ? Math.PI / 2 : 0 });
        }),
      ],
    },
  ]);
}

/** The driver's moment, for those aboard. */
export function floatNow(s: Seaplanes): FloatNow | undefined {
  const f = s.flight;
  if (!f) return { phase: 'climb', t: 0, left: Infinity, engine: 0, launch: s.launchPhase, launchT: s.launchT };
  return { phase: f.phase, t: f.t, left: f.phase === 'taxi' && f.path ? f.path[f.path.length - 1]!.s - f.s : Infinity, engine: s.engine, launch: s.launchPhase, launchT: s.launchT };
}

/** A blank moment of a vessel with that in it. */
export const floatVesselNow = (s: Seaplanes, t: number, calm: boolean): VesselNow => ({ t, calm, evening: false, log: 0, total: 0, astern: false, cruiser: undefined, berthed: true, since: 3600, left: Infinity, end: -1, tugSide: 1, set: 0, float: floatNow(s) });
