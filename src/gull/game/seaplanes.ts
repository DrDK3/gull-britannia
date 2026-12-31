/**
 * The garrison's courier seaplane (the owner, 28 December 2026: "Please have sea planes taking off, landing and mooring
 * up wihin the game - develop a natural cadene for flights."). A small biplane on two floats, one radial engine, brings
 * the week's forms in from the sea and takes last week's away, corrected (docs/1967/seaplanes.md). A MoverDriver
 * ('floats', src/gull/game/movers.ts) beside the jets and the helicopters: deterministic, DOM-free, stepped at 60 Hz,
 * every choice from its own seeded Rng.
 *
 * - **The water.** One line (RUN), from off the Lower Ferry out between the castles to the sea: the only straight water
 *   inside the play area with nothing moored in it and no ferry across it (the search is in docs/1967/seaplanes.md; the
 *   clearances are held by tests/gull/seaplanes.test.ts). Places on it are given as (a, x): `a` metres out along the
 *   line, `x` metres to the right of it looking out to sea, which is the Dartmouth side.
 * - **A visit** is a chain of phases (FloatPhase): in from the sea and down to the water, the run-off, the taxi to her
 *   buoy, lying to it with the garrison's launch alongside, slipping, the taxi out, the run, and away to sea.
 * - **In the air** she has no deck and no solids: she is `plane`, a mover with an empty shape, as the jets are. **From
 *   the touch to the unstick** she is also `hull`, a mover with her plan's solids (`floatShape`), which carries a gull
 *   as any vessel does. Her wings are roofs with air under them: the solids are tagged 'roof', so that a look from
 *   underneath meets their underside.
 * - **The cadence** (`nextGap`): gaps dealt by the seed and by the hour, short in the morning and towards evening,
 *   long over dinner, never two alike together, now and then a long one; and the flight waits for whatever is in
 *   its way (`hold`), so that what was dealt is not quite what happens.
 */
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { Rng } from './rng';
import type { SceneryList, Shape, ShapeBox, ShapeData } from './scenery';
import { shapeFromData } from './scenery';
import { pathAt, roundedPath, type PathPoint } from './steamer';
import type { V3 } from './world';

const DEG = Math.PI / 180;
const G = 9.81;
const TAU = Math.PI * 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (x: number) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};

// ------------------------------------------------------------------ the water

/** The line she alights and takes off on: `a` nought, and the bearing out to sea along it. */
export const RUN = { e: -250, n: 19, out: 123 * DEG } as const;
const SO = Math.sin(RUN.out);
const CO = Math.cos(RUN.out);
/** (a, x) of the run in the world. */
export const runToWorld = (a: number, x: number): [number, number] => [RUN.e + SO * a + CO * x, RUN.n + CO * a - SO * x];
/** The world in (a, x) of the run. */
export const worldToRun = (e: number, n: number): [number, number] => [(e - RUN.e) * SO + (n - RUN.n) * CO, (e - RUN.e) * CO - (n - RUN.n) * SO];

/** The water she needs to herself, along the run (from a to a) and either side of it (m): a boat or a gull in it is in her way. */
export const RUN_WATER = { a0: 280, a1: 680, half: 16 } as const;
/** Her buoy (the garrison's), and the launch's own beside it, as (a, x). Fixed: the lead's bake makes them solid. */
export const FLOAT_BUOY_AT = { a: 210, x: 110 } as const;
export const LAUNCH_BUOY_AT = { a: 250, x: 166 } as const;
const [BE, BN] = runToWorld(FLOAT_BUOY_AT.a, FLOAT_BUOY_AT.x);
const [LE, LN] = runToWorld(LAUNCH_BUOY_AT.a, LAUNCH_BUOY_AT.x);
/** The buoys in the world: the middle, the radius and the top over the water (m). */
export const FLOAT_BUOY = { e: Math.round(BE * 100) / 100, n: Math.round(BN * 100) / 100, r: 0.7, top: 0.75 } as const;
export const LAUNCH_BUOY = { e: Math.round(LE * 100) / 100, n: Math.round(LN * 100) / 100, r: 0.35, top: 0.45 } as const;

/** What stays when she is away, as the bake lists it (collision.json `scenery`, kind 'seaplane-buoys'). */
export function seaplaneBuoyList(): SceneryList {
  const box = (r: number, top: number): ShapeData => ({ b: [[-r, r, -r * 0.7, r * 0.7, -0.5, top], [-r * 0.7, r * 0.7, -r, r, -0.5, top]].map((q) => q.map((v) => Math.round(v * 100) / 100)), p: [] });
  return {
    kind: 'seaplane-buoys', tag: 'boat', sight: false, afloat: true,
    shapes: [box(FLOAT_BUOY.r, FLOAT_BUOY.top), box(LAUNCH_BUOY.r, LAUNCH_BUOY.top)],
    things: [{ shape: 0, at: [FLOAT_BUOY.e, FLOAT_BUOY.n, 0, 0] }, { shape: 1, at: [LAUNCH_BUOY.e, LAUNCH_BUOY.n, 0, 0] }],
  };
}

// ------------------------------------------------------------------ the aeroplane (docs/1967/seaplanes.md)

/**
 * Her figures (m), in her own frame: x to starboard, y up from the waterline as she lies, z aft (the nose towards −z).
 * The drawing (src/gull/view/floatModel.ts) and her solids are made from the same ones.
 */
export const FP = {
  length: 12.4, span: 18.2, lowerSpan: 14.2, height: 5.75,
  nose: -6.3, tail: 6.1,
  /** The wings: root height (middle of the thickness), rise a metre out, leading and trailing edges, half-span, thickness. */
  upper: { y: 4.2, rise: 0.05, le: -3.0, te: -0.6, half: 9.1, t: 0.3 },
  lower: { y: 2.02, rise: 0.07, le: -2.65, te: -0.65, half: 7.1, t: 0.26, root: 0.86 },
  strutX: 5.7,
  /** The propeller: its plane, its hub's height, its radius. */
  prop: { z: -6.38, y: 2.98, r: 1.8 },
  cowl: { z0: -6.1, z1: -4.45, r: 0.74, y: 2.98 },
  cabin: { w: 0.9, y0: 1.72, y1: 3.92, z0: -4.45, z1: 1.7 },
  float: { x: 1.72, half: 0.52, z0: -6.2, z1: 3.3, deck: 0.46, keel: -0.72, step: -1.2 },
  tailplane: { half: 3.6, y: 3.36, z0: 4.55, z1: 5.95 },
  fin: { z0: 4.3, z1: 6.1, top: 5.75 },
} as const;
/** Her name and number, the game's own (no real machine's): "Copy", twenty-six. */
export const FLOAT_NAME = 'КОПИЯ';
export const FLOAT_NUMBER = '26';
/** How high the top of a wing is, `x` out. */
export const wingTop = (w: 'upper' | 'lower', x: number) => FP[w].y + FP[w].rise * Math.abs(x) + FP[w].t / 2;

