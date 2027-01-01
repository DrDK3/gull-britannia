/**
 * The player's gull: the herring gull of gullRig.ts as one skinned mesh (one draw call), posed each frame from the
 * flight model. The body trails the view a little in a turn and the head leads it, so the neck turns the head to
 * where the gull is looking; standing still, the head turns first and the feet follow only if it is turned far.
 *
 * Local frame: forward is −z, up +y, right +x (three.js camera convention); `pose()` turns it to a compass
 * heading and pitch.
 */
import { plumage, type GullWear } from './fauna/flockPlumage';
import * as THREE from 'three';
import { BILL_GRIP, GULL_RIG, VIEW_BILL_LENGTH, buildGullGeometry, buildViewBill, newGullState, poseGull, type GullAnim, type GullBone, type GullState } from './gullRig';
import { PECK_S } from '../game/gull';
import { PAL } from './palette';
import { GULL_LIGHT, gullMaterial } from './plumage';
import { RigBatch, RigPose, rigMaterial, type RigGeometry } from './rig';
import { castWholeOnlyInto } from '../../render/shadowCull';

export type { GullAnim, GullIdle } from './gullRig';

export const GULL_COLOURS = {
  white: PAL.gullWhite,
  mantle: PAL.mantleHers,
  tip: PAL.primary,
  bill: PAL.bill,
  spot: PAL.gonys,
  legs: PAL.leg,
  eye: PAL.pupil,
};

let HERO: RigGeometry<GullBone> | undefined;
let FLOCK: RigGeometry<GullBone> | undefined;
/** The gull's geometry, built once: 'hero' for the player's, 'flock' for the others. */
export function gullGeometry(detail: 'hero' | 'flock'): RigGeometry<GullBone> {
  if (detail === 'hero') return (HERO ??= buildGullGeometry('hero'));
  return (FLOCK ??= buildGullGeometry('flock'));
}

/**
 * The player's bill as last drawn, for whatever hangs in it: which way it points (compass heading and pitch, rad),
 * set by `billPosition`; and whether it is holding something, set by the mission view, so that the gull keeps its
 * head still (no preening with a dispatch in its bill).
 */
export const PLAYER_BILL = { yaw: 0, pitch: 0, holding: false };

/**
 * How the player's gull is kept apart from what is behind it (fresh-eyes review, rank 1: pale on pale walls): by its own light
 * and shade (plumage.ts GULL_EDGE), and by a soft, dark contact shadow on the roof, the ground or the water under it, darkest when it
 * stands there and fading out by CONTACT_FADE metres up. (portrait, D456) There is no line round it: the owner, 16 Dec 2026,
 * "the thick black outline is distracting"; the lead's hairline of slate was the last of it.
 */
export const CONTACT_FADE = 14;
const CONTACT_ALPHA = 0.5;

/** A soft round shadow: dark in the middle, nothing at the rim. Built once, without a canvas. */
let CONTACT_TEX: THREE.DataTexture | undefined;
function contactTexture(): THREE.DataTexture {
  if (CONTACT_TEX) return CONTACT_TEX;
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2;
      const a = r >= 1 ? 0 : Math.pow(1 - r * r, 1.6);
      data.set([0, 0, 0, Math.round(a * 255)], (y * n + x) * 4);
    }
  }
  CONTACT_TEX = new THREE.DataTexture(data, n, n);
  CONTACT_TEX.needsUpdate = true;
  return CONTACT_TEX;
}

/** The first-person bill points this far above the view's axis (rad), as a gull's does when it looks ahead. */
export const VIEW_BILL_TILT = 0.1;
/** Where its hook sits: this fraction of the way from the picture's centre to its bottom edge. */
export const VIEW_BILL_TIP = 0.8;

/**
 * Where the first-person bill's base goes (camera frame) for a vertical field of view `fovDeg`: its base 0.1 rad
 * below the bottom edge, its hook VIEW_BILL_TIP of the way down from the centre.
 */
