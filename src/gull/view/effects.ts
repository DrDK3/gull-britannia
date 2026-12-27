/**
 * Small effects: dust, steam, spray and the drop's trail (soft puffs, lit by the one rule of src/render/puff.ts), feathers and droplets (bits), rings on the
 * water, and wind streaks at the edge of the picture. Each kind is one instanced mesh from a fixed pool, drawn only
 * while something of it is alive (one draw call each, none when idle). Nothing is allocated once built.
 *
 * Positions are scene coordinates. `quiet` (reduced motion) makes everything fewer, slower and stiller, and stops
 * the streaks altogether.
 */
import * as THREE from 'three';
import { shared } from '../../render/dispose';
import { Puffs } from '../../render/puff';
import { PAL } from './palette';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

/** A soft disc or a ring, white, in its alpha: for puffs and rings. */
function discTexture(ring: boolean): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  if (!x) return null;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (ring) {
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.72, 'rgba(255,255,255,0)');
    g.addColorStop(0.84, 'rgba(255,255,255,1)');
    g.addColorStop(0.94, 'rgba(255,255,255,0.25)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
  }
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A material that takes each instance's colour and its own opacity (attribute `fxAlpha`). */
function fadingMaterial(map: THREE.Texture | null, blending: THREE.Blending = THREE.NormalBlending): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending, fog: true });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float fxAlpha;\nvarying float vFxAlpha;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFxAlpha = fxAlpha;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFxAlpha;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFxAlpha;');
  };
  m.customProgramCacheKey = () => `fx-fade-${blending}`;
  return m;
}

export const FX_KIND = { Dust: 0, Steam: 1, Spray: 2, Trail: 3, Smoke: 4, Splat: 5 } as const;

/** A puff's radius for the size it was given (which was the whole width of a soft disc). */
const PUFF_R = 0.62;

/** One pool of short-lived instances, drawn as one instanced mesh. */
class Pool {
  readonly mesh: THREE.InstancedMesh;
  private readonly alpha: THREE.InstancedBufferAttribute;
  /** (trifles) A pool of puffs is laid through the one rule for what hangs in the air. */
  private readonly air: Puffs | undefined;
  private readonly look = { axis: new THREE.Vector3(), own: 0 };
  /** Each one's light of its own (a drop's trail, a splat's burst: seen in the dark). */
  readonly own: Float32Array;
  readonly pos: Float32Array;
  readonly vel: Float32Array;
  readonly age: Float32Array;
  readonly life: Float32Array;
  readonly size: Float32Array;
  readonly grow: Float32Array;
  readonly spin: Float32Array;
  readonly rot: Float32Array;
  readonly drag: Float32Array;
  readonly rise: Float32Array;
  readonly a0: Float32Array;
  private readonly tint: Float32Array;
  private next = 0;
  live = 0;

  constructor(
    readonly n: number,
    geo: THREE.BufferGeometry,
    material: THREE.Material | undefined,
    readonly mode: 'puff' | 'flat' | 'tumble' | 'streak',
    name: string,
  ) {
    const g = geo.clone();
    this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    g.setAttribute('fxAlpha', this.alpha);
    this.air = material ? undefined : new Puffs(n, name);
    this.mesh = this.air?.mesh ?? new THREE.InstancedMesh(g, material, n);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.renderOrder = 6;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.age = new Float32Array(n).fill(1);
    this.life = new Float32Array(n).fill(1);
    this.size = new Float32Array(n);
    this.grow = new Float32Array(n);
    this.spin = new Float32Array(n);
    this.rot = new Float32Array(n * 3);
    this.drag = new Float32Array(n);
    this.rise = new Float32Array(n);
    this.a0 = new Float32Array(n);
    this.own = new Float32Array(n);
    this.tint = new Float32Array(n * 3);
  }

