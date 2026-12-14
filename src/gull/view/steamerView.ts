/**
 * PS Duke of Devonshire on her round of the harbour (the owner, 14 December 2026; src/gull/game/steamer.ts): File 5's
 * model of her, drawn where the game's mover is between its last two steps, with the wash of her paddles on the water
 * and the coal smoke from her funnel going down the wind. Nothing is drawn in a file she does not sail in (the scenery's
 * own ship lies at her buoy there); nothing here is in the fixed scenery, and the bake leaves it out by name
 * (heightCapture.ts SKIP 'steamer-run').
 *
 * Under reduced motion the smoke is a standing plume from the funnel, not puffs that travel, and the wash does not
 * shimmer.
 */
import * as THREE from 'three';
import type { MoverPose } from '../game/movers';
import { STEAMER_FUNNEL, STEAMER_SIZE, STEAMER_SPEED, type SteamerRun } from '../game/steamer';
import { buildM5Prop } from './m5props';

type ToScene = (e: number, n: number, h: number, out: THREE.Vector3) => THREE.Vector3;

/** Puffs of smoke, how long each lasts (s), and how often one leaves the funnel under way and lying with steam up (s). */
const SMOKE_N = 30;
const SMOKE_LIFE = 15;
const SMOKE_EVERY = 0.5;
const SMOKE_EVERY_LYING = 2.5;
/** A puff rises this far in all (m), most of it at first, and grows from and to these radii (m). */
const SMOKE_RISE = 9;
const SMOKE_R0 = 0.7;
const SMOKE_R1 = 5.2;
/** The wash each side: from the paddle box's middle, this wide (m), and this long at her full speed (m). */
const WASH_HALF = 1.7;
const WASH_LONG = 24;

interface Puff {
  /** Where it left the funnel (e, n, h) and when (the mission's clock); the wind it left in (m/s). */
  e: number;
  n: number;
  h: number;
  t: number;
  we: number;
  wn: number;
}