/** What is solid of her on the water: her plan, the same figures she is drawn from (m, her own frame). */
export function floatShape(): Shape {
  const boxes: ShapeBox[] = [];
  const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => boxes.push({ x0, x1, z0, z1, y0, y1 });
  const both = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => {
    box(x0, x1, z0, z1, y0, y1);
    box(-x1, -x0, z0, z1, y0, y1);
  };
  const F = FP.float;
  both(F.x - F.half, F.x + F.half, F.z0 + 0.5, F.z1 - 0.5, -0.55, F.deck);
  both(F.x - 0.26, F.x + 0.26, F.z0, F.z1, -0.2, F.deck);
  const c = FP.cowl;
  box(-c.r * 0.92, c.r * 0.92, c.z0, c.z1, c.y - c.r * 0.8, c.y + c.r * 0.92);
  const b = FP.cabin;
  box(-b.w, b.w, b.z0, b.z1, b.y0, b.y1);
  box(-0.72, 0.72, -4.2, -2.9, b.y1, 4.3); // the cockpit's glass
  box(-0.7, 0.7, b.z1, 3.1, 2.1, 3.82);
  box(-0.45, 0.45, 3.1, 4.5, 2.5, 3.7);
  box(-0.2, 0.2, 4.5, 5.9, 2.8, 3.6);
  box(-0.1, 0.1, 4.6, 6.05, 3.6, 5.2);
  box(-0.09, 0.09, 4.95, 5.95, 5.2, FP.fin.top - 0.05);
  const t = FP.tailplane;
  box(-t.half, t.half, t.z0, t.z1, t.y - 0.07, t.y + 0.07);
  for (const w of ['upper', 'lower'] as const) {
    const W = FP[w];
    const from = w === 'upper' ? 0 : FP.lower.root;
    const cuts = 5;
    for (let i = 0; i < cuts; i++) {
      const x0 = from + ((W.half - from) * i) / cuts;
      const x1 = from + ((W.half - from) * (i + 1)) / cuts;
      const y = W.y + (W.rise * (x0 + x1)) / 2;
      both(x0, x1, W.le + 0.05, W.te - 0.1, y - W.t / 2, y + W.t / 2);
    }
  }
  const posts: Shape['posts'] = [];
  for (const s of [-1, 1]) {
    posts.push({ x: s * FP.strutX, z: -1.75, y0: 2.5, y1: 4.35, r: 0.09 });
    for (const z of [-4.1, -0.3]) posts.push({ x: s * 1.35, z, y0: 0.4, y1: 1.85, r: 0.07 });
  }
  return { boxes, posts };
}

/** The garrison's launch that waits on her: an open boat, 7 m, two men (drawn from the same figures). */
export const FLOAT_LAUNCH = { length: 7, beam: 2.2, deck: 0.16, rail: 0.68 } as const;
/** Where the launch lies alongside, in the aeroplane's frame: off the port float, abaft the wing, by the cabin door. */
export const ALONGSIDE = { x: -(FP.float.x + FP.float.half + 0.14 + FLOAT_LAUNCH.beam / 2), z: 3.0 } as const;
export function launchShape(): Shape {
  const L = FLOAT_LAUNCH;
  const [l, h] = [L.length / 2, L.beam / 2];
  return shapeFromData({
    b: [
      [-h + 0.1, h - 0.1, -l + 1.4, l, -0.3, L.deck],
      [-h, -h + 0.16, -l + 1.7, l - 0.1, -0.2, L.rail],
      [h - 0.16, h, -l + 1.7, l - 0.1, -0.2, L.rail],
      [-0.7, 0.7, -l + 0.4, -l + 1.7, -0.2, L.rail + 0.1],
      [-h + 0.1, h - 0.1, l - 0.2, l, -0.2, L.rail],
    ],
    p: [],
  });
}

// ------------------------------------------------------------------ how she flies

/** Her speeds (m/s): coming in, over the threshold, at the touch, on the taxi, slow, at the unstick, climbing away. */
export const FLOAT_SPEED = { join: 42, over: 27, touch: 22, taxi: 5, slow: 1.6, unstick: 25, climb: 38, round: 36 } as const;
/** Where on the run she touches, and where when she lands long, to spare whoever is sitting in it (a, m). */
export const TOUCH_A = 650;
export const LONG_BY = 100;
/** She comes in one in GLIDE from JOIN_A out, no higher than JOIN_H over the water, and rounds out over the last FLARE_M. */
export const GLIDE = 12;
export const JOIN_A = 2900;
export const JOIN_H = 120;
const FLARE_M = 160;
/** The last place she can be sent round (a): 780 m short of the touch, still outside the castles. */
export const DECIDE_A = 1430;
/** How far out she is when the plate says so (a). */
export const WARN_A = 2500;
/** How far she runs on after the touch (m), drawn between these. */
export const RUN_OFF: readonly [number, number] = [214, 238];
/** Her run to the unstick (m) in still air, and how steeply she climbs (m a metre). */
export const RUN_UP_M = 330;
export const CLIMB = 0.1;
/** Away: this far out she is gone (a). */
export const GONE_A = 3100;
/** The circuit she flies when sent round: a left-hand one over the Range, this radius, this far out again (a), this high. */
export const ROUND = { r: 160, out: 2400, h: 85, climb: 2.6 } as const;
/** From her buoy to the middle of her frame as she lies (m), and the furthest any of her swings from the buoy. */
export const BUOY_BACK = 9.6;
export const SWING_R = Math.hypot(BUOY_BACK + FP.tail, FP.tailplane.half) + 0.2;
/** The most wind she will fly in (m/s: about a fresh breeze), and the least water over the bed where she runs (m). */
export const WIND_MAX = 10;
export const LEAST_WATER = 1.6;
/** The bed of the run at its shoalest, by the survey (m ODN). */
export const RUN_BED = -7;

/** Her height over the water on the glide, `d` m short of the touch: level at the touch, one in GLIDE beyond the flare. */
export function glideHeight(d: number): number {
  if (d <= 0) return 0;
  const k = 1 / GLIDE;
  return d < FLARE_M ? (k * d * d) / (2 * FLARE_M) : k * (d - FLARE_M / 2);
}
/** Her speed on the glide, `d` m short of the touch (m/s). */
export function glideSpeed(d: number): number {
  const S = FLOAT_SPEED;
  if (d < 260) return S.touch + (S.over - S.touch) * smooth(d / 260);
  return S.over + (S.join - S.over) * smooth((d - 260) / 1500);
}

export type FloatPhase = 'in' | 'round' | 'runoff' | 'taxi' | 'moored' | 'slip' | 'taxiout' | 'runup' | 'run' | 'climb';
/** The phases in which she is in the air. */
const FLYING: ReadonlySet<FloatPhase> = new Set(['in', 'round', 'climb']);
/** The phases in which nothing else of the air may be about: everything but lying at her buoy. */
export const isBusy = (p: FloatPhase): boolean => p !== 'moored';