  /** Start one: where, how fast, for how long, how big (and how much bigger by the end), its colour and opacity. */
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, grow: number, colour: number, alpha = 1, drag = 1.5, rise = 0, spin = 0, own = 0): void {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.pos[i * 3] = x;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx;
    this.vel[i * 3 + 1] = vy;
    this.vel[i * 3 + 2] = vz;
    this.age[i] = 0;
    this.life[i] = life;
    this.size[i] = size;
    this.grow[i] = grow;
    this.drag[i] = drag;
    this.rise[i] = rise;
    this.spin[i] = spin;
    this.rot[i * 3] = (i * 1.7) % 6.28;
    this.rot[i * 3 + 1] = (i * 2.3) % 6.28;
    this.rot[i * 3 + 2] = (i * 0.9) % 6.28;
    this.a0[i] = alpha;
    this.own[i] = own;
    _c.setHex(colour, THREE.SRGBColorSpace);
    this.tint.set([_c.r, _c.g, _c.b], i * 3);
    if (this.air) return;
    this.mesh.setColorAt(i, _c);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** Move everything on by dt, and write the instances facing `camera`. */
  update(dt: number, camera: THREE.Camera, gravity: number): void {
    let live = 0;
    let top = 0;
    this.air?.begin();
    for (let i = 0; i < this.n; i++) {
      const age = this.age[i]!;
      const life = this.life[i]!;
      if (age >= life) {
        if (!this.air && this.alpha.getX(i) !== 0) {
          this.alpha.setX(i, 0);
          _m.makeScale(0, 0, 0);
          this.mesh.setMatrixAt(i, _m);
        }
        continue;
      }
      const a = age + dt;
      this.age[i] = a;
      const t = Math.min(1, a / life);
      const k = Math.exp(-this.drag[i]! * dt);
      const o = i * 3;
      this.vel[o]! *= k;
      this.vel[o + 2]! *= k;
      this.vel[o + 1] = this.vel[o + 1]! * k + (this.rise[i]! - gravity) * dt;
      this.pos[o] = this.pos[o]! + this.vel[o]! * dt;
      this.pos[o + 1] = this.pos[o + 1]! + this.vel[o + 1]! * dt;
      this.pos[o + 2] = this.pos[o + 2]! + this.vel[o + 2]! * dt;
      const s = this.size[i]! * (1 + this.grow[i]! * t);
      _p.set(this.pos[o]!, this.pos[o + 1]!, this.pos[o + 2]!);
      if (this.air) {
        // Drawn out a little along its way, so that one runs into the next.
        this.look.axis.set(this.vel[o]!, this.vel[o + 1]!, this.vel[o + 2]!).multiplyScalar(0.14);
        if (this.look.axis.lengthSq() > s * s) this.look.axis.setLength(s);
        this.look.own = this.own[i]!;
        const thick = Math.min(1, t * 8) * (1 - t) ** 0.8 * Math.min(1, this.a0[i]! * 1.35);
        this.air.put(_p.x, _p.y, _p.z, s * PUFF_R, thick, (i * 0.618034) % 1, _c.fromArray(this.tint, o), this.look);
        live++;
        continue;
      }
      if (this.mode === 'flat') {
        _q.copy(FLAT);
        _s.set(s, s, s);
      } else if (this.mode === 'streak') {
        // Long along its velocity, thin across it, its face turned to the camera about that line.
        _y.set(this.vel[o]!, this.vel[o + 1]!, this.vel[o + 2]!);
        if (_y.lengthSq() < 1e-6) _y.set(0, 1, 0);
        _y.normalize();
        _z.copy(camera.position).sub(_p).normalize();
        _x.crossVectors(_y, _z);
        if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0);
        _x.normalize();
        _z.crossVectors(_x, _y);
        _m.makeBasis(_x.multiplyScalar(s * 0.035), _y.multiplyScalar(s), _z).setPosition(_p);
        this.mesh.setMatrixAt(i, _m);
        const fade = Math.min(1, t * 6) * (1 - t);
        this.alpha.setX(i, this.a0[i]! * fade);
        live++;
        top = i + 1;
        continue;
      } else {
        this.rot[o] = this.rot[o]! + this.spin[i]! * dt;
        this.rot[o + 1] = this.rot[o + 1]! + this.spin[i]! * 0.7 * dt;
        _q.setFromEuler(_e.set(this.rot[o]!, this.rot[o + 1]!, this.rot[o + 2]!));
        _s.set(s, s, s);
      }
      _m.compose(_p, _q, _s);
      this.mesh.setMatrixAt(i, _m);
      // Fade in quickly, out slowly.
      const fade = Math.min(1, t * 8) * (1 - t * t);
      this.alpha.setX(i, this.a0[i]! * fade);
      live++;
      top = i + 1;
    }
    this.live = live;
    if (this.air) return this.air.end(camera.position);
    this.mesh.visible = live > 0;
    this.mesh.count = top;
    if (live || top) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.alpha.needsUpdate = true;
    }
  }

  clear(): void {
    this.age.fill(1);
    this.life.fill(1);
    this.alpha.array.fill(0);
    this.air?.clear();
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}