export function fitViewBill(out: THREE.Vector3, fovDeg: number): THREE.Vector3 {
  const half = (fovDeg * Math.PI) / 360;
  const t0 = Math.tan(half + 0.1);
  const t1 = Math.tan(VIEW_BILL_TIP * half);
  const L = VIEW_BILL_LENGTH;
  const d0 = (L * (t1 * Math.cos(VIEW_BILL_TILT) + Math.sin(VIEW_BILL_TILT))) / (t0 - t1);
  return out.set(0, -d0 * t0, -d0);
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Is the watched gull calling? Any of: `calling: true`, a running `callTimer` or `call`, a `callState` that is not idle. */
function isCalling(w: Record<string, unknown>): boolean {
  if (w.calling === true) return true;
  if ((num(w.callTimer) ?? 0) > 0 || (num(w.call) ?? 0) > 0) return true;
  return typeof w.callState === 'string' && w.callState !== '' && !/^(none|idle|quiet|off)$/i.test(w.callState);
}

export class GullModel {
  readonly root = new THREE.Group();
  private readonly batch: RigBatch;
  private readonly rig = new RigPose(GULL_RIG);
  private readonly state = newGullState(0.37);
  private readonly anim: GullAnim = { time: 0, airborne: false, flapPhase: 0, flapping: false, braking: false, diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: false, yawRate: 0, speed: 0 };
  /** The heading the body is drawn at; it trails the view's. */
  private bodyYaw: number | undefined;
  private turning = false;
  private lastYaw = 0;
  private quiet = 0;
  private beak?: THREE.Mesh;
  private watched: Record<string, unknown> | undefined;
  private callFor = 0;
  /** How loud the watched gull is just now (its `noise`, 0 if it has none): for effects; the model draws nothing from it. */
  noise = 0;
  /** The soft shadow under the gull, and the surface it lies on (scene y; NaN when there is none to lie on). */
  private readonly contact: THREE.Mesh;
  private groundY = NaN;
  /** (portrait) The sun on the bird, and what is under it, eased (GULL_LIGHT). */
  private sunWant = 1;
  private waterWant = 0;
  private lidClock = 0;
  private lit = false;
  /** Reduced motion: the lid does not blink. */
  still = false;

  constructor() {
    this.root.name = 'player-gull';
    this.batch = new RigBatch([{ geo: gullGeometry('hero'), copies: 1 }], gullMaterial({ ...PAL, mantle: PAL.mantleHers }), 'player-gull-mesh');
    this.root.add(this.batch.mesh);
    const mat = new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true });
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat);
    this.contact.name = 'player-gull-contact';
    this.contact.renderOrder = 2;
    this.contact.visible = false;
    this.root.add(this.contact);
    // Drawn once at rest, so that it is never a collapsed mesh if shown before the first pose.
    this.rig.reset();
    this.rig.solve();
    this.rig.write(this.batch.matrices, 0);
    this.batch.commit();
  }

  /**
   * Give the model the game's gull to read what `pose` is not told: where it is looking (`pitch`), `scouting`,
   * `eatingTimer`, and, when the flight model has them, `roll` (rad, positive = right wing down), `noise`, an
   * `airState` name and a call state (`calling`, `callTimer`, `call` or `callState`). Every field is optional and
   * checked, so this works with a gull that has none of them.
   */
  watch(gull: object | undefined): void {
    this.watched = gull as Record<string, unknown> | undefined;
  }

  /** Give the long call now (head thrown back, bill wide) for `seconds`: when the gull is heard to call. */
  call(seconds = 1.7): void {
    this.callFor = Math.max(this.callFor, seconds);
  }

  /** Where the bill grips what it carries, in the scene now (call after `pose`). */
  billPosition(out = new THREE.Vector3()): THREE.Vector3 {
    this.root.updateWorldMatrix(true, false);
    // The head's forward axis (−z), in the gull's own frame: the bill's heading and pitch.
    const e = this.rig.world[GULL_RIG.index.head]!.elements;
    PLAYER_BILL.yaw = (this.bodyYaw ?? 0) + Math.atan2(-e[8]!, e[10]!);
    PLAYER_BILL.pitch = Math.atan2(-e[9]!, Math.hypot(e[8]!, e[10]!));
    return this.rig.point('head', BILL_GRIP[0], BILL_GRIP[1], BILL_GRIP[2], out).applyMatrix4(this.root.matrixWorld);
  }

  /**
   * The first-person view's own bill, at the bottom of the picture (add to the camera). Gull Britannia (agent
   * closeup): life size and placed for the camera's field of view as it is drawn, so that at any FOV its base is just
   * below the frame and its hook VIEW_BILL_TIP of the way from the centre to the bottom edge: the lowest eighth of the
   * picture, clear of what the player looks at and of the prompts. Lit by the scene (rigMaterial). Hidden by the
   * setting `showBill`.
   */
  viewBeak(): THREE.Object3D {
    if (this.beak) return this.beak;
    const m = new THREE.Mesh(buildViewBill(), rigMaterial());
    m.name = 'view-bill';
    m.rotation.x = VIEW_BILL_TILT;
    let fov = NaN;
    m.onBeforeRender = (_r, _s, camera) => {
      const f = (camera as THREE.PerspectiveCamera).fov;
      if (f === undefined || f === fov || !m.parent) return;
      fov = f;
      fitViewBill(m.position, f);
      m.updateMatrix();
      m.matrixWorld.multiplyMatrices(m.parent.matrixWorld, m.matrix);
    };
    fitViewBill(m.position, 70);
    this.beak = m;
    return m;
  }

  /** The surface under the gull this frame (scene y), for its contact shadow; NaN for none (call before `pose`). */
  setGround(y: number): void {
    this.groundY = y;
  }

  /** (portrait) Is the sun on it, and is the river under it (or a street, a roof)? The model eases from one to the other. */
  setLight(sunlit: boolean, overWater: boolean): void {
    this.sunWant = sunlit ? 1 : 0;
    this.waterWant = overWater ? 1 : 0;
  }

  /** The light on it, its lid and its eye, for the shader (plumage.ts). */
  private face(an: GullAnim, dt: number): void {
    const k = this.lit ? 1 - Math.exp(-5 * dt) : 1;
    this.lit = true;
    const L = GULL_LIGHT;
    L.sunlit.value += (this.sunWant - L.sunlit.value) * k;
    L.overWater.value += (this.waterWant - L.overWater.value) * k * 0.6;
    // A gull blinks about every five seconds, for a fifth of one; its lid is shut through a tumble and half down over a swallow or a preen.
    this.lidClock += dt;
    const n = Math.floor(this.lidClock / 4.7);
    const at = (this.lidClock / 4.7 - n) * 4.7 - (0.6 + 3.2 * ((n * 0.618) % 1));
    const wink = this.still || at < 0 || at > 0.2 ? 0 : Math.sin((at / 0.2) * Math.PI);
    L.blink.value = Math.max(wink, this.state.tumble > 0.5 ? 0.9 : 0, this.state.preen * 0.45, this.state.eat * 0.35);
    // The eye gets there before the head does, and is turned a little ahead: a gull going somewhere looks where it is going.
    const c = (x: number) => Math.max(-1, Math.min(1, x));
    const up = an.lookPitch ?? 0;
    const going = an.airborne || an.attentive ? 0.4 : 0.1;
    L.gaze.value.set(c(going + 0.3 * Math.abs((an.lookYaw ?? 0) - this.state.headYaw)), c((up - this.state.headPitch) * 2.5 + up * 0.7));
  }

  /** Place the gull: centre (scene coordinates), compass heading and pitch (rad). */
  pose(pos: THREE.Vector3, yaw: number, pitch: number, a: GullAnim, dt: number): void {
    const w = this.watched;
    const an = Object.assign(this.anim, a);
    an.roll = a.roll ?? (w ? num(w.roll) : undefined);
    this.callFor = Math.max(0, this.callFor - dt);
    an.calling = a.calling ?? (this.callFor > 0 || (w ? isCalling(w) : false));
    an.eating = a.eating ?? (w ? (num(w.eatingTimer) ?? 0) > 0 : undefined);
    // handoff: (landfall) the peck at nothing (gull.ts peckTimer).
    const pecking = w ? (num(w.peckTimer) ?? 0) : 0;
    an.peck = a.peck ?? (pecking > 0 ? 1 - pecking / PECK_S : undefined);
    if (w) {
      this.noise = num(w.noise) ?? 0;
      // A named air state, if the flight model has one, fills in what the flags do not say.
      const air = typeof w.airState === 'string' ? w.airState : '';
      if (air && a.airborne) {
        if (!a.braking && /brake|flare|hover|land/i.test(air)) an.braking = true;
        if (!a.diving && /dive|stoop/i.test(air)) an.diving = true;
      }
    }
    an.idle = a.idle;
    an.idleT = a.idleT;
    an.attentive = a.attentive;

    // The body follows the view: closely on the wing and when walking; standing, only once the head is turned far.
    const grounded = !a.airborne && !a.floating;
    if (this.bodyYaw === undefined || dt <= 0 || dt > 0.5) this.bodyYaw = yaw;
    const off = wrap(yaw - this.bodyYaw);
    const moved = Math.abs(wrap(yaw - this.lastYaw)) > 0.0015;
    this.lastYaw = yaw;
    this.quiet = moved || a.airborne || a.walk > 0.08 ? 0 : this.quiet + dt;
    let rate = 7;
    if (a.tumbling) rate = 30;
    else if (grounded && a.walk > 0.08) rate = 12;
    else if (!a.airborne) {
      if (Math.abs(off) > 0.95) this.turning = true;
      else if (Math.abs(off) < 0.12) this.turning = false;
      rate = this.turning ? 6 : 0;
    }
    this.bodyYaw += off * (1 - Math.exp(-rate * dt));
    const lead = wrap(yaw - this.bodyYaw);
    // Left alone on a perch for a moment, it looks about for itself; otherwise the head is the player's.
    const own = a.lookYaw === undefined && !a.airborne && this.quiet > 1.6 && !(w && w.scouting === true) && !PLAYER_BILL.holding;
    an.lookYaw = a.lookYaw ?? (own ? undefined : lead);
    an.lookPitch = a.lookPitch ?? (own ? undefined : w ? num(w.pitch) : undefined);
    an.attentive ??= PLAYER_BILL.holding || (!own && !a.airborne && this.quiet < 4);

    this.root.position.copy(pos);
    this.root.rotation.set(0, -this.bodyYaw, 0);
    // The contact shadow, on the surface below (the root turns only about the vertical, so straight down is −y).
    const up = pos.y - this.groundY;
    const near = Number.isFinite(up) && up > -0.5 && up < CONTACT_FADE;
    this.contact.visible = near;
    if (near) {
      const f = Math.max(0, up) / CONTACT_FADE;
      this.contact.position.set(0, -up + 0.03, 0);
      this.contact.scale.setScalar(0.85 + 1.6 * f);
      (this.contact.material as THREE.MeshBasicMaterial).opacity = CONTACT_ALPHA * (1 - f) * (1 - f);
    }
    an.slopeAhead = a.slopeAhead;
    an.slopeAside = a.slopeAside;
    poseGull(this.rig, this.state, an, pitch, dt);
    this.face(an, dt);
    this.rig.solve();
    this.rig.write(this.batch.matrices, 0);
    this.batch.commit();
  }

  dispose(): void {
    this.batch.dispose();
    this.beak?.geometry.dispose();
    this.contact.geometry.dispose();
    (this.contact.material as THREE.Material).dispose();
  }
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Other gulls, cheaply: up to `capacity` of them as one mesh and one draw call (the Bomber Wing, the town's gulls in
 * Mission.ambient). The same bird as the player's, with coarser feathers and no rim. Each has its own easing, so
 * they open their wings, bank and call for themselves.
 */