/** What the driver says, for the mission to carry out (seaplanesPlay.ts). */
export type FloatEvent = { type: 'float'; at: V3; mover: string } & (
  | { what: 'warn' | 'touch' | 'moored' | 'slip' | 'runup' | 'run' | 'unstick' | 'gone' }
  /** Sent round: by the gull in the run, a boat in it, or her pilot's own opinion of the water. */
  | { what: 'round'; why: 'gull' | 'boat' | 'pilot' }
  /** She has landed long, past a gull that would not move a second time. */
  | { what: 'long' }
  /** Kept waiting more than LATE_S for what is in her way. */
  | { what: 'late' }
  /** The gull met the propeller, or the aeroplane at speed. `dir` the way it goes (unit). */
  | { what: 'strike'; dir: V3; prop: boolean }
  /** The engine is opened up with the gull aboard: it is put off behind (`push` m/s). */
  | { what: 'putoff'; push: V3 }
  /** The gull is in the wash: which way it goes (unit), and how close (0 to 1). */
  | { what: 'wash'; away: V3; close: number }
);

// ------------------------------------------------------------------ the cadence

export interface FloatPolicy {
  /** The first flight comes this long after play allows it (s). */
  first: readonly [number, number];
  /** The most visits in the file, and the chance that there are any at all. */
  most: number;
  chance: number;
}

/**
 * The files she flies in. The run is the lower reach, and she wants daylight, a fair wind and nobody's errand under her:
 * - free flight: all day, the calm and the breeze (not the gale: WIND_MAX);
 * - File 1 (Saturday, 13.20, a fair breeze): one visit in two sittings of three, long after the lessons, seen from the Cove;
 * - File 3 (Saturday, 13.05, light airs, low springs): one visit in two sittings of three: the Boat Float is half a mile off.
 */
export const FLOAT_POLICY: Readonly<Record<string, FloatPolicy | undefined>> = {
  free: { first: [45, 150], most: 99, chance: 1 },
  m1: { first: [100, 240], most: 1, chance: 0.67 },
  m3: { first: [80, 260], most: 1, chance: 0.67 },
};
/** Why the others have none (the report and the review say so). */
export const NO_FLOATS_WHY: Readonly<Record<string, string>> = {
  m2: 'the parade: the courier is not flown over a saluting base',
  m4: 'a quarter to nine in the evening, and the errand is at Sandquay: the last courier has gone',
  m5: 'the dawn mist: nobody alights on water they cannot see',
  m6: 'the gale, the dark, and S-197 in the same reach',
  m7: 'the cruiser’s practice shoot is across the approach',
  m8: 'the file is played indoors',
  m9: 'the hunt is in the water she would need, after sunset',
  q1: 'the cruiser is firing chalk across the approach',
};

/** The courier's hours (local, by the clock): none before the first or after the last. */
export const FLOAT_HOURS: readonly [number, number] = [6, 21];
/** How busy she is by the hour (local): 1 is the ordinary pace. The morning's post, dinner, and the evening's. */
export function busyAt(hour: number): number {
  const hump = (at: number, wide: number) => Math.exp(-(((hour - at) / wide) ** 2));
  return 0.85 + 0.75 * hump(8.75, 1.6) + 0.65 * hump(18, 1.7) - 0.35 * hump(12.6, 0.7);
}
/** The middle of the gaps at the ordinary pace (s), and the least and the most that is ever dealt. */
export const GAP_S = { middle: 200, least: 70, most: 1500 } as const;
/** Two gaps running differ by a fifth at least. */
export const GAP_UNLIKE = 0.2;

/** The next gap (s, from one flight's going to the next one's coming), at an hour, unlike the last. */
export function nextGap(rng: Rng, hour: number, last?: number): number {
  let gap: number;
  // Always the same number of draws, whatever comes of them.
  const u = [rng.next(), rng.next(), rng.next()];
  const long = rng.next() < 0.08;
  // Three draws' sum is a bell; its exponent leans to the long side, as waiting does.
  const z = (u[0]! + u[1]! + u[2]! - 1.5) / 0.5;
  gap = (GAP_S.middle / busyAt(hour)) * Math.exp(0.62 * z) * (long ? 2.4 : 1);
  gap = clamp(gap, GAP_S.least, GAP_S.most);
  if (last !== undefined && Math.abs(gap / last - 1) < GAP_UNLIKE) {
    const [up, down] = [last * (1 + GAP_UNLIKE + 0.12), last * (1 - GAP_UNLIKE - 0.08)];
    gap = (gap >= last && up <= GAP_S.most) || down < GAP_S.least ? up : down;
  }
  return gap;
}

/** Kept waiting longer than this (s) she is late, and it is remarked on. */
export const LATE_S = 45;
/** How long she waits at the end of the run for a gull that will not leave it (s). */
export const GULL_WAIT_S = 60;
/** The chance that she goes round for no reason but her pilot's own. */
const PILOT_ROUND = 0.09;

// ------------------------------------------------------------------ the driver

export interface FloatFlight {
  n: number;
  phase: FloatPhase;
  /** Seconds in the phase. */
  t: number;
  /** Along the run (a, m) in the air and on the runs; along its path on a taxi or going round (s, m). */
  s: number;
  v: number;
  /** Her height over the water (m). */
  h: number;
  path?: PathPoint[];
  /** Where she means to touch (a), and where she is heading to touch now (it moves over smoothly when she lands long). */
  touch: number;
  aim: number;
  runOff: number;
  /** How many times she has gone round; whether her pilot means to of his own accord. */
  rounds: number;
  fussy: boolean;
  /** The decision has been taken on this approach. */
  decided: boolean;
  long: boolean;
  /** The heading she lies to the buoy on (rad), and her free swing about it. */
  lie: number;
  sheer: number;
  /** The launch: how long it lies alongside, and how long she lies after it has gone (s). */
  alongside: number;
  after: number;
  /** Where the unstick is (a). */
  unstick: number;
  struck: boolean;
  put: boolean;
}

/** What the launch is doing: at its own buoy, going to her, alongside, coming back. */
export type LaunchPhase = 'lying' | 'out' | 'alongside' | 'back';

/** Other vessels she waits for (the river's timetabled boats, the steamer), as movers. */
export interface FloatOther {
  active: boolean;
  hidden: boolean;
  radius: number;
  pose: { e: number; n: number };
}

