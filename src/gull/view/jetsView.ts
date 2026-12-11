/**
 * Round "jets": the Air Regiment's low passes drawn where the game has them (src/gull/game/jets.ts), between the last
 * two steps as everything that moves is. One mesh an aircraft (its type and nose number in one geometry, jetModels.ts,
 * built when a flight begins), the navigation lights at dusk (one set of points), the smoke of an aircraft that met a
 * gull (one instanced mesh) and the feathers of a strike or a straggler (one instanced mesh, src/gull/game/jetsPlay.ts
 * Puff). Nothing is drawn while nothing flies; nothing here is in the fixed scenery, and the bake never sees it.
 */
import * as THREE from 'three';
import type { Jets } from '../game/jets';
import type { MoverPose } from '../game/movers';
import { JetsPlay, type Puff } from '../game/jetsPlay';
import { jetGeometry, navLights } from './jetModels';

const Z = new THREE.Vector3(0, 0, 1);

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** Smoke puffs an aircraft that met a gull leaves behind it, and how long each lasts (s). */
const SMOKE_N = 48;
const SMOKE_S = 2.4;
/** A puff of smoke every this many metres of a smoking aircraft's way. */
const SMOKE_STEP = 5;
/**
 * Gull Britannia (the lead): the exhaust every aircraft trails. The engines of 1967 smoke at full power, and a thin
 * dark line 240 m long is what lets a gull across the harbour (or one the aircraft are coming straight at) see a pale
 * aeroplane against a pale sky. Lengths of TRAIL_STEP m, each lasting TRAIL_S s: one instanced mesh, 12 triangles a
 * length, drawn only while a flight is about.
 */
const TRAIL_STEP = 6;
const TRAIL_S = 2.2;
const TRAIL_N = 3 * 44;
/** Feathers a puff throws. */
const FEATHERS = 16;