export class SteamerView {
  readonly group = new THREE.Group();
  private readonly ship: THREE.Group;
  private readonly wash: THREE.Mesh;
  private readonly washMat = new THREE.MeshBasicMaterial({ color: 0xf2f6f4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  private readonly smoke: THREE.InstancedMesh;
  private readonly puffs: Puff[] = [];
  private next = 0;
  private last = -1e9;
  private clock = 0;
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly q = new THREE.Quaternion();
  private readonly m4 = new THREE.Matrix4();

  constructor(private readonly run: SteamerRun) {
    this.group.name = 'steamer-run';
    this.ship = buildM5Prop({ id: 'duke', kind: 'paddle_steamer', pos: { e: 0, n: 0, h: 0 }, yaw: 0, data: { name: 'DUKE OF DEVONSHIRE' } });
    this.ship.traverse((o) => {
      o.name = 'steamer-run';
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    this.ship.visible = false;
    this.group.add(this.ship);
    // The wash: a strip each side from the paddle box aft (the model's +z), on the water; turned end for end when she
    // goes astern. Each strip is three quads that thin towards its end (the far ones wider and fainter: one material,
    // so the fading is in the shape: the strip narrows to a point).
    const pos: number[] = [];
    const idx: number[] = [];
    for (const side of [-1, 1]) {
      const x = side * (STEAMER_SIZE.hull / 2 + 1.75);
      const cuts = [0, 0.18, 0.5, 1];
      const half = [WASH_HALF, WASH_HALF * 1.25, WASH_HALF * 0.9, 0.15];
      const base = pos.length / 3;
      for (let i = 0; i < cuts.length; i++) {
        pos.push(x - half[i]!, 0.07, cuts[i]!, x + half[i]!, 0.07, cuts[i]!);
        if (i > 0) idx.push(base + 2 * i - 2, base + 2 * i - 1, base + 2 * i, base + 2 * i - 1, base + 2 * i + 1, base + 2 * i);
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wg.setIndex(idx);
    wg.computeVertexNormals();
    this.wash = new THREE.Mesh(wg, this.washMat);
    this.wash.name = 'steamer-run';
    this.wash.visible = false;
    this.wash.renderOrder = 2;
    this.ship.add(this.wash);
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x4b4743, transparent: true, opacity: 0.5, depthWrite: false }), SMOKE_N);
    this.smoke.name = 'steamer-run';
    this.smoke.count = 0;
    this.smoke.frustumCulled = false;
    this.group.add(this.smoke);
    for (let i = 0; i < SMOKE_N; i++) this.puffs.push({ e: 0, n: 0, h: 0, t: -1e9, we: 0, wn: 0 });
  }

  /** The top of her funnel in the world, from the pose drawn. */
  private funnelTop(p: MoverPose, out: { e: number; n: number; h: number }): { e: number; n: number; h: number } {
    const F = STEAMER_FUNNEL;
    const fwd = F.base - F.rake;
    out.e = p.e + Math.sin(p.heading) * fwd;
    out.n = p.n + Math.cos(p.heading) * fwd;
    out.h = p.h + F.y1 + 0.3;
    return out;
  }

  /**
   * Draw her for this frame: `alpha` between the game's last two steps, `now` the mission's clock (the smoke ages by
   * it), `still` under reduced motion, and the wind the smoke goes down (m/s towards e and n).
   */
  sync(alpha: number, toScene: ToScene, now = 0, still = false, wind: { e: number; n: number } = { e: 0, n: 0 }): void {
    // A new file (its clock begins again): nothing of the last file's smoke is left in the air.
    if (now < this.clock) {
      for (const p of this.puffs) p.t = -1e9;
      this.last = -1e9;
    }
    this.clock = now;
    const run = this.run;
    const about = run.sails && run.ship.solid;
    this.ship.visible = about;
    if (!about) {
      this.smoke.count = 0;
      return;
    }
    const p = run.ship.drawn(alpha, this.pose);
    toScene(p.e, p.n, p.h, this.v);
    this.ship.position.copy(this.v);
    this.ship.rotation.set(0, -p.heading, 0);
    // The wash: longer and whiter with her speed, forward of the boxes when she goes astern.
    const way = Math.min(1, run.v / STEAMER_SPEED.ahead);
    this.wash.visible = way > 0.04;
    if (this.wash.visible) {
      const shimmer = still ? 1 : 0.9 + 0.1 * Math.sin(run.wheel * 3);
      this.wash.scale.set(1, 1, (run.astern ? -1 : 1) * (3 + WASH_LONG * way));
      this.washMat.opacity = (0.25 + 0.4 * way) * shimmer;
    }
    // The smoke.
    const top = this.funnelTop(p, { e: 0, n: 0, h: 0 });
    const every = run.underWay ? SMOKE_EVERY : SMOKE_EVERY_LYING;
    if (!still && now - this.last >= every) {
      this.last = now;
      const puff = this.puffs[this.next]!;
      puff.e = top.e;
      puff.n = top.n;
      puff.h = top.h;
      puff.t = now;
      puff.we = wind.e;
      puff.wn = wind.n;
      this.next = (this.next + 1) % SMOKE_N;
    }
    let k = 0;
    const lay = (e: number, n: number, h: number, age: number, we: number, wn: number, thin: number) => {
      const u = age / SMOKE_LIFE;
      if (u < 0 || u >= 1) return;
      const rise = SMOKE_RISE * (1 - Math.exp(-age / 3.5));
      // It grows as it ages, and in its last quarter thins away to nothing.
      const r = (SMOKE_R0 + (SMOKE_R1 - SMOKE_R0) * Math.sqrt(u)) * (u > 0.75 ? (1 - u) / 0.25 : 1) * thin;
      toScene(e + we * age * 0.8, n + wn * age * 0.8, h + rise, this.v);
      this.s.set(r, r * 0.8, r);
      this.m4.compose(this.v, this.q, this.s);
      this.smoke.setMatrixAt(k++, this.m4);
    };
    if (still) {
      // A standing plume from where the funnel is now: every puff at its own fixed age.
      const n = run.underWay ? SMOKE_N : 8;
      for (let i = 0; i < n; i++) lay(top.e, top.n, top.h, ((i + 0.5) / n) * SMOKE_LIFE * (run.underWay ? 1 : 0.5), wind.e, wind.n, run.underWay ? 1 : 0.6);
    } else {
      for (const puff of this.puffs) lay(puff.e, puff.n, puff.h, now - puff.t, puff.we, puff.wn, 1);
    }
    this.smoke.count = k;
    this.smoke.instanceMatrix.needsUpdate = k > 0;
  }
}
