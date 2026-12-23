/**
 * Round "helicopters": the Air Regiment's helicopter drawn where the game has it (src/gull/game/helicopters.ts),
 * between the last two steps as everything that moves is. One mesh for the body (its type and number in one geometry,
 * heliModels.ts, built when a visit begins), one for its glass, one for each rotor (turned here, by the mission's clock,
 * so a held game holds them); beyond HELI_FAR_M a plain machine in their place (a THREE.LOD). Where the blades sweep, a
 * faint disc with each blade's blur trailing behind it (which is what the eye sees of a rotor), the navigation lights,
 * the beacon and the landing lamp at dusk, spray driven out over the water under a machine standing low enough to raise
 * it, and the smoke of one that met a gull. Nothing is drawn while none is about; nothing here is in the fixed scenery, and the
 * bake never sees it (`helicopters` in heightCapture's SKIP).
 */
import * as THREE from 'three';
import type { Helicopters } from '../game/helicopters';
import type { MoverPose } from '../game/movers';
import { HELI_FAR_M, HELI_PARTS, coneAt, heliFar, heliModel, rotorFar, rotorGeometry, tailRotorGeometry } from './heliModels';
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
/** The spray's sheet: rings from the inner edge to the outer, and points round each. */
const SPRAY_RINGS = 16;
const SPRAY_ROUND = 72;
/** How dark the disc is between the blades and right behind one, and how far (rad) a blade's blur trails. */
const DISC_ALPHA = 0.07;
const BLUR_ALPHA = 0.2;
const BLUR_RAD = 0.5;

/**
 * The surface the blades sweep, coned as they are, with an opacity a point: the same all over (`blades` 0: reduced
 * motion), or darkest behind each blade and thinning round to the next, so that a turning blade is a blur and not a
 * plank. Geometry of radius `r`; it turns with its rotor.
 */
function discGeometry(r: number, cone: number, blades: number, turn: 1 | -1): THREE.BufferGeometry {
  const [N, M] = [96, 6];
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= M; i++) {
    const q = r * (0.08 + (0.92 * i) / M);
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2;
      pos.push(Math.cos(a) * q, coneAt(q, r, cone), Math.sin(a) * q);
      let blur = 0;
      if (blades) {
        // How far behind the last blade to pass this point is (its angle grows the way it turns).
        const gap = (Math.PI * 2) / blades;
        const behind = (((-turn * a) % gap) + gap) % gap;
        blur = BLUR_ALPHA * Math.max(0, 1 - behind / BLUR_RAD) ** 2;
      }
      col.push(1, 1, 1, (DISC_ALPHA + blur) * (i === M ? 0.6 : 1));
    }
  }
  for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) {
    const p = i * (N + 1) + k;
    idx.push(p, p + 1, p + N + 1, p + 1, p + N + 2, p + N + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

/** The machine's paint: matt, but where a vertex says it shines (aGloss: glass, a bright ram, a lamp). */
function machinePaint(o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGloss;\nvarying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = aGloss;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.12, vGloss );');
  };
  m.customProgramCacheKey = () => 'helicopter';
  return m;
}

