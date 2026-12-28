import * as THREE from 'three';
import { setParkedShade } from './ground67/parked'; // handoff: (paving)
import { streetWallRings } from './layout67/kingswearStreetWalls'; // Gull Britannia: (kingswear7, O-83)
import { plotWallRings } from './layout67/plotWalls'; // Gull Britannia: (plots12, H-2)
import { gardenWallRings } from './kingswearShore'; // Gull Britannia: (kingswear7, O-83)
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAR_TRIM, carParts, type CarType } from './carShape';
import { ACT, childScale, dissolveBesideCamera, dressAs, dressPerson, GARRISON, HAIR, optionOf, PeopleDraw, peopleIdle, peopleTime, statureScale, type DrawnPerson } from './people';
import { G, GAIT_FLOATS } from './gait';
import { Footwork, stepped, type Stepping } from './footwork';
import { Answers } from './answers';
import { Gaze } from './gaze';
import { EVEN, headCarried, mannerOf, walkTurns, type Manner } from './manner';
import { carryInto, IDLE_FLOATS, idleExtra, idleInto, idlePose, packTurns, type Carry, type IdleKind, type IdleWho } from './idle';
import { createRng } from '../sim/math/rng';
// Gull Britannia: the street of 1967 (src/render/period/).
import { Fleet } from './period/fleet';
import { furnitureGeometry, HEADLINES, placardSheet, placardTexture } from './period/furniture';
import { mergeParts, paintMaterial } from './period/geom';
import { clearOfBuildings, clearOfMissions, FERRY_QUEUES, FERRY_SLIPS, ferryQueue, footprintHalf, footprintsMeet, garrisonMotors, newGroundCars, notParked, PARKED_HALF, parkedMix, planStreet, QUEUE_DRY_ODN, restOn, wheelsOf, type Placement, type StreetPlan } from './period/street';
// Gull Britannia (agent townsfolk): the seaside Saturday where a gull flies (src/render/period/crowd.ts).
import { arrangeCrowd, DO, inAreas, LOOK, keepAboveTide, keepBehindQuays, keepOffTracks, nearBusy, planCrowd, planOccasion, rowsOf, type ClearArea, type CrowdProp } from './period/crowd';
import { crowdPropsGeometry, DOG_AT } from './period/crowdProps';
import { placeRng, streamBase } from './period/streams'; // Gull Britannia: (the lead)
import { TankPatrol } from '../gull/game/tankPatrol'; // Gull Britannia: (the lead) where the tank's hull ever goes
import moverShapes from '../gull/game/moverShapes.json'; // Gull Britannia: (the lead)
import { kingswearPlatformFolk } from './period/platformFolk';
import { YARD_HANDS, YARD_HANDS_GROUP } from './period/yardHands'; // Gull Britannia: (noss2)
import { COAL_LORRY, GOODS_HANDS, GOODS_HANDS_GROUP, WHARF_PATH } from './layout67/goodsPlan'; // Gull Britannia: (goods)
import { LOOKOUT_GROUP, LOOKOUTS } from './period/lookouts'; // Gull Britannia: (the lead, O-47)
import { BATTERY_CREW, BATTERY_CREW_GROUP, crewAt } from '../gull/game/battery'; // Gull Britannia: (battery) the batteries' crews
import { MARKET_FOLK_GROUP, marketAt, marketFolk } from '../gull/game/market'; // handoff: (market) the market day's people
import { CHECKPOINT_GROUP, CHECKPOINTS, checkpointSpots } from '../gull/game/checkpoints'; // Gull Britannia: (the lead, O-59)
import { ARMED_SEED, PATROL, PATROL_BEATS } from './period/patrols'; // Gull Britannia: (the lead, O-39)
import { BAND, BAND_GROUP, BAND_LOOK, BANDSMEN, bandsmanAt } from './period/band'; // Gull Britannia: (the lead, O-43)
import { BAND_STILL, bandGait, bandPose, type BandMoment } from './period/bandPlay'; // Gull Britannia: (the lead, O-82)
import { DogTails } from './period/streetDog'; // Gull Britannia: (fauna)
import { BandProps } from './period/bandProps'; // Gull Britannia: (the lead, O-82)
import { HELD, HeldProps, type HeldPlan } from './period/heldProps'; // Gull Britannia: (the lead, O-79's last part)
import { ADDITION_FOLK, ADDITION_GROUP, additionFolkAt } from '../gull/game/additions67'; // Gull Britannia: (enrich, O-98)
import { COLLEGE_GUARD, COLLEGE_GUARD_GROUP } from './period/collegeGuard'; // Gull Britannia: (ramparts, O-72)
import { inEstate } from './green/grounds'; // Gull Britannia: (ramparts, O-72)
import { kingswearPlatform } from './landmarks67/kingswear'; // Gull Britannia: (the lead) the goods shed's place
import { goodsShedRing } from './landmarks67/kingswearYard'; // Gull Britannia: (the lead)
import { kingswearTrackPlan } from './layout67/kingswearTrack'; // Gull Britannia (kingswear5)
import { inKingswear } from './layout67/plan'; // Gull Britannia (kingswear5)
import type { RailwayFeatures } from '../sim/env/railway';
import { flagMotionReduced } from './flagMotion';
import { GARRISON_GREEN, TANK_GUN, VEHICLE, VEHICLES, vehicleParts, type VehicleId } from './period/vehicles';

/**
 * Street life: the roads and footways (OSM via Overture, public/geo/roads.json) drawn on the ground, cars
 * driving on them (on the left) and parked in the town streets, and people walking the footways and
 * pavements and standing on the quays and pontoons. The roads are data (S); their widths, and all the cars
 * and people (numbers, colours, speeds, where they go), are illustrative (E).
 */

/** roads.json: class code (manifest `roads.classes`), polyline [e, n][] (local metres), name. */
export interface RoadsData {
  roads: { c: string; l: [number, number][]; n?: string }[];
}

/** Carriageway or path width by class (m, E). */
export const ROAD_WIDTH: Record<string, number> = { p: 6.5, s: 6, t: 5.5, u: 4.5, r: 4.5, l: 4, v: 3, w: 4, f: 1.8, x: 1.5 };
/** Classes cars drive on, with a town speed for each (m/s, E: 30 mph on the A379, 20 mph in the streets). */
export const CAR_SPEED: Record<string, number> = { p: 12, s: 10, t: 9, u: 8, r: 7, l: 4.5 };
/** Classes people walk on: footways, pedestrian streets and steps; and the pavements of town streets. */
const WALK = new Set(['f', 'w', 'x']);
const PAVEMENT = new Set(['r', 'l', 't', 's', 'p']);
/** Gull Britannia: (people) how many walk the town's pavements and paths, on both presets (they are solid). */
export const WALKERS = 300;
/** Gull Britannia: how fast a walker crosses to where the pavement goes (m/s sideways). */
const SIDESTEP_MPS = 1;
/** Gull Britannia: (the lead) how fast a walker's feet rise or fall with the ground (m/s). */
const CLIMB_MPS = 1.5;
/** Gull Britannia: (the lead) feet this far above what is drawn under them are in the air (m). */
export const FEET_UP_M = 0.25;
/** Gull Britannia: (ends) how far a footpath's walker is looked for on the drawn strip (m): its line's spikes reach 4. */
const PATH_SNAP_M = 6;
/**
 * Gull Britannia: (look3, review 4 U-14) feet this far below the ground as drawn are in it (m), up to SUNK_MAX_M: a
 * pavement the road network has and the picture has not can lie under the bank beside a lane (the standers by Royal
 * Avenue Gardens were up to two-thirds of a metre into the grass). Deeper than that is a cellar or a cutting: left alone.
 */
export const FEET_DOWN_M = 0.08;
const SUNK_MAX_M = 1.2;
const KERB_UP_M = 0.3;
/** The two towns, where most cars park and people walk (local metres, E). */
export const TOWNS = [
  { name: 'Dartmouth', eMin: -720, eMax: -180, nMin: -40, nMax: 1000 },
  { name: 'Kingswear', eMin: -60, eMax: 420, nMin: -220, nMax: 420 },
] as const;
const inTown = (e: number, n: number) => TOWNS.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax);

// Gull Britannia: the cars of 1967 by their share of the street (docs/1967/wheels.md §3), each in its period paints
// (src/render/period/vehicles.ts); the townspeople by look: men in jackets, women, shirtsleeves and children, uniforms.
const CAR_MIX = VEHICLES.filter((v) => v.kind === 'car').map((v) => ({ id: v.id, weight: v.weight }));
const LOOK_SHARE = [0.34, 0.38, 0.22, 0.06];

function pick<T extends string>(rng: { next(): number }, items: readonly { id: T; weight: number }[]): T {
  const total = items.reduce((a, b) => a + b.weight, 0);
  let r = rng.next() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it.id;
  }
  return items[items.length - 1]!.id;
}
const pickOf = (rng: { next(): number }, list: readonly number[]) => list[Math.floor(rng.next() * list.length)]!;
const pickLook = (rng: { next(): number }) => Number(pick(rng, LOOK_SHARE.map((w, i) => ({ id: String(i), weight: w }))));
const paintFor = (rng: { next(): number }, id: VehicleId) => pickOf(rng, VEHICLE[id].paints);

/**
 * Gull Britannia: (warfleet) which of two roads, one over the other, someone or something is on: the one whose level is
 * nearest `h`, or failing that the one that runs along (de, dn). As src/render/roads.ts `RoadLevel`.
 */
export interface RoadUnder {
  h?: number;
  de?: number;
  dn?: number;
}

interface Seg {
  c: string;
  pts: [number, number][];
  /** Cumulative length at each point. */
  cum: number[];
  len: number;
  /** Node keys at the two ends (for the road graph). */
  a: string;
  b: string;
}

function makeSeg(c: string, l: [number, number][]): Seg {
  const cum = [0];
  for (let i = 1; i < l.length; i++) cum.push(cum[i - 1]! + Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]));
  const key = (p: [number, number]) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  return { c, pts: l, cum, len: cum[cum.length - 1]!, a: key(l[0]!), b: key(l[l.length - 1]!) };
}

/** Point and unit direction at distance s along a segment. */
export function along(seg: Seg, s: number): { e: number; n: number; de: number; dn: number } {
  const x = Math.max(0, Math.min(seg.len, s));
  let i = 1;
  while (i < seg.cum.length - 1 && seg.cum[i]! < x) i++;
  const p0 = seg.pts[i - 1]!;
  const p1 = seg.pts[i]!;
  const l = seg.cum[i]! - seg.cum[i - 1]! || 1;
  const f = (x - seg.cum[i - 1]!) / l;
  return { e: p0[0] + (p1[0] - p0[0]) * f, n: p0[1] + (p1[1] - p0[1]) * f, de: (p1[0] - p0[0]) / l, dn: (p1[1] - p0[1]) / l };
}

/**
 * Gull Britannia: (the lead; owner, 15 December 2026: "traffic should be smoother when changing direction") a walking
 * route's point with its corners rounded: the mean of its line WALK_ROUND_M each way (its two ends, and the middle
 * twice), and the way it runs there as the chord between those ends, which comes round as the walker walks and never
 * at once. On the line itself someone 3 m out from it was moved a metre sideways in one frame at a bend of twenty
 * degrees, and turned with it.
 */
export const WALK_ROUND_M = 2;
export function alongRounded(seg: Seg, s: number): { e: number; n: number; de: number; dn: number } {
  const m = along(seg, s);
  const a = along(seg, s - WALK_ROUND_M);
  const b = along(seg, s + WALK_ROUND_M);
  const de = b.e - a.e;
  const dn = b.n - a.n;
  const l = Math.hypot(de, dn);
  if (l < 0.05) return m;
  m.e = (a.e + 2 * m.e + b.e) / 4;
  m.n = (a.n + 2 * m.n + b.n) / 4;
  m.de = de / l;
  m.dn = dn / l;
  return m;
}

// ------------------------------------------------------------------ models

