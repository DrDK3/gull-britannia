/**
 * Draws the mission's wildlife (src/gull/game/wildlife.ts; agent fauna, O-113) from the game's own poses: the nearest
 * few closely, the rest coarsely, out to where a thing of its size is a speck, all in one skinned mesh (faunaBatch.ts).
 * The gulls are not here: they are drawn by the flock (gullModel.ts, flockPlumage.ts). The fields' cattle and sheep
 * are the scenery's own beyond HERD_NEAR_M, each moved to where the game has it, and drawn here within it.
 */
import * as THREE from 'three';
import type { Creature, Wildlife } from '../../game/wildlife';
import type { V3, World } from '../../game/world';
import { RigPose, type RigGeometry } from '../rig';
import { BEASTS, beastRig, buildBeast, buildOdd, ODDS, oddRig, poseBeast, poseOdd, type BeastBone, type OddBone } from './beasts';
import { BIRDS, birdRig, buildBird, lookOf, poseBird, wingsOpen, type BirdBone } from './birds';
import { FaunaBatch, type Slot } from './faunaBatch';

/** The mesh's name (src/gull/view/heightCapture.ts leaves it out of the solid town). */
export const FAUNA_MESH = 'fauna';
/** The two pools: the near shapes and the far ones. */
export const FAUNA_POOLS = [
  { slots: 10, verts: 3000, tris: 1340 },
  { slots: 40, verts: 1120, tris: 480 },
] as const;
/** Cattle and sheep nearer than this to the camera are drawn here; beyond, the scenery's instances stand for them. */
export const HERD_NEAR_M = 130;
/** How far off a creature of this size (m) is drawn. */
export const faunaRange = (size: number): number => Math.min(420, Math.max(110, size * 480));
/** How near it must be for its near shape. */
const nearRange = (size: number) => Math.min(30, 9 + size * 22);
/** Shapes built, and slots filled, in one frame at most. */
const BUILDS = 2;
const FILLS = 8;

const HERD: Readonly<Record<string, string>> = { 'south-devon-cattle': 'herd-cattle', sheep: 'herd-sheep' };

export const isDrawnHere = (species: string): boolean => species in BIRDS || species in BEASTS || ODDS.has(species);

const shapes = new Map<string, RigGeometry>();
export function shapeOf(c: Creature, fine: boolean, make = true): { key: string; geo?: RigGeometry } {
  const id = c.species;
  const bird = id in BIRDS;
  const look = bird ? lookOf(id, c.look ?? 0) : 0;
  const open = bird && wingsOpen(c);
  const key = `${id}:${look}:${open ? 'o' : 's'}:${fine ? 'n' : 'f'}`;
  let geo = shapes.get(key);
  if (!geo && make) {
    geo = (bird ? buildBird(id, look, fine, open) : id in BEASTS ? buildBeast(id, fine) : buildOdd(id, fine)) as unknown as RigGeometry;
    shapes.set(key, geo);
  }
  return { key, geo };
}

interface Drawn {
  c: Creature;
  slot?: Slot;
  key: string;
  fine: boolean;
  /** Smoothed pitch and roll of the ground under a beast. */
  pitch: number;
  roll: number;
  /** Where its feet were last looked at, and how far the drawn ground is from the game's there. */
  e: number;
  n: number;
  sink: number;
  d: number;
}

interface HerdBeast {
  mesh: THREE.InstancedMesh;
  index: number;
  was: THREE.Matrix4;
  hidden: boolean;
  e: number;
  n: number;
}

const poses = new Map<string, RigPose<string>>();
function poseOf(id: string): RigPose<string> {
  let p = poses.get(id);
  if (!p) {
    const def = id in BIRDS ? birdRig(id) : id in BEASTS ? beastRig(id) : oddRig();
    poses.set(id, (p = new RigPose<string>(def as never)));
  }
  return p;
}