export class HelicoptersView {
  readonly group = new THREE.Group();
  private readonly material = machinePaint({});
  /** The machine: as itself near to, plain beyond HELI_FAR_M. Both stand at the machine's pose. */
  private readonly machine = new THREE.LOD();
  private readonly body: THREE.Mesh;
  private readonly glass: THREE.Mesh;
  private readonly mains: THREE.Mesh[];
  private readonly tail: THREE.Mesh;
  private readonly farBody: THREE.Mesh;
  private readonly farMains: THREE.Mesh[];
  private readonly discs: THREE.Mesh[];
  /** The discs' two surfaces, by rotor: with the blades' blur, and plain (reduced motion). */
  private discShapes: { blur: THREE.BufferGeometry; plain: THREE.BufferGeometry }[] = [];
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
    const part = (material: THREE.Material, shadow: boolean, into: THREE.Object3D = this.group) => {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
      mesh.name = 'helicopters';
      mesh.castShadow = shadow;
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      into.add(mesh);
      return mesh;
    };
    const [near, far] = [new THREE.Group(), new THREE.Group()];
    for (const g of [this.machine, near, far]) {
      g.name = 'helicopters';
      g.matrixAutoUpdate = false;
    }
    this.machine.addLevel(near, 0);
    this.machine.addLevel(far, HELI_FAR_M, 0.05);
    this.machine.visible = false;
    this.group.add(this.machine);
    this.body = part(this.material, true, near);
    this.mains = [part(this.material, false, near), part(this.material, false, near)];
    this.tail = part(this.material, false, near);
    // The glass is looked through at the two behind it, so it is a draw of its own.
    this.glass = part(machinePaint({ transparent: true, opacity: 0.5, depthWrite: false }), false, near);
    this.farBody = part(this.material, true, far);
    this.farMains = [part(this.material, false, far), part(this.material, false, far)];
    // What the eye sees of a turning rotor: a thin dark disc, and the blades' blur in it.
    const blur = new THREE.MeshBasicMaterial({ color: 0x1c1f1a, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.discs = [part(blur, false), part(blur, false)];
    // The spray: a sheet that fades to nothing at both its edges (a ring with hard edges read as a mark painted on the
    // water), its opacity laid point by point as the gusts run out across it (blowSpray).
    this.spray = part(new THREE.MeshBasicMaterial({ color: 0xf4f7f6, vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }), false);
    const ring = new THREE.RingGeometry(SPRAY_INNER, 1, SPRAY_ROUND, SPRAY_RINGS).rotateX(-Math.PI / 2);
    ring.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(ring.getAttribute('position').count * 4).fill(1), 4));
    this.spray.geometry = ring;
    this.spray.visible = false;
    for (const d of this.discs) d.visible = false;
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(5 * 3), 3));
    // Red to port, green to starboard, white at the tail, the red beacon, the landing lamp.
    lg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array([1, 0.12, 0.1, 0.15, 1, 0.3, 1, 1, 0.95, 1, 0.1, 0.06, 1, 0.96, 0.84]), 3));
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

  /** The gusts running out over the water from under the rotor, `t` s into the visit's clock: long streaks, broken up. */
  private blowSpray(t: number): void {
    const c = this.spray.geometry.getAttribute('color') as THREE.BufferAttribute;
    const n = SPRAY_ROUND + 1;
    for (let i = 0; i < c.count; i++) {
      const u = Math.floor(i / n) / SPRAY_RINGS;
      const a = ((i % n) / SPRAY_ROUND) * Math.PI * 2;
      const streaks = 0.55 + 0.25 * Math.sin(a * 17 + 1.3 * Math.sin(a * 5 + t * 0.7)) + 0.2 * Math.sin(a * 31 - t * 0.9);
      const ripple = 0.7 + 0.3 * Math.sin(u * 26 - t * 9 + 1.5 * Math.sin(a * 3));
      c.setW(i, Math.sin(Math.PI * u) ** 0.8 * streaks * ripple);
    }
    c.needsUpdate = true;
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
    this.machine.visible = about;
    this.spray.visible = false;
    this.lights.visible = false;
    for (const d of this.discs) d.visible = false;
    if (about) {
      const t = f.type;
      const parts = HELI_PARTS[t.id];
      const key = `${t.id}:${f.number}`;
      if (this.key !== key) {
        this.key = key;
        for (const m of [this.body, this.glass, this.tail, this.farBody, ...this.mains, ...this.farMains]) m.geometry.dispose();
        for (const d of this.discShapes) for (const g of [d.blur, d.plain]) g.dispose();
        const made = heliModel(t.id, f.number);
        this.body.geometry = made.body;
        this.glass.geometry = made.glass;
        this.farBody.geometry = heliFar(t.id);
        const R = t.rotor / 2;
        parts.mains.forEach((hub, i) => {
          this.mains[i]!.geometry = rotorGeometry(R, t.blades, parts.chord, parts.cone, hub.turn);
          this.farMains[i]!.geometry = rotorFar(R, t.blades, parts.chord, parts.cone);
        });
        this.discShapes = parts.mains.map((hub) => ({ blur: discGeometry(R, parts.cone, t.blades, hub.turn), plain: discGeometry(R, parts.cone, 0, hub.turn) }));
        this.mains.forEach((m, i) => (m.visible = this.farMains[i]!.visible = i < parts.mains.length));
        this.tail.visible = !!parts.tail;
        if (parts.tail) this.tail.geometry = tailRotorGeometry(parts.tail.r, parts.tail.blades, parts.tail.chord);
      }
      mover.drawn(alpha, this.pose);
      const p = this.pose;
      toScene(p.e, p.n, p.h, this.v);
      this.eul.set(p.pitch, -p.heading, p.roll, 'YXZ');
      this.q.setFromEuler(this.eul);
      this.base.compose(this.v, this.q, this.one);
      this.machine.matrix.copy(this.base);
      this.machine.matrixWorldNeedsUpdate = true;
      // The rotors: turned by the mission's clock; under reduced motion they stand, and the disc alone says they turn.
      const angle = still ? 0.4 : (now * t.revs * Math.PI * 2) % (Math.PI * 2);
      parts.mains.forEach((hub, i) => {
        this.m4.makeTranslation(0, hub.y, hub.z).multiply(this.spin.makeRotationY(-hub.turn * angle + i * 0.5));
        for (const mesh of [this.mains[i]!, this.farMains[i]!]) {
          mesh.matrix.copy(this.m4);
          mesh.matrixWorldNeedsUpdate = true;
        }
        const disc = this.discs[i]!;
        disc.geometry = still ? this.discShapes[i]!.plain : this.discShapes[i]!.blur;
        disc.matrix.multiplyMatrices(this.base, this.m4);
        disc.matrixWorldNeedsUpdate = true;
        disc.visible = true;
      });
      if (parts.tail) {
        const tr = parts.tail;
        this.tail.matrix.makeTranslation(tr.x, tr.y, tr.z).multiply(this.spin.makeRotationX(angle * 4.3));
        this.tail.matrixWorldNeedsUpdate = true;
      }
      // From dusk: red to port, green to starboard, white at the tail, the landing lamp, and the beacon, which turns (it
      // stays lit under reduced motion: nothing flashes).
      if (dark > 0.25) {
        const lp = this.lights.geometry.getAttribute('position') as THREE.BufferAttribute;
        const lit = still || (now * 0.8) % 1 < 0.55;
        const { red, green, white, beacon, landing } = parts.lights;
        [red, green, white, lit ? beacon : white, landing].forEach((at, i) => {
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
        const r = (t.rotor / 2) * SPRAY_R * pulse;
        this.blowSpray(still ? 0 : now);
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