function merge(parts: { geo: THREE.BufferGeometry; colour: number }[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  for (const { geo, colour } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.computeVertexNormals();
    const c = new THREE.Color().setHex(colour, THREE.SRGBColorSpace);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const box = (w: number, h: number, l: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, l).translate(x, y, z);

/**
 * A car, bow to -z (src/render/carShape.ts: a hatchback unless asked for another kind); the body takes the instance
 * colour, the glass, tyres, bumpers and lights keep their own.
 */
export function carGeometry(type: CarType = 0): THREE.BufferGeometry {
  return merge(carParts(type, true).map((p) => ({ geo: p.geo, colour: p.role === 'body' ? 0xffffff : CAR_TRIM[p.role] })));
}

// ------------------------------------------------------------------ cars and people

interface Mover {
  seg: number;
  dir: 1 | -1;
  s: number;
  v: number;
  /** Sideways offset from the centreline, metres to the left of travel. */
  side: number;
  phase: number;
  /** Stature (of 1.68 m), for walkers. */
  scale?: number;
  /** Half the wheelbase (m), for vehicles: where the road is read under its axles. */
  halfBase?: number;
  /** Gull Britannia: a walker's place across the road now (m left of the segment's own direction), once drawn. */
  across?: number;
  /** Gull Britannia: (the lead) how far out from the road's line they mean to be (walkers), and where that was worked out. */
  want?: number;
  wantS?: number;
  wantKey?: number;
  /** Gull Britannia: (the lead) a walker's height as last drawn (m ODN). */
  y?: number;
  /** Gull Britannia: (people) how far they walk before their footway is worked out afresh (m; unset 0.5). */
  wantEvery?: number;
}

export interface StreetLifeOptions {
  roads: RoadsData;
  groundAt: (e: number, n: number) => number;
  /** The road surface at (e, n) (carriageway or pavement top), where there is a road: cars and walkers stand on it. */
  // Gull Britannia: (warfleet) `level`: which road, where one crosses over another (RoadNetwork.surfaceAt).
  surfaceAt?: (e: number, n: number, level?: RoadUnder) => number | undefined;
  /**
   * Gull Britannia: the top of a parking apron at (e, n), where there is one (src/render/roads.ts): what stands there
   * stands on it. Kept apart from `surfaceAt`, from which the people's plan decides who may stand where: an apron
   * must not move anyone.
   */
  apronAt?: (e: number, n: number) => number | undefined;
  // Gull Britannia: '1967' — fewer cars, in period colours.
  era?: '1967';
  /** Places people stand: quays (fixed, at their deck) and pontoons (floating). */
  standing?: { e: number; n: number; floating: boolean; deck: number }[];
  /** Ferry landings: where a queue forms (e, n, m) and the way to the boat (unit de, dn). */
  queues?: { e: number; n: number; de: number; dn: number }[];
  detail?: 'high' | 'low';
  seed?: number;
  /** Gull Britannia (agent figures2): turn the crowd to one another (period/crowd.ts arrangeCrowd); false for the plan as planned (tests). */
  arrange?: boolean;
  /** Places nobody walks (a building's inside, the river side of a sea wall): walking routes stop at them. */
  keepOut?: (e: number, n: number) => boolean;
  // handoff: (surfaces) the buildings' outlines, so that no parked vehicle stands in a house (src/render/period/street.ts).
  /** Building outlines (e, n): a parked vehicle that overlaps one is slid along its kerb clear of it, or left out. */
  buildings?: readonly (readonly (readonly [number, number])[])[];
  // Gull Britannia (agent townsfolk): the set-dressing's pieces (deckchairs to sit in, pots for the fishermen, and
  // everything else to keep out of), and where the floating pontoons are (for the queues on them).
  dressing?: readonly { kind: string; e: number; n: number; h: number; yaw: number }[];
  /**
   * Gull Britannia (ends): the map's railway (after src/gull/view/era1967.ts), for the people on Kingswear's platform
   * (./period/platformFolk.ts). None without it.
   */
  railway?: RailwayFeatures;
  floatingAt?: (e: number, n: number) => boolean;
  // Gull Britannia: (the lead; owner, 10 Dec 2026: "People are walking in mid-air at times") what people's feet need
  // to know of the picture. All four are the scene's own (src/render/dart.ts); without them the street is as it was.
  /** The bare ground as it is drawn (m ODN: the grid's points drawn up to the walls), where `groundAt` is the grid's own slope. */
  feetAt?: (e: number, n: number) => number;
  /** How far out from a road's line someone on foot goes, on the side towards (le, ln) (src/render/roads.ts footway). */
  footwayAt?: (e: number, n: number, le: number, ln: number) => number | undefined;
  /**
   * Gull Britannia: (ends) the nearest place inside a footpath's drawn strip (src/render/roads.ts pathLane): someone
   * walking a footpath keeps to the strip as it is drawn, which cuts the corners of the map's line.
   */
  pathLaneAt?: (e: number, n: number, reach?: number) => { e: number; n: number; h: number } | undefined;
  /** Gull Britannia: (edge) where the tide reaches (src/gull/game/tideMask.ts): nobody stands there under QUEUE_DRY_ODN. */
  tidal?: (e: number, n: number) => boolean;
  /** The quay walls' faces (land on the left going along each): nobody stands outside one, or in its coping. */
  quays?: readonly { line: readonly (readonly [number, number])[] }[];
  /** A fixed jetty's deck (m ODN) at (e, n): who stands on one is not at a quay's edge. */
  deckAt?: (e: number, n: number) => number | undefined;
}

/** Gull Britannia: (people) a person as the game has them now: where, facing (compass), and their pose (ACT, gait phase and rate; unset: their own). */
/**
 * Gull Britannia: (garrison) where the game has the garrison's tank now, with its tracks' phase (0 to 2); (the lead,
 * O-30) its turret's traverse from the bow (rad, clockwise from above), its gun's elevation (rad) and its recoil (1 at
 * the shot, running out to 0).
 */
export interface TankDrawn {
  e: number;
  n: number;
  h: number;
  heading: number;
  pitch: number;
  phase: number;
  traverse?: number;
  elevation?: number;
  recoil?: number;
}
/** How far the gun comes back at the shot (m). */
const TANK_RECOIL_M = 0.32;

export interface PersonDrawn {
  e: number;
  n: number;
  h: number;
  facing: number;
  act?: number;
  phase?: number;
  rate?: number;
}

/** Gull Britannia: (manner) grey hair, among ./people.ts HAIR: somebody old, whose walk is an old person's. */
const GREY = 4;
/** Gull Britannia: (standing) those of a group within this of each other (m) talk together. */
const TALK_M = 2.2;
/** ... how long the idle pose takes to come in and to go (s), and the cosine off the camera's way beyond which nobody is worked. */
const IDLE_IN_S = 0.6;
const IDLE_OUT_S = 0.25;
const IDLE_SEEN = 0.35;
/** The chess players of Royal Avenue Gardens (src/gull/game/additions67.ts). */
const CHESS_GROUP = ADDITION_GROUP + [...new Set(ADDITION_FOLK.map((x) => x.of))].indexOf('chess');
/** Gull Britannia: (the lead, O-82) the band's instruments are moved with their players within this of the camera (m). */
const BAND_PROPS_M = 160;

/** One person standing, sitting or waiting (not walking): where, facing (compass), drawn as, cleared with (group). */
interface Still {
  e: number;
  n: number;
  y: number;
  floating: boolean;
  facing: number;
  person: DrawnPerson;
  group: number;
  /** 0…1: the share of daylight below which they have gone home. */
  home: number;
  cleared: boolean;
  /**
   * Gull Britannia (agent parade2): the operation whose occasion this person turned out for ('m2'): drawn only while
   * it is played, never cleared by it; `stir` is how they move when it goes wrong (an act, or undefined to stay put).
   */
  occasion?: string;
  stir?: number;
  act0?: number;
  /** Gull Britannia (agent figures2): one of a ferry queue (a queue is a line by nature). */
  queue?: boolean;
}

/** Nobody stands on bare ground lower than this (m ODN, src/render/dart.ts WALK_DRY_ODN): the river's edge at springs. */
const DRY_ODN = 2.3;
/** Gull Britannia: how far a road's level may be over the drawn ground under a person standing on it (m). */
const STAND_OVER_M = 0.6;
/**
 * Gull Britannia: (the lead) how near the tank's hull a person of the crowd may be stood, body and all (m): a body of
 * 0.3 m, and 0.3 m to spare for an arrangement that turns a group or a stander who is shooed a step.
 */
const TANK_CLEAR_M = 0.6;
/** Gull Britannia (agent figures2): within this of the camera (m), people are drawn in their close form (people.ts `fine`). */
export const CLOSE_RANGE = 7;

const pathLength = (pts: readonly [number, number][]) => {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return len;
};

/**
 * A walking route split where it (or a walker on either side of it, `side` m off the line) enters a keep-out:
 * the pieces that stay clear, each long enough to walk (3 m).
 */
export function splitWalkable(pts: readonly [number, number][], keepOut: (e: number, n: number) => boolean, side: number, step = 0.5): [number, number][][] {
  const out: [number, number][][] = [];
  let run: [number, number][] = [];
  const close = () => {
    let len = 0;
    for (let i = 1; i < run.length; i++) len += Math.hypot(run[i]![0] - run[i - 1]![0], run[i]![1] - run[i - 1]![1]);
    if (run.length >= 2 && len > 3) out.push(run);
    run = [];
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const [ae, an] = pts[i]!;
    const [be, bn] = pts[i + 1]!;
    const len = Math.hypot(be - ae, bn - an);
    if (len < 1e-6) continue;
    const ue = (be - ae) / len;
    const un = (bn - an) / len;
    const k = Math.max(1, Math.ceil(len / step));
    for (let q = i === 0 ? 0 : 1; q <= k; q++) {
      const e = ae + ue * len * (q / k);
      const n = an + un * len * (q / k);
      const blocked = keepOut(e, n) || keepOut(e - un * side, n + ue * side) || keepOut(e + un * side, n - ue * side);
      if (blocked) close();
      else run.push([e, n]);
    }
  }
  close();
  return out;
}


/**
 * Gull Britannia: (the lead, O-37; owner, 14 Dec 2026: "There is a random building in the road running alongside
 * coronation park") Outlines that are no longer built (src/gull/view/era1967.ts LATER_AT) and still keep the moving
 * traffic off the road they lay in. Taking the sliver of an outline out of the middle of the road beside Coronation
 * Park opened that road to the traffic, and with it re-dealt all 58 vehicles (seeded picks over the roads driven) and
 * gave the garrison's tank a new round, on which it met a kerb, a man standing and no way home in File 3
 * (tests/gull/tankPatrol.test.ts). So that road stays as it was to whatever drives, until the roads are next worked on
 * with the tank's round and the traffic's tests in hand (reports/backlog.md, O-16).
 */
export const ROAD_GHOSTS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [-343.3, 739.9],
    [-343.5, 739.1],
    [-328, 731.7],
    [-327.6, 732.4],
  ],
];

/**
 * Gull Britannia: (noss2) the same for the walkers: the 4 m of the marina's walkway on the point at Noss that a walker could
 * have been dealt to, and the 39 m of footway across the railway there where the track's bridge is. The walkers are seeded picks over the routes' lengths, and taking the first out with the marina re-dealt
 * two of them in the middle of Dartmouth. So each keeps its place in the draw (after the route that begins at `after`, the one
 * before it in the list); nobody is dealt to one (tests/gull/noss2.test.ts).
 */
export const WALK_GHOSTS: readonly { after: readonly [number, number]; c: string; l: readonly (readonly [number, number])[] }[] = [
  { after: [-442.6, 4248.8], c: 'f', l: [[-268, 2135.1], [-267.2, 2139.0111]] },
  { after: [-30.2, 1781.9], c: 'f', l: [[-17.3, 1919.5], [-47.9, 1936.8], [-46.7, 1940.8]] },
];

/** Moving and parked vehicles, street furniture and people. Seeded, so a screenshot is the same each time. */
/** Gull Britannia: (crew) the most who are ever drawn aboard the river's vessels at once (tests/gull/crew.test.ts). */
export const ABOARD_MAX = 120;

/** Gull Britannia: (crew) what the street gives whoever draws those aboard (`StreetLife.aboardFrom`): the frame it is, and where to put them. */
export interface AboardFrame {
  time: number;
  dt: number;
  eye: THREE.Vector3;
  /** How far before the camera a point `d` from the eye is, less what its angle allows: behind it, less than nought. */
  before: (dx: number, dy: number, dz: number) => number;
  calm: boolean;
  waterLevel: number;
  /** The near form's reach (m). */
  near: number;
  /** One person, their feet at (x, y ODN, z = −north), facing compass `yaw`, `d2` from the eye. */
  person: (p: DrawnPerson, x: number, y: number, z: number, yaw: number, d2: number) => void;
  /** Thing `i` of `Aboard.things` with whoever has it, or not drawn. */
  thing: (i: number, x: number, y: number, z: number, yaw: number, carry?: Carry) => void;
  hide: (i: number) => void;
}
export interface Aboard {
  things: readonly HeldPlan[];
  draw(f: AboardFrame): void;
}

/** Gull Britannia: (the lead, O-59) the room each of a permit check's people is given by the street (m). */
const PERMIT_ROOM_M = 0.3;

export class StreetLife {
  readonly fixed = new THREE.Group();
  readonly floating = new THREE.Group();
  private readonly segs: Seg[];
  private drive: number[];
  private readonly walk: number[];
  private readonly byNode = new Map<string, number[]>();
  private readonly cars: Mover[] = [];
  private readonly walkers: Mover[] = [];
  // Gull Britannia: every vehicle, moving or parked, in one batch (src/render/period/fleet.ts); the first
  // `cars.length` instances move.
  private readonly fleet: Fleet;
  private readonly parkedCount: number;
  /** Gull Britannia: where the parked vehicles stand (e, n), and where the people stand still, for the tests. */
  readonly parkedAt: readonly (readonly [number, number])[];
  // Gull Britannia (agent townsfolk): everyone, walking or still, drawn by one PeopleDraw (near and far forms).
  private readonly people: PeopleDraw;
  private readonly walkerLook: DrawnPerson[] = [];
  /** Gull Britannia: (the lead, O-39) where the garrison's patrols begin among the walkers: pairs from here on. */
  private patrolFrom = 0;
  private readonly still: Still[] = [];
  private readonly crowdProps: CrowdProp[] = [];
  /** The crowd's things: a group of its own, since the town's tiler may cut the merged mesh in it into tiles. */
  private readonly propsGroup = new THREE.Group();
  private propsMaterial?: THREE.Material;
  // Gull Britannia: (the lead, O-82) the band plays: where the tune is, the five's places among those standing
  // (BANDSMEN's order; -1 with no bandstand), and their instruments, which move with them.
  private bandMoment: BandMoment = BAND_STILL;
  private bandStill: number[] = [];
  private bandProps?: BandProps;
  /** Gull Britannia: (fauna) the dogs' tails, in the crowd's mesh. */
  private dogTails?: DogTails;
  /** Gull Britannia: (the lead) what is carried in the hand (./period/heldProps.ts), and for each of those standing, which thing is theirs (or −1). */
  private heldProps?: HeldProps;
  private heldOf = new Int32Array(0);
  private cleared: readonly ClearArea[] = [];
  /**
   * Gull Britannia: (the lead, O-59) whoever of the permit checks' plan (../gull/game/checkpoints.ts) the street
   * could not stand where the plan has them: none, on the real town (tests/gull/permits.test.ts).
   */
  readonly permitsLeftOut: string[] = [];
  private drawnFoot?: (e: number, n: number) => number | undefined;
  /** Gull Britannia: (edge) where somebody may stand by themselves, and what a queue keeps clear of (keepAboveTide). */
  private placing?: () => { stand: (e: number, n: number, room: number) => number | undefined; clear: (e: number, n: number) => boolean };
  /** Gull Britannia: (edge) how many were moved up out of the tide's reach, and how many had nowhere to go. */
  fromTide = { moved: 0, left: 0 };
  /** Gull Britannia (agent parade2): the occasion turned out for now (its people drawn), and whether it has gone wrong. */
  private occasion?: string;
  private stirred = false;
  /** How many people the occasions have, for the tests. */
  occasionCount = 0;
  private waterLevel = 0;
  private readonly sv = new THREE.Vector3(1, 1, 1);
  /** (people) A person as the game poses them, written afresh for each one drawn. */
  private readonly posed: DrawnPerson = { look: 0, scale: 1, r: 1, g: 1, b: 1, tone: [0, 0, 0], phase: 0, rate: 0, act: 0, seed: 0 };
  private readonly eu = new THREE.Euler();
  /** Gull Britannia: (warfleet) the way the vehicle being stood is going, for `roadUnder`: which road, on a bridge or under it. */
  private readonly going = { de: 0, dn: 0 };
  private readonly roadUnder = (e: number, n: number): number => this.heightAt(e, n, this.going);
  /** (figures2) What arrangeCrowd did to the crowd: people turned, moved, and singles paired. */
  arranged = { turned: 0, moved: 0, paired: 0, behindQuays: 0, offTracks: 0 };
  private counts0: { activities: Record<string, number>; furniture: number; buses: number; scenes: Record<string, number> } = { activities: {}, furniture: 0, buses: 0, scenes: {} };
  private readonly rng;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly sc = new THREE.Vector3(1, 1, 1);
  private lastTime?: number;
  private daylight = 1;
  private readonly lastLod = new THREE.Vector3(Infinity, 0, 0);
  /** The fixed street as planned (src/render/period/street.ts), for tests and the studio. */
  readonly plan: StreetPlan;
  /** Parked vehicles that stood in a building: slid clear along the kerb, or left out (handoff: (surfaces)). */
  readonly vehiclesFitted = { moved: 0, dropped: 0, onBends: 0, offGround: 0, forQueues: 0, forTank: 0, forGarrison: 0 };
  /** Gull Britannia: (motors) the garrison's vehicles as parked (GARRISON_MOTORS), for the tests. */
  garrisonParked: readonly (Placement<VehicleId> & { why: string })[] = [];
  /** Gull Britannia: (ground11) the New Ground's cars as parked (NEW_GROUND_CARS), for the tests. */
  newGroundParked: readonly (Placement<VehicleId> & { paint: number })[] = [];
  /** Gull Britannia: (motors) the town's parked cars that gave way to them, as planned (for the tests and the report). */
  readonly garrisonDisplaced: { id: VehicleId; e: number; n: number }[] = [];
  /**
   * How each parked vehicle rests (restOn), for the tools and the tests: one that is `notParked` (a wheel off the
   * ground by more than REST_OFF, or `tip`, the roll the ground alone gives it, over REST_TIP) is not drawn.
   */
  readonly parkedRest: { id: VehicleId; e: number; n: number; yaw: number; pitch: number; roll: number; tip: number; off: number; h: number }[] = [];
  /** Gull Britannia: (movers) each moving vehicle as planned: its kind, road, way, place and speed. */
  private readonly trafficStart: { id: VehicleId; seg: number; dir: 1 | -1; s: number; v: number; halfBase: number }[] = [];
  /** Gull Britannia: (garrison) the tank's place in the fleet, and where the game has it now (garrisonFrom). */
  private tankIndex = -1;
  private turretIndex = -1;
  private gunIndex = -1;
  private readonly tm = new THREE.Matrix4();
  private readonly tm2 = new THREE.Matrix4();
  private garrison?: () => TankDrawn | undefined;
  /** Gull Britannia: (the lead) whether the tank's hull would come within r of (e, n) on any of its rounds (TankPatrol.sweep). */
  private tankSweep: (e: number, n: number, r: number) => boolean = () => false;
  /** Gull Britannia: (movers) where the game has each moving vehicle now (driveFrom), or unset: the street moves them itself. */
  private driven?: (i: number) => { e: number; n: number; h: number; heading: number; pitch: number } | undefined;
  /** Road segments the moving traffic keeps off, their lane running through a building (handoff: (surfaces)). */
  readonly roadsClosed: number = 0;
  /** Gull Britannia: (movers) the roads driven before the cut to the play area. */
  driveWide: readonly number[] = [];
  /** Gull Britannia: (people) where the game has each of the street's people now (peopleFrom), or unset: the street moves them itself. */
  private peopled?: (k: number) => PersonDrawn | undefined;
  /**
   * Gull Britannia: (the lead; owner, 12 December 2026: "more natural and less stunted") each person's walk as it
   * stands. `gaitBuf` is what the shader is given (sixteen figures a person: src/render/gait.ts); what is kept of
   * a person's walk between frames is `footwork`'s (./footwork.ts).
   */
  private gaitBuf = new Float32Array(0);
  // Gull Britannia: (standing) who everyone is to ./idle.ts, how much of their idle pose shows, the pose as last worked
  // and how many frames ago.
  private idleWho: IdleWho[] = [];
  private idleW = new Float32Array(0);
  private idleBuf = new Float32Array(0);
  private idleAge = new Uint8Array(0);
  private idleShown = 0;
  private readonly idleOne = new Float32Array(IDLE_FLOATS);
  private readonly carry = new Float64Array(12);
  private readonly camAhead = new THREE.Vector3();
  private gaitTime?: number;

  constructor(private readonly o: StreetLifeOptions) {
    this.rng = createRng(o.seed ?? 4242);
    // Gull Britannia: the parked vehicles and the standing people each on a stream of their own. On the one stream
    // they came after the moving traffic and the walkers, whose numbers go with the preset, so the two presets stood
    // their people, and the benches they sit on, in different places: and a bench is solid, baked into the collision
    // grids at full detail, so on the lower preset a gull landed through the benches it saw and on ones it did not.
    // Now the plan is the same on both: the lower preset parks a part of the higher's vehicles and stands the same
    // crowd on the same benches (tests/gull/townsfolk.test.ts holds the solid street to it).
    const parkRng = createRng((o.seed ?? 4242) + 101);
    const peopleRng = createRng((o.seed ?? 4242) + 202);
    const low = o.detail === 'low';
    this.segs = o.roads.roads.filter((r) => r.l.length >= 2).map((r) => makeSeg(r.c, r.l)).filter((s) => s.len > 3);
    this.drive = [];
    this.walk = [];
    this.segs.forEach((s, i) => {
      if (CAR_SPEED[s.c] !== undefined) {
        this.drive.push(i);
        for (const k of [s.a, s.b]) {
          const list = this.byNode.get(k) ?? [];
          list.push(i);
          this.byNode.set(k, list);
        }
      }
      if (WALK.has(s.c) || (PAVEMENT.has(s.c) && inTown(s.pts[0]![0], s.pts[0]![1]))) this.walk.push(i);
    });
    // Moving traffic keeps off the ferries' slips (it would drive down them into the river). Gull Britannia: by the
    // slips' own lines, not by where the cars now wait (above high water, at the kerb: ./period/street.ts), so the
    // roads driven, and every seeded draw after them, are as they were.
    const waiting = FERRY_SLIPS.flatMap((q) => ferryQueue(q));
    const queued = (i: number) => {
      const s = this.segs[i]!;
      for (let x = 0; x <= s.len; x += 2) {
        const p = along(s, x);
        if (waiting.some((c) => Math.hypot(c.e - p.e, c.n - p.n) < 3)) return true;
      }
      return false;
    };
    const offQueue = new Set(this.drive.filter(queued));
    if (offQueue.size) {
      this.drive = this.drive.filter((i) => !offQueue.has(i));
      for (const [k, list] of this.byNode) this.byNode.set(k, list.filter((i) => !offQueue.has(i)));
    }
    // handoff: (surfaces) moving traffic keeps off roads whose lane runs through a building (the map's road under a
    // house's eaves near St Saviour's: a van drove through its roof). The parked rule below still uses every road.
    const driveAll = [...this.drive];
    if (o.buildings) {
      // Its middle, not the whole footprint: in the old town's lanes a vehicle passes close under the houses.
      // Gull Britannia: (the lead, O-37) and of what once closed a road and is no longer built (ROAD_GHOSTS).
      const clear = clearOfBuildings([...o.buildings, ...ROAD_GHOSTS], [1.9, 0.75]);
      const blocked = (i: number) => {
        const s = this.segs[i]!;
        const side = Math.min(1.6, ROAD_WIDTH[s.c]! / 4);
        let hit = 0;
        let all = 0;
        for (let x = 0; x <= s.len; x += 2, all++) {
          const p = along(s, Math.min(x, s.len));
          if ([1, -1].some((d) => !clear(p.e - p.dn * d * side, p.n + p.de * d * side, Math.atan2(p.de * d, p.dn * d)))) hit++;
        }
        // A lane that runs into the houses for a good part of its length (a long street that grazes one corner stays open).
        return hit >= 3 || hit / all > 0.3;
      };
      const tight = new Set(this.drive.filter(blocked));
      this.roadsClosed = tight.size;
      if (tight.size) {
        this.drive = this.drive.filter((i) => !tight.has(i));
        for (const [k, list] of this.byNode) this.byNode.set(k, list.filter((i) => !tight.has(i)));
      }
    }
    // Gull Britannia: (movers) the moving traffic keeps to the roads in and about the play area (src/gull/app/game.ts
    // PLAY_BOUNDS, 300 m wider), where a gull can meet it: a road that reaches into it is driven to its far end and
    // the vehicle turns round there. Before, three in four of the vehicles were out in the lanes beyond the map.
    const near = (s: Seg) => s.pts.some(([e, n]) => e > -1450 && e < 940 && n > -1120 && n < 1650);
    this.driveWide = [...this.drive]; // (the whole map's driving, as it was: tests/fabric/parkedClear.test.ts)
    const away = new Set(this.drive.filter((i) => !near(this.segs[i]!)));
    if (away.size) {
      this.drive = this.drive.filter((i) => !away.has(i));
      for (const [k, list] of this.byNode) this.byNode.set(k, list.filter((i) => !away.has(i)));
    }
    // Walking routes that enter a keep-out are walked only up to it (the walkers turn round there).
    if (o.keepOut) {
      const keepOut = o.keepOut;
      const walk = [...this.walk];
      this.walk.length = 0;
      for (const i of walk) {
        const s = this.segs[i]!;
        const side = PAVEMENT.has(s.c) ? ROAD_WIDTH[s.c]! / 2 + 0.7 : 0.3;
        const pieces = splitWalkable(s.pts, keepOut, side);
        const whole = pieces.length === 1 && Math.abs(pathLength(pieces[0]!) - s.len) < 0.6;
        if (whole) {
          this.walk.push(i);
          continue;
        }
        for (const piece of pieces) {
          this.segs.push(makeSeg(s.c, piece));
          this.walk.push(this.segs.length - 1);
        }
      }
    }
    // Gull Britannia: (noss2) see WALK_GHOSTS.
    for (const g of WALK_GHOSTS) {
      const at = this.walk.findIndex((i) => Math.hypot(this.segs[i]!.pts[0]![0] - g.after[0], this.segs[i]!.pts[0]![1] - g.after[1]) < 0.05);
      if (at < 0) continue;
      this.segs.push(makeSeg(g.c, g.l.map((p) => [p[0], p[1]] as [number, number])));
      this.walk.splice(at + 1, 0, this.segs.length - 1);
    }
    const stand = (e: number, n: number) => this.heightAt(e, n);
    // Gull Britannia: the street of June 1967 (docs/1967/wheels.md). Sparse traffic in the period mix: mostly cars,
    // some vans, a lorry, a milk float and a bus; parked cars along the town streets and nose to the river on the
    // Embankments; the bus park; kiosks, lamps, signs and poles.
    const carWeight = (i: number) => {
      const s = this.segs[i]!;
      const town = inTown(s.pts[0]![0], s.pts[0]![1]) ? 3 : 1;
      return s.len * town * (s.c === 'p' ? 3 : s.c === 's' || s.c === 't' ? 2 : 1);
    };
    // Gull Britannia: (movers) the same moving traffic on both presets: it is solid to the gull, moved by the game
    // (src/gull/game/roadTraffic.ts) from this plan (trafficPlan), and the solid street must not depend on the preset.
    const nCars = 58;
    const moving: { id: VehicleId; weight: number }[] = [...CAR_MIX, { id: 'minorvan', weight: 4 }, { id: 'bedford', weight: 4 }, { id: 'thames', weight: 3 }, { id: 'flatbed', weight: 2 }, { id: 'coal', weight: 1 }, { id: 'float', weight: 1 }];
    const movingIds: VehicleId[] = [];
    for (let k = 0; k < nCars; k++) movingIds.push(k === 0 ? 'single' : k === 1 ? 'decker' : pick(this.rng, moving));
    for (let k = 0; k < nCars; k++) {
      // The buses keep to the main roads.
      const bus = movingIds[k] === 'single' || movingIds[k] === 'decker';
      const pool = bus ? this.drive.filter((i) => ['p', 's', 't'].includes(this.segs[i]!.c)) : this.drive;
      const seg = this.pick(pool.length ? pool : this.drive, carWeight);
      const s = this.segs[seg]!;
      this.cars.push({ seg, dir: this.rng.next() < 0.5 ? 1 : -1, s: this.rng.next() * s.len, v: CAR_SPEED[s.c]! * (0.8 + 0.3 * this.rng.next()) * (bus ? 0.7 : 1), side: Math.min(1.6, ROAD_WIDTH[s.c]! / 4), phase: 0, halfBase: wheelsOf(VEHICLE[movingIds[k]!].L, VEHICLE[movingIds[k]!].W).halfBase });
    }
    // Gull Britannia: (movers) the plan as made, for the game to drive (trafficPlan).
    this.trafficStart = this.cars.map((c, k) => ({ id: movingIds[k]!, seg: c.seg, dir: c.dir, s: c.s, v: c.v, halfBase: c.halfBase ?? 1.2 }));
    // Gull Britannia: (the lead) where the garrison's tank ever drives, from the same plan the game gives it: nobody
    // of the crowd is stood within its hull's reach (standAt, TANK_CLEAR_M).
    this.tankSweep = new TankPatrol({ plan: this.trafficPlan(), shape: moverShapes.vehicles.tank, roadAt: (e, n) => this.roadAt(e, n) }).sweep();
    // Parked along the town streets on the left kerb, about one space in two taken; then the planned street.
    const kerb: { e: number; n: number; yaw: number; bend?: boolean; queue?: boolean; tank?: boolean }[] = [];
    // Gull Britannia: a kerb's car where a ferry's queue stands gives its place to the queue (left out below, after
    // the seeded draws, as a car on a bend is).
    const queueing = FERRY_QUEUES.flatMap((q) => ferryQueue(q));
    for (const i of driveAll) {
      const s = this.segs[i]!;
      if (!(s.c === 'r' || s.c === 'l' || s.c === 'u') || !inTown(s.pts[0]![0], s.pts[0]![1])) continue;
      for (let x = 4; x < s.len - 4; x += 5.5) {
        if (parkRng.next() < 0.5) continue;
        const p = along(s, x);
        const side = ROAD_WIDTH[s.c]! / 2 - 0.85;
        const e = p.e - p.dn * side;
        const n = p.n + p.de * side;
        if (!clearOfMissions(e, n, 2)) continue;
        // handoff: (surfaces) marked where the road bends by more than 30 degrees within 5 m (left out below, after the
        // seeded draws): parked on a bend, a car stood across the corner, under the houses on its outside.
        const a = along(s, Math.max(0, x - 5));
        const b = along(s, Math.min(s.len, x + 5));
        const bend = a.de * b.de + a.dn * b.dn < Math.cos(Math.PI / 6);
        const queue = queueing.some((c) => Math.hypot(c.e - e, c.n - n) < 4.6);
        // handoff: (roads) Gull Britannia: nor where the garrison's tank drives (left out below, after the draws): when
        // Townstal's later roads went, the draws put a car at its home on the A379, under its hull for the whole round.
        const [fe, fn, le, ln] = [p.de * 2.3, p.dn * 2.3, -p.dn * 1.0, p.de * 1.0];
        const tank = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => this.tankSweep(e + fe * a! + le * b!, n + fn * a! + ln * b!, 0.3));
        kerb.push({ e, n, yaw: Math.atan2(p.de, p.dn), bend, queue, tank });
      }
    }
    // Gull Britannia: planned as the higher preset parks them (170 at the kerbs, the Embankments' bays seven in ten
    // taken); the lower preset then leaves some of those at home (60 at the kerbs, and `spare` of the bays), so what
    // it parks is a part of the same plan and everything placed around the vehicles suits both.
    while (kerb.length > 170) kerb.splice(Math.floor(parkRng.next() * kerb.length), 1);
    this.plan = planStreet(o.roads.roads, (e, n) => Math.max(o.groundAt(e, n), o.surfaceAt?.(e, n) ?? -Infinity), parkRng, CAR_MIX, o.apronAt);
    const mix = parkedMix(CAR_MIX);
    const planned: (Placement<VehicleId> & { bend?: boolean; queue?: boolean; tank?: boolean })[] = [...kerb.map((k) => ({ id: pick(parkRng, mix), ...k })), ...this.plan.parked];
    // handoff: (surfaces) a vehicle that overlaps a building is slid along its kerb up to 3 m clear of it, or left
    // out. The paints are drawn for every planned vehicle first, so the seeded stream after this is unchanged.
    const moving0 = movingIds.map((id) => paintFor(this.rng, id));
    const paints = planned.map((p) => p.paint ?? paintFor(parkRng, p.id));
    // Who stays at home on the lower preset: kerb vehicles down to 60, and each bay's by its own chance.
    const home = planned.map(() => false);
    const atKerb = kerb.map((_, k) => k);
    while (atKerb.length > 60) home[atKerb.splice(Math.floor(parkRng.next() * atKerb.length), 1)[0]!] = true;
    planned.forEach((p, k) => {
      if (k >= kerb.length && p.spare !== undefined && parkRng.next() < p.spare) home[k] = true;
    });
    const clear = o.buildings ? clearOfBuildings(o.buildings) : undefined;
    // Gull Britannia: (motors) the garrison's lorries and field cars, by their own fixed plan after every draw: a car of
    // the plan whose footprint a garrison vehicle's meets gives way to it (as a car does to a ferry's queue).
    const motors = garrisonMotors(o.roads.roads, (e, n) => Math.max(o.groundAt(e, n), o.surfaceAt?.(e, n) ?? -Infinity), GARRISON_GREEN);
    this.garrisonParked = motors;
    const motorFeet = motors.map((m) => ({ e: m.e, n: m.n, yaw: m.yaw, h: footprintHalf(VEHICLE[m.id].L, VEHICLE[m.id].W, true) }));
    // Every vehicle of the plan, fitted; `home` marked those the lower preset did not draw (before round "solids").
    const fitted: (Placement<VehicleId> & { paint: number; home: boolean })[] = [];
    planned.forEach((p, k) => {
      if (p.bend) return void this.vehiclesFitted.onBends++;
      if (p.queue) return void this.vehiclesFitted.forQueues++;
      if (p.tank) return void this.vehiclesFitted.forTank++;
      if (motorFeet.some((m) => footprintsMeet(m, { e: p.e, n: p.n, yaw: p.yaw, h: PARKED_HALF }))) {
        this.garrisonDisplaced.push({ id: p.id, e: p.e, n: p.n });
        return void this.vehiclesFitted.forGarrison++;
      }
      if (!clear || clear(p.e, p.n, p.yaw)) return void fitted.push({ ...p, paint: paints[k]!, home: home[k]! });
      // Gull Britannia: a bay car is not slid along its own length (across the road, into the traffic): left out.
      for (const d of p.bay ? [] : [1, -1, 2, -2, 3, -3]) {
        const e = p.e + Math.sin(p.yaw) * d;
        const n = p.n + Math.cos(p.yaw) * d;
        if (clear(e, n, p.yaw) && !fitted.some((q) => Math.hypot(q.e - e, q.n - n) < 4.6)) {
          this.vehiclesFitted.moved++;
          return void fitted.push({ ...p, e, n, paint: paints[k]!, home: home[k]! });
        }
      }
      this.vehiclesFitted.dropped++;
    });
    // Gull Britannia: (solids) every fitted vehicle is drawn on both presets. A parked car is solid to the gull
    // (src/gull/game/scenery.ts), and the solid street must not depend on the preset: on the lower preset a gull met
    // cars it could not see, or flew through ones it could. `home` is kept so that the plan's seeded stream is as before.
    for (const m of motors) fitted.push({ ...m, paint: m.paint!, home: false });
    // Gull Britannia: (ground11, C-9) and the New Ground's fifteen (NEW_GROUND_CARS), a fixed plan too: no draw is made
    // for them, nothing of the plan gives way to them, and the crowd is told of them as of any parked car (standAt).
    this.newGroundParked = newGroundCars();
    for (const c of this.newGroundParked) fitted.push({ ...c, home: false });
    // Gull Britannia: (goods) and the coal merchant's lorry by Kingswear's coal bays (./layout67/goodsPlan.ts), likewise.
    if (o.railway) fitted.push({ id: 'coal', e: COAL_LORRY.e, n: COAL_LORRY.n, yaw: (COAL_LORRY.bearing * Math.PI) / 180, paint: VEHICLE.coal.paints[0]!, home: false });
    // Gull Britannia: (motors) no two neighbours at a kerb the same model in the same paint, where the model has more:
    // a paint drawn again beside its twin moves on along the model's list (after every draw: no stream is touched).
    fitted.forEach((p, k) => {
      const list = VEHICLE[p.id].paints;
      const twins = () => fitted.some((q, j) => j < k && q.id === p.id && q.paint === p.paint && Math.hypot(q.e - p.e, q.n - p.n) < 12);
      for (let i = 0; i < list.length && twins(); i++) p.paint = list[(list.indexOf(p.paint) + 1) % list.length]!;
    });
    const parked = fitted;
    this.parkedCount = parked.length;
    this.parkedAt = parked.map((p) => [p.e, p.n] as const);
    // Gull Britannia: (garrison) and the garrison's tank, drawn where the game has it (garrisonFrom), in the same batch.
    const ids = [...new Set<VehicleId>([...movingIds, ...parked.map((p) => p.id), 'tank'])];
    this.fleet = new Fleet(ids, movingIds.length + parked.length + 3, low);
    this.fleet.mesh.name = 'cars';
    // Gull Britannia: (windscreen) whatever drives has a driver, and somebody waits in the cars of a ferry's queue; a parked
    // one is empty, but for the lorry on the South Embankment, whose driver is asleep.
    const waits = (p: { e: number; n: number; id: VehicleId }) => queueing.some((q) => Math.hypot(q.e - p.e, q.n - p.n) < 1.6);
    movingIds.forEach((id, k) => this.fleet.add(id, moving0[k]!, undefined, 'driven'));
    for (const p of parked) {
      const i = this.fleet.add(p.id, p.paint, undefined, p.id === 'zil6' && p.e > -300 && p.n < 200 ? 'asleep' : waits(p) ? 'waiting' : undefined);
      // Gull Britannia: on the road under its wheels (restOn), not level at the height under its middle: on a hill
      // that sank one axle in the tar. What leans on a wall (a bicycle) keeps its lean and takes the street's pitch.
      const info = VEHICLE[p.id];
      const w = wheelsOf(info.L, info.W, info.kind === 'small' || p.lean !== undefined);
      // (the lead) A car at a quay's rail stands on the ground as drawn (Placement.quay).
      const feet = p.quay ? o.feetAt : undefined;
      const rest = restOn(feet ? (e, n) => Math.max(stand(e, n), feet(e, n)) : stand, p.e, p.n, p.yaw, w.halfBase, w.halfTrack);
      // Not a place to park: a wheel over a quay's edge (a van stood half over the Boat Float). It keeps its place in
      // the plan (the people's plan reads it, and the benches follow that), and is simply not drawn.
      // Gull Britannia: (solids) `h`, the height its middle is drawn at (m ODN), for its solid shape.
      this.parkedRest.push({ id: p.id, e: p.e, n: p.n, yaw: p.yaw, pitch: rest.pitch, roll: (p.lean ?? 0) + rest.roll, tip: rest.roll, off: rest.off, h: rest.h + 0.02 });
      // (the lead, O-109) Nor is it one laid over on its side: two wheels up a bank or a ramp (REST_TIP).
      if (notParked({ off: rest.off, tip: rest.roll })) {
        this.vehiclesFitted.offGround++;
        continue;
      }
      this.q.setFromEuler(new THREE.Euler(rest.pitch, -p.yaw, (p.lean ?? 0) + rest.roll, 'YXZ'));
      this.m.compose(this.v.set(p.e, rest.h + 0.02, -p.n), this.q, this.sc);
      this.fleet.set(i, this.m);
    }
    // handoff: (paving) the dark on the ground under what is parked (./ground67/parked.ts): drawing only.
    setParkedShade(this.parkedRest.filter((p) => !notParked(p)).map((p) => ({ e: p.e, n: p.n, yaw: p.yaw, half: [VEHICLE[p.id].L / 2, VEHICLE[p.id].W / 2] as const })));
    // Gull Britannia: (garrison) the tank: hidden until the game puts it somewhere (garrisonFrom).
    this.tankIndex = this.fleet.add('tank', VEHICLE.tank.paints[0]!);
    // Gull Britannia: (the lead, O-30) its turret and its gun, each turned about its own place (TANK_GUN).
    this.turretIndex = this.fleet.add('tank', VEHICLE.tank.paints[0]!, 'turret');
    this.gunIndex = this.fleet.add('tank', VEHICLE.tank.paints[0]!, 'gun');
    // The buses on the bus park and at the stop: solid, so baked into the collision world (a roof to land on).
    if (this.plan.buses.length) {
      const geos = this.plan.buses.map((b) => {
        const body = VEHICLE[b.id].paints[0]!;
        // Gull Britannia: (craft) as fixed scenery (baked): without the loose details a moving bus has (its mirrors).
        const g = mergeParts(vehicleParts(b.id, low, false, 'fixed').map((p) => (p.role === 'body' ? { ...p, colour: body } : p.role === 'glass' ? { ...p, colour: 0x34332f } : p)), true, true); // (windscreen) finished, so that its glass is the fleet's, over a bus's own dark
        this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -b.yaw);
        return g.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(b.e, stand(b.e, b.n) + 0.02, -b.n), this.q, this.sc));
      });
      const buses = new THREE.Mesh(mergeGeometries(geos)!, paintMaterial());
      buses.name = 'parked-buses';
      buses.castShadow = !low;
      buses.receiveShadow = true;
      this.fixed.add(buses);
    }
    // The furniture, merged (one draw); the placards' bills (one more, textured); the telegraph wires (lines).
    const furn = this.plan.furniture.map((f) => {
      this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -f.yaw);
      return furnitureGeometry(f.id, low).clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(f.e, stand(f.e, f.n), -f.n), this.q, this.sc));
    });
    if (furn.length) {
      const mesh = new THREE.Mesh(mergeGeometries(furn)!, paintMaterial({ roughness: 0.6, metalness: 0.1 }));
      mesh.name = 'street-furniture';
      mesh.castShadow = !low;
      mesh.receiveShadow = true;
      this.fixed.add(mesh);
    }
    const tex = placardTexture();
    const bills = this.plan.furniture.filter((f) => f.id === 'placard');
    if (tex && bills.length) {
      const geos = bills.map((f, i) => {
        this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -f.yaw);
        return placardSheet(i % HEADLINES.length).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(f.e, stand(f.e, f.n), -f.n), this.q, this.sc));
      });
      const mesh = new THREE.Mesh(mergeGeometries(geos)!, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
      mesh.name = 'placards';
      mesh.receiveShadow = true;
      this.fixed.add(mesh);
    }
    if (this.plan.wires.length) {
      const pos: number[] = [];
      for (const w of this.plan.wires) for (let i = 1; i < w.length; i++) pos.push(w[i - 1]![0], w[i - 1]![2], -w[i - 1]![1], w[i]![0], w[i]![2], -w[i]![1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x3c3c3c, transparent: true, opacity: 0.75 }));
      lines.name = 'wires';
      this.fixed.add(lines);
    }
    this.counts0.furniture = this.plan.furniture.length;
    this.counts0.buses = this.plan.buses.length;
    // Walkers on the footways and the town pavements, in the four looks of 1967 (src/render/people.ts LOOKS): men in
    // jackets, women in knee-length skirts, younger people and children in shirtsleeves and jumpers, now and then a
    // uniform. Heights 1.55-1.80 m (children smaller), striding at their own pace (the shader animates the gait).
    // Gull Britannia (agent townsfolk): most of them where a gull flies (the fronts, the quays, the shopping streets:
    // period/crowd.ts BUSY), the back streets on the hills quieter.
    // Round 2: more on the fronts, so that several are in sight at once on each promenade.
    // Gull Britannia: (people) the walkers are solid to the gull (src/gull/game/townsfolk.ts), so they are the same
    // walkers on both presets: one number, planned on a stream of their own (they came from the main stream after
    // the traffic, and 380 on the higher preset, 160 on the lower).
    const nWalk = WALKERS;
    const walkRng = createRng((o.seed ?? 4242) + 404);
    const segWeight = new Map<number, number>();
    const walkWeight = (i: number) => {
      let w = segWeight.get(i);
      if (w === undefined) {
        const s = this.segs[i]!;
        const mid = along(s, s.len / 2);
        w = s.len * (nearBusy(mid.e, mid.n) ? 16 : inTown(s.pts[0]![0], s.pts[0]![1]) ? 4 : 1);
        segWeight.set(i, w);
      }
      return w;
    };
    for (let k = 0; k < nWalk && this.walk.length; k++) {
      const seg = this.pick(this.walk, walkWeight, walkRng);
      const s = this.segs[seg]!;
      const pave = PAVEMENT.has(s.c) ? ROAD_WIDTH[s.c]! / 2 + 0.7 : 0.3;
      const look = pickLook(walkRng);
      const seed = walkRng.next();
      const child = look === 2 && optionOf(seed) === 3;
      const w: Mover = { seg, dir: walkRng.next() < 0.5 ? 1 : -1, s: walkRng.next() * s.len, v: 1.1 + 0.5 * walkRng.next(), side: (walkRng.next() < 0.5 ? 1 : -1) * pave, phase: walkRng.next() * 6.28, scale: 1 };
      const r = walkRng.next();
      w.scale = child ? childScale(r) : statureScale(r);
      this.walkers.push(w);
      this.walkerLook.push({ look, scale: w.scale, ...dressPerson(look, walkRng), phase: 0, rate: 0, act: ACT.walk, seed: child ? -seed : seed });
    }
    // Gull Britannia: (goods) nobody walks between the rails of Kingswear's wharf line (./layout67/goodsPlan.ts WHARF_PATH).
    for (const i of this.walk) {
      const s = this.segs[i]!;
      const [a, b] = [s.pts[0]!, s.pts[s.pts.length - 1]!];
      const at = (p: readonly number[]) => Math.hypot(p[0]! - WHARF_PATH.from[0], p[1]! - WHARF_PATH.from[1]) < 0.6;
      if (!at(a) && !at(b)) continue;
      const pts: [number, number][] = [];
      s.pts.forEach((p, k) => {
        const q = s.pts[k - 1];
        if (q && q[1] > WHARF_PATH.n !== p[1] > WHARF_PATH.n) {
          const f = (WHARF_PATH.n - q[1]) / (p[1] - q[1]);
          pts.push([q[0] + (p[0] - q[0]) * f, WHARF_PATH.n]);
        }
        if (p[1] > WHARF_PATH.n) pts.push([p[0], p[1]]);
      });
      if (pts.length < 2) continue;
      const kept = makeSeg(s.c, pts);
      for (const w of this.walkers) if (w.seg === i) w.s *= kept.len / s.len;
      this.segs[i] = kept;
    }
    // Gull Britannia: (the lead, O-39) the garrison's foot patrols (src/render/period/patrols.ts): two soldiers in
    // file on each beat's street, after the town's own walkers and on no stream, so that nobody else changes.
    this.patrolFrom = this.walkers.length;
    for (const [b, beat] of PATROL_BEATS.entries()) {
      let seg = -1;
      let at = 0;
      let best: number = PATROL.reach;
      for (const i of this.walk) {
        const sg = this.segs[i]!;
        if (sg.len < PATROL.shortest || Math.hypot(sg.pts[0]![0] - beat.at[0], sg.pts[0]![1] - beat.at[1]) > sg.len + PATROL.reach) continue;
        for (let x = 0; x <= sg.len; x += 1) {
          const p = along(sg, x);
          const d = Math.hypot(p.e - beat.at[0], p.n - beat.at[1]);
          if (d < best) {
            best = d;
            seg = i;
            at = x;
          }
        }
      }
      if (seg < 0) continue;
      const sg = this.segs[seg]!;
      const pave = PAVEMENT.has(sg.c) ? ROAD_WIDTH[sg.c]! / 2 + 0.7 : 0.3;
      for (let k = 0; k < 2; k++) {
        const scale = PATROL.statures[k]!;
        const s = Math.max(0, Math.min(sg.len, at - beat.dir * k * PATROL.gap));
        this.walkers.push({ seg, dir: beat.dir, s, v: PATROL.pace, side: beat.side * pave, phase: k * Math.PI, scale });
        // The cap square on the head (the seed's fraction: option 1), and armed.
        this.walkerLook.push({ look: GARRISON, scale, ...dressAs(GARRISON, b + k, [0, b * 2 + k, b + k * 3]), phase: 0, rate: 0, act: ACT.walk, seed: ARMED_SEED + 0.1 + 0.2 * k });
      }
    }
    // People standing about on the quays (with the land) and the pontoons (floating with the tide), doing
    // things: chatting in twos and threes, watching the river from the rail, sitting on benches facing it,
    // or just standing; and queues at the ferry landings.
    const placed = placePeople(o, peopleRng);
    // Gull Britannia: (the lead) who each of them is (the look, the clothes, the stature) is drawn at their own place.
    const dressBase = streamBase(peopleRng);
    let group = 0;
    // Gull Britannia (agent townsfolk): nobody of a queue in a house (the Dittisham slip's queue ran into one).
    const inHouse = o.buildings ? clearOfBuildings(o.buildings, [0.25, 0.25]) : undefined;
    // (figures2) The queues are placePeople's last.
    const queueFrom = placed.people.length - (placed.activities.queueing ?? 0);
    for (const [i, x] of placed.people.entries()) {
      if (inHouse && !x.floating && !inHouse(x.e, x.n, 0)) continue;
      const own = placeRng(dressBase, 1, x.e, x.n);
      const look = pickLook(own);
      const seed = own.next();
      const child = look === 2 && optionOf(seed) === 3 && x.act !== ACT.sit;
      const scale = child ? childScale(own.next()) : x.scale;
      this.still.push({ e: x.e, n: x.n, y: x.y, floating: x.floating, facing: x.facing, person: { look, scale, ...dressPerson(look, own), phase: 0, rate: 0, act: x.act, seed: child ? -seed : seed }, group: group++, home: own.next() * 0.85, cleared: false, queue: i >= queueFrom || undefined });
    }
    this.counts0.activities = placed.activities;
    // Gull Britannia (agent townsfolk): the crowd of a June Saturday where a gull flies (src/render/period/crowd.ts),
    // standing only where there is room: on a pavement, a quay or a jetty's deck, off the carriageway, clear of the
    // houses, the parked vehicles, the furniture, the benches and the dressing; on bare ground only well clear of walls.
    const crowd = planCrowd({
      roads: o.roads.roads,
      // Gull Britannia: clear of every vehicle of the plan, also those the lower preset leaves at home, and the same
      // scenes on both presets (the plan's `low` only spared a second postman): the benches are solid.
      standAt: this.standAt(fitted, placed.benches),
      ground: (e, n) => o.groundAt(e, n),
      seats: (o.dressing ?? []).filter((p) => p.kind === 'deckchair'),
      gear: (o.dressing ?? []).filter((p) => p.kind === 'crabpots' || p.kind === 'nets'),
      low: false,
      rng: peopleRng,
    });
    // Gull Britannia (agent figures2): people with one another, in twos and threes turned to each other rather than in
    // rows (fresh-eyes review S-5), on a stream of their own: the plan's benches and its draws are untouched, so the
    // solid street is as it was, and the same on both presets.
    if (o.arrange !== false) {
      const arranged = arrangeCrowd(crowd, { standAt: this.standAt(fitted, placed.benches), rng: createRng((o.seed ?? 4242) + 303) });
      crowd.people = arranged.people;
      crowd.props = arranged.props;
      this.arranged = { ...this.arranged, turned: this.arranged.turned + arranged.turned, moved: arranged.moved, paired: arranged.paired };
    }
    // Gull Britannia: (the lead) nobody outside a quay's wall or in its coping: groups moved back whole, with their
    // things and their bench, on no stream (the benches are solid: a bench moved is a bake).
    if (o.quays?.length) this.arranged.behindQuays = keepBehindQuays(crowd, o.quays, (e, n) => o.deckAt?.(e, n) !== undefined || o.floatingAt?.(e, n) === true);
    // Gull Britannia (kingswear5): nobody standing on Kingswear's track, used or not (2.6 m from each road's centre line,
    // as the platform's people keep): groups moved off whole, on no stream, the same on both presets.
    if (o.railway) {
      const roads = kingswearTrackPlan(o.railway.lines).roads.map((r) => r.line).filter((l) => l.some(([e, n]) => inKingswear(e, n)));
      this.arranged.offTracks = keepOffTracks(crowd, roads, this.standAt(fitted, placed.benches));
    }
    const holders = new Map<string, number>();
    const at = (g: number, e: number, n: number) => `${g}:${e.toFixed(2)},${n.toFixed(2)}`;
    for (const x of crowd.people) {
      const own = placeRng(dressBase, 2, x.e, x.n);
      const seed0 = own.next();
      // The option asked for (the postman's cap): a seed in its range (src/render/people.ts optionOf).
      const seed = x.opt === 1 ? seed0 * 0.39 : x.opt === 2 ? 0.41 + seed0 * 0.28 : x.opt === 3 ? 0.71 + seed0 * 0.28 : x.child ? 0.71 + seed0 * 0.28 : seed0;
      const dress = dressPerson(x.look, own);
      if (x.colour !== undefined) {
        const c = new THREE.Color(x.colour);
        Object.assign(dress, { r: c.r, g: c.g, b: c.b });
      }
      const scale = x.child ? childScale(own.next()) : statureScale(own.next());
      this.still.push({ e: x.e, n: x.n, y: x.y, floating: x.floating, facing: x.facing, person: { look: x.look, scale, ...dress, phase: 0, rate: 0, act: x.act, seed: x.child ? -seed : seed }, group: group + x.group, home: own.next() * 0.85, cleared: false });
      holders.set(at(x.group, x.e, x.n), scale);
    }
    // A thing held is drawn at its holder's stature.
    for (const p of crowd.props) this.crowdProps.push({ ...p, scale: holders.get(at(p.group, p.e, p.n)) ?? 1, group: group + p.group });
    this.counts0.scenes = crowd.scenes;
    // Gull Britannia (agent figures2): the watchers along a quay's edge (and the crowd beside them) stood in rows, one to a standing spot, all facing
    // the water (fresh-eyes review S-5). In a row of four or more, every third and fourth turn to one another and talk:
    // a turn only, nobody moves, and no draw from the plan's stream, so nothing solid changes.
    if (o.arrange !== false) {
      const held = new Set(this.crowdProps.map((p) => `${p.e},${p.n}`));
      const watchers = this.still.filter((s) => !s.queue && !s.occasion && s.person.act !== ACT.sit && !held.has(`${s.e},${s.n}`)).map((s) => ({ e: s.e, n: s.n, facing: s.facing, act: s.person.act, s }));
      const rows: (typeof watchers)[] = [];
      rowsOf(watchers, 4, 4, 1, 0.5, rows);
      for (const row of rows) {
        const f = row[0]!.facing;
        const across = (p: { e: number; n: number }) => p.e * Math.cos(f) - p.n * Math.sin(f);
        row.sort((a, b) => across(a) - across(b));
        for (let i = 2; i + 1 < row.length; i += 4) {
          const a = row[i]!.s;
          const b = row[i + 1]!.s;
          const ab = Math.atan2(b.e - a.e, b.n - a.n);
          if (Math.hypot(b.e - a.e, b.n - a.n) < 3) {
            a.facing = ab;
            b.facing = ab + Math.PI;
            a.person.act = b.person.act = ACT.chat;
          } else {
            // Too far apart to talk: they look along the quay at each other's way instead.
            const halfway = (x: number, y: number) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) / 2;
            a.facing = halfway(a.facing, ab);
            b.facing = halfway(b.facing, ab + Math.PI);
          }
          this.arranged.turned += 2;
        }
      }
      // Gull Britannia: (the lead) and the same with those who hold something counted in the row (a crabbing child, a
      // man fishing, tea in hand): moved back behind a quay's coping (keepBehindQuays), groups that stood at odds
      // along the edge stand in line. Whoever holds something goes on looking where they look; two of the others
      // beside each other turn to talk, or one alone looks along the quay. A turn only, and no draw from any stream.
      const all = this.still.filter((s) => !s.queue && !s.occasion && s.person.act !== ACT.sit).map((s) => ({ e: s.e, n: s.n, facing: s.facing, act: s.person.act, s }));
      const lines: (typeof all)[] = [];
      rowsOf(all, 4, 4, 1, 0.5, lines);
      const free = (x: (typeof all)[number]) => !held.has(`${x.s.e},${x.s.n}`);
      for (const row of lines) {
        const f = row[0]!.facing;
        const across = (p: { e: number; n: number }) => p.e * Math.cos(f) - p.n * Math.sin(f);
        row.sort((a, b) => across(a) - across(b));
        let turned = 0;
        for (let i = 1; i + 1 < row.length; i++) {
          const a = row[i]!;
          const b = row[i + 1]!;
          if (!free(a) || !free(b) || Math.hypot(b.e - a.e, b.n - a.n) >= 3) continue;
          const ab = Math.atan2(b.e - a.e, b.n - a.n);
          a.s.facing = ab;
          b.s.facing = ab + Math.PI;
          a.s.person.act = b.s.person.act = ACT.chat;
          turned += 2;
          i += 3;
        }
        if (!turned) {
          const k = row.findIndex((x, i) => i > 0 && i < row.length - 1 && free(x));
          if (k > 0) {
            const a = row[k]!;
            const next = row[k + 1]!;
            const to = Math.atan2(next.e - a.e, next.n - a.n);
            a.s.facing = a.s.facing + Math.atan2(Math.sin(to - a.s.facing), Math.cos(to - a.s.facing)) * 0.7;
            turned = 1;
          }
        }
        this.arranged.turned += turned;
      }
    }
    // Gull Britannia (agent parade2): File 2's occasion (src/render/period/crowd.ts OCCASION_M2), on its own seed so
    // that the town's crowd stays as it was; in the town that has the South Embankment only.
    if (o.roads.roads.some((r) => r.n === 'South Embankment')) {
      const orng = createRng((o.seed ?? 4242) + 1967);
      const g0 = 1_000_000;
      const occ = planOccasion({ standAt: this.standAt(fitted, placed.benches, true) }, orng, g0);
      // Who of the plan turned out (the lower preset leaves a third at home): a thing held with nobody holding it
      // would hang in the air.
      const out = new Set<number>();
      for (const x of occ.people) {
        // Gull Britannia: (people) the same crowd on both presets (the lower turned out two in three): they are solid.
        out.add(x.group);
        const seed0 = orng.next();
        const seed = x.child ? 0.71 + seed0 * 0.28 : seed0;
        const scale = x.child ? childScale(orng.next()) : statureScale(orng.next());
        const stir = x.act === DO.idle && orng.next() < 0.45 ? DO.chat : undefined;
        this.still.push({ e: x.e, n: x.n, y: x.y, floating: false, facing: x.facing, person: { look: x.look, scale, ...dressPerson(x.look, orng), phase: 0, rate: 0, act: x.act, seed: x.child ? -seed : seed }, group: x.group, home: 0, cleared: false, occasion: 'm2', stir, act0: x.act });
        holders.set(at(x.group, x.e, x.n), scale);
      }
      for (const p of occ.props) if (out.has(p.group)) this.crowdProps.push({ ...p, scale: holders.get(at(p.group, p.e, p.n)) ?? 1 });
      this.occasionCount = this.still.filter((s) => s.occasion).length;
    }
    // Gull Britannia (agent garrison): the guards' posts' men (src/render/dressing/plan.ts GARRISON_POSTS): one in each
    // sandbagged post looking out over its wall, one at each tea urn with a mug. On a stream of their own, from the
    // dressing's plan (the same on both presets): they are solid, and nobody else's draws move.
    {
      const grng = createRng((o.seed ?? 4242) + 217);
      let k = 0;
      for (const d of o.dressing ?? []) {
        if (d.kind !== 'sandbags' && d.kind !== 'urn') continue;
        // Gull Britannia: (ramparts, O-72) the Kommandatura's own post and urn at the College's gate are manned by its
        // own plan, last of all (./period/collegeGuard.ts), so that nobody's place in the list moves.
        if (inEstate(d.e, d.n) || (d.e < -440 && d.e > -600 && d.n > 830 && d.n < 880)) continue;
        const [x, z] = d.kind === 'sandbags' ? [0.45, -0.35] : [0.2, 0.75];
        const e = d.e + x * Math.cos(d.yaw) - z * Math.sin(d.yaw);
        const n = d.n - x * Math.sin(d.yaw) - z * Math.cos(d.yaw);
        const look = LOOK.garrison;
        const seed = 0.05 + grng.next() * 0.3;
        const scale = statureScale(grng.next());
        const act = d.kind === 'urn' ? DO.hold : DO.idle;
        const g = 2_000_000 + k++;
        this.still.push({ e, n, y: d.h, floating: false, facing: d.yaw, person: { look, scale, ...dressPerson(look, grng), phase: 0, rate: 0, act, seed }, group: g, home: 0, cleared: false });
        if (act === DO.hold) this.crowdProps.push({ id: 'cup', e, n, y: d.h, yaw: d.yaw, scale, group: g });
      }
    }
    // Gull Britannia (ends; O-1's leftover): the people on Kingswear's island platform, a porter, a ticket collector and
    // passengers waiting (./period/platformFolk.ts), standing or on the platform's own seats (drawing only, not benches).
    // Their places are a fixed plan clear of the trains; who they look like is on a stream of their own, so that nobody
    // else's draws move and the same people stand on both presets. They are last of all, so nobody's index moves.
    if (o.railway) {
      const krng = createRng((o.seed ?? 4242) + 1864);
      let k = 0;
      for (const x of kingswearPlatformFolk(o.railway, (e, n) => o.groundAt(e, n))) {
        const seed0 = krng.next();
        const seed = x.child ? 0.71 + seed0 * 0.28 : x.look === LOOK.uniform ? 0.41 + seed0 * 0.28 : seed0;
        const scale = x.child ? childScale(krng.next()) : statureScale(krng.next());
        const g = 3_000_000 + k++;
        this.still.push({ e: x.e, n: x.n, y: x.y, floating: false, facing: x.facing, person: { look: x.look, scale, ...dressPerson(x.look, krng), phase: 0, rate: 0, act: x.act, seed: x.child ? -seed : seed }, group: g, home: 0, cleared: false });
        if (x.prop) this.crowdProps.push({ id: x.prop, e: x.e, n: x.n, y: x.y, yaw: x.facing, scale, group: g });
      }
    }
    // Gull Britannia: (the lead, O-47; owner, 14 Dec 2026: "There should be a lookout on top of the church in the town
    // and one in Kingswear") the garrison's lookouts on the two church towers, field glasses to their eyes
    // (./period/lookouts.ts): a fixed plan on a stream of its own, after everyone else, so that nobody's index moves
    // and both presets have the same two men. Only in the whole town, which is given its railway (a test's small
    // street has neither tower).
    if (o.railway) {
      const lrng = createRng((o.seed ?? 4242) + 1967);
      LOOKOUTS.forEach((x, k) => {
        const seed = 0.05 + lrng.next() * 0.3;
        const scale = statureScale(lrng.next());
        const g = LOOKOUT_GROUP + k;
        this.still.push({ e: x.e, n: x.n, y: x.h, floating: false, facing: x.facing, person: { look: x.look, scale, ...dressPerson(x.look, lrng), phase: 0, rate: 0, act: x.act, seed }, group: g, home: 0, cleared: false });
        this.crowdProps.push({ id: x.prop, e: x.e, n: x.n, y: x.h, yaw: x.facing, scale, group: g });
      });
    }
    // Gull Britannia: (the lead, O-43; owner, 14 Dec 2026: "Please have a Russian folk band in the park band stand")
    // the garrison's folk ensemble on the bandstand in Royal Avenue Gardens (./period/band.ts): a fixed plan on no
    // stream, after everyone else, so that nobody's index moves and both presets have the same five. Only in the
    // whole town (a test's small street has no bandstand).
    if (o.railway) {
      BANDSMEN.forEach((x, k) => {
        const at = bandsmanAt(x);
        const g = BAND_GROUP + k;
        // The side cap square on the head or pushed back (the seed's share: src/render/people.ts optionOf).
        const seed = x.opt === 1 ? 0.12 + 0.05 * k : 0.45 + 0.04 * k;
        this.still.push({ e: at.e, n: at.n, y: BAND.floor, floating: false, facing: at.facing, person: { look: BAND_LOOK, scale: x.scale, ...dressAs(BAND_LOOK, k, [0, k * 2 + 1, k + 2]), phase: 0, rate: 0, act: x.act, seed }, group: g, home: 0, cleared: false });
        this.crowdProps.push({ id: x.prop, e: at.e, n: at.n, y: BAND.floor, yaw: at.facing, scale: x.scale, group: g });
        this.bandStill.push(this.still.length - 1);
      });
    }
    // The benches: the quays' own and the crowd's at the Embankments' rail.
    const benches = [...placed.benches, ...crowd.benches];
    // Gull Britannia: (the lead, O-59; owner, 15 Dec 2026: "Please have Travel permits being checked at military
    // checkpoints") the garrison's permit checks (../gull/game/checkpoints.ts): at five of its barriers a sentry with
    // a clipboard, a townsperson holding out a permit, and a short queue behind. A fixed plan; who they look like is
    // on a stream of their own; they come after everyone else, so that nobody's index moves and both presets have the
    // same people. Each stands where the street may stand anybody (off the carriageway, clear of the tank's reach,
    // of walls, cars and furniture); one who may not is left out and named. Each checkpoint is one group, so a file
    // that clears one of a party clears it all. Only in the whole town (a test's small street has no barrier).
    if (o.railway) {
      const prng = createRng((o.seed ?? 4242) + 1759);
      const stand = this.standAt(fitted, benches, true);
      CHECKPOINTS.forEach((c, k) => {
        const g = CHECKPOINT_GROUP + k;
        checkpointSpots(c).forEach((x, i) => {
          const look = x.look === 'garrison' ? LOOK.garrison : LOOK[x.look];
          const seed = x.look === 'garrison' ? 0.05 + prng.next() * 0.3 : prng.next();
          const scale = statureScale(prng.next());
          const dress = dressPerson(look, prng);
          const y = stand(x.e, x.n, PERMIT_ROOM_M);
          if (y === undefined) return void this.permitsLeftOut.push(`${c.id}: the ${x.role} at (${x.e.toFixed(1)}, ${x.n.toFixed(1)})`);
          // The sentry and the bearer each hold something out; of those waiting, every other one has turned to talk.
          const act = x.role !== 'waiting' ? DO.hold : i % 2 ? DO.chat : DO.idle;
          this.still.push({ e: x.e, n: x.n, y, floating: false, facing: x.facing, person: { look, scale, ...dress, phase: 0, rate: 0, act, seed }, group: g, home: 0, cleared: false });
          if (x.role !== 'waiting') this.crowdProps.push({ id: x.role === 'sentry' ? 'clipboard' : 'permit', e: x.e, n: x.n, y, yaw: x.facing, scale, group: g });
          if (x.withCase) {
            // Their suitcase, set down at their right hand, end on to the queue.
            const side = x.facing + Math.PI / 2;
            const ce = x.e + Math.sin(side) * 0.42;
            const cn = x.n + Math.cos(side) * 0.42;
            this.crowdProps.push({ id: 'case', e: ce, n: cn, y: stand(ce, cn, 0.1) ?? y, yaw: side, scale: 1, group: g });
          }
        });
      });
    }
    // Gull Britannia: (battery; owner, 15 Dec 2026, O-54) the missile batteries' crews (../gull/game/battery.ts
    // BATTERY_CREW): a fixed plan on no shared stream (who they look like is on one of their own), after everyone else,
    // so that nobody's index moves and both presets have the same men. Each stands inside his wire on the ground as
    // drawn, with field glasses (he points a gull out or salutes it, as a lookout does) or the duty officer's clipboard.
    if (o.railway) {
      const brng = createRng((o.seed ?? 4242) + 1754);
      BATTERY_CREW.forEach((x, k) => {
        const [e, n] = crewAt(x);
        const y = o.groundAt(e, n);
        const facing = (x.facing * Math.PI) / 180;
        const seed = 0.05 + brng.next() * 0.3;
        const scale = statureScale(brng.next());
        const g = BATTERY_CREW_GROUP + k;
        this.still.push({ e, n, y, floating: false, facing, person: { look: LOOK.garrison, scale, ...dressPerson(LOOK.garrison, brng), phase: 0, rate: 0, act: x.prop === 'glasses' ? DO.watch : DO.hold, seed }, group: g, home: 0, cleared: false });
        this.crowdProps.push({ id: x.prop, e, n, y, yaw: facing, scale, group: g });
      });
    }
    // handoff: (market; owner, 15 Dec 2026, O-65) the Pannier Market's market day (../gull/game/market.ts marketFolk):
    // stallholders, customers and the garrison's inspector, a fixed plan after everyone else on a stream of its own, so
    // that nobody's index moves and both presets have the same people.
    if (o.railway) {
      const mrng = createRng((o.seed ?? 4242) + 1967);
      const LOOKS = { man: LOOK.man, woman: LOOK.woman, casual: LOOK.casual, garrison: LOOK.garrison } as const;
      const ACTS = { idle: DO.idle, chat: DO.chat, hold: DO.hold, watch: DO.watch } as const;
      marketFolk().forEach((x, k) => {
        const [e, n] = marketAt(x.u, x.v);
        const y = o.groundAt(e, n);
        const facing = (x.facing * Math.PI) / 180;
        const look = LOOKS[x.look];
        const seed = 0.05 + mrng.next() * 0.3;
        const scale = statureScale(mrng.next());
        const g = MARKET_FOLK_GROUP + k;
        this.still.push({ e, n, y, floating: false, facing, person: { look, scale, ...dressPerson(look, mrng), phase: 0, rate: 0, act: ACTS[x.act], seed }, group: g, home: 0, cleared: false });
        if (x.prop) this.crowdProps.push({ id: x.prop, e, n, y, yaw: facing, scale, group: g });
      });
    }
    // Gull Britannia: (ramparts; owner, 16 Dec 2026, O-72) the men of the Kommandatura's defences round the College
    // (./period/collegeGuard.ts): a fixed plan on a stream of its own (who they look like), after everyone else, so that
    // nobody's index moves and both presets have the same men. Each holds glasses or a clipboard: he points a gull out
    // or salutes it. Only in the whole town (a test's small street has no College).
    if (o.railway) {
      const crng = createRng((o.seed ?? 4242) + 1905);
      COLLEGE_GUARD.forEach((x, k) => {
        const y = o.groundAt(x.e, x.n);
        const facing = (x.facing * Math.PI) / 180;
        const seed = 0.05 + crng.next() * 0.3;
        const scale = statureScale(crng.next());
        const g = COLLEGE_GUARD_GROUP + k;
        this.still.push({ e: x.e, n: x.n, y, floating: false, facing, person: { look: x.look, scale, ...dressPerson(x.look, crng), phase: 0, rate: 0, act: x.act, seed }, group: g, home: 0, cleared: false });
        this.crowdProps.push({ id: x.prop, e: x.e, n: x.n, y, yaw: facing, scale, group: g });
      });
    }
    // Gull Britannia: (enrich; owner, December 2026, O-98) the people of the additions (../gull/game/additions67.ts): the
    // flying boat's crew and the rest, a fixed plan on a stream of their own (who they look like), last of all, so that
    // nobody's index moves and both presets have the same people. Those afloat ride with the tide on their own decks.
    if (o.railway) {
      const arng = createRng((o.seed ?? 4242) + 1098);
      const ids = [...new Set(ADDITION_FOLK.map((x) => x.of))];
      for (const x of ADDITION_FOLK) {
        const { e, n, facing, y, floating } = additionFolkAt(x, (a, b) => o.groundAt(a, b));
        const look = LOOK[x.look];
        const seed = 0.05 + arng.next() * 0.3;
        const scale = x.child ? childScale(arng.next()) : statureScale(arng.next());
        const g = ADDITION_GROUP + ids.indexOf(x.of);
        // (enrich2) A child, as everywhere in the street, is a seed below nought; a coat the plan names is worn.
        const worn = x.dress === undefined ? {} : (({ r, g: green, b }) => ({ r, g: green, b }))(new THREE.Color(x.dress));
        this.still.push({ e, n, y, floating, facing, person: { look, scale, ...dressPerson(look, arng), ...worn, phase: 0, rate: 0, act: DO[x.act], seed: x.child ? -(0.71 + seed * 0.8) : seed }, group: g, home: 0, cleared: false });
        if (x.prop) this.crowdProps.push({ id: x.prop, e, n, y, yaw: facing, scale, group: g });
      }
    }
    // Gull Britannia: (noss2, D523) the hands in the yard at Noss (./period/yardHands.ts): a fixed plan, who they look like
    // on a stream of their own, last of all, so that nobody's index moves and both presets have the same men.
    if (o.railway) {
      const yrng = createRng((o.seed ?? 4242) + 2093);
      for (const x of YARD_HANDS) {
        const seed = 0.05 + yrng.next() * 0.3;
        const scale = statureScale(yrng.next());
        const worn = (({ r, g, b }) => ({ r, g, b }))(new THREE.Color(x.dress));
        this.still.push({ e: x.e, n: x.n, y: x.y ?? o.groundAt(x.e, x.n), floating: false, facing: (x.facing * Math.PI) / 180, person: { look: LOOK.man, scale, ...dressPerson(LOOK.man, yrng), ...worn, phase: 0, rate: 0, act: DO[x.act], seed }, group: YARD_HANDS_GROUP + x.group, home: 0, cleared: false });
      }
    }
    // Gull Britannia: (goods) the men of Kingswear's goods yard (./layout67/goodsPlan.ts), likewise, after everyone else.
    if (o.railway) {
      const grng = createRng((o.seed ?? 4242) + 2812);
      for (const x of GOODS_HANDS) {
        const seed = 0.05 + grng.next() * 0.3;
        const scale = statureScale(grng.next());
        const worn = x.dress === undefined ? {} : (({ r, g, b }) => ({ r, g, b }))(new THREE.Color(x.dress));
        const y = o.groundAt(x.e, x.n);
        const facing = (x.facing * Math.PI) / 180;
        const g = GOODS_HANDS_GROUP + x.group;
        this.still.push({ e: x.e, n: x.n, y, floating: false, facing, person: { look: x.look, scale, ...dressPerson(x.look, grng), ...worn, phase: 0, rate: 0, act: DO[x.act], seed }, group: g, home: 0, cleared: false });
        if (x.prop) this.crowdProps.push({ id: x.prop, e: x.e, n: x.n, y, yaw: facing, scale, group: g });
      }
    }
    // Gull Britannia: (edge) kept for keepAboveTide, once what is drawn is known (setDrawnFoot).
    this.placing = () => {
      const walls = o.buildings ? clearOfBuildings(o.buildings, [0.3, 0.3]) : () => true;
      return {
        stand: this.standAt(fitted, benches, true),
        clear: (e, n) => walls(e, n, 0) && !fitted.some((p) => {
          const [de, dn] = [e - p.e, n - p.n];
          return Math.abs(de) < 6 && Math.abs(dn) < 6 && Math.abs(de * Math.sin(p.yaw) + dn * Math.cos(p.yaw)) < VEHICLE[p.id].L / 2 + 0.25 && Math.abs(de * Math.cos(p.yaw) - dn * Math.sin(p.yaw)) < VEHICLE[p.id].W / 2 + 0.25;
        }),
      };
    };
    // Gull Britannia: (the lead) whoever and whatever was stood on the bare ground stands on it as it is drawn: by a
    // wall the grid's slope and the drawn ground differ (src/render/fabric/groundFit.ts drawnGround).
    if (o.feetAt) {
      const bare = (x: { e: number; n: number; y: number; floating?: boolean }) => !x.floating && o.surfaceAt?.(x.e, x.n) === undefined && o.apronAt?.(x.e, x.n) === undefined && Math.abs(x.y - o.groundAt(x.e, x.n)) < 0.03;
      for (const list of [this.still, this.crowdProps, benches]) for (const x of list) if (bare(x)) x.y = o.feetAt(x.e, x.n);
    }
    if (benches.length) {
      const bench = new THREE.InstancedMesh(benchGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), benches.length);
      bench.name = 'benches';
      benches.forEach((b, i) => {
        this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -b.facing);
        bench.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(b.e, b.y, -b.n), this.q.clone(), this.sc));
      });
      bench.receiveShadow = true;
      this.fixed.add(bench);
    }
    this.buildProps();
    this.fleet.mesh.castShadow = !low;
    this.fleet.mesh.receiveShadow = true;
    this.fleet.mesh.frustumCulled = false;
    this.fixed.add(this.fleet.mesh);
    // Near within 60 m (35 m on the lower preset), the plain far form out to 600 m (350 m).
    // Gull Britannia: the collision bake leaves these out by this name (src/gull/view/heightCapture.ts notSolid, with
    // 'crowd-things' below): a new name for anything that moves or is cleared must be added there.
    // Gull Britannia (agent figures2): within 7 m of the camera, on both presets, the close form (rounder heads, shoulders,
    // arms and hems: fresh-eyes review S-5); only a few dozen are ever that near, even beside File 2's crowd.
    // (crew) ... and room for those aboard the river's vessels (`aboardFrom`), who are drawn with them.
    this.people = new PeopleDraw(this.walkers.length + this.still.length + ABOARD_MAX, low ? 35 : 60, low ? 350 : 600, 'townspeople', CLOSE_RANGE, 96);
    this.fixed.add(...this.people.meshes);
  }

  /**
   * Gull Britannia (agent townsfolk): where a person of the crowd can stand at (e, n) with `room` m clear: the height
   * of the pavement, quay or deck, or undefined (see CrowdInput.standAt).
   */
  private standAt(parked: readonly Placement<VehicleId>[], benches: readonly { e: number; n: number }[], nearWalls = false): (e: number, n: number, room: number) => number | undefined {
    const o = this.o;
    // Gull Britannia: (the lead) what a landmark builds where the map has no outline: Kingswear's goods shed, which a
    // man of the station forecourt's crowd stood a foot from the end wall of.
    const frame = o.railway ? kingswearPlatform(o.railway, (e, n) => o.groundAt(e, n)) : undefined;
    const sheds: [number, number][][] = [...(frame ? [goodsShedRing(frame.at)] : []), ...gardenWallRings(), ...streetWallRings(), ...plotWallRings()]; // (kingswear7) and Kingswear's garden walls; (plots12) and the walls between Dartmouth's back plots
    const rooms = new Map<number, (e: number, n: number, yaw: number) => boolean>();
    const clearOf = (rings: readonly (readonly (readonly [number, number])[])[], room: number) => {
      const k = Math.round(room * 20) + (rings === o.buildings ? 0 : rings === sheds ? 2000 : 1000);
      let f = rooms.get(k);
      if (!f) rooms.set(k, (f = clearOfBuildings(rings, [room, room])));
      return f;
    };
    // The parked vehicles' footprints.
    const cars = parked.map((p) => {
      // Gull Britannia: (motors) a garrison lorry by its own size.
      const [a, b] = p.id === 'bicycle' || p.id === 'pram' || p.id === 'handcart' ? [1, 0.4] : footprintHalf(VEHICLE[p.id].L, VEHICLE[p.id].W, VEHICLE[p.id].kind === 'military');
      const ue = Math.sin(p.yaw), un = Math.cos(p.yaw);
      return ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([s, t]) => [p.e + ue * a * s + un * b * t, p.n + un * a * s - ue * b * t] as const);
    });
    // Things standing on the ground: the furniture, the benches, the dressing (not the wall pieces), each with its size.
    const things: [number, number, number][] = [
      ...this.plan.furniture.map((f) => [f.e, f.n, f.id === 'k6' || f.id === 'busstop' ? 1.0 : 0.6] as [number, number, number]),
      ...benches.map((b) => [b.e, b.n, 1.1] as [number, number, number]),
      // handoff: (agitprop) a garrison kiosk is 2.4 × 1.8 m under a wider roof, a poster column 1.6 m across.
      ...(o.dressing ?? []).filter((p) => !['case', 'poster', 'enamel', 'wallboard', 'banner', 'wallflag', 'roof'].includes(p.kind)).map((p) => [p.e, p.n, p.kind === 'kiosk' ? 2.0 : p.kind === 'column' ? 1.2 : p.kind === 'sentry' || p.kind === 'barrier' || p.kind === 'crabpots' || p.kind === 'nets' ? 1.6 : 0.8] as [number, number, number]),
    ];
    const CELL = 8;
    const thingHash = new Map<number, [number, number, number][]>();
    for (const t of things) {
      const k = Math.floor(t[0] / CELL) * 100003 + Math.floor(t[1] / CELL);
      const list = thingHash.get(k) ?? [];
      list.push(t);
      thingHash.set(k, list);
    }
    const nearThing = (e: number, n: number, room: number) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const t of thingHash.get((Math.floor(e / CELL) + i) * 100003 + Math.floor(n / CELL) + j) ?? []) if (Math.hypot(t[0] - e, t[1] - n) < t[2] + room) return true;
      return false;
    };
    // The carriageways, sampled every metre: nobody stands where the traffic runs.
    const lanes = new Map<number, [number, number, number][]>();
    for (let i = 0; i < this.segs.length; i++) {
      const s = this.segs[i]!;
      if (CAR_SPEED[s.c] === undefined) continue;
      for (let x = 0; x <= s.len; x += 1) {
        const p = along(s, x);
        const k = Math.floor(p.e / CELL) * 100003 + Math.floor(p.n / CELL);
        const list = lanes.get(k) ?? [];
        list.push([p.e, p.n, ROAD_WIDTH[s.c]! / 2]);
        lanes.set(k, list);
      }
    }
    const onCarriageway = (e: number, n: number, room: number) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const t of lanes.get((Math.floor(e / CELL) + i) * 100003 + Math.floor(n / CELL) + j) ?? []) if (Math.hypot(t[0] - e, t[1] - n) < t[2] + room * 0.5 + 0.15) return true;
      return false;
    };
    return (e, n, room) => {
      if (o.keepOut?.(e, n)) return undefined;
      if (onCarriageway(e, n, room) || nearThing(e, n, room)) return undefined;
      if (this.tankSweep(e, n, TANK_CLEAR_M)) return undefined;
      if (o.buildings && !clearOf(o.buildings, room + 0.15)(e, n, 0)) return undefined;
      if (cars.length && !clearOf(cars, room + 0.2)(e, n, 0)) return undefined;
      if (sheds.length && !clearOf(sheds, room + 0.4)(e, n, 0)) return undefined;
      const surface = o.surfaceAt?.(e, n);
      if (surface !== undefined) {
        // Gull Britannia: (the lead) a road's level reaches past what is drawn of it where the ground falls away at its
        // side (Fore Street over Kingswear's platforms, where three stood 2 m up in the air): nobody stands there.
        const drawn = o.deckAt?.(e, n) === undefined ? o.feetAt?.(e, n) : undefined;
        return drawn !== undefined && surface - drawn > STAND_OVER_M ? undefined : surface;
      }
      // Bare ground: only well clear of walls, where the drawn ground and the terrain agree, and above the tide.
      // (parade2) An occasion's crowd stands on its pavement against the fronts, as people do.
      if (!nearWalls && o.buildings && !clearOf(o.buildings, 4)(e, n, 0)) return undefined;
      const g = o.groundAt(e, n);
      // Gull Britannia: on a parking apron they stand on its tar (who may stand is decided as before, from the ground).
      return g >= DRY_ODN ? Math.max(g, o.apronAt?.(e, n) ?? -Infinity) : undefined;
    };
  }

  /** Gull Britannia (agent townsfolk): the crowd's things (rods, buckets, dogs, cups...), merged, for those not cleared. */
  private buildProps(): void {
    for (const c of [...this.propsGroup.children]) {
      this.propsGroup.remove(c);
      (c as THREE.Mesh).geometry?.dispose();
    }
    if (!this.propsGroup.parent) {
      this.propsGroup.name = 'crowd-things';
      this.fixed.add(this.propsGroup);
    }
    const clearedGroups = new Set(this.still.filter((s) => s.cleared || (s.occasion !== undefined && s.occasion !== this.occasion)).map((s) => s.group));
    // Gull Britannia: (the lead, O-82) the band's instruments move with their players, so they are a mesh of their own.
    const ofBand = (g: number) => g >= BAND_GROUP && g < BAND_GROUP + BANDSMEN.length;
    this.propsMaterial ??= dissolveBesideCamera(paintMaterial({ roughness: 0.75 })); // Gull Britannia (the lead): gone with their holders beside the camera
    // Gull Britannia: (the lead, O-79's last part) what is carried in the hand goes with its holder, in a mesh of its
    // own: the first such thing of each of those standing (whoever stands where it is, of its group).
    const at = (g: number, e: number, n: number) => `${g}:${e.toFixed(2)},${n.toFixed(2)}`;
    const holder = new Map<string, number>();
    this.still.forEach((x, i) => holder.set(at(x.group, x.e, x.n), i));
    this.heldOf = new Int32Array(this.still.length).fill(-1);
    this.heldProps = undefined;
    const inHand: CrowdProp[] = [];
    const taken = new Set<CrowdProp>();
    for (const p of this.crowdProps) {
      if (!HELD.has(p.id) || clearedGroups.has(p.group) || ofBand(p.group)) continue;
      const i = holder.get(at(p.group, p.e, p.n));
      if (i === undefined || this.heldOf[i]! >= 0) continue;
      this.heldOf[i] = inHand.length;
      inHand.push(p);
      taken.add(p);
    }
    // Gull Britannia: (crew) what those aboard the river's vessels wear and hold is in the same mesh, after the street's.
    this.heldAboard = inHand.length;
    const aboard = this.aboard?.things ?? [];
    if (inHand.length || aboard.length) {
      this.heldProps = new HeldProps([...inHand, ...aboard], this.propsMaterial, this.o.detail === 'low');
      this.propsGroup.add(this.heldProps.mesh);
    }
    const geo = crowdPropsGeometry(this.crowdProps.filter((p) => !clearedGroups.has(p.group) && !ofBand(p.group) && !taken.has(p)), this.o.detail === 'low', (p) => holder.has(at(p.group, p.e, p.n)));
    this.bandProps = undefined;
    const seats = this.bandStill.map((i, k) => ({ x: this.still[i]!, man: BANDSMEN[k]! })).filter((s) => !clearedGroups.has(s.x.group));
    if (seats.length) {
      this.bandProps = new BandProps(seats.map((s) => ({ man: s.man, e: s.x.e, n: s.x.n, y: s.x.y, facing: s.x.facing, scale: s.x.person.scale })), this.propsMaterial, this.o.detail === 'low');
      this.propsGroup.add(this.bandProps.mesh);
    }
    this.dogTails = undefined;
    if (!geo) return;
    this.dogTails = new DogTails(geo, this.crowdProps.filter((p) => p.id === 'dog' && !clearedGroups.has(p.group)), DOG_AT); // Gull Britannia: (fauna)
    const mesh = new THREE.Mesh(geo, this.propsMaterial);
    mesh.name = 'crowd-things';
    mesh.receiveShadow = true;
    this.propsGroup.add(mesh);
  }

  /**
   * Gull Britannia (agent townsfolk): clear the crowd off an operation's ground (src/render/period/crowd.ts
   * missionGround): nobody stands there, and the walkers turn back at its edge (those inside when it is cleared are not
   * drawn until they are out). An empty list brings everyone back.
   */
  setCleared(areas: readonly ClearArea[]): void {
    this.cleared = areas;
    // (parade2) An occasion's people are its own: never cleared by its ground.
    for (const s of this.still) s.cleared = !s.occasion && inAreas(areas, s.e, s.n, 1);
    // A group goes together: if one of a group is cleared, all of it is.
    const groups = new Set(this.still.filter((s) => s.cleared).map((s) => s.group));
    for (const s of this.still) s.cleared = groups.has(s.group);
    this.buildProps();
  }

  /**
   * Gull Britannia (agent parade2): turn out (or send home) an operation's occasion (src/render/period/crowd.ts
   * planOccasion): its people are drawn only while `id` is played. `stirred`: it has gone wrong, and some of them turn to
   * each other (not under "reduce motion", where everyone holds still).
   */
  setOccasion(id: string | undefined, stirred = false): void {
    const stir = stirred && !flagMotionReduced();
    if (id === this.occasion && stir === this.stirred) return;
    const changed = id !== this.occasion;
    this.occasion = id;
    this.stirred = stir;
    for (const s of this.still) if (s.occasion && s.stir !== undefined) s.person.act = stir ? s.stir : s.act0!;
    if (changed) this.buildProps();
  }

  /** (parade2) Where the people of the occasion turned out now stand (e, n), for the tests. */
  occasionNow(): [number, number][] {
    return this.still.filter((s) => s.occasion && s.occasion === this.occasion).map((s) => [s.e, s.n]);
  }

  /** (figures2) The town's own people standing, sitting and waiting: where, which way they face (compass), doing what. */
  standingPoses(queues = true): { e: number; n: number; facing: number; act: number }[] {
    return this.still.filter((s) => !s.occasion && (queues || !s.queue)).map((s) => ({ e: s.e, n: s.n, facing: s.facing, act: s.person.act }));
  }

  /** Gull Britannia: where the town's own people stand, sit and wait (e, n): not the walkers, not an occasion's crowd. */
  standingNow(): [number, number][] {
    return this.still.filter((s) => !s.occasion).map((s) => [s.e, s.n]);
  }

  /** Where everyone in the street is now (e, n): the walkers and the people standing, sitting and waiting (not cleared). */
  peopleNow(): [number, number][] {
    const out: [number, number][] = this.walkers.map((w) => {
      const p = this.walkAt(w);
      return [p.e, p.n];
    });
    for (const s of this.still) if (!s.cleared && (!s.occasion || s.occasion === this.occasion)) out.push([s.e, s.n]);
    return out;
  }

  private pick(list: number[], weight: (i: number) => number, rng: { next(): number } = this.rng): number {
    let total = 0;
    for (const i of list) total += weight(i);
    let r = rng.next() * total;
    for (const i of list) {
      r -= weight(i);
      if (r <= 0) return i;
    }
    return list[list.length - 1]!;
  }

  /**
   * Gull Britannia: (movers) the moving traffic as planned, as plain data for the game to drive
   * (src/gull/game/roadTraffic.ts RoadPlan): the roads, the ones the traffic drives on, and each vehicle. The same on
   * both presets.
   */
  trafficPlan(): { segs: { c: string; pts: readonly (readonly [number, number])[] }[]; drive: number[]; speeds: Record<string, number>; widths: Record<string, number>; vehicles: { id: VehicleId; seg: number; dir: 1 | -1; s: number; v: number; halfBase: number }[] } {
    return { segs: this.segs.map((s) => ({ c: s.c, pts: s.pts })), drive: [...this.drive], speeds: { ...CAR_SPEED }, widths: { ...ROAD_WIDTH }, vehicles: this.trafficStart.map((v) => ({ ...v })) };
  }

  /**
   * Gull Britannia: (movers) draw the moving traffic where the game has it (vehicle i of trafficPlan, between the
   * game's steps), or undefined where it is not about. Unset, the street moves its traffic itself, as before.
   */
  driveFrom(pose?: (i: number) => { e: number; n: number; h: number; heading: number; pitch: number } | undefined): void {
    this.driven = pose;
  }

  /**
   * Gull Britannia: (garrison) draw the garrison's tank where the game has it (src/gull/game/tankPatrol.ts), between the
   * game's steps, with its tracks' phase (0 to 2), or nowhere while it is away.
   */
  garrisonFrom(pose?: () => TankDrawn | undefined): void {
    this.garrison = pose;
  }

  /** Gull Britannia: (movers) the road's surface at (e, n) as the street stands its vehicles on it (m ODN). */
  roadAt(e: number, n: number, going?: RoadUnder): number {
    return this.heightAt(e, n, going);
  }

  /**
   * Gull Britannia: (people) the street's people as planned, as plain data for the game (src/gull/game/townsfolk.ts):
   * the walkers (their route, way, place, pace and side; stature, look, a child or not) and everyone standing, sitting
   * and waiting (where, which way they face, doing what, holding what; their group; an occasion's crowd marked), in
   * the order peopleFrom draws them: the walkers first. The same on both presets. Read it after setDrawnFoot.
   */
  peoplePlan(): {
    walkers: { seg: number; dir: 1 | -1; s: number; v: number; side: number; scale: number; look: number; child: boolean; patrol?: boolean; mate?: number }[];
    standing: { e: number; n: number; h: number; floating: boolean; facing: number; act: number; look: number; child: boolean; scale: number; group: number; prop?: string; occasion?: string; queue?: boolean }[];
  } {
    const held = new Map<string, string>();
    const key = (g: number, e: number, n: number) => `${g}:${e.toFixed(2)},${n.toFixed(2)}`;
    for (const p of this.crowdProps) held.set(key(p.group, p.e, p.n), p.id);
    return {
      // (the lead, O-39) A patrol's two are each other's mate: pairs from patrolFrom on.
      walkers: this.walkers.map((w, i) => ({ seg: w.seg, dir: w.dir, s: w.s, v: w.v, side: w.side, scale: w.scale ?? 1, look: this.walkerLook[i]!.look, child: this.walkerLook[i]!.seed < 0, ...(i >= this.patrolFrom ? { patrol: true, mate: this.patrolFrom + ((i - this.patrolFrom) ^ 1) } : {}) })),
      standing: this.still.map((x) => ({ e: x.e, n: x.n, h: x.y, floating: x.floating, facing: x.facing, act: x.occasion ? (x.act0 ?? x.person.act) : x.person.act, look: x.person.look, child: x.person.seed < 0, scale: x.person.scale, group: x.group, prop: held.get(key(x.group, x.e, x.n)), occasion: x.occasion, queue: x.queue })),
    };
  }

  /** Gull Britannia: (people) a walking route's length (m), and the point of its line `s` m along it. */
  routeLength(seg: number): number {
    return this.segs[seg]?.len ?? 0;
  }
  routeAt(seg: number, s: number): { e: number; n: number } {
    const p = along(this.segs[seg]!, s);
    return { e: p.e, n: p.n };
  }

  /**
   * Gull Britannia: (people) where a walker of the game is on the pavement, and the way they face, as the street walks
   * its own (walkAt; it keeps its working on `w`); and their feet at (e, n) (walkerFeet).
   */
  walkPlace(w: { seg: number; dir: 1 | -1; s: number; v: number; side: number }, dt: number): { e: number; n: number; de: number; dn: number } {
    return this.walkAt(w as Mover, dt);
  }
  feetOfWalker(e: number, n: number, level?: RoadUnder): number {
    return this.walkerFeet(e, n, level);
  }

  /**
   * Gull Britannia: (people) draw the street's people where the game has them (peoplePlan's order: the walkers, then
   * those standing), posed as the game says, or not at all where it says undefined. Unset, the street moves them.
   */
  peopleFrom(pose?: (k: number) => PersonDrawn | undefined): void {
    this.peopled = pose;
  }

  /**
   * Gull Britannia: (crew) those aboard the river's vessels (src/gull/view/crewView.ts), drawn last each frame with the
   * street's own figures: no mesh and no draw call of their own. What they wear and hold goes in the crowd's held things.
   */
  aboardFrom(aboard: Aboard | undefined): void {
    this.aboard = aboard;
    this.buildProps();
  }
  private aboard: Aboard | undefined;
  private heldAboard = 0;
  private drawAboard(time: number, dt: number, eye: THREE.Vector3, before: (dx: number, dy: number, dz: number) => number, calm: boolean): void {
    const [held, from] = [this.heldProps, this.heldAboard];
    this.aboard?.draw({
      time, dt, eye, before, calm, waterLevel: this.waterLevel, near: this.people.nearRange,
      person: (p, x, y, z, yaw, d2) => this.people.push(p, x, y, z, yaw, d2),
      thing: (i, x, y, z, yaw, carry) => held?.place(from + i, x, y, z, yaw, true, carry),
      hide: (i) => held?.hide(from + i),
    });
  }

  /**
   * Gull Britannia: (the lead; manner) one person's walk for this frame, from where they are now and in their own manner
   * (./manner.ts), each foot staying where it was put (./footwork.ts). `pace` is what a walker first seen in mid-street
   * is taken to be walking at (0: standing). `stepped` has which way they are drawn facing.
   */
  private stepGait(k: number, e: number, n: number, h: number, facing: number, scale: number, act: number, own: number, pace: number, d2: number, dt: number, calm: boolean): void {
    const w = this.stepping;
    w.manner = this.manners[k]!;
    w.scale = scale;
    w.running = act === ACT.run;
    w.pace = pace;
    w.near = d2 <= this.people.nearRange ** 2;
    w.calm = calm;
    w.seated = act === ACT.sit || act === ACT.lounge;
    w.left = (this.idleWho[k]!.key & 1) === 1;
    const g = k * GAIT_FLOATS;
    this.footwork.step(k, e, n, h, facing, w, dt, this.gaitBuf, g);
    // An answer's arms are the answer's own (the shader took the walk's off there before).
    if (act > 8.5 && act !== own) {
      for (let i = G.armR; i <= G.elbL; i++) this.gaitBuf[g + i] = 0;
      walkTurns.r = walkTurns.l = 0;
    }
  }
  /** Gull Britannia: (manner) the head and the shoulders of somebody on their feet, after `stepGait`: the way they turn first, and as they walk what they look at. */
  private eyes(p: DrawnPerson, k: number, e: number, n: number, h: number, walking: boolean, near: boolean, time: number, dt: number, calm: boolean): void {
    p.rate = -stepped.ahead;
    if (!near) return;
    const f = this.gaze.look(k, this.idleWho[k]!.key, e, n, h, stepped.yaw, stepped.ahead, walking ? 1 : 0, time, dt, calm, k >= this.patrolFrom && k < this.walkers.length ? this.patrolFrom + ((k - this.patrolFrom) ^ 1) : -1);
    p.rate = f.yaw;
    p.phase += f.nod;
    this.gaitBuf[k * GAIT_FLOATS + G.twist]! += f.twist;
  }
  private readonly footwork = new Footwork();
  /** Gull Britannia: (manner) where the walkers have their eyes (./gaze.ts); the game says where a gull is that they may look at. */
  readonly gaze = new Gaze();
  /** ... and how each answers a gull (./answers.ts). */
  private readonly answers = new Answers();
  private readonly stepping: Stepping = { manner: EVEN, scale: 1, running: false, pace: 0, near: false, calm: false };
  private manners: Manner[] = [];

  /** (the lead) Room for everyone's walk, each walker beginning on the foot the plan gave them. */
  private gaitRoom(): void {
    const total = this.walkers.length + this.still.length;
    if (this.manners.length === total) return;
    this.gaitBuf = new Float32Array(total * GAIT_FLOATS);
    this.gaze.room(total);
    this.answers.room(total);
    this.footwork.room(total, (k) => this.walkers[k]?.phase ?? 0);
    this.footwork.ground = (e, n) => this.drawnFoot?.(e, n);
    this.idleRoom();
    // Gull Britannia: (manner) and everyone's own way of walking, from who they are.
    this.manners = this.idleWho.map((who, k) => {
      const p = this.walkerLook[k] ?? this.still[k - this.walkers.length]!.person;
      const seed = Math.abs(p.seed);
      return mannerOf({ key: who.key, look: p.look, child: who.child, armed: who.armed, old: p.tone[2] % HAIR.length === GREY, bag: p.look === 1 && optionOf(seed) === 3, holds: who.prop !== undefined });
    });
  }

  /**
   * Gull Britannia: (standing; owner, December 2026: "I need people to be moving - at the moment they are like
   * statues") who everyone is to ./idle.ts, from the plan: what they are doing, what they hold, whom they talk with.
   */
  private idleRoom(): void {
    const nw = this.walkers.length;
    const total = nw + this.still.length;
    const seedOf = (e: number, n: number) => (Math.imul(Math.round(e * 100), 73856093) ^ Math.imul(Math.round(n * 100), 19349663)) >>> 0;
    const at = (g: number, e: number, n: number) => `${g}:${e.toFixed(2)},${n.toFixed(2)}`;
    const things = new Map<string, string>();
    for (const p of this.crowdProps) if (!things.has(at(p.group, p.e, p.n))) things.set(at(p.group, p.e, p.n), p.id);
    this.idleWho = this.walkerLook.map((w, k) => ({ key: seedOf(k * 7.31, 11 + k), kind: 'stand', act: ACT.idle, look: w.look, child: w.seed < 0, armed: Math.abs(w.seed) >= 1 }) satisfies IdleWho);
    const groups = new Map<number, number[]>();
    this.still.forEach((x, i) => {
      const list = groups.get(x.group);
      if (list) list.push(i);
      else groups.set(x.group, [i]);
    });
    this.still.forEach((x, i) => {
      const p = x.person;
      const prop = things.get(at(x.group, x.e, x.n));
      const near = groups.get(x.group)!.filter((j) => j === i || Math.hypot(this.still[j]!.e - x.e, this.still[j]!.n - x.n) < TALK_M);
      const turnTo = (j: number) => {
        const y = this.still[j]!;
        const a = x.facing - Math.atan2(y.e - x.e, y.n - x.n);
        return j === i ? 0 : Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(a), Math.cos(a))));
      };
      // Someone stands before them, back turned: a queue.
      const inLine = x.queue || groups.get(x.group)!.map((j) => this.still[j]!).some((y) => y !== x && Math.cos(y.facing - x.facing) > 0.8 && (() => {
        const [de, dn] = [y.e - x.e, y.n - x.n];
        const d = Math.hypot(de, dn);
        return d < 1.6 && (de * Math.sin(x.facing) + dn * Math.cos(x.facing)) / d > 0.85;
      })());
      const kind: IdleKind =
        p.act === ACT.watch ? 'watch' : p.act === ACT.fish ? 'fish' : p.act === ACT.lean ? 'lean' : p.act === ACT.lounge ? 'lounge' : p.act === ACT.hold ? 'hold'
          : p.act === ACT.sit ? (x.group === CHESS_GROUP ? 'chess' : 'sit')
            : p.act === ACT.chat ? (near.length > 1 ? 'chat' : 'stand') : inLine ? 'queue' : p.look === GARRISON ? 'guard' : 'stand';
      const who: IdleWho = { key: seedOf(x.e, x.n), kind, act: p.act, look: p.look, child: p.seed < 0, armed: Math.abs(p.seed) >= 1 };
      if (prop) who.prop = prop;
      // Nothing of theirs is moved with the hand but what heldProps.ts has: the rest keep that hand where it is.
      if (p.act === ACT.hold ? !prop || !HELD.has(prop as CrowdProp['id']) : p.act === ACT.fish ? prop !== 'rod' : prop === 'crabline') who.fast = true;
      if (kind === 'chat') {
        // Told by the place of the first of them, so that all of them reckon the same turns.
        const first = this.still[near[0]!]!;
        who.group = seedOf(first.e, first.n);
        who.place = near.indexOf(i);
        who.toward = near.map(turnTo);
      }
      this.idleWho.push(who);
    });
    this.idleW = new Float32Array(total);
    this.idleBuf = new Float32Array(total * IDLE_FLOATS);
    this.idleAge = new Uint8Array(total).fill(255);
  }

  /**
   * Gull Britannia: (standing) what person `k` does where they stand or sit, laid over this frame's walk (`stepGait`).
   * Only within the near form's reach and before the camera; whole for somebody at their own business, and out in a
   * quarter of a second as they set off or answer a gull (someone getting up, at once: a crossed leg is not taken along).
   * True while any of it shows. `idleExtra` has the head and the forearms.
   */
  private stepIdle(k: number, act: number, own: number, d2: number, ahead: number, time: number, dt: number, fresh: boolean, calm: boolean): boolean {
    const reach = this.people.nearRange;
    const who = this.idleWho[k]!;
    const mine = act === own && act === who.act;
    let w = this.idleW[k]!;
    if (d2 > reach * reach) {
      this.idleW[k] = mine ? 1 : 0;
      this.idleAge[k] = 255;
      return false;
    }
    const going = this.gaitBuf[k * GAIT_FLOATS + G.amount]!;
    const to = mine && going < 0.02 ? 1 : 0;
    if (!fresh || calm) w = to;
    else if (w < to) w = Math.min(1, w + dt / IDLE_IN_S);
    else if (w > to) w = (own === ACT.sit || own === ACT.lounge) && !mine ? 0 : Math.max(0, w - dt / IDLE_OUT_S);
    this.idleW[k] = w;
    if (w <= 0) {
      this.idleAge[k] = 255;
      return false;
    }
    const at = k * IDLE_FLOATS;
    const d = Math.sqrt(d2);
    // Nobody who is not before the camera (`ahead`: how far along its way they are, less what its angle allows).
    if (ahead < 0) return false;
    // Worked afresh every frame close to, every second one further off, every third and fourth beyond that (a hand
    // moves about a pixel between). A pose on its way out is left as it is.
    const age = this.idleAge[k]!;
    if (age === 255 || (to > 0 && age + 1 >= (d < 9 ? 1 : d < 18 ? 2 : d < 30 ? 3 : 4))) {
      idlePose(who, time, calm, this.idleOne);
      this.idleBuf.set(this.idleOne, at);
      this.idleAge[k] = 0;
    } else if (age < 250) this.idleAge[k] = age + 1;
    // It fades in over the last of the reach, where the shader's own small movement takes over.
    const e = w * w * (3 - 2 * w) * Math.min(1, (reach - d) / (reach * 0.12));
    this.idleShown = e;
    idleInto(this.idleBuf, at, e, act, this.gaitBuf, k * GAIT_FLOATS);
    return true;
  }

  /**
   * Gull Britannia: (the lead, O-82) where the band's tune is, from the clock it is played on
   * (src/gull/app/sound/score.ts folkMoment): the five on the bandstand play by it. Unset, they hold their instruments.
   */
  setBandMoment(m: BandMoment): void {
    this.bandMoment = m;
  }

  /** 0 at night … 1 by day: fewer cars and people after dark. */
  setDaylight(day: number): void {
    this.daylight = day;
  }

  /** Move the cars and walkers on by the frame's time (s); far ones are not drawn, near ones in detail. */
  update(time: number, camera: THREE.Camera, waterLevel = this.waterLevel): void {
    this.waterLevel = waterLevel;
    const dt = this.lastTime === undefined ? 0 : Math.max(0, Math.min(0.25, time - this.lastTime));
    this.lastTime = time;
    const cam = camera.position;
    const activeCars = Math.round(this.cars.length * (0.25 + 0.75 * this.daylight));
    // Gull Britannia: (movers) the traffic where the game has it: what the gull meets is what is drawn.
    const driven = this.driven;
    if (driven) {
      for (let i = 0; i < this.cars.length; i++) {
        const p = driven(i);
        if (!p || (p.e - cam.x) ** 2 + (-p.n - cam.z) ** 2 > 1500 * 1500) {
          this.fleet.hide(i);
          continue;
        }
        this.q.setFromEuler(this.eu.set(p.pitch, -p.heading, 0, 'YXZ'));
        this.m.compose(this.v.set(p.e, p.h, -p.n), this.q, this.sv.set(1, 1, 1));
        this.fleet.set(i, this.m);
      }
    }
    if (!driven) this.cars.forEach((c, i) => {
      this.advance(c, dt, true);
      const at = this.at(c);
      if (i >= activeCars || at.far(cam, 1500)) {
        this.fleet.hide(i);
        return;
      }
      // Gull Britannia: the traffic takes the street's pitch too (the road under its two axles; it does not roll).
      const yaw = Math.atan2(at.de, at.dn);
      this.going.de = at.de;
      this.going.dn = at.dn;
      const rest = restOn(this.roadUnder, at.e, at.n, yaw, c.halfBase ?? 1.2);
      this.q.setFromEuler(this.eu.set(rest.pitch, -yaw, 0, 'YXZ'));
      this.m.compose(this.v.set(at.e, rest.h + 0.02, -at.n), this.q, this.sv.set(1, 1, 1));
      this.fleet.set(i, this.m);
    });
    this.fleet.lod(cam, 0, this.cars.length);
    // Gull Britannia: (garrison) the tank.
    const tp = this.garrison?.();
    if (tp && this.tankIndex >= 0) {
      this.q.setFromEuler(this.eu.set(tp.pitch, -tp.heading, 0, 'YXZ'));
      this.m.compose(this.v.set(tp.e, tp.h, -tp.n), this.q, this.sv.set(1, 1, 1));
      this.fleet.set(this.tankIndex, this.m);
      this.fleet.setPhase(this.tankIndex, tp.phase);
      // (the lead, O-30) The turret, turned about the ring's centre; the gun with it, tipped about its trunnions and
      // back along its own line by its recoil.
      const ring = TANK_GUN.ringZ;
      const [, ty, tz] = TANK_GUN.trunnion;
      this.tm.makeTranslation(0, 0, ring);
      this.m.multiply(this.tm).multiply(this.tm2.makeRotationY(-(tp.traverse ?? 0))).multiply(this.tm.makeTranslation(0, 0, -ring));
      this.fleet.set(this.turretIndex, this.m);
      this.m.multiply(this.tm.makeTranslation(0, ty, tz)).multiply(this.tm2.makeRotationX(tp.elevation ?? 0));
      this.m.multiply(this.tm.makeTranslation(0, -ty, -tz + (tp.recoil ?? 0) * TANK_RECOIL_M));
      this.fleet.set(this.gunIndex, this.m);
      this.fleet.lod(cam, this.tankIndex, this.gunIndex + 1);
    } else if (this.tankIndex >= 0) {
      this.fleet.hide(this.tankIndex);
      this.fleet.hide(this.turretIndex);
      this.fleet.hide(this.gunIndex);
    }
    // The parked ones: their detail only when the camera has moved a few metres.
    if (this.lastLod.distanceToSquared(cam) > 16) {
      this.lastLod.copy(cam);
      this.fleet.lod(cam, this.cars.length, this.fleet.count);
    }
    // Gull Britannia (agent townsfolk): everyone drawn afresh each frame, near and far forms by distance.
    // The daylight given is the lamps' (src/gull/view/gullScene.ts: at most 0.55 by day): full day from 0.5.
    const day = Math.min(1, this.daylight / 0.5);
    const activeWalk = Math.round(this.walkers.length * (0.15 + 0.85 * day));
    this.people.begin();
    // Gull Britannia: (people) everyone where the game has them, posed as it says (it keeps them out by night too).
    const peopled = this.peopled;
    // (the lead) The walk goes by the time since the last frame as it was (a script may step seconds at once).
    this.gaitRoom();
    this.footwork.next();
    this.gaze.next();
    const dtGait = this.gaitTime === undefined ? 0 : Math.max(0, time - this.gaitTime);
    this.gaitTime = time;
    // Gull Britannia: (the lead, O-82) the band plays by the tune's own beat, and holds still under reduced motion;
    // its instruments are worked only where they can be seen to move.
    const moment = flagMotionReduced() ? BAND_STILL : this.bandMoment;
    if (this.bandProps && this.bandProps.centre.distanceToSquared(cam) < BAND_PROPS_M * BAND_PROPS_M) this.bandProps.pose(moment);
    if (this.dogTails && !flagMotionReduced()) this.dogTails.wag(time, cam.x, -cam.z); // Gull Britannia: (fauna)
    // Gull Britannia: (standing) the way the camera looks, and whether everybody holds still.
    const calm = flagMotionReduced();
    const ahead = camera.getWorldDirection(this.camAhead);
    const before = (dx: number, dy: number, dz: number) => dx * ahead.x + dy * ahead.y + dz * ahead.z - IDLE_SEEN * Math.sqrt(dx * dx + dy * dy + dz * dz) + 2;
    const idleReach2 = this.people.nearRange ** 2;
    if (peopled) {
      const nw = this.walkers.length;
      const total = nw + this.still.length;
      const held = this.heldProps;
      for (let k = 0; k < total; k++) {
        const p = peopled(k);
        // (the lead) What they carry goes with them, and is not drawn where they are not.
        const mine = held && k >= nw ? this.heldOf[k - nw]! : -1;
        if (!p) {
          if (mine >= 0) held!.hide(mine);
          continue;
        }
        const d2 = (p.e - cam.x) ** 2 + (-p.n - cam.z) ** 2;
        if (d2 > 450 * 450) continue;
        const who = k < nw ? this.walkerLook[k]! : this.still[k - nw]!.person;
        const look = this.posed;
        // (standing) Field by field: `Object.assign` over the street's thousand was a tenth of its frame.
        look.look = who.look;
        look.scale = who.scale;
        look.r = who.r;
        look.g = who.g;
        look.b = who.b;
        look.tone = who.tone;
        look.seed = who.seed;
        look.act = p.act ?? who.act;
        look.phase = look.act > 8.5 ? (p.phase ?? who.phase) : 0;
        look.turns = 0;
        const fresh = this.footwork.fresh(k);
        // (the lead) Whoever is moving walks or runs by how far they have come, whatever the game has them doing.
        // (manner) Behind the camera, where only a shadow may be seen, they walk plainly.
        const seen = d2 <= idleReach2 && before(p.e - cam.x, p.h - cam.y, -p.n - cam.z) >= 0;
        this.stepGait(k, p.e, p.n, p.h, p.facing, who.scale, look.act, who.act, k < nw && look.act === ACT.walk ? this.walkers[k]!.v : 0, seen ? d2 : Infinity, dtGait, calm);
        const facing = stepped.yaw;
        const going = stepped.walking;
        look.footR = stepped.right;
        look.footL = stepped.left;
        look.footPlaces = stepped.places;
        if (seen) this.gaze.here(k, p.e, p.n, facing);
        this.eyes(look, k, p.e, p.n, p.h, going && look.act === ACT.walk, seen && (look.act < 8.5 || look.act > 17.5), time, dtGait, calm);
        let [inL, inR] = [walkTurns.l, walkTurns.r];
        look.gait = this.gaitBuf;
        look.gaitAt = k * GAIT_FLOATS;
        // (the lead, O-82) A bandsman at his instrument plays it.
        const man = k >= nw ? this.bandStill.indexOf(k - nw) : -1;
        if (man >= 0 && look.act === BANDSMEN[man]!.act) bandGait(bandPose(BANDSMEN[man]!.id, moment), look.act, this.gaitBuf, look.gaitAt);
        // Gull Britannia: (standing) and everyone else who is where they are does something there; what is in their hand
        // goes with it.
        let shows = false;
        if (man < 0) {
          shows = this.stepIdle(k, look.act, k < nw ? ACT.idle : who.act, d2, d2 > idleReach2 ? -1 : before(p.e - cam.x, p.h - cam.y, -p.n - cam.z), time, dtGait, fresh, calm);
          if (shows) {
            look.rate += idleExtra.yaw;
            if (look.act < 8.5 || look.act > 17.5) look.phase += idleExtra.nod;
            inL += idleExtra.inL;
            inR += idleExtra.inR;
          }
          // Gull Britannia: (manner) an answer to a gull is their own, and an arm comes back from it.
          if (seen && this.answers.lay(k, this.idleWho[k]!.key, look.act === who.act ? 0 : look.act, look.phase, calm ? 0 : time, Math.abs(who.seed) % 1, who.seed < 0, dtGait, fresh, this.gaitBuf, look.gaitAt, G)) {
            inL += this.answers.turns.l;
            inR += this.answers.turns.r;
          }
          if (inL || inR) look.turns = packTurns(inL, inR);
          if (going && (look.act < 8.5 || look.act > 17.5)) look.phase += headCarried(this.manners[k]!, this.gaitBuf, look.gaitAt, calm);
        }
        if (mine >= 0) {
          if (shows && look.act !== ACT.watch) carryInto(this.idleBuf, k * IDLE_FLOATS, this.idleShown, who.act, this.carry);
          held!.place(mine, p.e, p.h, -p.n, facing, look.act === who.act, shows && look.act !== ACT.watch ? this.carry : undefined);
        }
        this.people.push(look, p.e, p.h, -p.n, facing, d2);
      }
      this.drawAboard(time, dtGait, cam, before, calm);
      held?.flush();
      this.people.end();
      peopleTime.value = time;
      peopleIdle.value = flagMotionReduced() ? 0 : 1;
      return;
    }
    this.walkers.forEach((w, i) => {
      this.advance(w, dt, false);
      const at = i < activeWalk ? this.walkAt(w, dt) : undefined;
      const d2 = at ? (at.e - cam.x) ** 2 + (-at.n - cam.z) ** 2 : Infinity;
      if (!at || d2 > 450 * 450 || (this.cleared.length && inAreas(this.cleared, at.e, at.n))) {
        w.y = undefined; // not drawn: no height to ease from when they are next
        return;
      }
      // Their height follows the ground at a walker's pace, up a step or down one, not in one frame (a kerb, a
      // path's edge); down is quicker.
      const yTo = this.walkerFeet(at.e, at.n, { h: w.y, de: at.de, dn: at.dn });
      const dy = yTo - (w.y ?? yTo);
      w.y = dt > 0 && Math.abs(dy) < 1.5 ? yTo - dy + Math.max(-2 * CLIMB_MPS * dt, Math.min(CLIMB_MPS * dt, dy)) : yTo;
      const wl = this.walkerLook[i]!;
      this.stepGait(i, at.e, at.n, w.y, Math.atan2(at.de, at.dn), wl.scale, ACT.walk, ACT.walk, w.v, d2, dtGait, calm);
      wl.footR = stepped.right;
      wl.footL = stepped.left;
      wl.footPlaces = stepped.places;
      if (d2 <= idleReach2) this.gaze.here(i, at.e, at.n, stepped.yaw);
      wl.phase = 0;
      this.eyes(wl, i, at.e, at.n, w.y, true, d2 <= idleReach2, time, dtGait, calm);
      wl.phase += headCarried(this.manners[i]!, this.gaitBuf, i * GAIT_FLOATS, calm);
      wl.turns = packTurns(walkTurns.l, walkTurns.r);
      wl.gait = this.gaitBuf;
      wl.gaitAt = i * GAIT_FLOATS;
      this.people.push(wl, at.e, w.y, -at.n, stepped.yaw, d2);
    });
    const home = 1 - day;
    const nw = this.walkers.length;
    this.still.forEach((x, i) => {
      if (x.cleared || x.home < home || (x.occasion !== undefined && x.occasion !== this.occasion)) return;
      const d2 = (x.e - cam.x) ** 2 + (-x.n - cam.z) ** 2;
      // (the lead, O-82) A bandsman plays, on the street's own poses too.
      const man = this.bandStill.indexOf(i);
      if (man >= 0) {
        x.person.gait = this.gaitBuf;
        x.person.gaitAt = (nw + i) * GAIT_FLOATS;
        bandGait(bandPose(BANDSMEN[man]!.id, moment), x.person.act, this.gaitBuf, x.person.gaitAt);
      }
      // Gull Britannia: (standing) and everyone else does what they do where they are.
      else {
        const k = nw + i;
        const own = x.person;
        own.gait = this.gaitBuf;
        own.gaitAt = k * GAIT_FLOATS;
        this.gaitBuf.fill(0, own.gaitAt, own.gaitAt + GAIT_FLOATS);
        own.rate = own.phase = own.turns = 0;
        const y = x.floating ? x.y + this.waterLevel : x.y;
        const shows = this.stepIdle(k, own.act, own.act, d2, before(x.e - cam.x, y - cam.y, -x.n - cam.z), time, dtGait, false, calm);
        if (shows) {
          own.rate = idleExtra.yaw;
          own.phase = idleExtra.nod;
          own.turns = idleExtra.turns;
        }
        const mine = this.heldOf[i] ?? -1;
        if (mine >= 0 && this.heldProps) {
          if (shows && own.act !== ACT.watch) carryInto(this.idleBuf, k * IDLE_FLOATS, this.idleShown, own.act, this.carry);
          this.heldProps.place(mine, x.e, y, -x.n, x.facing, true, shows && own.act !== ACT.watch ? this.carry : undefined);
        }
      }
      // People on a floating pontoon ride with the tide: their deck is above the water, the group's frame is ODN.
      this.people.push(x.person, x.e, x.floating ? x.y + this.waterLevel : x.y, -x.n, x.facing, d2);
    });
    this.drawAboard(time, dtGait, cam, before, calm);
    this.heldProps?.flush();
    this.people.end();
    peopleTime.value = time;
    // Gull Britannia (agent townsfolk): under "reduce motion" the people standing and sitting hold still.
    peopleIdle.value = flagMotionReduced() ? 0 : 1;
  }

  /** Where a mover is: its point, kept to the left of travel, and its heading. */
  private at(x: Mover): { e: number; n: number; de: number; dn: number; far: (cam: THREE.Vector3, range: number) => boolean } {
    const seg = this.segs[x.seg]!;
    const p = along(seg, x.s);
    const de = p.de * x.dir;
    const dn = p.dn * x.dir;
    const e = p.e - dn * x.side;
    const n = p.n + de * x.side;
    return { e, n, de, dn, far: (cam, range) => (e - cam.x) ** 2 + (-n - cam.z) ** 2 > range * range };
  }

  /**
   * Gull Britannia: (the lead) where a walker is: on the pavement as it is drawn beside the road (footwayAt), and the
   * way they face. Where the pavement begins, ends or changes sides (a junction's mouth, a lane with none; turning
   * back at the route's end) they cross at a walking pace, not in one frame. Without footwayAt, as `at` has it.
   */
  private walkAt(w: Mover, dt = 0): { e: number; n: number; de: number; dn: number } {
    const seg = this.segs[w.seg]!;
    // (the lead, O-63) Round the route's corners, not on its line: alongRounded.
    const p = alongRounded(seg, w.s);
    const sgn = w.side < 0 ? -1 : 1;
    // Left of travel is (-dn, de) with (de, dn) the way they go; `across` is kept in the segment's own frame.
    const want = w.dir * sgn * this.outFor(w);
    const had = w.across ?? want;
    const step = SIDESTEP_MPS * dt;
    const across = had + Math.max(-step, Math.min(step, want - had));
    w.across = across;
    // Facing: along the road, turned towards the side they are making for while they cross.
    const drift = dt > 0 ? (across - had) / dt : 0;
    const fe = p.de * w.dir * w.v - p.dn * drift;
    const fn = p.dn * w.dir * w.v + p.de * drift;
    const fl = Math.hypot(fe, fn) || 1;
    const e = p.e - p.dn * across;
    const n = p.n + p.de * across;
    // (ends, look3's leftover) on a footpath, inside the strip as drawn: round a bend the map's line runs off it.
    // A spike in the map's line (a vertex the samples step over) can run 4 m off it: look that far.
    const lane = seg.c === 'f' || seg.c === 'w' ? this.o.pathLaneAt?.(e, n, PATH_SNAP_M) : undefined;
    if (lane) return { e: lane.e, n: lane.n, de: fe / fl, dn: fn / fl };
    return { e, n, de: fe / fl, dn: fn / fl };
  }

  /**
   * Gull Britannia: (the lead) how far out from their road's line a walker means to be: the footway where they are and
   * for three metres ahead, whichever is nearest the line (so that they have stepped in by the time a pavement ends),
   * each checked against the town as drawn. Worked out afresh every half metre walked.
   */
  private outFor(w: Mover): number {
    const key = w.seg * 4 + (w.dir > 0 ? 1 : 0) + (w.side < 0 ? 2 : 0);
    // Gull Britannia: (people) the game's far walkers ask less often (wantEvery: src/gull/game/townsfolk.ts).
    if (w.want !== undefined && w.wantKey === key && Math.abs(w.s - w.wantS!) < (w.wantEvery ?? 0.5)) return w.want;
    const seg = this.segs[w.seg]!;
    let out = Infinity;
    for (const ahead of [0, 1.5, 3]) out = Math.min(out, this.outAt(w, seg, Math.max(0, Math.min(seg.len, w.s + w.dir * ahead))));
    w.want = out;
    w.wantS = w.s;
    w.wantKey = key;
    return out;
  }

  /**
   * The footway at s along a walker's road, on their side: where the road network says it is (footwayAt), unless what
   * is drawn under it lies lower (drawnFoot: a pavement the map has and the picture has not, a stair's head, another
   * road's bank): then the first place nearer the road's line where their feet would be on something.
   */
  private outAt(w: Mover, seg: Seg, s: number): number {
    const p = along(seg, s);
    const sgn = w.side < 0 ? -1 : 1;
    const le = -p.dn * w.dir * sgn;
    const ln = p.de * w.dir * sgn;
    const out = this.o.footwayAt?.(p.e, p.n, le, ln) ?? Math.abs(w.side);
    const foot = this.drawnFoot;
    if (!foot) return out;
    for (const f of [1, 0.66, 0.33, 0]) {
      const d = Math.max(Math.min(out, 0.3), out * f);
      const e = p.e + le * d;
      const n = p.n + ln * d;
      if (this.onDeck(e, n)) return d;
      const under = foot(e, n);
      if (under === undefined || this.feet(e, n) - under <= FEET_UP_M) return d;
    }
    return out;
  }

  /**
   * Gull Britannia: (the lead; owner, 10 Dec 2026: "People are walking in mid-air at times") what is drawn under a
   * point, as the collision bake took it (World.footAt), given once the town's collision is loaded; undefined where
   * the bake is too coarse to say (outside the half-metre grids). Anyone standing more than a hand above it (a
   * pavement the road network has and the picture has not) is stood on it, with their things; walkers keep to where
   * their feet are on something (outAt). Benches are solid and stay as planned. A deck the bake leaves out (a
   * pontoon's bridge) and anything a storey up are left alone. Returns how many were stood down.
   */
  setDrawnFoot(foot: (e: number, n: number) => number | undefined): number {
    this.drawnFoot = foot;
    let moved = 0;
    for (const list of [this.still, this.crowdProps] as { e: number; n: number; y: number; floating?: boolean }[][]) {
      for (const x of list) {
        if (x.floating || this.onDeck(x.e, x.n)) continue;
        const under = foot(x.e, x.n);
        if (under === undefined) continue;
        const gap = x.y - under;
        // (look3) nor in the ground: up onto it as drawn.
        const sunk = this.sunk(x.e, x.n, x.y);
        if (sunk > 0) {
          x.y += sunk;
          moved++;
          continue;
        }
        if (gap <= FEET_UP_M / 2 || gap > 1.2) continue;
        x.y -= gap;
        moved++;
      }
    }
    for (const w of this.walkers) w.want = undefined;
    // Gull Britannia: (edge) and nobody in the tide. Here, not in the plan: what is dry is told by what is drawn.
    const tidal = this.o.tidal;
    if (tidal && this.placing) {
      const { stand, clear } = this.placing();
      const kept = keepAboveTide(this.still, this.crowdProps, { level: QUEUE_DRY_ODN, tidal, onDeck: (e, n) => this.onDeck(e, n), foot, standAt: (e, n) => stand(e, n, 0.3) !== undefined, clear });
      this.fromTide = { moved: kept.moved.length, left: kept.left.length };
      moved += kept.moved.length;
    }
    if (moved) this.buildProps();
    return moved;
  }

  /**
   * Gull Britannia: (the lead) a walker's feet at (e, n): as `feet`, unless what is drawn under them lies lower by more
   * than half a hand and less than a storey (the road network has a surface there that the picture has not): then that.
   * Not on a deck.
   */
  private walkerFeet(e: number, n: number, level?: RoadUnder): number {
    const lane = this.o.pathLaneAt?.(e, n, 0.01);
    // On a footpath, the top of its strip or of a road drawn over it (the network's profile reads the nearest sample).
    const y = lane && Math.hypot(lane.e - e, lane.n - n) < 0.01 ? lane.h : this.feet(e, n, level);
    const under = this.drawnFoot?.(e, n);
    // (look3, review 4 U-14) half a hand, as the people standing are held: at a hand, walkers hung 0.15 to 0.25 m up.
    if (under === undefined || this.onDeck(e, n)) return y;
    const to = y - under > FEET_UP_M / 2 && y - under < 3 ? under : y;
    // (look3) and never in the ground as drawn (where the bake reads a little under it, too).
    return to + this.sunk(e, n, to, under);
  }

  /**
   * Gull Britannia: (look3, review 4 U-14) how far feet at height y at (e, n) are into the ground as drawn (m), when that
   * is more than FEET_DOWN_M and less than SUNK_MAX_M; else 0. Once the town's collision is loaded (as `walkerFeet`).
   */
  private sunk(e: number, n: number, y: number, drawn?: number): number {
    if (!this.drawnFoot) return 0;
    const g = this.o.feetAt?.(e, n);
    const d = g === undefined ? 0 : g - y;
    // A kerb's height or so below what is drawn under them (a pavement's top where they stand on the road's edge
    // below it): up onto it. More than that may be a roof or a table over them, which the ground's own height is not.
    const under = drawn ?? this.drawnFoot(e, n);
    const k = under === undefined ? 0 : under - y;
    const up = Math.max(d > FEET_DOWN_M && d < SUNK_MAX_M ? d : 0, k > FEET_DOWN_M && k < KERB_UP_M ? k : 0);
    return up;
  }

  /** On a pier's or a pontoon's deck (a gangway is narrower than the bake's cells: its edge reads as the water below). */
  private onDeck(e: number, n: number): boolean {
    return this.o.deckAt?.(e, n) !== undefined || this.o.floatingAt?.(e, n) === true;
  }

  /** Where someone on foot stands at (e, n): a road's surface or an apron where there is one, else the ground as drawn. */
  private feet(e: number, n: number, level?: RoadUnder): number {
    const surface = this.o.surfaceAt?.(e, n, level);
    const apron = this.o.apronAt?.(e, n);
    if (apron !== undefined) return surface === undefined ? apron : Math.max(surface, apron);
    return surface ?? this.o.feetAt?.(e, n) ?? this.o.groundAt(e, n);
  }

  /** On along the segment; at its end, on to a connected road (cars) or back the way they came (walkers). */
  private advance(x: Mover, dt: number, car: boolean): void {
    // Gull Britannia (agent townsfolk): a walker about to step onto cleared ground turns back (one already on it walks on).
    if (!car && this.cleared.length && dt > 0) {
      const now = this.at(x);
      const ahead = along(this.segs[x.seg]!, x.s + x.dir * 1.5);
      if (!inAreas(this.cleared, now.e, now.n) && inAreas(this.cleared, ahead.e - ahead.dn * x.dir * x.side, ahead.n + ahead.de * x.dir * x.side)) x.dir = x.dir === 1 ? -1 : 1;
    }
    x.s += x.dir * x.v * dt;
    const seg = this.segs[x.seg]!;
    if (x.s >= 0 && x.s <= seg.len) return;
    const end = x.s > seg.len ? seg.b : seg.a;
    const over = x.s > seg.len ? x.s - seg.len : -x.s;
    const next = car ? (this.byNode.get(end) ?? []).filter((j) => j !== x.seg) : [];
    if (!next.length) {
      // A dead end or a path's end: turn round.
      x.dir = x.dir === 1 ? -1 : 1;
      x.s = x.s > seg.len ? seg.len - over : over;
      return;
    }
    const j = next[Math.floor(this.rng.next() * next.length)]!;
    const ns = this.segs[j]!;
    x.seg = j;
    if (ns.a === end) {
      x.dir = 1;
      x.s = Math.min(over, ns.len);
    } else {
      x.dir = -1;
      x.s = Math.max(0, ns.len - over);
    }
    x.v = CAR_SPEED[ns.c]! * (0.8 + 0.3 * this.rng.next());
    x.side = Math.min(1.6, ROAD_WIDTH[ns.c]! / 4);
  }

  /** Where a car or walker stands: the road's surface if there is one, else the ground. */
  /**
   * handoff: (footing) The street furniture as placed, each with the height it stands at (m ODN): the collision bake
   * makes the posts among it solid at their drawn thickness (src/gull/view/heightCapture.ts gatherPosts).
   */
  furnitureStanding(): { id: StreetPlan['furniture'][number]['id']; e: number; n: number; yaw: number; foot: number }[] {
    return this.plan.furniture.map((f) => ({ id: f.id, e: f.e, n: f.n, yaw: f.yaw, foot: this.heightAt(f.e, f.n) }));
  }

  private heightAt(e: number, n: number, level?: RoadUnder): number {
    const surface = this.o.surfaceAt?.(e, n, level);
    const apron = this.o.apronAt?.(e, n);
    if (apron !== undefined) return surface === undefined ? apron : Math.max(surface, apron);
    return surface ?? this.o.groundAt(e, n);
  }

  get counts(): { cars: number; parked: number; walkers: number; standing: number; activities: Record<string, number>; scenes: Record<string, number>; furniture: number; buses: number; drawn: { near: number; far: number } } {
    return { cars: this.cars.length, parked: this.parkedCount, walkers: this.walkers.length, standing: this.still.filter((s) => !s.cleared && (!s.occasion || s.occasion === this.occasion)).length, activities: this.counts0.activities, scenes: this.counts0.scenes, furniture: this.counts0.furniture, buses: this.counts0.buses, drawn: this.people.drawn };
  }

  /** (figures2) Of the people drawn now, how many in the close form. */
  get closeDrawn(): number {
    return this.people.closeDrawn;
  }
}