export class Seaplanes implements MoverDriver {
  readonly name = 'floats';
  /** Where she is drawn, in the air and on the water: no deck and no solids. */
  readonly plane = new Mover({ id: 'float:plane', kind: 'seaplane', shape: { boxes: [], posts: [] }, tag: 'roof', sight: false, group: 'floats' });
  /** What is solid of her, from the touch to the unstick. */
  readonly hull = new Mover({ id: 'float:hull', kind: 'seaplane-afloat', shape: floatShape(), tag: 'roof', sight: false, group: 'floats' });
  /** The garrison's launch: at its own buoy whenever she is not there. */
  readonly launch = new Mover({ id: 'float:launch', kind: 'launch', shape: launchShape(), tag: 'boat', sight: false, group: 'floats' });
  readonly movers: readonly Mover[] = [this.plane, this.hull, this.launch];
  policy: FloatPolicy | undefined;
  flight: FloatFlight | undefined;
  /** Every flight of the file, for the tests and the figures: when it came and went on the driver's own clock (s). */
  readonly log: { n: number; due: number; came: number; went?: number; rounds: number; long: boolean }[] = [];
  /** May she come, or go, now (the mission's say: in play, no lesson, nothing else of the air about)? */
  allowed = false;
  /** The wind she flies in (m/s, the way it blows): the mission gives it. */
  wind = { e: 0, n: 0 };
  /** The stream at her buoy (m/s, the way it runs), at a time on the movers' clock: the controller gives it. */
  stream: (t: number) => { e: number; n: number } = () => ({ e: -SO * 0.2, n: -CO * 0.2 });
  /** Whatever else is under way on the river. */
  others: () => readonly FloatOther[] = () => [];
  /** Seconds since the file was laid, counted only while she may fly or is flying: the schedule's clock. */
  clock = 0;
  nextAt = Infinity;
  /** How long the flight that is due, or the one that would leave, has been kept waiting (s), and whether that was said. */
  waited = 0;
  private lateSaid = false;
  /** The engine, 0 (stopped) to 1 (flat out), for the view and the sound; and how far the propeller has turned (turns). */
  engine = 0;
  turned = 0;
  /** What the launch does, how long it has been at it (s), how far along its path. */
  launchPhase: LaunchPhase = 'lying';
  launchT = 0;
  launchV = 0;
  /** It is going stern first. */
  get launchBacking(): boolean {
    return this.launchAstern;
  }
  private launchPath: PathPoint[] | undefined;
  private launchS = 0;
  /** Backing off her side, stern first, before it turns for home. */
  private launchAstern = false;
  /** How sharply its way bends where it is (1/m): it slows for a corner. */
  private launchK = 0;
  private rng = new Rng(1);
  private hour0 = 13;
  private lastGap: number | undefined;
  private dueAt = 0;
  private pitch = 0;
  private bank = 0;
  private washIn = 0;
  private readonly p = { e: 0, n: 0, dir: 0, k: 0 };

  constructor() {
    for (const m of this.movers) m.active = false;
  }

  /** Lay a file: whether she flies in it, and when. `hour`: the local time it starts at (h). */
  reset(fileId: string, seed: number, hour = 13, waterLevel = 0): void {
    const pol = FLOAT_POLICY[fileId];
    this.rng = new Rng(((seed >>> 0) ^ 0xf10a75) >>> 0 || 1);
    this.hour0 = hour;
    this.clock = 0;
    this.waited = 0;
    this.lateSaid = false;
    this.flight = undefined;
    this.lastGap = undefined;
    this.log.length = 0;
    this.engine = 0;
    this.launchPhase = 'lying';
    this.launchT = 0;
    this.launchV = 0;
    this.launchPath = undefined;
    this.launchAstern = false;
    const flies = this.rng.next() < (pol?.chance ?? 0);
    const first = pol ? this.rng.range(pol.first[0], pol.first[1]) : Infinity;
    this.policy = pol;
    this.nextAt = pol && flies ? first : Infinity;
    this.plane.active = false;
    this.hull.active = false;
    // The launch lies at its buoy in every file she may fly in, whether or not she comes.
    this.launch.active = !!pol;
    if (pol) this.layLaunch(0, waterLevel, true);
  }

  /** The hour (local) on the schedule's clock. */
  private hour(): number {
    return this.hour0 + this.clock / 3600;
  }

  /** Seconds until the next flight is due (Infinity: none to come; 0: she is about). */
  get dueIn(): number {
    return this.flight ? 0 : this.nextAt - this.clock;
  }

  /** She is moving, or in the air: nothing else flies meanwhile. */
  get busy(): boolean {
    return !!this.flight && isBusy(this.flight.phase);
  }

  /** She is in the air now. */
  get airborne(): boolean {
    return !!this.flight && FLYING.has(this.flight.phase);
  }

  /** What keeps her: too much wind, too little water, or a boat in the run. */
  hold(waterLevel: number): 'wind' | 'water' | 'boat' | undefined {
    if (Math.hypot(this.wind.e, this.wind.n) > WIND_MAX) return 'wind';
    if (waterLevel - RUN_BED < LEAST_WATER) return 'water';
    if (this.fouled()) return 'boat';
    return undefined;
  }

  /** A boat under way is in the run's water. */
  private fouled(): boolean {
    const W = RUN_WATER;
    return this.others().some((o) => {
      if (!o.active || o.hidden) return false;
      const [a, x] = worldToRun(o.pose.e, o.pose.n);
      return a > W.a0 - o.radius - 60 && a < W.a1 + o.radius && Math.abs(x) < W.half + o.radius;
    });
  }

  /** The gull is sitting on the water she needs. */
  private gullInRun(ctx: Pick<MoverContext, 'gull'>): boolean {
    const g = ctx.gull;
    if (!g?.afloat) return false;
    const [a, x] = worldToRun(g.pos.e, g.pos.n);
    return a > RUN_WATER.a0 && a < RUN_WATER.a1 && Math.abs(x) < RUN_WATER.half;
  }

  /** Begin a visit now (the schedule does; a test may). */
  begin(waterLevel: number): FloatFlight {
    const r = this.rng;
    const f: FloatFlight = {
      n: this.log.length + 1, phase: 'in', t: 0, s: JOIN_A, v: FLOAT_SPEED.join, h: JOIN_H, touch: TOUCH_A, aim: TOUCH_A,
      runOff: r.range(RUN_OFF[0], RUN_OFF[1]), rounds: 0, fussy: r.next() < PILOT_ROUND, decided: false, long: false, lie: 0, sheer: 0,
      alongside: r.range(50, 105), after: r.range(15, 110), unstick: 0, struck: false, put: false,
    };
    this.flight = f;
    this.log.push({ n: f.n, due: Math.min(this.dueAt || this.clock, this.clock), came: this.clock, rounds: 0, long: false });
    this.waited = 0;
    this.lateSaid = false;
    this.pitch = 0;
    this.bank = 0;
    this.engine = 0.6;
    this.plane.active = true;
    this.placeAir(f, waterLevel, 0, true);
    return f;
  }

  step(dt: number, ctx: MoverContext): void {
    const wl = ctx.waterLevel;
    const f = this.flight;
    if (!f) {
      this.engine = 0;
      if (!this.policy) return;
      this.layLaunch(ctx.t, wl, false);
      if (this.nextAt === Infinity || this.log.length >= this.policy.most) return;
      const due = this.clock >= this.nextAt;
      if (this.allowed || due) this.clock += dt;
      if (!due) return;
      const h = this.hour() % 24;
      if (h < FLOAT_HOURS[0] || h > FLOAT_HOURS[1]) return;
      if (this.waited === 0) this.dueAt = this.clock;
      if (this.allowed && !this.hold(wl)) this.begin(wl);
      else this.wait(dt, ctx);
      return;
    }
    this.clock += dt;
    f.t += dt;
    this.fly(f, dt, ctx);
    if (!this.flight) return;
    this.stepLaunch(f, dt, ctx);
    this.turned += dt * (this.engine > 0 ? 2 + 24 * this.engine : 0);
    if (ctx.gull) this.meet(f, dt, ctx);
  }

