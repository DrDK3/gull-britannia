/**
 * The people of the river's vessels, drawn (src/gull/game/crew.ts says who they are, where they stand in their vessel's
 * frame and what they do). They are the street's own figures, in the street's own draw (StreetLife.aboardFrom): the same
 * close, near and far shapes, the same walk and the same small doings (src/render/idle.ts), and what they wear and hold is
 * in the mesh of the crowd's held things. No mesh, no draw call and no shader is added for them, and there is nothing of
 * them for the bake or the shapes' tool to find.
 *
 * Each is put where their vessel is drawn, by her model's own matrix, bob and roll and all. Nobody is drawn beyond
 * `CREW_SEEN_M` of the eye, or aboard a vessel that is not.
 */
import * as THREE from 'three';
import { CREW_SEEN_M, WORN, crewPose, crews, poseOf, riverNow, steamerNow, type CrewMember, type CrewVessel, type Reach, type VesselNow } from '../game/crew';
import type { RiverMovers } from '../game/riverTraffic';
import type { SteamerRun } from '../game/steamer';
import type { DeckLoad } from '../../render/deckLoad';
import { G, GAIT_FLOATS, gaitInto, strideFor } from '../../render/gait';
import { IDLE, IDLE_FLOATS, carryInto, idleExtra, idleInto, idlePose, reachTo, type IdleWho } from '../../render/idle';
import { ACT, PERSON, type DrawnPerson } from '../../render/people';
import type { HeldPlan } from '../../render/period/heldProps';
import type { Aboard, AboardFrame } from '../../render/population';

/** What the crews are drawn from: the vessels as drawn, and the game's clock. */
export interface CrewSource {
  river?: RiverMovers;
  steamer?: SteamerRun;
  /** A timetabled vessel as drawn now (DartScene.drawnVessel); the steamer (SteamerView.drawn). */
  vessel(id: string): { body: THREE.Object3D; tug?: THREE.Object3D; load?: DeckLoad } | undefined;
  duke(): THREE.Object3D | undefined;
  /** Between the game's last two steps, and the mission's clock then. */
  alpha(): number;
  clock(): number;
  /** The file begins in the evening. */
  evening(): boolean;
  /** Where the gull is drawn, in the scene. */
  gull(): THREE.Vector3 | undefined;
}

const TAU = Math.PI * 2;
const HAT = { 1: 0.2, 2: 0.55, 3: 0.85 } as const;
/** (As the street's: src/render/population.ts.) */
const STRIDE_EASE_S = 0.2;
const STRIDES_PER_S = 1.4;
/** Hands and eyes take this long to go to something else (s). */
const EASE_S = 0.28;

/** One person as they are being drawn. */
interface Aboard1 {
  m: CrewMember;
  person: DrawnPerson;
  idle: IdleWho;
  /** Their things' places in the list, the worn ones first. */
  things: { i: number; worn: boolean }[];
  /** Their walk, in their vessel's frame: where they were, the phase and the stride. */
  x: number;
  z: number;
  phase: number;
  stride: number;
  frame: number;
  /** Which way they faced, how far their hands and eyes are on what they are at, and where. */
  yaw: number;
  right: Reach;
  left: Reach;
  lean: number;
  gaze: number;
  gazeYaw: number;
  gazeNod: number;
  shown: boolean;
}

export class CrewView implements Aboard {
  readonly things: HeldPlan[] = [];
  private readonly vessels: { v: CrewVessel; people: Aboard1[]; drawn: boolean }[];
  private readonly gait = new Float32Array(GAIT_FLOATS);
  private readonly pose = new Float32Array(IDLE_FLOATS);
  private readonly trunk = new Float32Array(IDLE_FLOATS);
  private readonly carry = new Float64Array(12);
  private readonly o = crewPose();
  private readonly at = new THREE.Vector3();
  private readonly local = { x: 0, y: 0, z: 0 };
  private frame = 0;
  /** How many were drawn in the last frame (for the tests). */
  count = 0;