// ------------------------------------------------------------------ people about the quays

/** One person placed: where (m; y in its group's frame), which way they face (rad, compass), height, activity. */
interface Placed {
  e: number;
  n: number;
  y: number;
  floating: boolean;
  facing: number;
  scale: number;
  act: number;
}

/**
 * The compass direction from (e, n) towards the water (the lowest ground around it), for someone standing at
 * height `standY` (m ODN: a jetty's deck, or the ground), or undefined in the middle of a flat quay.
 */
function towardsWater(groundAt: (e: number, n: number) => number, e: number, n: number, standY = -Infinity): number | undefined {
  let best: number | undefined;
  let low = Infinity;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    let sum = 0;
    for (const d of [3, 6, 10]) sum += groundAt(e + Math.sin(a) * d, n + Math.cos(a) * d);
    if (sum < low) {
      low = sum;
      best = a;
    }
  }
  // Only where the water is clearly lower than here (an edge, or out on a jetty), not in the middle of a quay.
  return low / 3 < Math.max(groundAt(e, n), standY) - 1.5 ? best : undefined;
}

/**
 * What the people standing about do, from the standing spots and the ferry landings (seeded): chatting groups
 * of two or three facing each other, watchers at the edge facing the water (leaning on the rail on a quay),
 * sitters on benches facing the water (quays), others standing about; queues at the ferry landings facing the
 * boat. Illustrative (E).
 */