  /** Kept waiting: after LATE_S it is said, once a wait. */
  private wait(dt: number, ctx: MoverContext): void {
    this.waited += dt;
    if (this.waited < LATE_S || this.lateSaid || !this.allowed) return;
    this.lateSaid = true;
    const p = this.plane.active ? this.plane.pose : { ...FLOAT_BUOY, h: ctx.waterLevel };
    ctx.emit({ type: 'float', what: 'late', at: { e: p.e, n: p.n, h: p.h }, mover: this.plane.id });
  }

  private say(ctx: MoverContext, what: 'warn' | 'touch' | 'moored' | 'slip' | 'runup' | 'run' | 'unstick' | 'gone' | 'long'): void {
    const p = this.plane.pose;
    ctx.emit({ type: 'float', what, at: { e: p.e, n: p.n, h: p.h }, mover: this.plane.id });
  }

  private go(f: FloatFlight, phase: FloatPhase): void {
    f.phase = phase;
    f.t = 0;
  }

  /** The engine goes to a setting at its own pace. */
  private throttle(to: number, dt: number, rate = 0.35): void {
    this.engine += clamp(to - this.engine, -rate * dt, rate * dt);
  }

  private fly(f: FloatFlight, dt: number, ctx: MoverContext): void {
    const wl = ctx.waterLevel;
    const S = FLOAT_SPEED;
    switch (f.phase) {
      case 'in': {
        const was = f.s;
        const d = f.s - f.aim;
        f.v += clamp(glideSpeed(d) - f.v, -1.6 * dt, 1.6 * dt);
        f.s -= f.v * dt;
        if (was > WARN_A && f.s <= WARN_A && f.rounds === 0) this.say(ctx, 'warn');
        // The last place to go round: a gull in the run, a boat in it, or a pilot who does not care for the look of it.
        if (!f.decided && f.s <= DECIDE_A) {
          f.decided = true;
          const why = this.gullInRun(ctx) ? 'gull' : this.fouled() ? 'boat' : f.fussy ? 'pilot' : undefined;
          if (why && f.rounds === 0) {
            f.rounds = 1;
            f.fussy = false;
            this.log[this.log.length - 1]!.rounds = 1;
            const p = this.plane.pose;
            ctx.emit({ type: 'float', what: 'round', why, at: { e: p.e, n: p.n, h: p.h }, mover: this.plane.id });
            f.path = roundPath(f.s);
            f.s = 0;
            this.go(f, 'round');
            this.placeRound(f, wl, dt);
            return;
          }
        }
        // A gull in the way that is not going to move: she lands long, past it.
        if (f.decided && !f.long && d > 260 && this.gullInRun(ctx)) {
          f.long = true;
          this.log[this.log.length - 1]!.long = true;
          f.touch = TOUCH_A - LONG_BY;
          this.say(ctx, 'long');
        }
        f.aim += clamp(f.touch - f.aim, -7 * dt, 7 * dt);
        const want = Math.min(f.rounds ? ROUND.h : JOIN_H, glideHeight(f.s - f.aim));
        f.h = want;
        this.throttle(d > 1500 ? 0.55 : d > 120 ? 0.38 : 0.12, dt);
        if (f.s <= f.aim + 0.01) {
          f.h = 0;
          this.go(f, 'runoff');
          this.placeAir(f, wl, dt, false);
          this.hull.active = true;
          this.hull.teleport(this.plane.pose.e, this.plane.pose.n, wl, this.plane.pose.heading, this.plane.pose.pitch, 0);
          this.say(ctx, 'touch');
          return;
        }
        this.placeAir(f, wl, dt, false);
        return;
      }
      case 'round': {
        const end = f.path![f.path!.length - 1]!.s;
        f.v += clamp(S.round - f.v, -1.2 * dt, 1.2 * dt);
        f.s += f.v * dt;
        const p = pathAt(f.path!, f.s, this.p);
        const [a] = worldToRun(p.e, p.n);
        const level = f.s > end - 400 ? Math.min(ROUND.h, glideHeight(a - TOUCH_A)) : ROUND.h;
        f.h += clamp(level - f.h, -ROUND.climb * dt, ROUND.climb * dt);
        this.throttle(f.h < ROUND.h - 1 ? 0.95 : 0.55, dt, 0.8);
        if (f.s >= end) {
          f.s = a;
          f.path = undefined;
          f.decided = false;
          this.go(f, 'in');
          this.placeAir(f, wl, dt, false);
          return;
        }
        this.placeRound(f, wl, dt);
        return;
      }
      case 'runoff': {
        // The water takes her way off her: one even drag, so that she stops where she means to; the last of it at a taxi.
        const left = f.runOff - (f.aim - f.s);
        const dec = Math.max(0.6, (f.v * f.v - S.taxi * S.taxi) / (2 * Math.max(4, left)));
        f.v = Math.max(S.taxi, f.v - Math.min(dec, 2.2) * dt);
        f.s -= f.v * dt;
        this.throttle(0.1, dt);
        this.placeRun(f, wl, dt, -1);
        if (left - f.v * dt <= 0.05) {
          f.lie = this.lieTo(ctx.t);
          f.path = taxiIn(f.s, f.lie);
          f.s = 0;
          this.go(f, 'taxi');
        }
        return;
      }
      case 'taxi': {
        const end = f.path![f.path!.length - 1]!.s;
        const left = end - f.s;
        this.throttle(left < 14 ? 0 : 0.22, dt, 0.2);
        // Giving way as a boat does; the last of it with the engine cut, on what way she has.
        const want = this.boatAhead() ? 0 : Math.min(S.taxi, Math.sqrt(2 * 0.22 * Math.max(0, left)) + 0.12);
        f.v += clamp(want - f.v, -0.5 * dt, 0.35 * dt);
        f.s += f.v * dt;
        if (f.s >= end - 0.02) {
          f.v = 0;
          this.go(f, 'moored');
          this.placeMoored(f, wl, dt, ctx.t);
          this.say(ctx, 'moored');
          return;
        }
        this.placePath(f, wl, dt);
        return;
      }
      case 'moored': {
        this.engine = 0;
        this.placeMoored(f, wl, dt, ctx.t);
        const done = this.launchPhase === 'lying' && f.t > 20 && this.launchT > f.after;
        if (!done) return;
        if (!this.allowed || this.hold(wl)) {
          this.wait(dt, ctx);
          return;
        }
        this.waited = 0;
        this.lateSaid = false;
        // From here she keeps the heading she has.
        f.lie = this.plane.pose.heading;
        this.go(f, 'slip');
        this.say(ctx, 'slip');
        return;
      }
      case 'slip': {
        // The engine is started; the line is let go; she drifts back clear of the buoy.
        this.throttle(f.t > 2 ? 0.25 : 0, dt, 0.12);
        f.v += clamp((f.t > 5 ? 1.0 : 0) - f.v, -0.3 * dt, 0.15 * dt);
        f.s = Math.min(SLIP_M, (f.s >= 0 && f.t > dt * 1.5 ? f.s : 0) + f.v * dt);
        const [e, n] = [FLOAT_BUOY.e - Math.sin(f.lie) * (BUOY_BACK + f.s), FLOAT_BUOY.n - Math.cos(f.lie) * (BUOY_BACK + f.s)];
        this.put(e, n, wl, f.lie, dt, 0, 0);
        if (f.s >= SLIP_M - 0.01) {
          f.path = taxiOut(e, n, f.lie);
          f.s = 0;
          f.v = 0;
          this.go(f, 'taxiout');
        }
        return;
      }
      case 'taxiout': {
        const end = f.path![f.path!.length - 1]!.s;
        const left = end - f.s;
        this.throttle(0.24, dt, 0.2);
        const want = this.boatAhead() ? 0 : Math.min(S.taxi, Math.sqrt(2 * 0.3 * Math.max(0, left)) + 0.12);
        f.v += clamp(want - f.v, -0.5 * dt, 0.35 * dt);
        f.s += f.v * dt;
        this.placePath(f, wl, dt);
        if (f.s >= end - 0.02) {
          f.v = 0;
          const q = this.plane.pose;
          f.s = worldToRun(q.e, q.n)[0];
          this.go(f, 'runup');
        }
        return;
      }
      case 'runup': {
        // At the end of the run, her engine tried; and she waits there, turning over, while the run is not hers.
        // (A gull that sits it out for GULL_WAIT_S has had its say.)
        const clear = this.allowed && !this.hold(wl) && !(this.gullInRun(ctx) && this.waited < GULL_WAIT_S);
        this.put(...runToWorld(f.s, 0), wl, RUN.out, dt, 0, 0);
        if (f.t > 5 && !clear) {
          f.t = Math.min(f.t, 5.5);
          this.throttle(0.24, dt, 0.4);
          this.wait(dt, ctx);
          return;
        }
        this.throttle(f.t > 5 ? 1 : 0.24, dt, 0.4);
        if (f.t > 5 && !f.put) {
          f.put = true;
          this.say(ctx, 'runup');
        }
        if (f.t > 8) {
          this.go(f, 'run');
          // Down the wind she runs further, into it less.
          const tail = this.wind.e * SO + this.wind.n * CO;
          f.unstick = f.s + RUN_UP_M * clamp(1 + 0.03 * tail, 0.85, 1.12);
          this.say(ctx, 'run');
        }
        return;
      }
      case 'run': {
        this.throttle(1, dt, 0.5);
        const len = f.unstick - f.s;
        // Slow over the hump, then quicker as the floats come up on their steps.
        const acc = len > 0.5 ? (S.unstick * S.unstick - f.v * f.v) / (2 * len) : 1;
        f.v = Math.min(S.unstick, f.v + clamp(acc, 0.4, 3) * dt);
        f.s += f.v * dt;
        this.placeRun(f, wl, dt, 1);
        if (f.v >= S.unstick - 0.05 || f.s >= f.unstick) {
          this.go(f, 'climb');
          f.h = 0;
          this.hull.active = false;
          this.say(ctx, 'unstick');
        }
        return;
      }
      case 'climb': {
        this.throttle(f.h > 60 ? 0.75 : 1, dt, 0.2);
        f.v = Math.min(S.climb, f.v + 0.6 * dt);
        f.s += f.v * dt;
        // Held down a moment to gather way, then up.
        f.h += f.v * CLIMB * smooth(f.t / 5) * dt;
        this.placeAir(f, wl, dt, false, 1);
        if (f.s >= GONE_A) {
          this.say(ctx, 'gone');
          this.plane.active = false;
          this.flight = undefined;
          this.engine = 0;
          this.log[this.log.length - 1]!.went = this.clock;
          this.lastGap = nextGap(this.rng, this.hour(), this.lastGap);
          this.nextAt = this.clock + this.lastGap;
        }
        return;
      }
    }
  }