export class JetsView {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35, flatShading: true });
  private readonly slots: { mesh: THREE.Mesh; key: string }[] = [];
  private readonly lights: THREE.Points;
  private readonly smoke: THREE.InstancedMesh;
  private readonly smokeAt: { p: THREE.Vector3; t: number }[] = [];
  private smokeNext = 0;
  private readonly feathers: THREE.InstancedMesh;
  private readonly trail: THREE.InstancedMesh;
  /** Gull Britannia (the lead): a landing lamp under each nose, lit for the pass: what a gull looking up-river sees first. */
  private readonly lamps: THREE.Points;
  private readonly trailAt: { p: THREE.Vector3; q: THREE.Quaternion; t: number }[] = [];
  private trailNext = 0;
  /** Where each aircraft's tail was last drawn, for its exhaust. */
  private readonly wakes = [0, 1, 2].map(() => ({ p: new THREE.Vector3(), ok: false, carry: 0 }));
  private readonly aq = new THREE.Quaternion();
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly eul = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);
  private clock = 0;
  /** Where each aircraft's tail was last drawn, for the smoke laid along its way. */
  private readonly tails = [0, 1, 2].map(() => ({ p: new THREE.Vector3(), ok: false, carry: 0 }));

  constructor(private readonly jets: Jets) {
    this.group.name = 'jets';
    for (let i = 0; i < jets.movers.length; i++) {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
      mesh.name = 'jets';
      mesh.castShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.slots.push({ mesh, key: '' });
      this.group.add(mesh);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(jets.movers.length * 3 * 3), 3));
    const lc = new Float32Array(jets.movers.length * 3 * 3);
    for (let i = 0; i < jets.movers.length; i++) lc.set([1, 0.12, 0.1, 0.15, 1, 0.3, 1, 1, 0.95], i * 9);
    lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
    this.lights = new THREE.Points(lg, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
    this.lights.name = 'jets';
    this.lights.frustumCulled = false;
    this.lights.visible = false;
    this.group.add(this.lights);
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x323438, transparent: true, opacity: 0.6, depthWrite: false }), SMOKE_N);
    this.smoke.name = 'jets';
    this.smoke.count = 0;
    this.smoke.frustumCulled = false;
    this.group.add(this.smoke);
    for (let i = 0; i < SMOKE_N; i++) this.smokeAt.push({ p: new THREE.Vector3(), t: -1 });
    const fg = new THREE.PlaneGeometry(0.14, 0.05);
    this.feathers = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ color: 0xf2f0ea, side: THREE.DoubleSide }), FEATHERS * 6);
    this.feathers.name = 'jets';
    this.feathers.count = 0;
    this.feathers.frustumCulled = false;
    this.group.add(this.feathers);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(jets.movers.length * 3), 3));
    this.lamps = new THREE.Points(pg, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, color: 0xfff6d8, depthWrite: false, fog: false }));
    this.lamps.name = 'jets';
    this.lamps.frustumCulled = false;
    this.lamps.visible = false;
    this.group.add(this.lamps);
    // The exhaust: an open tube lying along the aircraft's way (z), scaled to each length's width.
    const tg = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2);
    this.trail = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: 0x3a3833, transparent: true, opacity: 0.27, depthWrite: false, side: THREE.DoubleSide }), TRAIL_N);
    this.trail.name = 'jets';
    this.trail.count = 0;
    this.trail.frustumCulled = false;
    this.group.add(this.trail);
    for (let i = 0; i < TRAIL_N; i++) this.trailAt.push({ p: new THREE.Vector3(), q: new THREE.Quaternion(), t: -1 });
  }

  private matrixOf(p: MoverPose, toScene: ToScene): THREE.Matrix4 {
    toScene(p.e, p.n, p.h, this.v);
    this.eul.set(p.pitch, -p.heading, p.roll, 'YXZ');
    this.q.setFromEuler(this.eul);
    return this.m4.compose(this.v, this.q, this.one);
  }

  /**
   * Place everything between the last two steps (`alpha`); `dark` 0 day to 1 night; `dt` the frame's seconds; the
   * feathers in the air (`puffs`, with the mission's clock `now`); `still` under reduced motion (the feathers fall
   * without fluttering).
   */
  sync(alpha: number, toScene: ToScene, dark: number, dt: number, puffs?: readonly Puff[], now = 0, still = false): void {
    // The smoke ages on the game's clock (`now`), so a paused game holds it as it is.
    const step = Math.max(0, now - this.clock);
    // A new file (its clock begins again): nothing of the last file's smoke or exhaust is left in the air.
    if (now < this.clock) {
      for (const sp of this.smokeAt) sp.t = -1;
      for (const tp of this.trailAt) tp.t = -1;
      for (const w of this.wakes) w.ok = false;
    }
    this.clock = now;
    const air = this.jets.aircraft;
    let any = false;
    const lp = this.lights.geometry.getAttribute('position') as THREE.BufferAttribute;
    let li = 0;
    const pp = this.lamps.geometry.getAttribute('position') as THREE.BufferAttribute;
    let pi = 0;
    this.slots.forEach((slot, i) => {
      const a = air[i];
      const mesh = slot.mesh;
      if (!a || a.gone || !a.mover.active) {
        mesh.visible = false;
        this.tails[i]!.ok = false;
        this.wakes[i]!.ok = false;
        return;
      }
      any = true;
      const key = `${a.type.id}:${a.number}`;
      if (slot.key !== key) {
        mesh.geometry.dispose();
        mesh.geometry = jetGeometry(a.type.id, a.number);
        slot.key = key;
      }
      a.mover.drawn(alpha, this.pose);
      mesh.matrix.copy(this.matrixOf(this.pose, toScene));
      mesh.matrixWorldNeedsUpdate = true;
      mesh.visible = true;
      const nl = navLights(a.type.id);
      for (const p of [nl.red, nl.green, nl.white]) {
        this.s.copy(p).applyMatrix4(mesh.matrix);
        lp.setXYZ(li++, this.s.x, this.s.y, this.s.z);
      }
      // The landing lamp, under the nose (an aircraft that met a gull has other things on its mind, and puts it out).
      if (!a.smoking) {
        this.s.set(0, -0.85, -a.type.length * 0.42).applyMatrix4(mesh.matrix);
        pp.setXYZ(pi++, this.s.x, this.s.y, this.s.z);
      }
      // Smoke from the tail of an aircraft that met a gull: a puff every SMOKE_STEP m of its way, laid along the way it
      // came (so a slow frame draws a trail, not a heap, and a held game lays none).
      const tail = this.s.set(0, 0, a.type.length / 2).applyMatrix4(mesh.matrix);
      const last = this.tails[i]!;
      if (a.smoking && last.ok) {
        const d = tail.distanceTo(last.p);
        let k = 0;
        for (let u = SMOKE_STEP - last.carry; u <= d && k < SMOKE_N; u += SMOKE_STEP, k++) {
          const sp = this.smokeAt[this.smokeNext]!;
          sp.p.copy(last.p).lerp(tail, d > 0 ? u / d : 1);
          sp.t = now - step * (1 - (d > 0 ? u / d : 1));
          this.smokeNext = (this.smokeNext + 1) % SMOKE_N;
        }
        last.carry = (last.carry + d) % SMOKE_STEP;
      }
      last.p.copy(tail);
      last.ok = a.smoking;
      // The exhaust: a length every TRAIL_STEP m of its way, lying as the aircraft lay (a held game lays none).
      const wake = this.wakes[i]!;
      if (wake.ok) {
        const d = tail.distanceTo(wake.p);
        // The newest lengths only (a frame that took seconds leaves the old ones unlaid: they would be gone by now).
        const first = TRAIL_STEP - wake.carry;
        const n = d >= first ? Math.floor((d - first) / TRAIL_STEP) + 1 : 0;
        // Each length lies along the way the tail came (which is the aircraft's own way, and holds for a long frame).
        if (n > 0) this.aq.setFromUnitVectors(Z, this.v.copy(tail).sub(wake.p).normalize());
        for (let j = Math.max(0, n - TRAIL_N / 3); j < n; j++) {
          const u = first + j * TRAIL_STEP;
          const tp = this.trailAt[this.trailNext]!;
          tp.p.copy(wake.p).lerp(tail, d > 0 ? u / d : 1);
          tp.q.copy(this.aq);
          tp.t = now - step * (1 - (d > 0 ? u / d : 1));
          this.trailNext = (this.trailNext + 1) % TRAIL_N;
        }
        wake.carry = (wake.carry + d) % TRAIL_STEP;
      }
      wake.p.copy(tail);
      wake.ok = true;
    });
    lp.needsUpdate = true;
    this.lights.geometry.setDrawRange(0, li);
    this.lights.visible = any && dark > 0.25;
    pp.needsUpdate = true;
    this.lamps.geometry.setDrawRange(0, pi);
    this.lamps.visible = pi > 0;
    // The smoke: grows and thins as it ages; drawn while any of it is young.
    let k = 0;
    for (const sp of this.smokeAt) {
      const age = now - sp.t;
      if (sp.t < 0 || age < 0 || age > SMOKE_S) continue;
      const r = 0.8 + age * 2.2;
      this.v.copy(sp.p);
      this.v.y += age * 0.6;
      this.m4.compose(this.v, this.q.identity(), this.s.set(r, r, r));
      this.smoke.setMatrixAt(k++, this.m4);
    }
    this.smoke.count = k;
    this.smoke.instanceMatrix.needsUpdate = k > 0;
    // The exhaust: thin at the nozzle, spreading as it ages, and thinning away to nothing at its end.
    let tk = 0;
    for (const tp of this.trailAt) {
      const age = now - tp.t;
      if (tp.t < 0 || age < 0 || age > TRAIL_S) continue;
      const u = age / TRAIL_S;
      const r = (0.3 + 1.0 * u) * Math.min(1, (1 - u) / 0.4);
      this.trail.setMatrixAt(tk++, this.m4.compose(tp.p, tp.q, this.s.set(r, r, TRAIL_STEP * 1.04)));
    }
    this.trail.count = tk;
    this.trail.instanceMatrix.needsUpdate = tk > 0;
    // Feathers: each puff throws FEATHERS, out along the aircraft's way and falling, turning as they go.
    let f = 0;
    for (const p of puffs ?? []) {
      const age = now - p.t;
      if (age < 0 || age > JetsPlay.PUFF_S) continue;
      const base = toScene(p.at.e, p.at.n, p.at.h, new THREE.Vector3());
      const n = p.big ? FEATHERS : Math.round(FEATHERS * 0.6);
      for (let i = 0; i < n && f < FEATHERS * 6; i++) {
        const a = i * 2.39996;
        const sp = 1.5 + (i % 5) * 0.7;
        const out = Math.min(age, 1.2);
        const x = Math.cos(a) * sp * out + p.dir.e * 4 * out;
        const z = -(Math.sin(a) * sp * out + p.dir.n * 4 * out);
        const y = ((i % 3) - 1) * 0.6 * out - 0.35 * age * age + (still ? 0 : Math.sin(age * 5 + i) * 0.1);
        this.v.set(base.x + x, base.y + y, base.z + z);
        const turn = still ? 0 : age;
        this.eul.set(turn * (3 + (i % 4)), a + turn * 2, turn * (2 + (i % 3)), 'YXZ');
        this.q.setFromEuler(this.eul);
        const fade = 1 - Math.max(0, (age - JetsPlay.PUFF_S + 0.6) / 0.6);
        this.s.set(fade, fade, fade);
        this.feathers.setMatrixAt(f++, this.m4.compose(this.v, this.q, this.s));
      }
    }
    this.feathers.count = f;
    this.feathers.instanceMatrix.needsUpdate = f > 0;
    this.group.visible = any || k > 0 || f > 0 || tk > 0;
  }
}
