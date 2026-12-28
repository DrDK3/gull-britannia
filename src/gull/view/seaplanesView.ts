/**
 * The garrison's courier seaplane drawn where the game has her (src/gull/game/seaplanes.ts), between the last two steps
 * as everything that moves is, with her launch and their two buoys (floatModel.ts: a near skin each, made after the
 * title is up, and a plain one far off). Her propeller turns by the game's own count of its turns, blades and the blur
 * behind them; under reduced motion the blades stand under a plain disc. On the water: the vessels' own bow wave at each
 * float (src/render/afloat/bowWave.ts), a wake in the water's shader (`underWay`), spray off the floats by her speed,
 * and what runs off them as she leaves it, in the game's own puffs (src/render/puff.ts). Her lights are the jets' round
 * glows, from dusk. Nothing here is in the fixed scenery and the bake never sees it (`seaplanes` in heightCapture's
 * SKIP); the two buoys are solid through the bake's lists (`seaplaneBuoyList`).
 */
import * as THREE from 'three';
import { Airframe } from './heliKit';
import { FLOAT_LIGHTS, bridle, buoys, floatLaunch, propeller, seaplane } from './floatModel';
import { discGeometry } from './helicoptersView';
import { glowPoints } from './jetsView';
import { G, V, additionsMaterial, hex, levels } from '../../render/additions67/kit67';
import { blunt, bowWave, runWash } from '../../render/afloat/bowWave';
import { later } from '../../render/later';
import { PUFF_DETAIL, Puffs } from '../../render/puff';
import { floatNow, hooking } from '../game/floatCrew';
import type { MoverPose } from '../game/movers';
import { FLOAT_BUOY, FLOAT_LAUNCH, FP, propAngle, type Seaplanes } from '../game/seaplanes';

type ToScene = (e: number, n: number, h: number, out: THREE.Vector3) => THREE.Vector3;
export interface FloatWake { x: number; z: number; hx: number; hz: number; speed: number; length: number; beam: number; kind: number }

export const PLANE_FAR_M = 130;
export const LAUNCH_FAR_M = 90;
/** Below this much engine the propeller's blades are seen. */
export const BLADES_BELOW = 0.1;
const NAME = 'seaplanes';
/** Puffs of spray and smoke: how many, how long one lasts (s), how often a pair leaves the floats at speed (s). */
const SPRAY_N = 72;
const SPRAY_S = 1.5;
const SPRAY_EVERY = 0.045;
/** Water runs off the floats for this long after they leave it (s). */
const DRIP_S = 5;
const WATER = new THREE.Color(0xe9f0ef);
const SMOKE = new THREE.Color(0x6d7378);

interface Drop { p: THREE.Vector3; v: THREE.Vector3; t: number; r: number; life: number; thick: number; smoke: boolean }

export class SeaplanesView {
  readonly group = new THREE.Group();
  /** Her frame and the launch's: what is aboard is placed by their matrices (crewView.ts). */
  private readonly plane = new THREE.Group();
  private readonly launch = new THREE.Group();
  private readonly prop: THREE.Mesh;
  private readonly discs: { blur: THREE.Mesh; plain: THREE.Mesh };
  private readonly line: THREE.Mesh;
  private readonly hook: THREE.Mesh;
  private readonly waves: THREE.Mesh[];
  private readonly launchWave: THREE.Mesh;
  private readonly buoys: THREE.LOD;
  private readonly lights: THREE.Points;
  private readonly puffs = new Puffs(SPRAY_N, NAME);
  private readonly drops: Drop[] = [];
  private next = 0;
  private lastSpray = -1e9;
  private then = -1e9;
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly v = new THREE.Vector3();
  private readonly look = { axis: new THREE.Vector3() };
  private count = 0;