export function placePeople(o: Pick<StreetLifeOptions, 'standing' | 'queues' | 'groundAt' | 'floatingAt' | 'deckAt'>, given: { next(): number }): { people: Placed[]; benches: { e: number; n: number; y: number; facing: number }[]; activities: Record<string, number> } {
  const people: Placed[] = [];
  const benches: { e: number; n: number; y: number; facing: number }[] = [];
  const activities: Record<string, number> = { chatting: 0, watching: 0, sitting: 0, standing: 0, queueing: 0 };
  // Gull Britannia: (the lead) every standing spot and every queue decides on a stream of its own
  // (src/render/period/streams.ts): a wall moved at one quay once moved the benches of every other.
  const base = streamBase(given);
  for (const p of o.standing ?? []) {
    const rng = placeRng(base, 1, p.e, p.n);
    const r = rng.next();
    const water = p.floating ? undefined : towardsWater(o.groundAt, p.e, p.n, p.deck);
    if (r < 0.32) {
      // A group of two or three, facing the middle.
      const k = rng.next() < 0.5 ? 2 : 3;
      const turn0 = rng.next() * Math.PI * 2;
      const rad = k === 2 ? 0.45 : 0.55;
      // Gull Britannia: (the lead) all of it on the planks or the quay: a spot at a jetty's edge once had one of its
      // three standing on the air beside the deck. The group is turned until it fits; where it cannot, one stands alone.
      const footing = (e: number, n: number) => (p.floating ? (o.floatingAt?.(e, n) ?? true) : o.deckAt?.(e, n) !== undefined || o.groundAt(e, n) > p.deck - 0.6);
      const turn = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => turn0 + (j * Math.PI) / 8).find((t) => [...Array(k).keys()].every((i) => footing(p.e + Math.sin(t + (i * 2 * Math.PI) / k) * rad, p.n + Math.cos(t + (i * 2 * Math.PI) / k) * rad)));
      if (turn === undefined) {
        people.push({ e: p.e, n: p.n, y: p.deck, floating: p.floating, facing: turn0, scale: statureScale(rng.next()), act: ACT.idle });
        activities.standing!++;
        continue;
      }
      for (let i = 0; i < k; i++) {
        const a = turn + (i * 2 * Math.PI) / k;
        people.push({ e: p.e + Math.sin(a) * rad, n: p.n + Math.cos(a) * rad, y: p.deck, floating: p.floating, facing: a + Math.PI, scale: statureScale(rng.next()), act: ACT.chat });
        activities.chatting!++;
      }
    } else if (r < 0.62 && (water !== undefined || p.floating)) {
      const facing = water ?? rng.next() * Math.PI * 2;
      people.push({ e: p.e, n: p.n, y: p.deck, floating: p.floating, facing, scale: statureScale(rng.next()), act: p.floating ? ACT.idle : ACT.lean });
      activities.watching!++;
    } else if (r < 0.74 && !p.floating && water !== undefined) {
      // A bench facing the water, with one or two on it.
      benches.push({ e: p.e, n: p.n, y: p.deck, facing: water });
      const two = rng.next() < 0.5;
      for (const off of two ? [-0.35, 0.35] : [0]) {
        people.push({ e: p.e + Math.cos(water) * off, n: p.n - Math.sin(water) * off, y: p.deck, floating: false, facing: water, scale: statureScale(rng.next()), act: ACT.sit });
        activities.sitting!++;
      }
    } else {
      people.push({ e: p.e, n: p.n, y: p.deck, floating: p.floating, facing: rng.next() * Math.PI * 2, scale: statureScale(rng.next()), act: ACT.idle });
      activities.standing!++;
    }
  }
  // Gull Britannia (agent townsfolk): a June Saturday's queues are longer (6 to 12), now and then two abreast, and
  // the passenger ferries' and river boats' landings, on floating pontoons, have theirs on the pontoon's deck.
  for (const q of o.queues ?? []) {
    const rng = placeRng(base, 2, q.e, q.n);
    const k = 6 + Math.floor(rng.next() * 7);
    const facing = Math.atan2(q.de, q.dn);
    const first = people.length;
    for (let i = 0, row = 0; i < k; i++) {
      const pair = rng.next() < 0.3;
      for (const side of pair ? [-0.32, 0.32] : [0]) {
        const e = q.e - q.de * (row * 0.75) - q.dn * side;
        const n = q.n - q.dn * (row * 0.75) + q.de * side;
        const floating = o.floatingAt?.(e, n) ?? false;
        const y = floating ? 0.4 : o.groundAt(e, n);
        // Only on dry land or a pontoon (not on the water beyond a slip's end).
        if (!floating && y < 0.8) continue;
        people.push({ e: e + (rng.next() - 0.5) * 0.2, n: n + (rng.next() - 0.5) * 0.2, y, floating, facing: facing + (rng.next() - 0.5) * 0.4, scale: statureScale(rng.next()), act: ACT.idle });
        activities.queueing!++;
      }
      row++;
    }
    if (Math.hypot(q.e - LOOSE_QUEUE.e, q.n - LOOSE_QUEUE.n) < LOOSE_QUEUE.r) loosenQueue(people, first, q, placeRng(base, 12, q.e, q.n));
  }
  return { people, benches, activities };
}

