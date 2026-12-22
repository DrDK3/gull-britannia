/**
 * The batteries' practice rounds as they are seen (the owner, 16 December 2026: "Please enable random testing of SAM
 * missiles against gulls"; O-74). The game runs the practice (src/gull/game/samPractice.ts, samPlay.ts); this lays
 * each site's practice launcher where the game has it (the launcher's turning parts are drawn with the battery,
 * src/render/battery/ buildPracticeLauncher, and stand at rest until laid), hides the rail's round while it is away,
 * and draws the round in flight with its flame and the smoke it leaves, the smoke at the launcher, and where it
 * bursts a cloud of chalk, or a column of spray on the water.
 *
 * (launchers) It lays every launcher of each site where the game has it (instanced a site), the guidance radar's
 * aerial, and lights the control cabin's lamp while the site is awake: a red glow that turns slowly (it swells and
 * fades over LAMP_TURN_S; under reduced motion it is steady).
 *
 * One instanced mesh of puffs for everything; a round and a flame a site; one set of glows for the lamps. Nothing here
 * is in the fixed scenery's solids or in the bake. Under reduced motion there is no flame and nothing flickers: the
 * smoke and the chalk stand where they came and thin.
 */
import * as THREE from 'three';
import type { PracticeDrawn } from '../../render/battery';
import { glowPoints } from './jetsView';
import type { SamBurst } from '../game/samPlay';
import type { SamPractice, SamRun } from '../game/samPractice';
import type { V3 } from '../game/world';

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** Puffs drawn at once, at most. */
const PUFFS = 220;
/** The round's smoke: a puff every this many metres of its way, each lasting this long (s); kept at most. */
const TRAIL_EVERY_M = 5;
const TRAIL_S = 5;
const TRAIL_MOST = 96;
/** The smoke at the launcher: how many puffs, and how long (s). */
const LAUNCH_N = 9;
const LAUNCH_S = 4.5;
/** A burst: how many puffs, how long the chalk and the spray last (s). */
const BURST_N = 12;
const CHALK_S = 5.5;
const SPRAY_S = 2.2;
const SMOKE = new THREE.Color(0xcfccc2);
const LAUNCH = new THREE.Color(0xa9a59a);
const CHALK = new THREE.Color(0xf4f1e6);
const SPRAY = new THREE.Color(0xdfe9ee);
const FORWARD = new THREE.Vector3(0, 0, -1);
/** The lamp: one turn of its shutter (s), and how dim it goes between (0 to 1). Slow: nothing strobes. */
const LAMP_TURN_S = 2.4;
const LAMP_LOW = 0.55;
/** How far out of its glass towards the eye a lamp's glow is drawn (m): more than the glass's radius. */
const LAMP_OUT_M = 0.3;