const Q = new THREE.Quaternion();
const EU = new THREE.Euler();
const S3 = new THREE.Vector3();
/** On its feet (its feet go on what is drawn). */
const LAND = new Set(['perched', 'feeding', 'walking', 'grazing', 'looking', 'sitting', 'sleeping', 'washing', 'crouching', 'stalking', 'running', 'cowering', 'bolting', 'curled', 'drying']);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class FaunaView {
  readonly mesh: THREE.SkinnedMesh;
  /** The foot as drawn, where the bake's cells are too coarse to say (the controller sets it: src/gull/app/game.ts). */
  drawnFoot: (e: number, n: number) => number = (e, n) => this.world.footAt(e, n);
  private readonly batch = new FaunaBatch(FAUNA_POOLS, FAUNA_MESH);
  private readonly all: Drawn[];
  /** Those drawn now (the mission view keeps their last places for the frames between steps). */
  readonly drawn: Drawn[] = [];
  private readonly herds = new Map<Creature, HerdBeast>();
  private sought = false;
  private readonly root = new THREE.Matrix4();
  private readonly pos = new THREE.Vector3();
  private readonly frustum = new THREE.Frustum();
  private readonly ball = new THREE.Sphere();
  private readonly m = new THREE.Matrix4();
  private frame = 0;

  constructor(private readonly wildlife: Wildlife, private readonly world: World) {
    this.mesh = this.batch.mesh;
    this.all = wildlife.wild.filter((c) => isDrawnHere(c.species)).map((c) => ({ c, key: '', fine: false, pitch: 0, roll: 0, e: NaN, n: NaN, sink: 0, d: 0 }));
  }

  /** (fauna2) Which of them is calling, and until when on its clock: its beak is open, its head up. */
  private readonly saying = new Map<string, number>();
  private now = 0;

  /** One of them calls, for `secs` (the controller, as the call is heard). */
  say(id: string, secs: number): void {
    this.saying.set(id, this.now + secs);
  }

  /** How much of a call a creature is giving now, 0 to 1: up quickly, down as it ends. */
  calling(id: string): number {
    const till = this.saying.get(id);
    if (till === undefined) return 0;
    if (till <= this.now) this.saying.delete(id);
    return Math.max(0, Math.min(1, (till - this.now) * 4));
  }

  /** Triangles in the view now (for the budget's note). */
  get triangles(): number {
    return this.batch.triangles;
  }

  /**
   * Pose what is near enough. `at` and `yawAt` give a creature's place in the scene and its heading between steps;
   * `t` is a clock in seconds, and under reduced motion (`still`) nothing flaps, breathes or twitches.
   */
  sync(dt: number, t: number, still: boolean, camera: THREE.Camera, at: (o: { pos: V3 }, lift: number, out: THREE.Vector3) => void, yawAt: (o: Creature) => number): void {
    this.now += dt;
    if (!this.all.length) return;
    this.frame++;
    this.findHerds();
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const want: Drawn[] = [];
    for (const x of this.all) {
      const c = x.c;
      x.d = Infinity;
      if (c.seen === false) continue;
      at(c, 0, this.pos);
      const d = camera.position.distanceTo(this.pos);
      if (d > (c.species in HERD ? HERD_NEAR_M : faunaRange(c.size))) continue;
      // Out of the picture and its shadow too: not drawn.
      this.ball.set(this.pos, c.size + 1.5);
      if (d > 25 && !this.frustum.intersectsSphere(this.ball)) continue;
      x.d = d;
      want.push(x);
    }
    want.sort((a, b) => a.d / faunaRange(a.c.size) - b.d / faunaRange(b.c.size));
    // The near shapes go to the nearest of those near enough (and a little hysteresis, so that none flickers).
    let fine = 0;
    const [pn, pf] = FAUNA_POOLS;
    const keep = want.slice(0, pf.slots + pn.slots);
    const byNear = [...keep].sort((a, b) => a.d - b.d);
    const isFine = new Set<Drawn>();
    for (const x of byNear) if (fine < pn.slots && x.d < nearRange(x.c.size) * (x.fine ? 1.15 : 1)) {
      isFine.add(x);
      fine++;
    }
    const coarse = keep.filter((x) => !isFine.has(x)).slice(0, pf.slots);
    const show = new Set<Drawn>([...isFine, ...coarse]);
    for (const x of this.drawn) if (!show.has(x)) this.drop(x);
    this.drawn.length = 0;
    let builds = 0;
    let fills = 0;
    // First give back every slot whose shape changes, so that there is always one to take.
    const change: { x: Drawn; key: string; geo?: RigGeometry; fine: boolean }[] = [];
    for (const x of show) {
      const f = isFine.has(x);
      const s = shapeOf(x.c, f, false);
      if (x.slot && x.key === s.key) continue;
      let geo = s.geo;
      if (!geo && (builds < BUILDS || !x.slot)) {
        geo = shapeOf(x.c, f).geo;
        builds++;
      }
      if (geo) change.push({ x, key: s.key, geo, fine: f });
    }
    for (const ch of change) {
      if (!ch.x.slot && fills >= FILLS) continue;
      this.drop(ch.x);
      ch.x.slot = this.batch.take(ch.geo!);
      ch.x.key = ch.key;
      ch.x.fine = ch.fine;
      fills++;
    }
    for (const x of show) {
      if (!x.slot) continue;
      this.drawn.push(x);
      this.pose(x, dt, t, still, at, yawAt);
    }
    this.syncHerds();
    this.batch.commit();
  }

  private drop(x: Drawn): void {
    if (x.slot) this.batch.give(x.slot);
    x.slot = undefined;
  }

  private pose(x: Drawn, dt: number, t: number, still: boolean, at: (o: { pos: V3 }, lift: number, out: THREE.Vector3) => void, yawAt: (o: Creature) => number): void {
    const c = x.c;
    const id = c.species;
    const p = poseOf(id);
    const k = 0.94 + 0.12 * (((c.look ?? 0) * 7.3) % 1);
    let lift: number;
    let pitch = c.pitch ?? 0;
    let roll = -(c.bank ?? 0);
    const say = still ? 0 : this.calling(c.id);
    if (id in BIRDS) {
      lift = poseBird(p as unknown as RigPose<BirdBone>, id, c, t, still, say) * k;
      if (!wingsOpen(c) || c.state === 'drying') pitch = roll = 0;
    } else if (id in BEASTS) {
      lift = poseBeast(p as unknown as RigPose<BeastBone>, id, c, t, still, say) * k;
      if (c.state !== 'swimming' && c.state !== 'springing') {
        if (Number.isNaN(x.e) || (this.frame + Math.floor((c.look ?? 0) * 16)) % 8 === 0) this.ground(x, BEASTS[id]!.trunk * 0.4 * k, BEASTS[id]!.wide * k, yawAt(c));
        pitch = x.pitch;
        roll = x.roll;
      }
    } else {
      lift = poseOdd(p as unknown as RigPose<OddBone>, id, c, t, still) * k;
      pitch = roll = 0;
    }
    if (LAND.has(c.state)) {
      if (!(Math.abs(c.pos.e - x.e) + Math.abs(c.pos.n - x.n) < 0.05)) {
        const off = this.drawnFoot(c.pos.e, c.pos.n) - this.world.footAt(c.pos.e, c.pos.n);
        x.sink = Math.abs(off) < 1.2 && Math.abs(c.pos.h - this.world.footAt(c.pos.e, c.pos.n)) < 0.4 ? off : 0;
        x.e = c.pos.e;
        x.n = c.pos.n;
      }
      lift += x.sink;
    }
    at(c, lift, this.pos);
    this.root.compose(this.pos, Q.setFromEuler(EU.set(pitch, -yawAt(c), roll, 'YXZ')), S3.setScalar(k));
    p.solve(this.root);
    this.batch.pose(x.slot!, p, x.fine || x.d < 45);
  }

  /** How the ground lies under a beast, eased (a bank, a slate roof). */
  private ground(x: Drawn, half: number, side: number, yaw: number): void {
    const { e, n } = x.c.pos;
    const at = this.drawnFoot(e, n);
    const s = Math.sin(yaw);
    const c = Math.cos(yaw);
    const read = (de: number, dn: number) => {
      const f = this.drawnFoot(e + de, n + dn);
      return Math.abs(f - at) < half * 1.2 ? f - at : 0;
    };
    const p = Math.atan2(read(s * half, c * half) - read(-s * half, -c * half), 2 * half);
    const r = Math.atan2(read(-c * side, s * side) - read(c * side, -s * side), 2 * side) * 0.6;
    const u = Number.isNaN(x.e) ? 1 : 0.35;
    x.pitch += (Math.max(-0.6, Math.min(0.6, p)) - x.pitch) * u;
    x.roll += (Math.max(-0.4, Math.min(0.4, -r)) - x.roll) * u;
  }

  /** The scenery's instance of each beast of the fields, by its place. */
  private findHerds(): void {
    if (this.sought || !this.mesh.parent) return;
    this.sought = true;
    let top: THREE.Object3D = this.mesh;
    while (top.parent) top = top.parent;
    for (const [species, name] of Object.entries(HERD)) {
      const mesh = top.getObjectByName(name) as THREE.InstancedMesh | undefined;
      if (!mesh?.isInstancedMesh) continue;
      const at: [number, number][] = [];
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, this.m);
        at.push([this.m.elements[12]!, -this.m.elements[14]!]);
      }
      for (const x of this.wildlife.beasts.wild) {
        if (x.species !== species) continue;
        // (fauna2) By its place to the centimetre, as the game's copy has it. By the whole metre, one at −934.5 was not
        // found, and its orange box stood round the beast.
        const i = at.findIndex(([e, n]) => Math.abs(e - x.home.e) + Math.abs(n - x.home.n) < 0.05);
        if (i < 0) continue;
        const was = new THREE.Matrix4();
        mesh.getMatrixAt(i, was);
        this.herds.set(x, { mesh, index: i, was, hidden: false, e: x.home.e, n: x.home.n });
      }
    }
  }

  private syncHerds(): void {
    if (!this.herds.size) return;
    for (const x of this.drawn) {
      const h = this.herds.get(x.c);
      if (!h || h.hidden) continue;
      h.hidden = true;
      h.mesh.setMatrixAt(h.index, ZERO);
      h.mesh.instanceMatrix.needsUpdate = true;
    }
    if (this.frame % 20) return;
    const near = new Set(this.drawn.map((x) => x.c));
    for (const [c, h] of this.herds) {
      if (near.has(c) || (!h.hidden && Math.abs(c.pos.e - h.e) + Math.abs(c.pos.n - h.n) < 0.5)) continue;
      h.hidden = false;
      h.e = c.pos.e;
      h.n = c.pos.n;
      h.was.decompose(this.pos, Q, S3);
      this.m.compose(this.pos.set(c.pos.e, this.pos.y + (c.pos.h - (c as { home?: V3 }).home!.h), -c.pos.n), Q.setFromEuler(EU.set(0, Math.PI / 2 - c.yaw, 0)), S3);
      h.mesh.setMatrixAt(h.index, this.m);
      h.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    // The scenery outlives the file: its herds go back to their places.
    for (const h of this.herds.values()) {
      h.mesh.setMatrixAt(h.index, h.was);
      h.mesh.instanceMatrix.needsUpdate = true;
    }
    this.batch.dispose();
  }
}