  constructor(private readonly game: Seaplanes) {
    this.group.name = NAME;
    this.plane.rotation.order = this.launch.rotation.order = 'YXZ';
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, into: THREE.Object3D, shadow = false) => {
      const o = new THREE.Mesh(g, m);
      o.castShadow = shadow;
      into.add(o);
      return o;
    };
    this.plane.add(levels(NAME, seaplane, PLANE_FAR_M));
    this.launch.add(levels(NAME, floatLaunch, LAUNCH_FAR_M, 1500));
    this.buoys = levels(NAME, buoys, 90, 1800);
    this.prop = mesh(new THREE.BufferGeometry(), additionsMaterial(), this.plane);
    this.prop.position.set(0, FP.prop.y, FP.prop.z);
    this.line = mesh(new THREE.BufferGeometry(), additionsMaterial(), this.plane);
    this.hook = mesh(new THREE.BufferGeometry(), additionsMaterial(), this.plane);
    later('the seaplane’s propeller and lines', () => {
      this.prop.geometry = propeller().geometry();
      this.line.geometry = bridle().geometry();
      const h = new Airframe();
      h.shine = G.varnish;
      // The boathook: from the hand's hands, out over the float's nose to the buoy's ring.
      h.tube([V(1.62, 1.5, -5.15), V(1.3, 1.36, -5.5), V(0.18, 0.92, -8.9)], 0.02, 6, hex(0x9a7a4c));
      h.shine = G.metal;
      h.tube([V(0.18, 0.92, -8.9), V(0.14, 0.9, -9.05), V(0.05, 0.84, -9.02)], 0.014, 5, hex(0x8a8d8e));
      this.hook.geometry = h.geometry();
      return [];
    });
    // What the eye sees of a turning propeller: a thin dark disc, and the blades' blur in it (the helicopters' own).
    const smoke = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const disc = (blades: number) => {
      const g = discGeometry(FP.prop.r, 0, blades, 1).rotateX(Math.PI / 2);
      // A small disc seen against bright water wants more body than a rotor's; and its tips' yellow draws a ring.
      const c = g.getAttribute('color') as THREE.BufferAttribute;
      const at = g.getAttribute('position');
      const [dark, tip] = [new THREE.Color(0x1c1f1a), new THREE.Color(0xc99a1c)];
      for (let i = 0; i < c.count; i++) {
        const rim = Math.hypot(at.getX(i), at.getY(i)) > FP.prop.r * 0.95;
        const k = rim ? tip : dark;
        c.setXYZW(i, k.r, k.g, k.b, Math.min(0.75, c.getW(i) * (rim ? 3.4 : 2.1)));
      }
      return mesh(g, smoke, this.plane);
    };
    this.discs = { blur: disc(4), plain: disc(0) };
    for (const d of [this.discs.blur, this.discs.plain]) {
      d.position.copy(this.prop.position);
      d.renderOrder = 4;
    }
    const F = FP.float;
    this.waves = [-1, 1].map((s) => {
      const w = bowWave(blunt(F.half, (F.z1 - F.z0) / 2 - 0.35), F.half * 2.6, { heap: 0.5 });
      w.position.set(s * F.x, w.position.y, (F.z0 + F.z1) / 2);
      this.plane.add(w);
      return w;
    });
    this.launchWave = bowWave([[0.03, -3.3], [0.32, -2.7], [0.68, -1.8], [0.94, -0.6], [1.02, 0.6], [0.98, 1.8], [0.86, 2.8], [0.8, 3.45]], FLOAT_LAUNCH.beam);
    this.launch.add(this.launchWave);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(4 * 3), 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array([1, 0.12, 0.1, 0.15, 1, 0.3, 1, 1, 0.95, 1, 0.96, 0.84]), 3));
    this.lights = glowPoints(lg, { sizeM: 0, minPx: 3.5, maxPx: 3.5, colour: 0xffffff, alpha: 1, colours: true });
    this.lights.frustumCulled = false;
    this.lights.visible = false;
    this.group.add(this.plane, this.launch, this.buoys, this.lights, this.puffs.mesh);
    this.group.traverse((o) => (o.name = NAME));
    for (let i = 0; i < SPRAY_N; i++) this.drops.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: -1e9, r: 0, life: 1, thick: 0, smoke: false });
    this.plane.visible = this.launch.visible = false;
  }

  /** Her model and the launch's where they are drawn now, for those aboard; undefined where they are not. */
  drawn(mover: string): THREE.Object3D | undefined {
    const o = mover === 'float:plane' ? this.plane : this.launch;
    return o.visible ? o : undefined;
  }

  /** What the water's shader wants of each of the two that is making way. */
  underWay(): FloatWake[] {
    const out: FloatWake[] = [];
    const add = (o: THREE.Object3D, speed: number, length: number, beam: number) => {
      if (!o.visible || !(speed > 0.3)) return;
      const a = -o.rotation.y;
      out.push({ x: o.position.x, z: o.position.z, hx: Math.sin(a), hz: -Math.cos(a), speed, length, beam, kind: 0 });
    };
    const f = this.game.flight;
    if (f && this.game.hull.active && f.phase !== 'slip') {
      // Taxiing, her floats lie deep and part the water quietly; up on the step they tear it, and both wakes run together.
      const k = Math.min(1, Math.max(0, (f.v - 6) / 6));
      add(this.plane, f.v * (0.5 + 0.5 * k), 9.4, 1.6 + 2.8 * k);
    }
    if (!this.game.launchBacking) add(this.launch, this.game.launchV, FLOAT_LAUNCH.length, FLOAT_LAUNCH.beam);
    return out;
  }

  private lay(x: number, y: number, z: number, vx: number, vy: number, vz: number, t: number, r: number, life: number, thick: number, smoke = false): void {
    // In her frame: placed and turned as she is.
    const d = this.drops[this.next]!;
    this.next = (this.next + 1) % SPRAY_N;
    d.p.set(x, y, z).applyMatrix4(this.plane.matrixWorld);
    d.v.set(vx, vy, vz).transformDirection(this.plane.matrixWorld).multiplyScalar(Math.hypot(vx, vy, vz));
    Object.assign(d, { t, r, life, thick, smoke });
  }

  /** `now` the mission's clock, `still` reduced motion, `dark` 0 day to 1 night, `wl` the water (m ODN). */
  sync(alpha: number, toScene: ToScene, wl: number, dark = 0, now = 0, still = false): void {
    const { game } = this;
    const f = game.flight;
    const dt = now - this.then;
    if (dt < 0) for (const d of this.drops) d.t = -1e9;
    this.then = now;
    const step = still || !(dt > 0 && dt < 1) ? 0 : dt;
    toScene(FLOAT_BUOY.e, FLOAT_BUOY.n, wl, this.buoys.position);
    const set = (o: THREE.Object3D, on: boolean, m: { drawn(a: number, out: MoverPose): MoverPose }) => {
      o.visible = on;
      if (!on) return;
      const p = m.drawn(alpha, this.pose);
      toScene(p.e, p.n, p.h, o.position);
      o.rotation.set(p.pitch, -p.heading, p.roll);
      o.updateMatrixWorld(true);
    };
    set(this.launch, game.launch.active, game.launch);
    if (this.launch.visible) runWash(this.launchWave, game.launchV, step, game.launchBacking);
    set(this.plane, game.plane.active && !!f, game.plane);
    this.lights.visible = false;
    if (f && this.plane.visible) {
      const on = game.hull.active;
      const turning = game.engine > 0.02;
      this.prop.rotation.z = still ? 0.3 : propAngle(game.turned);
      // From a tick-over up the eye has only the blur; the blades are for an engine stopped, stopping or being started.
      this.prop.visible = still || game.engine < BLADES_BELOW;
      this.discs.blur.visible = turning && !still;
      this.discs.plain.visible = turning && still;
      this.discs.blur.rotation.z = this.prop.rotation.z;
      this.line.visible = f.phase === 'moored' && f.t > 4;
      const at = floatNow(game);
      this.hook.visible = !!at && hooking(at) && Math.hypot(game.plane.pose.e - FLOAT_BUOY.e, game.plane.pose.n - FLOAT_BUOY.n) < 14;
      for (const w of this.waves) runWash(w, on && f.phase !== 'slip' ? Math.min(f.v, 9) : 0, step);
      this.spray(f.phase, f.v, f.t, on, now, still);
      if (dark > 0.25) {
        const lp = this.lights.geometry.getAttribute('position') as THREE.BufferAttribute;
        const L = FLOAT_LIGHTS;
        [L.red, L.green, L.white, game.airborne || f.v > 8 ? L.landing : L.white].forEach((q, i) => {
          this.v.copy(q).applyMatrix4(this.plane.matrixWorld);
          lp.setXYZ(i, this.v.x, this.v.y, this.v.z);
        });
        lp.needsUpdate = true;
        this.lights.visible = true;
      }
    }
    this.drawPuffs(now, still && !!f && this.plane.visible && game.hull.active && f.v > 8 ? f.v : 0);
  }

  /** The water the floats throw, the water they shed, and the smoke of an engine starting. */
  private spray(phase: string, v: number, t: number, on: boolean, now: number, still: boolean): void {
    if (still) return;
    const F = FP.float;
    const due = now - this.lastSpray;
    const fast = on && v > 6;
    const shed = phase === 'climb' && t < DRIP_S;
    const start = phase === 'slip' && t > 2 && t < 5;
    if (!(fast || shed || start) || due < SPRAY_EVERY / PUFF_DETAIL.share) return;
    this.lastSpray = now;
    const id = this.count++;
    const a = (id * 0.618) % 1;
    const b = (id * 0.414) % 1;
    if (start) {
      if (id % 3 === 0) this.lay(0.96, 2.36, -3.6, 0.5, 0.4, 2.2, now, 0.22, 1.6, 0.5 * (1 - (t - 2) / 3), true);
      return;
    }
    for (const s of [-1, 1]) {
      if (shed) this.lay(s * F.x, F.keel, F.z1 - 5 * a, 0, -0.5, 2, now, 0.12 + 0.1 * b, 0.8, 0.5 * (1 - t / DRIP_S));
      else {
        // Out from under the chines, low and flat, from further aft the faster she goes; and the touch itself, higher.
        const k = Math.min(1, v / 18);
        const hit = phase === 'runoff' ? Math.max(0, 1 - t / 1.6) : 0;
        const out = a < 0.5 ? 1 : -1;
        this.lay(s * F.x + out * F.half, 0.05, -4.2 + 3.4 * k + 1.2 * b, out * (1.6 + 2 * k), 1.1 + 1.6 * k * b + 2.4 * hit, v * 0.12, now, 0.22 + 0.2 * k + 0.3 * hit, SPRAY_S * (0.6 + 0.4 * b), 0.3 + 0.4 * k + 0.2 * hit);
      }
    }
  }

  private drawPuffs(now: number, standing: number): void {
    const P = this.puffs;
    P.begin();
    for (let i = 0; i < SPRAY_N; i++) {
      const d = this.drops[i]!;
      const age = now - d.t;
      if (age < 0 || age >= d.life) continue;
      const u = age / d.life;
      const slow = (1 - Math.exp(-2 * age)) / 2;
      const y = d.smoke ? d.p.y + 0.5 * age : d.p.y + d.v.y * age - 4.2 * age * age;
      if (!d.smoke && y < -0.3) continue;
      this.look.axis.copy(d.v).multiplyScalar(d.smoke ? 0.05 : 0.09);
      P.put(d.p.x + d.v.x * slow, y, d.p.z + d.v.z * slow, d.r * (1 + (d.smoke ? 3 : 1.6) * u), d.thick * (1 - u) ** 1.2, (i * 0.618) % 1, d.smoke ? SMOKE : WATER, this.look);
    }
    // Under reduced motion the spray stands beside the floats, as long as she is fast.
    if (standing > 0) {
      const F = FP.float;
      const k = Math.min(1, standing / 18);
      this.look.axis.set(0, 0, 0);
      for (let i = 0; i < 16; i++) {
        const [s, out, q] = [i % 2 ? 1 : -1, i % 4 < 2 ? 1 : -1, Math.floor(i / 4) / 4];
        this.v.set(s * F.x + out * (F.half + 0.3 + q), 0.15 + 0.35 * q * k, -3 + 3 * k + 3 * q).applyMatrix4(this.plane.matrixWorld);
        P.put(this.v.x, this.v.y, this.v.z, 0.35 + 0.4 * q, 0.5 * k * (1 - 0.6 * q), (i * 0.618) % 1, WATER, this.look);
      }
    }
    P.end();
  }
}