/** A number from 0 to 1 for a puff, the same every frame (k: which puff; j: which of its numbers). */
function part(k: number, j: number): number {
  const x = Math.sin(k * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

interface Site {
  run: SamRun;
  drawn: PracticeDrawn | undefined;
  flame: THREE.Mesh;
  /** The smoke the round has left: where (the game's metres) and when (the movers' clock). */
  trail: { at: V3; t: number }[];
  /** The last puff left, while the round flies. */
  last: { at: V3; t: number } | undefined;
}

export class SamView {
  readonly group = new THREE.Group();
  private readonly sites: Site[];
  private readonly puffs: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly c = new THREE.Color();
  /** (launchers) The lamps' glows, a point a site (put far below the world when its site sleeps). */
  private readonly lamps: THREE.Points;
  /** Each site's lamp in the scene while lit. */
  private readonly lampAt: (THREE.Vector3 | undefined)[] = [];

  /** `drawn`: each site's practice launcher as the battery drew it (DartScene.practiceLaunchers). */
  constructor(sam: SamPractice, drawn: readonly PracticeDrawn[]) {
    this.group.name = 'sam';
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false });
    this.puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, PUFFS);
    this.puffs.name = 'sam-puffs';
    this.puffs.count = 0;
    this.puffs.frustumCulled = false;
    this.puffs.castShadow = false;
    this.puffs.setColorAt(0, this.c.set(0xffffff));
    this.group.add(this.puffs);
    const flameGeo = new THREE.ConeGeometry(0.34, 3.2, 8, 1, true);
    // Its point aft: the cone's axis along +z (the round flies along −z), its mouth at the tail.
    flameGeo.rotateX(Math.PI / 2);
    flameGeo.translate(0, 0, 1.6);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(sam.runs.length * 3), 3));
    this.lamps = glowPoints(lg, { sizeM: 2.4, minPx: 3, maxPx: 30, colour: 0xff3424, alpha: 1 });
    this.lamps.name = 'sam-lamps';
    // A point is tested for depth at its middle, which is inside the lamp's glass: each is drawn a little out of the
    // glass towards the eye that draws it (the view's, or the water's mirror's).
    const glow = this.lamps.onBeforeRender;
    const toward = new THREE.Vector3();
    this.lamps.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
      const lp = this.lamps.geometry.getAttribute('position') as THREE.BufferAttribute;
      this.lampAt.forEach((at, k) => {
        if (!at) return lp.setXYZ(k, 0, -1e5, 0);
        toward.copy(camera.position).sub(at).setLength(LAMP_OUT_M).add(at);
        lp.setXYZ(k, toward.x, toward.y, toward.z);
      });
      lp.needsUpdate = true;
      glow.call(this.lamps, renderer, scene, camera, geometry, material, group);
    };
    this.lamps.frustumCulled = false;
    this.lamps.visible = false;
    this.group.add(this.lamps);
    this.sites = sam.runs.map((run) => {
      const d = drawn.find((x) => x.site === run.site.id);
      const flame = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide }));
      flame.name = 'sam-flame';
      flame.visible = false;
      this.group.add(flame);
      if (d) this.group.add(d.round);
      return { run, drawn: d, flame, trail: [], last: undefined };
    });
  }

  /** Leave the round's smoke from the last puff to `to`, a puff every few metres, each at the moment it was passed. */
  private layTrail(site: Site, to: V3, clock: number): void {
    const from = site.last;
    if (!from) return;
    const de = to.e - from.at.e;
    const dn = to.n - from.at.n;
    const dh = to.h - from.at.h;
    const d = Math.hypot(de, dn, dh);
    const n = Math.floor(d / TRAIL_EVERY_M);
    for (let j = 1; j <= n; j++) {
      const f = (j * TRAIL_EVERY_M) / d;
      site.trail.push({ at: { e: from.at.e + de * f, n: from.at.n + dn * f, h: from.at.h + dh * f }, t: from.t + (clock - from.t) * f });
      if (site.trail.length > TRAIL_MOST) site.trail.shift();
    }
    if (n > 0) {
      const f = (n * TRAIL_EVERY_M) / d;
      site.last = { at: { e: from.at.e + de * f, n: from.at.n + dn * f, h: from.at.h + dh * f }, t: from.t + (clock - from.t) * f };
    }
  }

  private put(i: number, at: THREE.Vector3, r: number, colour: THREE.Color): number {
    if (i >= PUFFS || r <= 0.01) return i;
    this.m.compose(at, this.q.identity(), this.s.set(r, r * 0.85, r));
    this.puffs.setMatrixAt(i, this.m);
    this.puffs.setColorAt(i, colour);
    return i + 1;
  }

  /**
   * Draw the practice as the game has it. `alpha`: how far between the last step and this; `clock`: the movers' clock
   * (s); `now`: the mission's (the bursts are kept by it). `still`: reduced motion. `wind`: the file's wind (it blows
   * from `fromDeg`), which the smoke and the chalk go with.
   */
  sync(alpha: number, toScene: ToScene, bursts: readonly SamBurst[], now: number, clock: number, still = false, wind?: { speed: number; fromDeg: number }): void {
    const blow = wind ? (wind.fromDeg * Math.PI) / 180 + Math.PI : 0;
    const drift = still || !wind ? 0 : Math.min(3, wind.speed * 0.35);
    const we = Math.sin(blow) * drift;
    const wn = Math.cos(blow) * drift;
    let i = 0;
    let anyLit = false;
    this.sites.forEach((site, k) => {
      const r = site.run;
      const d = site.drawn;
      // Every launcher where it is laid, between the last step and this; the practice round on its rail or not.
      if (d) {
        for (const l of r.lays) {
          const dT = Math.atan2(Math.sin(l.traverse - l.prevTraverse), Math.cos(l.traverse - l.prevTraverse));
          d.lay(l.index, l.prevTraverse + dT * alpha, l.prevElevation + (l.elevation - l.prevElevation) * alpha);
        }
        d.showRail(d.practice, 0, r.onRail);
        d.far.visible = r.onRail;
        d.commit();
        const a = r.aerial;
        const dB = Math.atan2(Math.sin(a.bearing - a.prevBearing), Math.cos(a.bearing - a.prevBearing));
        d.aim(a.prevBearing + dB * alpha, a.prevNod + (a.nod - a.prevNod) * alpha);
      }
      // The lamp: lit while the site is awake, or at practice with a target.
      const lit = !!d?.lamp && (r.wake === 'awake' || r.state === 'tracking' || r.state === 'away');
      if (lit && d?.lamp) {
        this.lampAt[k] = toScene(d.lamp.x, -d.lamp.z, d.lamp.y, this.lampAt[k] ?? new THREE.Vector3());
        anyLit = true;
      } else this.lampAt[k] = undefined;
      // The round in flight: its nose where the game has it, its flame behind, and the smoke it leaves.
      const R = r.round;
      site.flame.visible = false;
      if (d) d.round.visible = false;
      if (R) {
        const e = R.prev.e + (R.pos.e - R.prev.e) * alpha;
        const n = R.prev.n + (R.pos.n - R.prev.n) * alpha;
        const h = R.prev.h + (R.pos.h - R.prev.h) * alpha;
        toScene(e, n, h, this.a);
        toScene(e + R.dir.e, n + R.dir.n, h + R.dir.h, this.b);
        const dir = this.b.sub(this.a).normalize();
        this.q.setFromUnitVectors(FORWARD, dir);
        const len = d?.length ?? 6;
        if (d) {
          d.round.visible = true;
          d.round.position.copy(this.a);
          d.round.quaternion.copy(this.q);
        }
        if (!still) {
          site.flame.visible = true;
          site.flame.position.copy(this.a).addScaledVector(dir, -len);
          site.flame.quaternion.copy(this.q);
          const f = 0.85 + 0.3 * part(Math.floor(clock * 30), k + 1);
          site.flame.scale.set(1, 1, f);
        }
        // A puff of smoke behind its tail every few metres of its way: laid along the line from where the last
        // one was left, so a slow frame (a second, on a software renderer) leaves a whole trail and not one puff.
        const tail = { e: e - R.dir.e * len, n: n - R.dir.n * len, h: h - R.dir.h * len };
        if (!site.last) site.last = { at: r.firedFrom ? { ...r.firedFrom } : tail, t: Math.min(clock, r.firedAt) };
        this.layTrail(site, tail, clock);
      } else if (site.last) {
        // Gone: the smoke goes on to where it burst.
        const end = bursts.filter((x) => x.site === r.site.id).pop();
        if (end) this.layTrail(site, { e: end.at.e - end.dir.e * 2, n: end.at.n - end.dir.n * 2, h: end.at.h - end.dir.h * 2 }, clock);
        site.last = undefined;
      }
      while (site.trail.length && clock - site.trail[0]!.t > TRAIL_S) site.trail.shift();
      site.trail.forEach((p, j) => {
        const age = clock - p.t;
        const life = age / TRAIL_S;
        const id = k * 1000 + j;
        const rad = (0.55 + part(id, 1) * 0.3 + (still ? 0.5 : age * 0.5)) * (life < 0.6 ? 1 : 1 - (life - 0.6) / 0.4);
        toScene(p.at.e + we * age, p.at.n + wn * age, p.at.h + (still ? 0 : age * 0.25), this.v);
        i = this.put(i, this.v, rad, SMOKE);
      });
      // The smoke at the launcher: back from the tail it left, rolling out over the ground, away with the wind.
      const since = clock - r.firedAt;
      if (r.firedFrom && since >= 0 && since < LAUNCH_S) {
        const life = since / LAUNCH_S;
        for (let j = 0; j < LAUNCH_N; j++) {
          const id = k * 77 + j + 500;
          const ang = part(id, 1) * Math.PI * 2;
          const out = still ? 1.2 + part(id, 2) * 2 : (1 + part(id, 2) * 3.2) * (1 - Math.exp(-since * 2.4));
          const rad = (0.6 + part(id, 3) * 0.5 + (still ? 0.6 : since * 0.6)) * (life < 0.65 ? 1 : 1 - (life - 0.65) / 0.35);
          toScene(r.firedFrom.e + Math.sin(ang) * out + we * since, r.firedFrom.n + Math.cos(ang) * out + wn * since, r.firedFrom.h - 0.4 + part(id, 4) * 0.8 + (still ? 0 : since * 0.35), this.v);
          i = this.put(i, this.v, rad, LAUNCH);
        }
      }
    });
    // Where each round burst: a cloud of chalk that swells and thins, or a column of spray on the water.
    bursts.forEach((bst, k) => {
      const since = now - bst.t;
      const lasts = bst.on === 'water' ? SPRAY_S : CHALK_S;
      if (since < 0 || since >= lasts) return;
      const life = since / lasts;
      for (let j = 0; j < BURST_N; j++) {
        const id = k * 57 + j + 100 + Math.floor(bst.t * 10);
        const ang = part(id, 1) * Math.PI * 2;
        const tilt = (part(id, 2) - 0.5) * Math.PI;
        if (bst.on === 'water') {
          const up = still ? 1.5 + part(id, 3) * 3 : Math.max(0, (7 + part(id, 3) * 5) * since - 4.9 * since * since);
          const rad = (0.45 + part(id, 4) * 0.5) * (1 - life * 0.7);
          const spread = 0.6 + part(id, 5) * 1.8;
          toScene(bst.at.e + Math.sin(ang) * spread * (0.4 + life), bst.at.n + Math.cos(ang) * spread * (0.4 + life), bst.at.h + up * 0.6, this.v);
          i = this.put(i, this.v, rad, SPRAY);
        } else {
          const out = still ? 1.6 : (1 + part(id, 3) * 2.6) * (1 - Math.exp(-since * 3));
          const rad = (0.7 + part(id, 4) * 0.6 + (still ? 0.6 : since * 0.45)) * (life < 0.6 ? 1 : 1 - (life - 0.6) / 0.4);
          toScene(
            bst.at.e + Math.sin(ang) * Math.cos(tilt) * out + we * since,
            bst.at.n + Math.cos(ang) * Math.cos(tilt) * out + wn * since,
            bst.at.h + Math.sin(tilt) * out + (still ? 0 : since * 0.2),
            this.v,
          );
          i = this.put(i, this.v, rad, CHALK);
        }
      }
    });
    this.lamps.visible = anyLit;
    if (anyLit) {
      const u = (this.lamps.material as THREE.ShaderMaterial).uniforms;
      u.uAlpha!.value = still ? 0.9 : LAMP_LOW + (1 - LAMP_LOW) * (0.5 + 0.5 * Math.cos((clock * 2 * Math.PI) / LAMP_TURN_S));
    }
    this.puffs.count = i;
    this.puffs.visible = i > 0;
    if (i > 0) {
      this.puffs.instanceMatrix.needsUpdate = true;
      if (this.puffs.instanceColor) this.puffs.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    this.puffs.geometry.dispose();
    (this.puffs.material as THREE.Material).dispose();
    this.lamps.geometry.dispose();
    (this.lamps.material as THREE.Material).dispose();
    for (const s of this.sites) {
      s.flame.geometry.dispose();
      (s.flame.material as THREE.Material).dispose();
      if (s.drawn) this.group.remove(s.drawn.round);
    }
  }
}