let MATS: { disc: THREE.Texture | null; ring: THREE.MeshBasicMaterial; bit: THREE.MeshBasicMaterial; streak: THREE.MeshBasicMaterial } | undefined;
function materials() {
  if (MATS) return MATS;
  const disc = discTexture(false);
  const ring = shared(fadingMaterial(discTexture(true)));
  const bit = shared(fadingMaterial(null));
  bit.side = THREE.DoubleSide;
  bit.transparent = true;
  const streak = shared(fadingMaterial(disc, THREE.AdditiveBlending));
  MATS = { disc, ring, bit, streak };
  return MATS;
}

/** A feather: a narrow vane. */
const FEATHER_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.quadraticCurveTo(0.2, -0.1, 0.12, 0.35);
  s.quadraticCurveTo(0.05, 0.5, 0, 0.5);
  s.quadraticCurveTo(-0.08, 0.2, -0.1, -0.1);
  s.quadraticCurveTo(-0.08, -0.35, 0, -0.5);
  return shared(new THREE.ShapeGeometry(s, 4));
})();
const QUAD = shared(new THREE.PlaneGeometry(1, 1));

/** Effects for one mission view. */
export class Effects {
  readonly group = new THREE.Group();
  readonly puffs: Pool;
  readonly bits: Pool;
  readonly rings: Pool;
  readonly streaks: Pool;
  /** Reduced motion: fewer, slower, stiller; no streaks. */
  quiet = false;
  private seed = 1;
  private streakAcc = 0;

  constructor() {
    const mat = materials();
    this.group.name = 'effects';
    this.puffs = new Pool(220, QUAD, undefined, 'puff', 'fx-puffs');
    this.bits = new Pool(90, FEATHER_GEO, mat.bit, 'tumble', 'fx-bits');
    this.rings = new Pool(48, QUAD, mat.ring, 'flat', 'fx-rings');
    this.streaks = new Pool(40, QUAD, mat.streak, 'streak', 'fx-streaks');
    this.group.add(this.puffs.mesh, this.bits.mesh, this.rings.mesh, this.streaks.mesh);
  }

