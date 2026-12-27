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
import { bowWave, foamMaterial, runWash } from '../../render/afloat/bowWave';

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

/** (ships2) Her waterline as she is drawn (paddlers1967.ts, steamer1967's shell at the water): half-breadth and station, m. */
const DUKE_WATERLINE: readonly (readonly [number, number])[] = [
  [0.05, -25.4], [0.49, -24], [1.16, -22], [1.77, -20], [2.53, -17], [3.23, -13], [3.52, -8.5], [3.52, 0], [3.51, 9], [3.3, 14], [2.89, 18], [2.48, 20], [1.67, 22],
]

interface Puff {
  /** Where it left the funnel (e, n, h) and when (the mission's clock); the wind it left in (m/s). */
  e: number;
  n: number;
  h: number;
  t: number;
  we: number;
  wn: number;
  /** Its own three numbers (0 to 1), so that no two puffs are alike and the trail is no string of beads. */
  a: number;
  b: number;
  c: number;
}

/** Coal smoke as it leaves the funnel, and thinned out by the air at the end of its life. */
const SMOKE_NEW = new THREE.Color(0x35322f);
const SMOKE_OLD = new THREE.Color(0xa7a49f);
/** A number from 0 to 1 for a whole number (a hash: the view keeps no random stream). */
const frac = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** (ships) A puff's picture: a dozen soft lobes in a ring about a denser middle, fading to nothing at its edge. */
function puffTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  for (let k = 0; k < 15; k++) {
    const a = k * 2.4;
    const d = k < 3 ? 6 * k : 20 + 16 * frac(k, 5);
    const [x, y, r] = [64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 15 + 11 * frac(k, 7) + (k < 3 ? 12 : 0)];
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    const light = Math.round(232 - (y - 40) * 0.55);
    f.addColorStop(0, `rgba(${light},${light},${light},0.42)`);
    f.addColorStop(0.55, `rgba(${light},${light},${light},0.2)`);
    f.addColorStop(1, `rgba(${light},${light},${light},0)`);
    g.fillStyle = f;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * (ships) The smoke's puffs: each a soft picture turned to the eye, lit as a thing facing the sky (they were faceted
 * balls, which read as grey stones in the air). The instance's matrix gives the place and the size, as before.
 */
// handoff: (enrich3) also the additions' plumes (additionsView.ts), with as many puffs and as thin as they say.
export function smokeMesh(n = SMOKE_N, opacity = 0.8): THREE.InstancedMesh {
  const plane = new THREE.PlaneGeometry(2.5, 2.5);
  const up = plane.getAttribute('normal');
  for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, 1, 0);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: puffTexture(), transparent: true, opacity, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <project_vertex>',
      [
        'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );',
        'mvPosition.xy += position.xy * vec2( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ) );',
        'gl_Position = projectionMatrix * mvPosition;',
      ].join('\n'),
    );
  };
  mat.customProgramCacheKey = () => 'steamer-smoke';
  return new THREE.InstancedMesh(plane, mat, n);
}

export class SteamerView {
  readonly group = new THREE.Group();
  /** (ships) Her paddle wheels, turned with her way through the water. */
  private readonly wheels: THREE.Object3D | undefined;
  private readonly ship: THREE.Group;
  private readonly wash: THREE.Mesh;
  /** (ships2) The same broken water as the river boats' bow waves, lit by the day: plain white, it was two paper strips. */
  private readonly washMat = foamMaterial();
  private readonly bow = bowWave(DUKE_WATERLINE, STEAMER_SIZE.hull);
  private then = -1e9;
  private readonly smoke: THREE.InstancedMesh;
  private readonly puffs: Puff[] = [];
  private next = 0;
  private made = 0;
  private last = -1e9;
  /** The funnel's top this frame, and where it was at the last one drawn (the mission's clock then). */
  private readonly top = { e: 0, n: 0, h: 0 };
  private readonly prevTop = { e: 0, n: 0 };
  private prevNow = -1e9;
  private clock = 0;
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly q = new THREE.Quaternion();
  private readonly m4 = new THREE.Matrix4();
  private readonly tint = new THREE.Color();

