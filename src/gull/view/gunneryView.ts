/**
 * The tank's gun as it is seen (owner, 14 December 2026: "Please have tanks attempt to fire at gulls if they are
 * seen."): what a practice round does in the air. The turret and the gun themselves are drawn by the street with the
 * tank (src/render/population.ts); this draws each round the mission keeps (GarrisonPlay.shots): a flash at the
 * muzzle, smoke that rolls out along the gun's line and goes with the wind, a pale streak down the round's way while
 * it flies, and where it lands a burst of chalk, or a column of spray on the water. One instanced mesh of puffs, one
 * flash, one streak; nothing is drawn while no round is about, and nothing here is in the fixed scenery or the bake.
 * Under reduced motion there is no flash and no streak, and the smoke and chalk stand where they came and thin.
 */
import * as THREE from 'three';
import type { Shot } from '../game/garrisonPlay';

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** Puffs drawn at once, at most. */
const PUFFS = 48;
/** The muzzle's smoke: how many puffs, and how long it lasts (s). */
const SMOKE_N = 6;
const SMOKE_S = 3.2;
/** Where it lands: how many puffs, and how long the chalk or the spray lasts (s). */
const BURST_N = 8;
const CHALK_S = 3.4;
const SPRAY_S = 1.8;
/** The flash lasts this long (s); the streak is this long (m). */
const FLASH_S = 0.09;
const STREAK_M = 14;
const SMOKE = new THREE.Color(0x8d8a82);
const CHALK = new THREE.Color(0xf4f1e6);
const SPRAY = new THREE.Color(0xdfe9ee);