  constructor(private readonly from: CrewSource) {
    const c = new THREE.Color();
    this.vessels = crews().map((v) => ({
      v,
      drawn: false,
      people: v.people.map((m): Aboard1 => {
        c.setHex(m.colour);
        const seed = HAT[m.hat];
        const things = [...m.things].sort((a, b) => Number(WORN.has(b)) - Number(WORN.has(a))).map((id) => {
          this.things.push({ id, e: 0, n: 0, y: -50, yaw: 0, scale: m.scale });
          return { i: this.things.length - 1, worn: WORN.has(id) };
        });
        const idle: IdleWho = { key: m.key, kind: m.kind, act: ACT[m.act], look: m.look, child: m.child };
        const held = m.things.find((t) => !WORN.has(t));
        // (A coil and a rack of tickets are held out as a basket is.)
        if (held) idle.prop = held === 'clipboard' ? held : 'basket';
        if (m.talk) {
          idle.group = Math.floor(m.key / 16);
          idle.place = m.talk.place;
          idle.toward = m.talk.place ? [m.talk.toward, 0] : [0, m.talk.toward];
        }
        return {
          m, idle, things,
          person: { look: m.look, scale: m.scale, r: c.r, g: c.g, b: c.b, tone: m.tone, phase: 0, rate: 0, turns: 0, act: ACT[m.act], seed: m.child ? -seed : seed, gait: this.gait, gaitAt: 0 },
          x: 0, z: 0, phase: 0, stride: 0, frame: -9, yaw: 0, right: { x: 0, y: 0, z: 0, w: 0 }, left: { x: 0, y: 0, z: 0, w: 0 }, lean: 0, gaze: 0, gazeYaw: 0, gazeNod: 0, shown: false,
        };
      }),
    }));
    // Two who talk reckon their turns by one number.
    for (const { people } of this.vessels) for (const p of people) if (p.m.talk?.place === 1) p.idle.group = people[people.indexOf(p) - 1]!.idle.group;
  }

  /** (Aboard) Everyone of every vessel in sight. */
  draw(f: AboardFrame): void {
    this.frame++;
    this.count = 0;
    const { from } = this;
    const [alpha, t] = [from.alpha(), from.clock()];
    for (const w of this.vessels) {
      const { v } = w;
      let body: THREE.Object3D | undefined;
      let tug: THREE.Object3D | undefined;
      let load: DeckLoad | undefined;
      let now: VesselNow | undefined;
      if (v.id) {
        const d = from.vessel(v.id);
        const s = from.river?.states.find((x) => x.id === v.id);
        // The street draws her foot passengers now, wherever she is seen from.
        if (d?.load) d.load.crewed = true;
        if (d && s) {
          ({ body, tug, load } = d);
          if (this.near(d.body, f, v.length)) now = riverNow(s, from.river!.phaseFor(v.id, alpha), headingOf(d.body), t, f.calm);
        }
      } else if (from.steamer) {
        body = from.duke();
        if (body && this.near(body, f, v.length)) now = steamerNow(from.steamer, t, f.calm, alpha, from.evening());
      }
      if (!body || !now) {
        if (w.drawn) for (const p of w.people) this.away(p, f);
        w.drawn = false;
        continue;
      }
      w.drawn = true;
      for (const p of w.people) {
        const on = p.m.on === 'tug' ? tug : body;
        if (!on) this.away(p, f);
        else this.one(p, now, on, load, t, f);
      }
    }
  }

  private near(o: THREE.Object3D, f: AboardFrame, length: number): boolean {
    o.updateWorldMatrix(true, false);
    const e = o.matrixWorld.elements;
    return Math.hypot(e[12]! - f.eye.x, e[13]! - f.eye.y, e[14]! - f.eye.z) < CREW_SEEN_M + length / 2;
  }