  /** A deterministic scatter (−1…1): effects need not be random, only varied. */
  private r(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed / 2147483647) * 2 - 1;
  }

  private get many(): number {
    return this.quiet ? 0.4 : 1;
  }

  /** A puff of dust (or grit off a roof) round the feet: a hard landing, a hop. */
  dust(at: THREE.Vector3, strength = 1, colour: number = PAL.dust): void {
    const n = Math.round((5 + 5 * strength) * this.many);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.r() * 0.3;
      const sp = (0.6 + 0.6 * strength) * (0.7 + 0.3 * this.r()) * (this.quiet ? 0.5 : 1);
      this.puffs.emit(at.x + Math.cos(a) * 0.08, at.y + 0.04, at.z + Math.sin(a) * 0.08, Math.cos(a) * sp, 0.25 + 0.2 * this.r(), Math.sin(a) * sp, 0.7 + 0.2 * this.r(), 0.12, 2.2, colour, 0.55, 2.5, 0.25);
    }
  }

  /** Feathers knocked loose: a bump, a tumble, a net. */
  feathers(at: THREE.Vector3, strength = 1, grey = false): void {
    const n = Math.round((3 + 4 * strength) * this.many);
    for (let i = 0; i < n; i++) {
      const vx = this.r() * 1.2;
      const vz = this.r() * 1.2;
      this.bits.emit(at.x, at.y + 0.05, at.z, vx, 0.6 + this.r() * 0.4, vz, 2.2 + this.r() * 0.6, 0.07, 0, i % 3 === 0 && grey ? PAL.featherGrey : PAL.feather, 1, 2.2, 1.65, (this.quiet ? 1.5 : 5) * (this.r() > 0 ? 1 : -1));
    }
  }

  /** A splash: spray up and out, droplets, and a ring. `size` about the gull's (1) or a drop's (0.3). */
  splash(at: THREE.Vector3, waterY: number, size = 1): void {
    const n = Math.round(10 * size * this.many) + 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const sp = (0.6 + 0.8 * Math.abs(this.r())) * size;
      this.puffs.emit(at.x, waterY + 0.03, at.z, Math.cos(a) * sp, (1.8 + this.r() * 0.7) * size, Math.sin(a) * sp, 0.6, 0.12 * (0.6 + size), 1.8, PAL.foam, 0.85, 1.2, 0);
    }
    for (let i = 0; i < Math.round(6 * size * this.many); i++) this.bits.emit(at.x, waterY + 0.05, at.z, this.r() * 1.4 * size, (2 + this.r()) * size, this.r() * 1.4 * size, 0.5, 0.02, 0, PAL.foam, 0.9, 0.3, 0, 6);
    this.ring(at, waterY, 0.25 * size + 0.1, 3.5 * size + 1);
    this.ring(at, waterY, 0.15 * size, 2.0 * size + 0.5, 1.4);
  }

  /** A ring spreading on still water (a landing, a paddle, a drop). */
  ring(at: THREE.Vector3, waterY: number, size = 0.3, grow = 3, life = 1.1, alpha = 0.55): void {
    this.rings.emit(at.x, waterY + 0.02, at.z, 0, 0, 0, life * (this.quiet ? 1.3 : 1), size, grow, PAL.foam, alpha, 0, 0);
  }

  /** A puff of steam (a mug, a boiler) or smoke (a chimney). */
  steam(at: THREE.Vector3, size = 0.05, smoke = false, wind?: { x: number; z: number }): void {
    const wx = (wind?.x ?? 0) * 0.15;
    const wz = (wind?.z ?? 0) * 0.15;
    this.puffs.emit(at.x + this.r() * size * 0.3, at.y, at.z + this.r() * size * 0.3, wx + this.r() * 0.03, smoke ? 0.5 : 0.18, wz + this.r() * 0.03, smoke ? 2.6 : 1.6, size, smoke ? 3.5 : 2.6, smoke ? 0x8d8f8e : PAL.steam, smoke ? 0.45 : 0.55, 0.6, smoke ? 0.2 : 0.08);
  }

  /** A drop's trail: a short white streak of puffs behind it. */
  trail(at: THREE.Vector3): void {
    if (this.quiet) return;
    this.puffs.emit(at.x, at.y, at.z, 0, 0, 0, 0.18, 0.05, -0.5, PAL.splat, 0.7, 0, 0, 0, 0.7);
  }

  /** The white burst of a splat on a surface (its normal `n`). */
  burst(at: THREE.Vector3, n: THREE.Vector3, size: number): void {
    const k = Math.max(0.6, size / 0.12);
    const c = Math.round(7 * this.many) + 2;
    for (let i = 0; i < c; i++) {
      const a = (i / c) * Math.PI * 2 + this.r() * 0.4;
      // Out across the surface, a little off it.
      _p.set(Math.cos(a), 0, Math.sin(a));
      _q.setFromUnitVectors(UP, n);
      _p.applyQuaternion(_q);
      const sp = (0.9 + 0.5 * this.r()) * k;
      this.bits.emit(at.x + n.x * 0.03, at.y + n.y * 0.03, at.z + n.z * 0.03, _p.x * sp + n.x * 0.8, _p.y * sp + n.y * 0.8, _p.z * sp + n.z * 0.8, 0.35, 0.018 * k, 0, PAL.splat, 1, 1.5, 0, 9);
    }
    this.puffs.emit(at.x + n.x * 0.05, at.y + n.y * 0.05, at.z + n.z * 0.05, 0, 0.1, 0, 0.3, 0.12 * k, 1.8, PAL.splat, 0.6, 3, 0, 0, 0.35);
  }

  /**
   * Wind streaks at the edge of the picture: `amount` 0 (none) to 1 (a dive in a gale). Thin white lines rush past
   * the camera along `dir` (the air's motion relative to it, scene units, need not be unit).
   */
  wind(camera: THREE.Camera, amount: number, dir: THREE.Vector3, dt: number): void {
    if (this.quiet || amount <= 0.02) return;
    this.streakAcc += dt * amount * 26;
    const cam = camera as THREE.PerspectiveCamera;
    const speed = Math.max(8, dir.length());
    while (this.streakAcc > 1) {
      this.streakAcc -= 1;
      // Somewhere round the edge of the view, 2–5 m ahead.
      const side = this.r();
      const ang = side * Math.PI;
      const d = 2.5 + 2.5 * Math.abs(this.r());
      const half = Math.tan(((cam.fov ?? 60) * Math.PI) / 360) * d;
      const ex = Math.cos(ang) * half * cam.aspect * (0.75 + 0.25 * Math.abs(this.r()));
      const ey = Math.sin(ang) * half * (0.75 + 0.25 * Math.abs(this.r()));
      _p.set(ex, ey, -d).applyMatrix4(camera.matrixWorld);
      const v = dir.lengthSq() > 1e-4 ? _s.copy(dir).normalize().multiplyScalar(-speed * 0.8) : _s.set(0, 0, 0);
      this.streaks.emit(_p.x, _p.y, _p.z, v.x, v.y, v.z, 0.22, 0.9 * Math.min(1.4, 0.5 + amount), 0, 0xffffff, 0.45 * Math.min(1, amount + 0.25), 0, 0);
    }
  }

  update(dt: number, camera: THREE.Camera): void {
    const slow = this.quiet ? 0.5 : 1;
    this.puffs.update(dt * slow, camera, 0);
    this.bits.update(dt * slow, camera, 2.6);
    this.rings.update(dt * slow, camera, 0);
    this.streaks.update(dt, camera, 0);
  }

  /** Everything gone at once (a new start). */
  clear(): void {
    for (const p of [this.puffs, this.bits, this.rings, this.streaks]) p.clear();
  }

  dispose(): void {
    for (const p of [this.puffs, this.bits, this.rings, this.streaks]) p.dispose();
    this.group.removeFromParent();
  }
}