  constructor(private readonly run: SteamerRun) {
    this.group.name = 'steamer-run';
    this.ship = buildM5Prop({ id: 'duke', kind: 'paddle_steamer', pos: { e: 0, n: 0, h: 0 }, yaw: 0, data: { name: 'DUKE OF DEVONSHIRE', turning: true } });
    this.wheels = this.ship.getObjectByName('paddle-wheels');
    this.ship.traverse((o) => {
      o.name = 'steamer-run';
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    this.ship.visible = false;
    this.group.add(this.ship);
    this.bow.name = 'steamer-run';
    this.ship.add(this.bow);
    // The wash: a strip each side from the paddle box aft (the model's +z), on the water; turned end for end when she
    // goes astern. Each strip is three quads that thin towards its end (the far ones wider and fainter: one material,
    // so the fading is in the shape: the strip narrows to a point).
    const pos: number[] = [];
    const idx: number[] = [];
    const [uv, col]: [number[], number[]] = [[], []];
    for (const side of [-1, 1]) {
      const x = side * (STEAMER_SIZE.hull / 2 + 1.75);
      const cuts = [0, 0.18, 0.5, 1];
      const half = [WASH_HALF, WASH_HALF * 1.25, WASH_HALF * 0.9, 0.15];
      const base = pos.length / 3;
      for (let i = 0; i < cuts.length; i++) {
        pos.push(x - half[i]!, 0.07, cuts[i]!, x + half[i]!, 0.07, cuts[i]!);
        if (i > 0) idx.push(base + 2 * i - 2, base + 2 * i - 1, base + 2 * i, base + 2 * i - 1, base + 2 * i + 1, base + 2 * i);
        for (const e of [-1, 1]) {
          uv.push(cuts[i]! * 6, (x + e * half[i]!) * 0.3);
          col.push(1, 1, 1, 1 - 0.75 * cuts[i]!);
        }
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    wg.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    wg.setIndex(idx);
    wg.computeVertexNormals();
    this.wash = new THREE.Mesh(wg, this.washMat);
    this.wash.name = 'steamer-run';
    this.wash.visible = false;
    this.wash.renderOrder = 2;
    this.ship.add(this.wash);
    this.smoke = smokeMesh();
    this.smoke.name = 'steamer-run';
    this.smoke.setColorAt(0, SMOKE_NEW); // the colours' attribute is there from the first frame
    this.smoke.count = 0;
    this.smoke.frustumCulled = false;
    this.group.add(this.smoke);
    for (let i = 0; i < SMOKE_N; i++) this.puffs.push({ e: 0, n: 0, h: 0, t: -1e9, we: 0, wn: 0, a: 0.5, b: 0.5, c: 0.5 });
  }

  /** (crew) Her model where it is drawn now, for those aboard (crewView.ts); undefined where she is not. */
  drawn(): THREE.Object3D | undefined {
    return this.ship.visible ? this.ship : undefined;
  }

  /** (ships2) What the water's shader wants of a vessel making headway (gullScene.ts alsoUnderWay), where she is drawn. */
  underWay(): { x: number; z: number; hx: number; hz: number; speed: number; length: number; beam: number; kind: number } | undefined {
    const run = this.run;
    if (!this.ship.visible || run.astern || !(run.v > 0.3)) return undefined;
    const a = -this.ship.rotation.y;
    return { x: this.ship.position.x, z: this.ship.position.z, hx: Math.sin(a), hz: -Math.cos(a), speed: run.v, length: STEAMER_SIZE.length, beam: STEAMER_SIZE.hull, kind: 1 };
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
      this.prevNow = -1e9;
    }
    this.clock = now;
    const run = this.run;
    const about = run.sails && run.ship.solid;
    this.ship.visible = about;
    if (!about) {
      this.smoke.count = 0;
      this.prevNow = -1e9;
      return;
    }
    const p = run.ship.drawn(alpha, this.pose);
    toScene(p.e, p.n, p.h, this.v);
    this.ship.position.copy(this.v);
    this.ship.rotation.set(0, -p.heading, 0);
    // Going ahead the floats under water go aft, so the wheel's top goes forward (−z).
    if (this.wheels) this.wheels.rotation.x = -run.wheel;
    // The wash: longer and whiter with her speed, forward of the boxes when she goes astern.
    const way = Math.min(1, run.v / STEAMER_SPEED.ahead);
    this.wash.visible = way > 0.04;
    if (this.wash.visible) {
      const shimmer = still ? 1 : 0.9 + 0.1 * Math.sin(run.wheel * 3);
      this.wash.scale.set(1, 1, (run.astern ? -1 : 1) * (3 + WASH_LONG * way));
      this.washMat.opacity = (0.35 + 0.5 * way) * shimmer;
      if (this.washMat.map && !still) this.washMat.map.offset.x = (run.astern ? run.wheel : -run.wheel) * 0.22;
    }
    const dt = now - this.then;
    this.then = now;
    runWash(this.bow, run.v, still || !(dt > 0 && dt < 1) ? 0 : dt, run.astern);
    // The smoke.
    const top = this.funnelTop(p, this.top);
    const every = run.underWay ? SMOKE_EVERY : SMOKE_EVERY_LYING;
    if (!still) {
      // Every puff due since the last frame leaves the funnel where it was at its own moment (between the last frame's
      // place and this one's), so the trail is the same at one frame a second as at sixty. After a long gap (a new
      // file, a script that stepped the game without drawing) only what could still be in the air is made, from here.
      const span = now - this.prevNow;
      const known = span > 0 && span < 20;
      for (let t = Math.max(this.last + every, now - SMOKE_LIFE); t <= now; t += every) {
        const u = known ? Math.min(1, Math.max(0, (t - this.prevNow) / span)) : 1;
        const puff = this.puffs[this.next]!;
        puff.e = this.prevTop.e + (top.e - this.prevTop.e) * u;
        puff.n = this.prevTop.n + (top.n - this.prevTop.n) * u;
        puff.h = top.h;
        puff.t = t;
        puff.we = wind.e;
        puff.wn = wind.n;
        const id = ++this.made;
        puff.a = frac(id, 1);
        puff.b = frac(id, 2);
        puff.c = frac(id, 3);
        this.next = (this.next + 1) % SMOKE_N;
        this.last = t;
      }
    }
    this.prevTop.e = top.e;
    this.prevTop.n = top.n;
    this.prevNow = now;
    let k = 0;
    const lay = (e: number, n: number, h: number, age: number, we: number, wn: number, thin: number, ja: number, jb: number, jc: number) => {
      const u = age / SMOKE_LIFE;
      if (u < 0 || u >= 1) return;
      // Up fast out of the funnel, then slowly on; each puff a little to one side of the last, higher or lower, bigger
      // or smaller, and more so as it ages.
      const rise = SMOKE_RISE * (1 - Math.exp(-age / 3.5)) + 0.3 * age + (jb - 0.5) * 3.2 * u;
      const ws = Math.hypot(we, wn) || 1;
      const side = (ja - 0.5) * (1 + 6 * u);
      // It grows as it ages, and in its last quarter thins away to nothing.
      const r = (SMOKE_R0 + (SMOKE_R1 - SMOKE_R0) * Math.sqrt(u)) * (u > 0.75 ? (1 - u) / 0.25 : 1) * thin * (0.7 + 0.6 * jc);
      const drift = age * (0.72 + 0.16 * jc);
      toScene(e + we * drift + (wn / ws) * side, n + wn * drift - (we / ws) * side, h + rise, this.v);
      this.s.set(r, r * (0.62 + 0.3 * jb), r);
      this.m4.compose(this.v, this.q, this.s);
      this.smoke.setMatrixAt(k, this.m4);
      this.smoke.setColorAt(k, this.tint.copy(SMOKE_NEW).lerp(SMOKE_OLD, Math.min(1, u * 1.25)));
      k++;
    };
    if (still) {
      // A standing plume from where the funnel is now: every puff at its own fixed age.
      const n = run.underWay ? SMOKE_N : 8;
      for (let i = 0; i < n; i++) lay(top.e, top.n, top.h, ((i + 0.5) / n) * SMOKE_LIFE * (run.underWay ? 1 : 0.5), wind.e, wind.n, run.underWay ? 1 : 0.6, frac(i, 1), frac(i, 2), frac(i, 3));
    } else {
      for (const puff of this.puffs) lay(puff.e, puff.n, puff.h, now - puff.t, puff.we, puff.wn, 1, puff.a, puff.b, puff.c);
    }
    this.smoke.count = k;
    this.smoke.instanceMatrix.needsUpdate = k > 0;
    if (this.smoke.instanceColor) this.smoke.instanceColor.needsUpdate = k > 0;
  }
}
