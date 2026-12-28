import * as THREE from 'three';
import { CAR_TYPE_VEHICLE, carParts, type CarType } from './carShape';
import { CAR_COLOURS, VMAT } from './vessels';
import { sharedAll } from './dispose';
import { COACH_ORDER, coachMaterial, mergeParts } from './period/geom';
import { later } from './later';
import { furnishedParts } from './period/vehicles';
import { bakedPerson } from './crew';
import type { VesselState } from '../sim/env/traffic';

/**
 * The car ferries' loads coming and going (owner, 12 Nov 2026: "when the ferries dock, cars and passengers get off,
 * and new cars and passengers get on"). Two sets of cars and foot passengers take turns: the set that came across
 * drives and walks off over the ramp and up the slip once the ramp is down, lane by lane; then the other set comes
 * aboard, the cars to their places in the lanes and the passengers to the rails, all settled before the ramp lifts.
 * Under way the set she carries stands still. Timed from the traffic model's stop at the slip (VesselState.deck);
 * the numbers of cars and people, their speeds and spacing are estimates (E). Visual only.
 */

/** Where the cars and people go on a deck (the model's frame: x across, z along, the bow at -z). */
export interface DeckLayout {
  deckY: number;
  deckL: number;
  /** Car lanes: their x and the slots' z along them. */
  lanes: { x: number; z: number[] }[];
  /** Where foot passengers stand: x along each walkway (or deck edge) and the height of its floor above the deck. */
  walks: { x: number; y: number }[];
}

const TYPES: CarType[] = [0, 2];
const PERSON_SEEDS = [3, 8];

/** Seconds for the ramp to come down before anyone moves, between lanes, the walking speed (E). */
const RAMP_S = 8;
const LANE_GAP_S = 4;
const WALK = 1.4;
/** How far up the slip the cars go before they are out of sight (m), and how far the passengers walk (m) (E). */
const AWAY = 45;
const PEOPLE_AWAY = 30;
/** The cars' speed on and off (m/s) and how hard they speed up and slow down (m/s²) (E). */
const DRIVE = 3.5;
const ACCEL = 0.9;
/** The ramp's length from its hinge and its tilt down onto the slip (rad), as drawn (src/render/traffic.ts). */
const RAMP_LEN = 3.5;
const RAMP_DOWN = 0.12;
/** The steepest a car climbs or descends the slip (rise per metre): the ground smoothed under it (E). */
const SLIP_UP = 0.16;
const SLIP_DOWN = 0.08;

/** Distance driven `t` s after moving off from rest: speeding up, then at DRIVE. */
function drivenOff(t: number): number {
  if (t <= 0) return 0;
  const tA = DRIVE / ACCEL;
  return t < tA ? 0.5 * ACCEL * t * t : 0.5 * DRIVE * tA + DRIVE * (t - tA);
}

/** Distance covered `t` s into a run of `dist` m coming aboard at DRIVE and slowing to a stop at its end. */
function drivenOn(t: number, dist: number): number {
  if (t <= 0) return 0;
  const dDec = (DRIVE * DRIVE) / (2 * ACCEL);
  const t1 = Math.max(0, dist - dDec) / DRIVE;
  if (t < t1) return DRIVE * t;
  const tt = Math.min(DRIVE / ACCEL, t - t1);
  return Math.min(dist, DRIVE * t1 + DRIVE * tt - 0.5 * ACCEL * tt * tt);
}

/** Seconds to drive `dist` m off from rest, and to drive `dist` m on and stop. */
const offTime = (dist: number) => DRIVE / ACCEL + Math.max(0, dist - (DRIVE * DRIVE) / (2 * ACCEL)) / DRIVE;
const onTime = (dist: number) => Math.max(0, dist - (DRIVE * DRIVE) / (2 * ACCEL)) / DRIVE + DRIVE / ACCEL;