/**
 * Lamplight for dusk and night, without a light: a soft halo round each lantern and a warm pool on the ground under
 * it, both added to the picture (no shading cost for anything else, and no shadow). Up to `capacity` lamps, two draw
 * calls while lit, none by day. `level` 0 (day) to 1 (full dark). Reusable: place a lamp with `set`.
 */
export class LampGlows {
  readonly group = new THREE.Group();
  private readonly halo: THREE.InstancedMesh;
  private readonly pool: THREE.InstancedMesh;
  private readonly at: Float32Array;
  private used = 0;
  level = 0;

  constructor(readonly capacity = 8, readonly colour = 0xffc477) {
    const mat = materials();
    // Their own materials (the level fades them), sharing the soft disc.
    const halo = new THREE.MeshBasicMaterial({ map: mat.disc, color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    const pool = new THREE.MeshBasicMaterial({ map: mat.disc, color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.halo = new THREE.InstancedMesh(QUAD, halo, capacity);
    this.pool = new THREE.InstancedMesh(QUAD, pool, capacity);
    for (const m of [this.halo, this.pool]) {
      m.count = 0;
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 7;
      this.group.add(m);
    }
    this.halo.name = 'lamp-halos';
    this.pool.name = 'lamp-pools';
    this.at = new Float32Array(capacity * 5);
    this.group.name = 'lamplight';
  }

  /** Lamp `i`: its lantern (scene coordinates), the ground under it (scene y), and how far its light reaches (m). */
  set(i: number, x: number, y: number, z: number, groundY: number, reach = 4): void {
    if (i >= this.capacity) return;
    this.at.set([x, y, z, groundY, reach], i * 5);
    this.used = Math.max(this.used, i + 1);
  }

  update(camera: THREE.Camera): void {
    const on = this.level > 0.02 && this.used > 0;
    this.halo.visible = this.pool.visible = on;
    if (!on) return;
    (this.halo.material as THREE.MeshBasicMaterial).opacity = 0.75 * this.level;
    (this.pool.material as THREE.MeshBasicMaterial).opacity = 0.38 * this.level;
    for (let i = 0; i < this.used; i++) {
      const o = i * 5;
      _p.set(this.at[o]!, this.at[o + 1]!, this.at[o + 2]!);
      // The halo is larger seen from afar, so that a lamp still reads as lit across the harbour.
      const d = camera.position.distanceTo(_p);
      const s = 0.9 + Math.min(2.5, d * 0.025);
      _s.set(s, s, s);
      _m.compose(_p, camera.quaternion, _s);
      this.halo.setMatrixAt(i, _m);
      const r = this.at[o + 4]! * 2;
      _p.y = this.at[o + 3]! + 0.03;
      _s.set(r, r, r);
      _m.compose(_p, FLAT, _s);
      this.pool.setMatrixAt(i, _m);
    }
    this.halo.count = this.pool.count = this.used;
    this.halo.instanceMatrix.needsUpdate = true;
    this.pool.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.halo.dispose();
    this.pool.dispose();
    (this.halo.material as THREE.Material).dispose();
    (this.pool.material as THREE.Material).dispose();
    this.group.removeFromParent();
  }
}
