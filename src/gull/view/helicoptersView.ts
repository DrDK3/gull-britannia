/**
 * Round "helicopters": the Air Regiment's helicopter drawn where the game has it (src/gull/game/helicopters.ts),
 * between the last two steps as everything that moves is. One mesh for the body (its type and number in one geometry,
 * heliModels.ts, built when a visit begins), one for each rotor (turned here, by the mission's clock, so a held game
 * holds them), a faint disc where the blades sweep (which is what the eye sees of a rotor at any distance), the
 * navigation lights at dusk, a ring of spray on the water under a machine standing low enough to raise one, and the
 * smoke of one that met a gull. Nothing is drawn while none is about; nothing here is in the fixed scenery, and the
 * bake never sees it (`helicopters` in heightCapture's SKIP).
 */
import * as THREE from 'three';
import type { Helicopters } from '../game/helicopters';
import type { MoverPose } from '../game/movers';
import { HELI_PARTS, heliGeometry, rotorGeometry, tailRotorGeometry } from './heliModels';
import { glowPoints } from './jetsView';

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** Puffs of smoke a struck machine leaves, how long each lasts (s), and how often one is laid (s). */
const SMOKE_N = 24;
const SMOKE_S = 2.6;
const SMOKE_EVERY = 0.14;
/** The spray's ring is this many rotor radii across at its outer edge, and is raised only by a machine slower than this (m/s). */
const SPRAY_R = 1.6;
const SPRAY_V = 9;
/** The ring's inner edge, as a share of its outer. */
const SPRAY_INNER = 0.4;