export class GullFlock {
  readonly mesh: THREE.SkinnedMesh;
  private readonly batch: RigBatch;
  private readonly rig = new RigPose(GULL_RIG);
  private readonly states: GullState[] = [];
  private readonly shown: boolean[] = [];
  private count = 0;
  /** (fauna) Only the gulls shown are in the index: a hidden copy costs nothing in any pass. */
  private readonly full: ArrayLike<number>;
  private stale = false;
  private readonly worn: (string | undefined)[] = [];
  private readonly root = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3();

  constructor(readonly capacity: number) {
    this.batch = new RigBatch([{ geo: gullGeometry('flock'), copies: Math.max(1, capacity) }], rigMaterial(), 'gull-flock');
    this.mesh = this.batch.mesh;
    // The flock's shadows are under a texel of the far shadow map (src/render/shadowCull.ts).
    castWholeOnlyInto(this.mesh, 0b011);
    this.mesh.visible = false;
    this.full = this.mesh.geometry.index!.array.slice();
    this.mesh.geometry.index!.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < capacity; i++) {
      this.states.push(newGullState(0.11 + i * 0.618));
      this.shown.push(false);
    }
  }

  /**
   * Repaint gull `i` for good: each of its vertices' colours through `f`, in place (File 7's gull of the Baltic Fleet
   * has a dark back). The flock is one geometry of `capacity` copies, each with its own colours.
   */
  tint(i: number, f: (c: THREE.Color) => void): void {
    const col = this.mesh.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (!col || i < 0 || i >= this.capacity) return;
    const n = col.count / Math.max(1, this.capacity);
    const c = new THREE.Color();
    for (let v = Math.round(i * n); v < Math.round((i + 1) * n); v++) {
      c.fromBufferAttribute(col, v);
      f(c);
      col.setXYZ(v, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }

  /** (fauna) Dress gull `i` in a species' and an age's plumage (flockPlumage.ts); nothing to do if it wears it. */
  wear(i: number, w: GullWear): void {
    const key = `${w.species}:${w.age}`;
    if (this.worn[i] === key || i < 0 || i >= this.capacity) return;
    this.worn[i] = key;
    const geo = gullGeometry('flock');
    const c = plumage(geo, w);
    const col = this.mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
    (col.array as Float32Array).set(c, i * c.length);
    col.addUpdateRange(i * c.length, c.length);
    col.needsUpdate = true;
  }

  /** Draw gull `i` this frame: its centre (in the frame of the mesh's parent), compass heading, flight-path pitch. */
  place(i: number, pos: THREE.Vector3, yaw: number, pitch: number, a: GullAnim, dt: number, scale = 1): void {
    const st = this.states[i];
    const slot = this.batch.slots[i];
    if (!st || !slot) return;
    poseGull(this.rig, st, a, pitch, dt);
    this.root.compose(pos, this.q.setFromAxisAngle(UP, -yaw), this.s.set(scale, scale, scale));
    this.rig.solve(this.root);
    this.rig.write(this.batch.matrices, slot.bone);
    if (!this.shown[i]) {
      this.count++;
      this.stale = true;
    }
    this.shown[i] = true;
  }

  /** Gull `i` is not drawn (until placed again). */
  hide(i: number): void {
    const slot = this.batch.slots[i];
    if (!slot || !this.shown[i]) return;
    this.batch.hide(slot);
    this.shown[i] = false;
    this.stale = true;
    this.count--;
  }

  /** A different gull takes slot `i`: forget the old one's easing. */
  reset(i: number, seed = 0.11 + i * 0.618): void {
    if (this.states[i]) this.states[i] = newGullState(seed);
  }

  /** After placing and hiding: send the poses to the GPU. With no gull shown, the mesh is not drawn at all. */
  commit(): void {
    this.mesh.visible = this.count > 0;
    if (this.stale) {
      this.stale = false;
      const ix = this.mesh.geometry.index!;
      const each = this.full.length / Math.max(1, this.capacity);
      const out = ix.array as Uint32Array;
      let k = 0;
      for (let i = 0; i < this.capacity; i++) if (this.shown[i]) for (let j = i * each; j < (i + 1) * each; j++) out[k++] = this.full[j]!;
      ix.needsUpdate = true;
      this.mesh.geometry.setDrawRange(0, k);
    }
    this.batch.commit();
  }

  dispose(): void {
    this.batch.dispose();
  }
}