  // ------------------------------------------------------------------ where she is

  /** On the run's line in the air: `way` −1 coming in, 1 going out. */
  private placeAir(f: FloatFlight, wl: number, dt: number, fresh: boolean, way: 1 | -1 = -1): void {
    const [e, n] = runToWorld(f.s, 0);
    const d = f.s - f.aim;
    // Nose a little down on the glide, up in the flare; up in the climb.
    const pitch = way > 0 ? 0.03 + 0.09 * smooth(f.t / 3) : d > FLARE_M || f.phase !== 'in' ? -0.035 : 0.06 - 0.095 * (d / FLARE_M);
    this.put(e, n, wl + f.h, way > 0 ? RUN.out : RUN.out + Math.PI, dt, pitch, 0, fresh);
  }

  private placeRound(f: FloatFlight, wl: number, dt: number): void {
    const p = pathAt(f.path!, f.s, this.p);
    // A left-hand turn: her right wing up (the pose's roll is right side up).
    const bank = Math.atan((f.v * f.v * p.k) / G);
    this.put(p.e, p.n, wl + f.h, p.dir, dt, f.h < ROUND.h - 1 ? 0.07 : 0, -bank);
  }

  /** On the water on the run's line, up on her steps by her speed. */
  private placeRun(f: FloatFlight, wl: number, dt: number, way: 1 | -1): void {
    const [e, n] = runToWorld(f.s, 0);
    this.put(e, n, wl + riseAt(f.v), way > 0 ? RUN.out : RUN.out + Math.PI, dt, trimAt(f.v), 0);
  }

  private placePath(f: FloatFlight, wl: number, dt: number): void {
    const p = pathAt(f.path!, f.s, this.p);
    this.put(p.e, p.n, wl, p.dir, dt, 0, 0);
  }

  /** At her buoy: head to the stream and the wind, a line's length back from it, coming round as they do. */
  private placeMoored(f: FloatFlight, wl: number, dt: number, t: number): void {
    // While the launch is about she is held as she lies.
    if (this.launchPhase === 'lying' && f.t > 20) {
      const d = wrap(this.lieTo(t) - f.lie);
      f.lie = wrap(f.lie + clamp((d * dt) / 60, -0.02 * dt, 0.02 * dt));
    }
    if (this.launchPhase !== 'back' || !this.launchAstern) f.sheer += dt;
    const head = f.lie + 0.03 * Math.sin(f.sheer * 0.11) * smooth(f.sheer / 12);
    this.put(FLOAT_BUOY.e - Math.sin(head) * BUOY_BACK, FLOAT_BUOY.n - Math.cos(head) * BUOY_BACK, wl, head, dt, 0, 0);
  }

  /** Which way she lies at her buoy at a time (her nose's heading): to the stream, and an aeroplane's side also feels the wind. */
  lieTo(t: number): number {
    const s = this.stream(t);
    const e = s.e + this.wind.e * 0.03;
    const n = s.n + this.wind.n * 0.03;
    return Math.hypot(e, n) > 0.02 ? Math.atan2(-e, -n) : RUN.out + Math.PI;
  }