export class HelicoptersView {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, flatShading: true, side: THREE.DoubleSide });
  private readonly body: THREE.Mesh;
  private readonly mains: THREE.Mesh[];
  private readonly tail: THREE.Mesh;
  private readonly disc: THREE.Mesh;
  private readonly lights: THREE.Points;
  private readonly spray: THREE.Mesh;
  private readonly smoke: THREE.InstancedMesh;
  private readonly smokeAt: { p: THREE.Vector3; t: number }[] = [];
  private smokeNext = 0;
  private smokeLast = -1e9;
  private key = '';
  private clock = 0;
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly base = new THREE.Matrix4();
  private readonly m4 = new THREE.Matrix4();
  private readonly spin = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly eul = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);

  constructor(private readonly helis: Helicopters) {
    this.group.name = 'helicopters';
    const part = (material: THREE.Material, shadow: boolean) => {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
      mesh.name = 'helicopters';
      mesh.castShadow = shadow;
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.body = part(this.material, true);
    this.mains = [part(this.material, false), part(this.material, false)];
    this.tail = part(this.material, false);
    // What the eye sees of a turning rotor: a thin dark disc.
    this.disc = part(new THREE.MeshBasicMaterial({ color: 0x1c1f1a, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), false);
    this.disc.geometry = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
    // The spray: a ring that fades to nothing at both its edges (a ring with hard edges read as a mark painted on the water).
    this.spray = part(new THREE.MeshBasicMaterial({ color: 0xf4f7f6, vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }), false);
    const ring = new THREE.RingGeometry(SPRAY_INNER, 1, 48, 4).rotateX(-Math.PI / 2);
    const rp = ring.getAttribute('position');
    const fade = new Float32Array(rp.count * 4);
    for (let i = 0; i < rp.count; i++) {
      const u = (Math.hypot(rp.getX(i), rp.getZ(i)) - SPRAY_INNER) / (1 - SPRAY_INNER);
      fade.set([1, 1, 1, Math.sin(Math.PI * Math.max(0, Math.min(1, u)))], i * 4);
    }
    ring.setAttribute('color', new THREE.Float32BufferAttribute(fade, 4));
    this.spray.geometry = ring;
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 3), 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array([1, 0.12, 0.1, 0.15, 1, 0.3, 1, 1, 0.95]), 3));
    this.lights = glowPoints(lg, { sizeM: 0, minPx: 3.5, maxPx: 3.5, colour: 0xffffff, alpha: 1, colours: true });
    this.lights.name = 'helicopters';
    this.lights.frustumCulled = false;
    this.lights.visible = false;
    this.group.add(this.lights);
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x323438, transparent: true, opacity: 0.55, depthWrite: false }), SMOKE_N);
    this.smoke.name = 'helicopters';
    this.smoke.count = 0;
    this.smoke.frustumCulled = false;
    this.group.add(this.smoke);
    for (let i = 0; i < SMOKE_N; i++) this.smokeAt.push({ p: new THREE.Vector3(), t: -1 });
    this.group.visible = false;
  }

  /**
   * Place everything between the last two steps (`alpha`); `dark` 0 day to 1 night; `now` the mission's clock (the
   * rotors turn by it, the smoke ages by it); `still` under reduced motion (the blades are drawn standing, under their
   * disc, and the spray does not pulse); `water` the water's level (m ODN) and whether a place is over it, for the
   * spray.
   */
  sync(alpha: number, toScene: ToScene, dark: number, now = 0, still = false, water?: { level: number; over: (e: number, n: number) => boolean }): void {
    // A new file (its clock begins again): nothing of the last file's smoke is left in the air.
    if (now < this.clock) {
      for (const sp of this.smokeAt) sp.t = -1;
      this.smokeLast = -1e9;
    }
    this.clock = now;
    const f = this.helis.flight;
    const mover = this.helis.mover;
    const about = !!f && mover.active;
    this.body.visible = about;
    this.tail.visible = false;
    this.disc.visible = about;
    this.spray.visible = false;
    this.lights.visible = false;
    for (const r of this.mains) r.visible = false;
    if (about) {
      const t = f.type;
      const parts = HELI_PARTS[t.id];
      const key = `${t.id}:${f.number}`;
      if (this.key !== key) {
        this.key = key;
        this.body.geometry.dispose();
        this.body.geometry = heliGeometry(t.id, f.number);
        for (const r of this.mains) r.geometry.dispose();
        this.tail.geometry.dispose();
        parts.mains.forEach((_, i) => (this.mains[i]!.geometry = rotorGeometry(t.rotor / 2, t.blades, parts.chord)));
        if (parts.tail) this.tail.geometry = tailRotorGeometry(parts.tail.r, parts.tail.blades, parts.tail.chord);
      }
      mover.drawn(alpha, this.pose);
      const p = this.pose;
      toScene(p.e, p.n, p.h, this.v);
      this.eul.set(p.pitch, -p.heading, p.roll, 'YXZ');
      this.q.setFromEuler(this.eul);
      this.base.compose(this.v, this.q, this.one);
      this.body.matrix.copy(this.base);
      this.body.matrixWorldNeedsUpdate = true;
      // The rotors: turned by the mission's clock; under reduced motion they stand, and the disc alone says they turn.
      const angle = still ? 0.4 : (now * t.revs * Math.PI * 2) % (Math.PI * 2);
      parts.mains.forEach((hub, i) => {
        const mesh = this.mains[i]!;
        mesh.matrix.copy(this.base).multiply(this.m4.makeTranslation(0, hub.y, hub.z)).multiply(this.spin.makeRotationY(-hub.turn * angle + i * 0.5));
        mesh.matrixWorldNeedsUpdate = true;
        mesh.visible = true;
      });
      if (parts.tail) {
        const tr = parts.tail;
        this.tail.matrix.copy(this.base).multiply(this.m4.makeTranslation(tr.x, tr.y, tr.z)).multiply(this.spin.makeRotationX(angle * 4.3));
        this.tail.matrixWorldNeedsUpdate = true;
        this.tail.visible = true;
      }
      const R = t.rotor / 2;
      this.disc.matrix.copy(this.base).multiply(this.m4.makeTranslation(0, t.rotorUp, parts.mains[0]!.z)).multiply(this.spin.makeScale(R, 1, R));
      this.disc.matrixWorldNeedsUpdate = true;
      // Navigation lights from dusk: red to port, green to starboard, white at the tail.
      if (dark > 0.25) {
        const lp = this.lights.geometry.getAttribute('position') as THREE.BufferAttribute;
        [parts.lights.red, parts.lights.green, parts.lights.white].forEach((at, i) => {
          this.s.copy(at).applyMatrix4(this.base);
          lp.setXYZ(i, this.s.x, this.s.y, this.s.z);
        });
        lp.needsUpdate = true;
        this.lights.visible = true;
      }
      // The spray: a ring on the water under a machine standing (or nearly) low enough for its downwash to reach it.
      const col = this.helis.column(water?.level ?? 0);
      if (water && col && f.v < SPRAY_V && col.top - col.depth <= water.level + 0.5 && water.over(p.e, p.n)) {
        toScene(p.e, p.n, water.level + 0.22, this.v);
        const pulse = still ? 1 : 1 + 0.07 * Math.sin(now * 5.1);
        const r = R * SPRAY_R * pulse;
        this.spray.matrix.compose(this.v, this.q.identity(), this.s.set(r, 1, r));
        this.spray.matrixWorldNeedsUpdate = true;
        (this.spray.material as THREE.MeshBasicMaterial).opacity = 0.42 * (1 - f.v / SPRAY_V) * Math.min(1, t.blow + 0.2);
        this.spray.visible = true;
      }
      // Smoke from the engine of a machine that met a gull, laid as it goes (a held game lays none).
      if (f.struck && now - this.smokeLast >= SMOKE_EVERY) {
        this.smokeLast = now;
        const sp = this.smokeAt[this.smokeNext]!;
        sp.p.copy(parts.smoke).applyMatrix4(this.base);
        sp.t = now;
        this.smokeNext = (this.smokeNext + 1) % SMOKE_N;
      }
    }
    // The smoke: grows and thins as it ages, and falls behind in the rotor's wash.
    let k = 0;
    for (const sp of this.smokeAt) {
      const age = now - sp.t;
      if (sp.t < 0 || age < 0 || age > SMOKE_S) continue;
      const r = (0.5 + age * 1.5) * (1 - 0.5 * (age / SMOKE_S));
      this.v.copy(sp.p);
      this.v.y -= age * 1.2;
      this.m4.compose(this.v, this.q.identity(), this.s.set(r, r, r));
      this.smoke.setMatrixAt(k++, this.m4);
    }
    this.smoke.count = k;
    this.smoke.instanceMatrix.needsUpdate = k > 0;
    this.group.visible = about || k > 0;
  }
}