  private away(p: Aboard1, f: AboardFrame): void {
    if (p.shown) for (const h of p.things) f.hide(h.i);
    p.shown = false;
  }

  private one(p: Aboard1, now: VesselNow, on: THREE.Object3D, load: DeckLoad | undefined, t: number, f: AboardFrame): void {
    const { m, person } = p;
    if (p.m.on === 'tug') on.updateWorldMatrix(true, false);
    const M = on.matrixWorld;
    const e = M.elements;
    const gull = this.from.gull();
    let by: { x: number; y: number; z: number } | undefined;
    if (gull) {
      // The model's frame is hers turned and set down: no scale, so its inverse is its transpose.
      const [dx, dy, dz] = [gull.x - e[12]!, gull.y - e[13]!, gull.z - e[14]!];
      this.local.x = dx * e[0]! + dy * e[1]! + dz * e[2]!;
      this.local.y = dx * e[4]! + dy * e[5]! + dz * e[6]!;
      this.local.z = dx * e[8]! + dy * e[9]! + dz * e[10]!;
      by = this.local;
    }
    const o = poseOf(m, now, by, this.o);
    if (!o.shown) return this.away(p, f);
    if (o.past > 0 && load) o.y = load.wayHeight(o.past);
    this.at.set(o.x, o.y, o.z).applyMatrix4(M);
    const [dx, dy, dz] = [this.at.x - f.eye.x, this.at.y - f.eye.y, this.at.z - f.eye.z];
    const d2 = dx * dx + dz * dz;
    if (d2 + dy * dy > CREW_SEEN_M * CREW_SEEN_M) return this.away(p, f);
    p.shown = true;
    this.count++;
    const fresh = p.frame === this.frame - 1 && Math.hypot(o.x - p.x, o.z - p.z) < 1.5 + 6 * f.dt;
    p.frame = this.frame;
    const ease = !fresh || f.calm ? 1 : 1 - Math.exp(-f.dt / EASE_S);
    // The walk, by the deck gone over.
    if (!fresh) p.stride = 0;
    else if (f.dt > 0) {
      const gone = Math.hypot(o.x - p.x, o.z - p.z);
      p.stride += (strideFor(gone / f.dt, m.scale) / m.scale - p.stride) * (1 - Math.exp(-f.dt / STRIDE_EASE_S));
      const stride = p.stride * m.scale;
      if (stride > 0.05 && gone > 0) p.phase = (p.phase + Math.min((gone / stride) * TAU, STRIDES_PER_S * TAU * f.dt)) % TAU;
      if (p.stride < 0.004) p.stride = 0;
    }
    p.x = o.x;
    p.z = o.z;
    const { gait, pose } = this;
    if (p.stride > 0) {
      gaitInto(gait, 0, p.phase, p.stride, 0);
      gait[G.run] = 0;
    } else gait.fill(0);
    // Facing: at once when first seen; turned to, never snapped round.
    p.yaw = fresh && !f.calm ? p.yaw + Math.atan2(Math.sin(o.yaw - p.yaw), Math.cos(o.yaw - p.yaw)) * (1 - Math.exp(-f.dt / 0.18)) : o.yaw;
    const yaw = headingOf(on) + p.yaw;

    const act = o.act === 'point' ? ACT.point : ACT[m.act];
    person.act = act;
    person.phase = o.act === 'point' ? o.phase : 0;
    person.rate = person.turns = 0;
    const seen = f.before(dx, dy, dz) > 0;
    const reach = f.near;
    const d = Math.sqrt(d2 + dy * dy);
    let carried = false;
    if (seen && d < reach && o.act !== 'point') {
      idlePose(p.idle, t, f.calm, pose);
      const w = Math.min(1, (reach - d) / (reach * 0.12));
      blend(p.right, o.right, ease);
      blend(p.left, o.left, ease);
      const [wr, wl] = [p.right.w, p.left.w];
      if (wr > 0) this.arm(p.right, 1, wr, G.armR, G.elbR, IDLE.inR);
      if (wl > 0) this.arm(p.left, -1, wl, G.armL, G.elbL, IDLE.inL);
      p.lean += (o.lean - p.lean) * ease;
      pose[G.lean]! += p.lean;
      p.gaze += (o.gaze - p.gaze) * ease;
      if (o.gaze > 0) {
        p.gazeYaw += (o.gazeYaw - p.gazeYaw) * ease;
        p.gazeNod += (o.gazeNod - p.gazeNod) * ease;
      }
      pose[IDLE.yaw]! += (p.gazeYaw - pose[IDLE.yaw]!) * p.gaze;
      pose[IDLE.nod]! += (p.gazeNod - pose[IDLE.nod]!) * p.gaze;
      if (wr > 0) pose[IDLE.tilt]! *= 1 - wr;
      const going = gait[G.amount]!;
      if (going > 0) {
        // Walking, the arms are the walk's; what is in the hand is carried before them.
        const k = 1 - Math.min(1, going * 1.6);
        for (const i of [G.armR, G.armL, G.elbR, G.elbL]) pose[i]! *= k;
        for (const i of [IDLE.inR, IDLE.inL]) pose[i]! *= k;
        if (m.act === 'hold') {
          gait[G.armR]! *= k;
          gait[G.elbR]! *= k;
          pose[G.armR]! += 0.8 * (1 - k);
        }
      }
      idleInto(pose, 0, w, act, gait, 0);
      person.rate = idleExtra.yaw;
      person.phase = idleExtra.nod;
      person.turns = idleExtra.turns;
      for (const h of p.things) {
        const from = h.worn ? this.trunk : pose;
        if (h.worn) {
          // What is worn goes with the trunk, whatever the hands do.
          this.trunk.set(pose);
          this.trunk[G.armR] = 0.8;
          this.trunk[G.elbR] = this.trunk[IDLE.inR] = this.trunk[IDLE.tilt] = 0;
        }
        carryInto(from, 0, w, ACT.hold, this.carry);
        f.thing(h.i, this.at.x, this.at.y + f.waterLevel, this.at.z, yaw, this.carry);
        carried = true;
      }
    } else {
      p.right.w = o.right.w;
      p.left.w = o.left.w;
    }
    if (!carried) for (const h of p.things) {
      // (Nobody can tell a ticket rack at a hundred yards.)
      if (seen && d < reach * 1.5) f.thing(h.i, this.at.x, this.at.y + f.waterLevel, this.at.z, yaw);
      else f.hide(h.i);
    }
    f.person(person, this.at.x, this.at.y + f.waterLevel, this.at.z, yaw, d2);
  }

  /** An arm of the pose brought by `w` to put its hand at `r`. `side`: +1 the right. */
  private arm(r: Reach, side: 1 | -1, w: number, arm: number, elbow: number, turn: number): void {
    const a = reachTo(PERSON.shoulderX - side * r.x, r.y, r.z);
    this.pose[arm]! += (a[0] - this.pose[arm]!) * w;
    this.pose[elbow]! += (a[1] - this.pose[elbow]!) * w;
    this.pose[turn]! += (a[2] - this.pose[turn]!) * w;
  }
}

/** The way a drawn vessel heads (compass, rad): her model's bow is its −z. */
function headingOf(o: THREE.Object3D): number {
  const e = o.matrixWorld.elements;
  return Math.atan2(-e[8]!, e[10]!);
}
/** A hand on its way: straight to the place if it has been nowhere, and otherwise after it. */
function blend(a: Reach, b: Reach, k: number): void {
  if (b.w > 0) {
    const j = a.w < 0.02 ? 1 : Math.min(1, k * 2.4);
    a.x += (b.x - a.x) * j;
    a.y += (b.y - a.y) * j;
    a.z += (b.z - a.z) * j;
  }
  a.w += (b.w - a.w) * k;
  if (a.w < 1e-3) a.w = 0;
}