/** Gull Britannia: (ground11, C-18) the queue in Kingswear's Square, whose head is within this of the landing. */
export const LOOSE_QUEUE = { e: 19, n: 40, r: 8 } as const;

/**
 * Gull Britannia: (ground11, C-18) sixteen people a stride apart, square behind one another, stood as a rank on parade.
 * They keep their order and the queue its length; the gaps between them close up and open out, the line wanders a
 * little, and here and there one has turned to the one behind to talk or looks away. On the queue's own second stream,
 * so nobody of any other place is touched (tests/gull/streams.test.ts).
 */
function loosenQueue(people: Placed[], first: number, q: { de: number; dn: number }, rng: { next(): number }): void {
  const line = people.slice(first);
  if (line.length < 3) return;
  const facing = Math.atan2(q.de, q.dn);
  const along = line.map((p) => -((p.e - line[0]!.e) * q.de + (p.n - line[0]!.n) * q.dn));
  const order = line.map((_, i) => i).sort((a, b) => along[a]! - along[b]!);
  const gaps = order.slice(1).map((i, k) => Math.max(0.12, along[i]! - along[order[k]!]!) * (0.62 + 1.1 * rng.next() ** 1.6));
  const total = along[order[order.length - 1]!]! - along[order[0]!]!;
  const scale = total / gaps.reduce((a, b) => a + b, 0);
  const wander = rng.next() * Math.PI * 2;
  let at = along[order[0]!]!;
  let turned = -9;
  order.forEach((i, k) => {
    if (k > 0) at += gaps[k - 1]! * scale;
    const p = line[i]!;
    // To one side only, off the way the cars take: drivers wait for anyone in it, and one wait re-deals the town's traffic.
    const side = Math.abs(0.24 * Math.sin(at * 0.9 + wander) + 0.3 * (rng.next() - 0.5));
    const moved = at - along[i]!;
    p.e += -q.de * moved - q.dn * side;
    p.n += -q.dn * moved + q.de * side;
    const r = rng.next();
    const how = rng.next();
    if (r < 0.32 && k - turned > 2 && k + 1 < order.length) {
      // Half round to the one behind, who is talking back.
      p.facing = facing + Math.PI * (0.72 + 0.3 * how) * (how < 0.5 ? 1 : -1);
      p.act = ACT.chat;
      line[order[k + 1]!]!.act = ACT.chat;
      turned = k;
    } else if (r > 0.8) p.facing = facing + (how < 0.5 ? -1 : 1) * (0.7 + 0.7 * how);
    else p.facing = facing + 0.6 * (how - 0.5);
  });
}