const hash = (a: number, b: number, c: number) => {
  let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/**
 * Gull Britannia: (trifles) a deck's car in one draw, in the street fleet's own finish: its paint takes the light, its chrome
 * and its panes the sky, its tyres neither. It was two draws, and its glass was the trim's flat paint.
 */
const carGeometry = (type: CarType): THREE.BufferGeometry => mergeParts(carParts(type, true), true, true);
const CAR_COAT = sharedAll({ car: coachMaterial() });
/**
 * Gull Britannia: (windscreen) near to, a deck's cars are the street's near models with their insides, and their drivers
 * sitting the crossing out: within this of the eye (m). Made after the title (later.ts).
 */
export const DECK_NEAR_M = 40;
let nearCars: THREE.BufferGeometry[] | undefined;
function makeNearCars(): void {
  later('deck cars, near', function* () {
    if (nearCars) return;
    const made: THREE.BufferGeometry[] = [];
    for (const [t, who, trim, coat] of [[TYPES[0]!, 'capWaits', 0x6d6c68, 0x3a4250], [TYPES[1]!, 'setRides', 0x7a2620, 0x5d7f9c]] as const) {
      made.push(mergeParts(furnishedParts(CAR_TYPE_VEHICLE[t], { trim, aboard: [{ who, seat: 'driver', coat }] }), true, true));
      yield;
    }
    nearCars = made;
  });
}

let shared: { cars: THREE.BufferGeometry[]; people: THREE.BufferGeometry[] } | undefined;
function geometries() {
  shared ??= { cars: TYPES.map(carGeometry), people: PERSON_SEEDS.map((s) => bakedPerson(s, false)) };
  return shared;
}

interface Car {
  set: 0 | 1;
  lane: number;
  x: number;
  z: number;
  type: number;
  index: number;
  /** Gull Britannia: her paint, which goes with her to whichever place in the instanced mesh she is drawn from. */
  colour: THREE.Color;
}
interface Person {
  set: 0 | 1;
  x: number;
  y: number;
  z: number;
  kind: number;
  index: number;
}


/**
 * Gull Britannia: (review 8, Y-11) a deck's cars cast shadows only for a camera within this of the vessel (m). The
 * Higher Ferry's were in the lower preset's shadow map from the Lower Ferry, 900 m off.
 */
export const DECK_SHADOW_M = 160;

export class DeckLoad {
  readonly group = new THREE.Group();
  private readonly cars: Car[] = [];
  private readonly people: Person[] = [];
  private readonly carMeshes: THREE.InstancedMesh[] = [];
  private readonly personMeshes: THREE.InstancedMesh[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);
  /** Gull Britannia: which car is drawn from each place of each type's instanced mesh (see `update`). */
  private readonly placed: (Car | undefined)[][] = [];
  private readonly up = new THREE.Vector3(0, 1, 0);
  /** (windscreen) Where the eye is in the model's frame while it is near. */
  private eye: THREE.Vector3 | undefined;

  /**
   * Gull Britannia: (crew) the foot passengers are the game's (src/gull/game/crew.ts), drawn with the street's people:
   * none of this file's plain figures then.
   */
  crewed = false;
  private way: number[] | undefined;

  /** Gull Britannia: (crew) the height of the way off (the model's frame) `past` metres beyond the deck's end, at a slip. */
  wayHeight(past: number): number {
    const w = this.way;
    if (!w || past <= 0) return this.layout.deckY;
    const i = Math.min(w.length - 2, Math.floor(past));
    return w[i]! + (w[i + 1]! - w[i]!) * Math.min(1, past - i);
  }

  constructor(private readonly layout: DeckLayout, seed: number, fill = 0.85) {
    this.group.name = 'deck-load';
    makeNearCars();
    const g = geometries();
    const counts = TYPES.map(() => 0);
    const pcounts = PERSON_SEEDS.map(() => 0);
    for (const set of [0, 1] as const) {
      layout.lanes.forEach((ln, li) => {
        ln.z.forEach((z, si) => {
          if (hash(seed, set * 31 + li, si) > fill) return;
          const type = hash(seed + 7, set, li * 17 + si) < 0.7 ? 0 : 1;
          const colour = new THREE.Color(CAR_COLOURS[Math.floor(hash(seed, set * 97 + li, Math.round(z * 10)) * CAR_COLOURS.length)]!);
          this.cars.push({ set, lane: li, x: ln.x, z, type, index: counts[type]!++, colour });
        });
      });
      const n = 2 + Math.floor(hash(seed + 3, set, 5) * 5);
      for (let k = 0; k < n; k++) {
        const w = layout.walks[k % layout.walks.length]!;
        const kind = k % PERSON_SEEDS.length;
        this.people.push({ set, x: w.x + (hash(seed, set, k) - 0.5) * 0.3, y: w.y, z: -layout.deckL / 2 + 3 + ((k * 2.3 + hash(seed + 1, set, k) * 2) % (layout.deckL - 6)), kind, index: pcounts[kind]!++ });
      }
    }
    TYPES.forEach((_, t) => {
      const im = new THREE.InstancedMesh(g.cars[t]!, CAR_COAT.car, Math.max(1, counts[t]!));
      im.name = `deck-cars-${t}`;
      im.count = counts[t]!;
      im.frustumCulled = false;
      im.castShadow = true;
      im.renderOrder = COACH_ORDER;
      this.group.add(im);
      this.carMeshes.push(im);
    });
    for (const c of this.cars) this.carMeshes[c.type]!.setColorAt(c.index, c.colour);
    TYPES.forEach(() => this.placed.push([]));
    PERSON_SEEDS.forEach((_, k) => {
      const im = new THREE.InstancedMesh(g.people[k]!, VMAT.paint, Math.max(1, pcounts[k]!));
      im.name = `deck-people-${k}`;
      im.count = pcounts[k]!;
      im.frustumCulled = false;
      this.personMeshes.push(im);
      this.group.add(im);
    });
  }

  /** Cars and people that set `set` has aboard (for tests). */
  count(set: 0 | 1): { cars: number; people: number } {
    return { cars: this.cars.filter((c) => c.set === set).length, people: this.people.filter((p) => p.set === set).length };
  }

  /**
   * Place them for this moment. `shore`: at a slip, +1 when the slip is off the model's +z end, -1 off its -z end;
   * `travel`: under way, -1 when she is heading the model's -z way, +1 the other; `flips`: the model turns end for end
   * as she leaves a slip (the Lower Ferry's float: its heading points at the slip while she lies there), so the cars
   * coming aboard take the mirrored places, where they will be once she turns. `ground`: the slip's height beyond the
   * ramp in the model's frame at (x, z) (else they stay at deck height).
   */
  update(deck: VesselState['deck'], berthed: boolean, shore: 1 | -1, travel: 1 | -1, flips: boolean, ground?: (x: number, z: number) => number | undefined): void {
    const L = this.layout;
    const half = L.deckL / 2;
    const lanes = L.lanes.length;
    const dist = L.deckL + AWAY;
    // Gull Britannia: (review 8, Y-11) only what is shown is drawn. The cars and people shown are packed to the front of
    // their instanced meshes and `count` is how many: hidden, they were instances of no size, drawn all the same (half
    // of every deck's cars, the set ashore, in the view and in the shadow map, wherever the ferry was).
    const slots = this.carMeshes.map(() => 0);
    const pslots = this.personMeshes.map(() => 0);
    const repainted = this.carMeshes.map(() => false);
    const set = deck?.set ?? 0;
    const since = berthed ? (deck?.since ?? Infinity) : Infinity;
    const left = berthed ? (deck?.left ?? Infinity) : Infinity;
    // The way off at a slip (w: metres along the deck towards the slip; the deck ends at w = half): the deck, the
    // ramp down onto the slip at its tilt, then up the slip on the ground smoothed and never steeper than SLIP_UP.
    const profile = berthed && since !== Infinity ? this.wayOff(half, shore, ground) : undefined;
    this.way = profile;
    const yAt = (w: number) => {
      if (!profile || w <= half) return L.deckY;
      const k = (w - half) / 1;
      const i0 = Math.min(profile.length - 2, Math.floor(k));
      const f = Math.min(1, k - i0);
      return profile[i0]! + (profile[i0 + 1]! - profile[i0]!) * f;
    };
    const turn = (towardsMinusZ: boolean) => new THREE.Quaternion().setFromAxisAngle(this.up, towardsMinusZ ? 0 : Math.PI);
    const side = (x: number) => new THREE.Quaternion().setFromAxisAngle(this.up, x > 0 ? -Math.PI / 2 : Math.PI / 2);
    const xAxis = new THREE.Vector3(1, 0, 0);
    // A car on the slope: turned to face its way, then pitched to the slope under it (its nose is its -z).
    const onSlope = (yaw: THREE.Quaternion, w: number, facingShore: boolean) => {
      const rise = yAt(w + 0.8) - yAt(w - 0.8);
      const pitch = Math.atan2(rise, 1.6) * (facingShore ? 1 : -1);
      return yaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(xAxis, pitch));
    };
    const offSet = set;
    const unloadEnd = RAMP_S + LANE_GAP_S * (lanes - 1) + offTime(dist);
    const loadSpan = LANE_GAP_S * (lanes - 1) + onTime(dist);
    const loadStart = Math.max(unloadEnd + 2, since + left - 7 - loadSpan);
    const departing = left < 6;
    // Under way: her set in its places facing her way; at a slip the set going ashore faces it, the one coming aboard away.
    const toShore = turn(shore < 0);
    const fromShore = turn(shore > 0);
    const ahead = turn(travel < 0);
    // (windscreen) Near to, the farthest car first: the next is seen through its panes.
    const { eye } = this;
    const off = (c: Car) => (c.x - eye!.x) ** 2 + (c.z - eye!.z) ** 2;
    const cars = eye ? [...this.cars].sort((a, b) => off(b) - off(a)) : this.cars;
    for (const c of cars) {
      const mesh = this.carMeshes[c.type]!;
      let x = c.x;
      let z = c.z;
      let q = ahead;
      let show: boolean;
      let y = L.deckY + 0.05;
      if (!berthed) show = c.set === set;
      else if (since === Infinity) show = false;
      else if (c.set === offSet) {
        // Driving off, lane by lane: away from rest, over the ramp and up the slip.
        const t = since - RAMP_S - LANE_GAP_S * c.lane;
        const w = shore * z + drivenOff(t);
        z = shore * w;
        y = yAt(w) + 0.05;
        q = onSlope(toShore, w, true);
        show = w - half < AWAY;
      } else {
        if (flips) {
          x = -x;
          z = -z;
        }
        // Coming aboard after them: down the slip, over the ramp, slowing to a stop in its place.
        const t = departing ? Infinity : since - loadStart - LANE_GAP_S * c.lane;
        const w = shore * z + dist - drivenOn(t, dist);
        z = shore * w;
        y = yAt(w) + 0.05;
        q = onSlope(fromShore, w, false);
        show = t > 0 && w - half < AWAY;
      }
      if (!show) continue;
      const k = slots[c.type]!++;
      this.m.compose(this.v.set(x, y, z), q, this.one);
      mesh.setMatrixAt(k, this.m);
      const placed = this.placed[c.type]!;
      if (placed[k] !== c) {
        placed[k] = c;
        mesh.setColorAt(k, c.colour);
        repainted[c.type] = true;
      }
    }
    if (!this.crewed) for (const p of this.people) {
      const mesh = this.personMeshes[p.kind]!;
      let x = p.x;
      let z = p.z;
      let q = side(x);
      let show: boolean;
      let y = L.deckY + p.y;
      if (!berthed) show = p.set === set;
      else if (since === Infinity) show = false;
      else if (p.set === offSet) {
        const t = since - RAMP_S - 1;
        const w = shore * z + Math.max(0, t) * WALK;
        z = shore * w;
        if (t > 0) q = toShore;
        y = (w > half ? yAt(w) : L.deckY + p.y);
        show = w - half < PEOPLE_AWAY;
      } else {
        if (flips) {
          x = -x;
          z = -z;
        }
        // Walking aboard once the last of the others are off (they start up the slip as these come down).
        const w0 = shore * z;
        const t = departing ? Infinity : since - RAMP_S - 12;
        const w = Math.max(w0, half + PEOPLE_AWAY - WALK * Math.max(0, t));
        z = shore * w;
        q = w > w0 + 0.01 ? fromShore : side(x);
        y = w > half ? yAt(w) : L.deckY + p.y;
        show = t > 0;
      }
      if (!show) continue;
      this.m.compose(this.v.set(x, y, z), q, this.one);
      mesh.setMatrixAt(pslots[p.kind]!++, this.m);
    }
    this.carMeshes.forEach((mm, t) => {
      mm.count = slots[t]!;
      mm.instanceMatrix.needsUpdate = true;
      if (repainted[t] && mm.instanceColor) mm.instanceColor.needsUpdate = true;
    });
    this.personMeshes.forEach((im, k) => {
      im.count = pslots[k]!;
      im.instanceMatrix.needsUpdate = true;
    });
  }

  /** Gull Britannia: (windscreen) the eye (the scene's frame): within DECK_NEAR_M the cars are the near ones. */
  seenFrom(x: number, y: number, z: number): void {
    const at = this.group.worldToLocal(this.v.set(x, y, z));
    const near = nearCars && Math.hypot(at.x, at.z) < DECK_NEAR_M;
    this.eye = near ? (this.eye ?? new THREE.Vector3()).copy(at) : undefined;
    this.carMeshes.forEach((mm, t) => (mm.geometry = near ? nearCars![t]! : geometries().cars[t]!));
  }

  /** Gull Britannia: (review 8, Y-11) whether the cars cast shadows: for a camera near the deck (DECK_SHADOW_M). */
  castShadows(on: boolean): void {
    for (const mm of this.carMeshes) mm.castShadow = on;
  }

  /**
   * The height of the way off (the model's frame) every metre from the deck's end at w = half: down the ramp at its
   * tilt, then the slip's ground (along the middle of the ramp) smoothed over 7 m and followed no steeper than
   * SLIP_UP up or SLIP_DOWN down, and never below the water (0 in the model's frame). Without a ground, level with
   * the ramp's foot.
   */
  private wayOff(half: number, shore: 1 | -1, ground?: (x: number, z: number) => number | undefined): number[] {
    const n = Math.ceil(AWAY + 4);
    const tip = this.layout.deckY - RAMP_LEN * Math.sin(RAMP_DOWN);
    const raw: (number | undefined)[] = [];
    for (let k = 0; k <= n + 3; k++) raw.push(ground?.(0, shore * (half + k)));
    const out: number[] = [];
    for (let k = 0; k <= n; k++) {
      if (k <= RAMP_LEN) {
        out.push(this.layout.deckY + (tip - this.layout.deckY) * (k / RAMP_LEN));
        continue;
      }
      let sum = 0;
      let cnt = 0;
      for (let j = Math.max(0, k - 3); j <= Math.min(raw.length - 1, k + 3); j++) {
        const g = raw[j];
        if (g === undefined) continue;
        sum += g;
        cnt++;
      }
      const prev = out[k - 1]!;
      const target = cnt ? sum / cnt : prev;
      out.push(Math.max(0.15, Math.min(prev + SLIP_UP, Math.max(prev - SLIP_DOWN, target))));
    }
    return out;
  }
}