  private put(e: number, n: number, h: number, heading: number, dt: number, pitch: number, roll: number, fresh = false): void {
    if (fresh) {
      this.pitch = pitch;
      this.bank = roll;
      this.plane.teleport(e, n, h, heading, pitch, roll);
      return;
    }
    this.pitch += clamp(pitch - this.pitch, -0.12 * dt, 0.12 * dt);
    this.bank += clamp(roll - this.bank, -0.35 * dt, 0.35 * dt);
    this.plane.place(e, n, h, heading, this.pitch, this.bank);
    if (this.hull.active) this.hull.place(e, n, h, heading, this.pitch, 0);
  }

  /** A boat under way within a boat's length or two of where she is going on the taxi. */
  private boatAhead(): boolean {
    const p = this.plane.pose;
    const [e, n] = [p.e + Math.sin(p.heading) * 22, p.n + Math.cos(p.heading) * 22];
    return this.others().some((o) => o.active && !o.hidden && Math.hypot(o.pose.e - e, o.pose.n - n) < o.radius + 20);
  }

  // ------------------------------------------------------------------ the launch

  private layLaunch(t: number, wl: number, jump: boolean): void {
    const h = this.lieTo(t);
    const back = FLOAT_LAUNCH.length / 2 + 1.2;
    const m = this.launch;
    const d = jump ? 0 : wrap(h - m.pose.heading);
    const head = jump ? h : wrap(m.pose.heading + clamp(d / 60, -0.02, 0.02) / 60);
    const [e, n] = [LAUNCH_BUOY.e - Math.sin(head) * back, LAUNCH_BUOY.n - Math.cos(head) * back];
    if (jump) m.teleport(e, n, wl, head);
    else m.place(e, n, wl, head);
    this.launchV = 0;
  }

  /** A point of the aeroplane's frame in the world. */
  private ofPlane(x: number, z: number): [number, number] {
    const p = this.plane.pose;
    const [s, c] = [Math.sin(p.heading), Math.cos(p.heading)];
    return [p.e + x * c - z * s, p.n - x * s - z * c];
  }

  private stepLaunch(f: FloatFlight, dt: number, ctx: MoverContext): void {
    const wl = ctx.waterLevel;
    const m = this.launch;
    this.launchT += dt;
    switch (this.launchPhase) {
      case 'lying':
        this.layLaunch(ctx.t, wl, false);
        if (f.phase === 'moored' && f.t > 8 && f.t < 8 + 2 * dt) this.launchGoes('out');
        return;
      case 'out':
      case 'back': {
        const end = this.launchPath![this.launchPath!.length - 1]!.s;
        const left = end - this.launchS;
        const want = Math.min(this.launchAstern ? 1.3 : 3.2, Math.sqrt(2 * 0.3 * Math.max(0, left)) + 0.1, 0.4 + this.launchT * 0.5, 0.55 / Math.max(0.1, Math.abs(this.launchK)));
        this.launchV += clamp(want - this.launchV, -0.8 * dt, 0.5 * dt);
        this.launchS = Math.min(end, this.launchS + this.launchV * dt);
        const p = pathAt(this.launchPath!, this.launchS, this.p);
        this.launchK = p.k;
        m.place(p.e, p.n, wl, this.launchAstern ? wrap(p.dir + Math.PI) : p.dir);
        if (left > 0.05) return;
        if (this.launchAstern) {
          this.launchOn(f);
          return;
        }
        const there = this.launchPhase === 'out';
        this.launchPhase = there ? 'alongside' : 'lying';
        this.launchT = 0;
        this.launchV = 0;
        return;
      }
      case 'alongside': {
        const [e, n] = this.ofPlane(ALONGSIDE.x, ALONGSIDE.z);
        const p = m.pose;
        // Made fast: she goes as the aeroplane goes.
        const near = Math.min(1, this.launchT / 2);
        m.place(p.e + (e - p.e) * near, p.n + (n - p.n) * near, wl, wrap(p.heading + wrap(this.plane.pose.heading - p.heading) * near));
        if (this.launchT >= f.alongside) this.launchGoes('back');
        return;
      }
    }
  }

  /** The launch leaves its buoy or her side: stern first until it is clear, and then round (launchOn). */
  private launchGoes(way: 'out' | 'back'): void {
    const m = this.launch.pose;
    const astern = (z: number): [number, number] => [m.e - Math.sin(m.heading) * z, m.n - Math.cos(m.heading) * z];
    this.launchPath = way === 'out'
      ? smoothPath([[m.e, m.n], astern(9)], [0, 0])
      : smoothPath([[m.e, m.n], this.ofPlane(ALONGSIDE.x, 11), this.ofPlane(ALONGSIDE.x - 2, 21)], [0, 12, 0]);
    this.launchPhase = way;
    this.launchAstern = true;
    this.launchS = 0;
    this.launchT = 0;
    this.launchV = 0;
  }

  /** Backed off: ahead, and round to her side by way of her tail, or home to its own buoy; up to either from astern. */
  private launchOn(f: FloatFlight): void {
    const m = this.launch.pose;
    const of = (ahead: number, right: number): [number, number] => [m.e + Math.sin(m.heading) * ahead + Math.cos(m.heading) * right, m.n + Math.cos(m.heading) * ahead - Math.sin(m.heading) * right];
    const [lie, back] = [f.lie, FLOAT_LAUNCH.length / 2 + 1.2];
    if (this.launchPhase === 'out') {
      // Which side of her tail it comes from: round it at a distance if it is the starboard one.
      const p = this.plane.pose;
      const starboard = (m.e - p.e) * Math.cos(p.heading) - (m.n - p.n) * Math.sin(p.heading) > ALONGSIDE.x;
      const round = this.ofPlane(starboard ? 13 : -15, starboard ? 27 : 24);
      const side = (round[0] - m.e) * Math.cos(m.heading) - (round[1] - m.n) * Math.sin(m.heading) > 0 ? 1 : -1;
      const behind = (round[0] - m.e) * Math.sin(m.heading) + (round[1] - m.n) * Math.cos(m.heading) < 6;
      this.launchPath = smoothPath([[m.e, m.n], of(6, 0), ...(behind ? [of(6, side * 12)] : []), round, this.ofPlane(ALONGSIDE.x - 0.6, 22), this.ofPlane(ALONGSIDE.x, 9), this.ofPlane(ALONGSIDE.x, ALONGSIDE.z)], [0, 6, ...(behind ? [6] : []), 9, 7, 9, 0]);
    } else {
      const home: [number, number] = [LAUNCH_BUOY.e - Math.sin(lie) * back, LAUNCH_BUOY.n - Math.cos(lie) * back];
      const below: [number, number] = [home[0] - Math.sin(lie) * 16, home[1] - Math.cos(lie) * 16];
      // Round to port, away from her, down the stream past her tail, and up.
      const across = (below[0] - m.e) * Math.cos(m.heading) - (below[1] - m.n) * Math.sin(m.heading);
      const down = (below[0] - m.e) * Math.sin(m.heading) + (below[1] - m.n) * Math.cos(m.heading);
      this.launchPath = smoothPath([[m.e, m.n], of(6, 0), of(6, -13), of(Math.min(-14, down - 8), -13), of(Math.min(-14, down - 8), across), below, home], [0, 6, 6, 6, 6, 5, 0]);
    }
    this.launchAstern = false;
    this.launchS = 0;
    this.launchV = 0;
  }