/**
 * A slatted bench (1.6 m) with a back, seat at 0.45 m, facing -z (the sitters' way). Gull Britannia (agent closeup):
 * a seaside bench of the period close to: four seat slats and three back slats with gaps between, on two cast-iron
 * ends (front leg, rear leg rising into the raked back support, a scrolled arm), and a rail under the front of the
 * seat. The same outline and heights as before (1.6 m by 0.45 m on plan, the seat's top at 0.475 m, the back's at
 * 0.9 m): the arms, at 0.65 m over the ends, are new to the solid bench.
 */
export function benchGeometry(): THREE.BufferGeometry {
  const parts: { geo: THREE.BufferGeometry; colour: number }[] = [];
  const IRON = 0x24302a;
  const WOOD = [0x8a6a48, 0x80603f, 0x8f6f4b, 0x846444];
  // The seat: four slats, front to back, with 2 cm gaps.
  for (let i = 0; i < 4; i++) parts.push({ geo: box(1.56, 0.03, 0.088, 0, 0.46, -0.15 + i * 0.105), colour: WOOD[i]! });
  // The back: three slats on the raked supports.
  for (let i = 0; i < 3; i++) {
    const y = 0.6 + i * 0.12;
    const z = 0.19 + (y - 0.6) * 0.2;
    parts.push({ geo: new THREE.BoxGeometry(1.56, 0.085, 0.025).rotateX(-0.25).translate(0, y, z), colour: WOOD[(i + 1) % 4]! });
  }
  // The cast-iron ends: a front leg, a rear leg that rises into the back's support, the seat bearer between them and a
  // scrolled arm on a post.
  const end = new THREE.Shape();
  const pts: [number, number][] = [
    [-0.19, 0], [-0.14, 0], [-0.13, 0.42], [0.16, 0.42], [0.2, 0], [0.25, 0], [0.22, 0.42], [0.27, 0.9], [0.225, 0.9], [0.18, 0.47], [-0.16, 0.47], [-0.15, 0.6], [-0.2, 0.62], [-0.21, 0.58], [-0.19, 0.55],
  ];
  end.moveTo(pts[0]![0], pts[0]![1]);
  for (const [z, y] of pts.slice(1)) end.lineTo(z, y);
  end.closePath();
  for (const sx of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(end, { depth: 0.035, bevelEnabled: false, curveSegments: 2 });
    // Shape (z, y) → model (x across, y up, z back): turn it about y and set it at the bench's end.
    g.rotateY(-Math.PI / 2).translate(sx * 0.72 + 0.0175, 0, 0);
    parts.push({ geo: g, colour: IRON });
    // The arm, from the scroll to the back.
    parts.push({ geo: box(0.05, 0.035, 0.42, sx * 0.72, 0.635, 0.03), colour: IRON });
  }
  parts.push({ geo: box(1.44, 0.035, 0.03, 0, 0.42, -0.14), colour: IRON });
  return merge(parts);
}