/** A number from 0 to 1 for a puff, the same every frame (k: which puff; j: which of its numbers). */
function part(k: number, j: number): number {
  const x = Math.sin(k * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export class GunneryView {
  readonly group = new THREE.Group();
  private readonly puffs: THREE.InstancedMesh;
  private readonly flash: THREE.Mesh;
  private readonly streak: THREE.Mesh;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly c = new THREE.Color();

  constructor() {
    this.group.name = 'gunnery';
    // Matt and soft-edged enough at the sizes they are seen: lit by the scene, so smoke is grey in shade.
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
    this.puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, PUFFS);
    this.puffs.name = 'gunnery-puffs';
    this.puffs.count = 0;
    this.puffs.frustumCulled = false;
    this.puffs.castShadow = false;
    this.puffs.setColorAt(0, this.c.set(0xffffff));
    this.flash = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.flash.name = 'gunnery-flash';
    this.flash.visible = false;
    this.streak = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1), new THREE.MeshBasicMaterial({ color: 0xf3efe2, transparent: true, opacity: 0.7, depthWrite: false }));
    this.streak.name = 'gunnery-streak';
    this.streak.visible = false;
    this.group.add(this.puffs, this.flash, this.streak);
    this.group.visible = false;
  }

  private put(i: number, at: THREE.Vector3, r: number, colour: THREE.Color): number {
    if (i >= PUFFS || r <= 0.01) return i;
    this.m.compose(at, this.q.identity(), this.s.set(r, r * 0.85, r));
    this.puffs.setMatrixAt(i, this.m);
    this.puffs.setColorAt(i, colour);
    return i + 1;
  }

  /**
   * Draw the rounds the mission keeps, at the mission's clock `now`. `still`: reduced motion. `wind`: the file's wind
   * (it blows from `fromDeg`), which the smoke and the chalk go with.
   */
  sync(shots: readonly Shot[], now: number, toScene: ToScene, still = false, wind?: { speed: number; fromDeg: number }): void {
    this.flash.visible = false;
    this.streak.visible = false;
    if (!shots.length) {
      this.group.visible = false;
      this.puffs.count = 0;
      return;
    }
    this.group.visible = true;
    // The wind's drift in the scene (x east, z south), a part of its speed: smoke is slower than the air.
    const blow = wind ? (wind.fromDeg * Math.PI) / 180 + Math.PI : 0;
    const drift = still || !wind ? 0 : Math.min(3, wind.speed * 0.35);
    const we = Math.sin(blow) * drift;
    const wn = Math.cos(blow) * drift;
    let i = 0;
    shots.forEach((sh, k) => {
      const age = now - sh.t;
      if (age < 0) return;
      toScene(sh.from.e, sh.from.n, sh.from.h, this.a);
      toScene(sh.to.e, sh.to.n, sh.to.h, this.b);
      // The gun's line in the scene.
      const dir = this.s.copy(this.b).sub(this.a);
      const len = dir.length() || 1;
      dir.multiplyScalar(1 / len);
      const dx = dir.x;
      const dy = dir.y;
      const dz = dir.z;
      if (!still && age < FLASH_S) {
        this.flash.visible = true;
        this.flash.position.set(this.a.x + dx * 0.5, this.a.y + dy * 0.5, this.a.z + dz * 0.5);
        this.flash.scale.setScalar(0.5 + (age / FLASH_S) * 0.9);
      }
      if (!still && age < sh.flight) {
        // A pale streak, STREAK_M long, on its way.
        const head = Math.min(len, (age / sh.flight) * len);
        const tail = Math.max(0, head - STREAK_M);
        this.streak.visible = true;
        this.streak.position.set(this.a.x + dx * ((head + tail) / 2), this.a.y + dy * ((head + tail) / 2), this.a.z + dz * ((head + tail) / 2));
        this.streak.quaternion.setFromUnitVectors(this.v.set(0, 0, 1), this.s.set(dx, dy, dz));
        this.streak.scale.set(1, 1, Math.max(0.5, head - tail));
      }
      // The muzzle's smoke: out along the line, slowing; up a little; away with the wind; swelling, then thinning.
      if (age < SMOKE_S) {
        const life = age / SMOKE_S;
        for (let j = 0; j < SMOKE_N; j++) {
          const id = k * 31 + j;
          const out = still ? 0.6 + j * 0.55 : (0.6 + j * 0.55) * (1 - Math.exp(-age * 3.2)) * 1.6;
          const r = (0.34 + part(id, 1) * 0.3 + (still ? 0.5 : age * 0.55)) * (life < 0.7 ? 1 : 1 - (life - 0.7) / 0.3);
          this.v.set(
            this.a.x + dx * out + (part(id, 2) - 0.5) * 0.5 + we * age,
            this.a.y + dy * out + (part(id, 3) - 0.3) * 0.4 + (still ? 0 : age * 0.45),
            this.a.z + dz * out + (part(id, 4) - 0.5) * 0.5 - wn * age,
          );
          i = this.put(i, this.v, r, SMOKE);
        }
      }
      // Where it landed, once it has got there: chalk off a wall or the ground, spray off the water.
      const since = age - sh.flight;
      const lasts = sh.on === 'water' ? SPRAY_S : CHALK_S;
      if (sh.on !== 'sky' && since >= 0 && since < lasts) {
        const life = since / lasts;
        for (let j = 0; j < BURST_N; j++) {
          const id = k * 57 + j + 100;
          const ang = part(id, 1) * Math.PI * 2;
          const spread = 0.5 + part(id, 2) * 1.4;
          if (sh.on === 'water') {
            // Up and down again: a column, widest at the foot.
            const up = still ? 1.2 + part(id, 3) * 2 : Math.max(0, (5 + part(id, 3) * 4) * since - 4.9 * since * since);
            const r = (0.3 + part(id, 4) * 0.35) * (1 - life * 0.7);
            this.v.set(this.b.x + Math.cos(ang) * spread * (0.4 + life), this.b.y + up * 0.6, this.b.z + Math.sin(ang) * spread * (0.4 + life));
            i = this.put(i, this.v, r, SPRAY);
          } else {
            // Back off what it met, the way it came, and up; swelling, drifting, thinning.
            const back = still ? 0.7 : (0.5 + part(id, 3) * 1.3) * (1 - Math.exp(-since * 2.6)) * 1.5;
            const r = (0.3 + part(id, 4) * 0.3 + (still ? 0.45 : since * 0.5)) * (life < 0.65 ? 1 : 1 - (life - 0.65) / 0.35);
            this.v.set(
              this.b.x - dx * back + Math.cos(ang) * spread * 0.6 + we * since,
              this.b.y - dy * back + 0.2 + part(id, 5) * 0.8 + (still ? 0 : since * 0.3),
              this.b.z - dz * back + Math.sin(ang) * spread * 0.6 - wn * since,
            );
            i = this.put(i, this.v, r, CHALK);
          }
        }
      }
    });
    this.puffs.count = i;
    this.puffs.instanceMatrix.needsUpdate = true;
    if (this.puffs.instanceColor) this.puffs.instanceColor.needsUpdate = true;
  }

  dispose(): void {
    this.puffs.geometry.dispose();
    (this.puffs.material as THREE.Material).dispose();
    this.flash.geometry.dispose();
    (this.flash.material as THREE.Material).dispose();
    this.streak.geometry.dispose();
    (this.streak.material as THREE.Material).dispose();
  }
}