  // ------------------------------------------------------------------ the gull

  /** Where a point is in her frame now (x, y, z). */
  private inFrame(p: V3): [number, number, number] {
    const q = this.plane.pose;
    const [s, c] = [Math.sin(q.heading), Math.cos(q.heading)];
    const [de, dn] = [p.e - q.e, p.n - q.n];
    const z = -(de * s + dn * c);
    return [de * c - dn * s, p.h - q.h + z * Math.sin(q.pitch), z];
  }

  /** The gull and the aeroplane this step: the propeller, the aeroplane at speed, the wash, and a rider put off. */
  private meet(f: FloatFlight, dt: number, ctx: MoverContext): void {
    this.washIn += dt;
    const g = ctx.gull!;
    const m = this.plane;
    if (Math.abs(g.pos.e - m.pose.e) > 40 || Math.abs(g.pos.n - m.pose.n) > 40) return;
    const [x, y, z] = this.inFrame(g.pos);
    const at = { e: g.pos.e, n: g.pos.n, h: g.pos.h };
    const [s, c] = [Math.sin(m.pose.heading), Math.cos(m.pose.heading)];
    const world = (ax: number, az: number, up: number): V3 => {
      const l = Math.hypot(ax, az, up) || 1;
      return { e: (ax * c - az * s) / l, n: (-ax * s - az * c) / l, h: up / l };
    };
    const P = FP.prop;
    const inProp = this.engine > 0.05 && Math.abs(z - P.z) < 0.42 && Math.hypot(x, y - P.y) < P.r + 0.28;
    const fast = f.v > 8 && f.phase !== 'taxi' && f.phase !== 'taxiout';
    const inBody = fast && !g.onFoot && this.touches(x, y, z);
    if ((inProp || inBody) && !f.struck) {
      f.struck = true;
      // Out to the side it is on and, from the propeller, back down the wash.
      ctx.emit({ type: 'float', what: 'strike', at, mover: m.id, dir: world(Math.sign(x || 1) * (inProp ? 0.8 : 0.5), fast ? -0.8 : 0.6, 0.25), prop: inProp });
      return;
    }
    // The engine opened up with the gull aboard, or any gull still aboard on the run: off behind.
    if (g.onFoot && (f.phase === 'run' || (f.phase === 'runup' && f.t > 5 && this.engine > 0.5)) && Math.abs(x) < 9.6 && z > -7 && z < 7 && y > 0 && y < 6.5) {
      const push = world(Math.sign(x || 1) * 0.3, 1, 0.45);
      const v = 9;
      ctx.emit({ type: 'float', what: 'putoff', at, mover: m.id, push: { e: push.e * v, n: push.n * v, h: push.h * v } });
      return;
    }
    // The wash: behind the propeller while it is pulling, wider and weaker as it goes.
    if (this.engine > 0.45 && z > P.z && z < 26 && this.washIn >= 0.4) {
      const r = 2 + 0.09 * (z - P.z);
      const off = Math.hypot(x, y - P.y);
      if (off < r && !g.onFoot) {
        this.washIn = 0;
        ctx.emit({ type: 'float', what: 'wash', at, mover: m.id, away: world(0.15 * Math.sign(x || 1), 1, 0), close: clamp((1 - z / 26) * this.engine, 0, 1) });
      }
    }
  }

  /** Whether a gull's middle at a place in her frame is against her (a hand's room all round her plan). */
  private touches(x: number, y: number, z: number): boolean {
    const pad = 0.3;
    return this.hull.shape.boxes.some((b) => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad && z > b.z0 - pad - 0.4 && z < b.z1 + pad + 0.4);
  }
}

/** How far she drifts back off the buoy before she turns out (m). */
const SLIP_M = 12;

/** How far the floats have come up at a speed (m), and how her nose rides: up over the hump, then level on the steps. */
export const riseAt = (v: number): number => 0.42 * smooth((v - 5) / 14);
export const trimAt = (v: number): number => 0.075 * smooth((v - 3) / 6) * (1 - 0.65 * smooth((v - 11) / 9));

/** A rounded path that never asks a corner for more room than its two pieces have. */
export function smoothPath(pts: readonly (readonly [number, number])[], radii: readonly number[]): PathPoint[] {
  const len = (i: number) => Math.hypot(pts[i + 1]![0] - pts[i]![0], pts[i + 1]![1] - pts[i]![1]);
  const fit = radii.map((r, i) => {
    if (i === 0 || i === pts.length - 1 || !r) return 0;
    const d0 = Math.atan2(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    const d1 = Math.atan2(pts[i + 1]![0] - pts[i]![0], pts[i + 1]![1] - pts[i]![1]);
    const k = Math.tan(Math.abs(wrap(d1 - d0)) / 2);
    const room = Math.min(len(i - 1) * (i === 1 ? 0.98 : 0.49), len(i) * (i === pts.length - 2 ? 0.98 : 0.49));
    return Math.min(r, room / Math.max(1e-3, k));
  });
  return roundedPath(pts, fit, 0.5);
}

/** From where she comes off the run (a) to her buoy, up to it on the heading she will lie on. */
export function taxiIn(a: number, lie: number): PathPoint[] {
  const m: [number, number] = [FLOAT_BUOY.e - Math.sin(lie) * BUOY_BACK, FLOAT_BUOY.n - Math.cos(lie) * BUOY_BACK];
  const lead: [number, number] = [m[0] - Math.sin(lie) * 46, m[1] - Math.cos(lie) * 46];
  const [la, lx] = worldToRun(lead[0], lead[1]);
  const across = Math.min(la, a - 26);
  return smoothPath([runToWorld(a, 0), runToWorld(across, 0), runToWorld(across, Math.min(lx, 60)), lead, m], [0, 26, 30, 26, 0]);
}

/** From off her buoy, turning short of it, back to the run and round to its end, her nose to the sea. */
export function taxiOut(e: number, n: number, lie: number): PathPoint[] {
  const p1: [number, number] = [e + Math.sin(lie) * 26, n + Math.cos(lie) * 26];
  const [a1] = worldToRun(p1[0], p1[1]);
  const a = clamp(a1, 185, 225);
  return smoothPath([[e, n], p1, runToWorld(a, 40), runToWorld(a, 0), runToWorld(a + 34, 0)], [0, 24, 30, 30, 0]);
}

/** The circuit she flies when sent round, from `a` on the approach: left-handed, over the Range, and back onto the line. */
export function roundPath(a: number): PathPoint[] {
  const { r, out } = ROUND;
  const pts: [number, number][] = [runToWorld(a, 0), runToWorld(a - 40 - r, 0), runToWorld(a - 40 - r, 2 * r), runToWorld(out + r, 2 * r), runToWorld(out + r, 0), runToWorld(out - 1, 0)];
  return roundedPath(pts, [0, r, r, r, r, 0], 2);
}

/** The angle a propeller stands at after so many turns (rad). */
export const propAngle = (turned: number): number => (turned % 1) * TAU;
