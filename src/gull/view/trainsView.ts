/**
 * Round "trains": the Kingswear branch's trains, gates and moving signal arms, drawn where the game has them
 * (src/gull/game/trains.ts), between the last two steps as everything that moves is. One instanced mesh for each kind
 * of stock (a train is at most seven vehicles), one for the crossing's two gates and one for the two arms that move:
 * eight draws in all, and nothing drawn while no train is about. Windows are dark glass by day and lit from inside
 * after dark (`aPaint` on the models, trainModels.ts); a unit or an engine getting away leaves a little exhaust.
 *
 * Nothing here is in the fixed scenery: the bake never sees it (and `notSolid` names its meshes all the same).
 */
import * as THREE from 'three';
import { Exhaust } from '../../render/railway';
import type { Mover, MoverPose } from '../game/movers';
import { STOCK, type StockKind, type Trains } from '../game/trains';
import { CAR, CARS, isCar } from '../game/carriage';
import { LEAF_OF, armGeometry, gateGeometry, leafGeometry, stockGeometry, stockNearGeometry, type LeafLivery } from './trainModels';
import { TRAIN_NEAR_M, leafInnerGeometry } from './trainInside';

/** (O-46) How far a slam door stands open (rad from shut). */
const DOOR_OPEN_RAD = 1.7;

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** The stock's material: vertex colours, and the windows (`aPaint`) dark glass by day, lit after dark. */
export function stockMaterial(lit: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms['uLit'] = lit;
    shader.vertexShader = 'attribute float aPaint;\nvarying float vWin;\n' + shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvWin = aPaint;');
    shader.fragmentShader =
      'uniform float uLit;\nvarying float vWin;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05, 0.065, 0.08), vec3(0.85, 0.66, 0.38), uLit), vWin);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vWin * uLit * vec3(1.0, 0.74, 0.4);');
  };
  m.customProgramCacheKey = () => 'trains-stock-v1';
  return m;
}

export interface ArmPivot {
  id: string;
  e: number;
  n: number;
  y: number;
  le: number;
  ln: number;
}

export class TrainsView {
  readonly group = new THREE.Group();
  private readonly lit = { value: 0 };
  private readonly meshes = new Map<StockKind, THREE.InstancedMesh>();
  private readonly gates: THREE.InstancedMesh;
  private readonly arms: THREE.InstancedMesh;
  private readonly exhaust = new Exhaust();
  /** (O-46) The carriages' door leaves, one instance a door, by livery: each swings on its hinge with the game's doors. */
  private readonly leaves = new Map<LeafLivery, THREE.InstancedMesh>();
  /** (craft3) The inner faces of the leaves of the carriages near the eye, one mesh for every livery. */
  private readonly linings: THREE.InstancedMesh | undefined;
  private readonly near = new Set<StockKind>();
  /** (trifles) What carries the exhaust off (the scene, m/s): the file's wind, a part of it, as low down as this. */
  readonly blow = new THREE.Vector3();
  private readonly drift = new THREE.Vector3();
  private readonly lineM = new THREE.Matrix4();
  private readonly carM = new THREE.Matrix4();
  private readonly leafM = new THREE.Matrix4();
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly eul = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly v = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);

  constructor(
    private readonly trains: Trains,
    private readonly pivots: readonly ArmPivot[],
    gateLen: number,
  ) {
    this.group.name = 'trains';
    const mat = stockMaterial(this.lit);
    const count = new Map<StockKind, number>();
    for (const m of trains.movers) if (m.kind in STOCK) count.set(m.kind as StockKind, (count.get(m.kind as StockKind) ?? 0) + 1);
    for (const [kind, n] of count) {
      const im = new THREE.InstancedMesh(stockGeometry(kind), mat, n);
      im.name = 'trains';
      im.castShadow = true;
      im.receiveShadow = true;
      im.count = 0;
      im.frustumCulled = false;
      this.meshes.set(kind, im);
      this.group.add(im);
    }
    const doors = new Map<LeafLivery, number>();
    for (const m of trains.movers) if (isCar(m.kind)) doors.set(LEAF_OF[m.kind], (doors.get(LEAF_OF[m.kind]) ?? 0) + 4 * CARS[m.kind].doors.length);
    for (const [livery, n] of doors) {
      const im = new THREE.InstancedMesh(leafGeometry(livery), mat, n);
      im.name = 'trains';
      im.castShadow = true;
      im.count = 0;
      im.frustumCulled = false;
      this.leaves.set(livery, im);
      this.group.add(im);
    }
    const all = [...doors.values()].reduce((a, n) => a + n, 0);
    if (all) {
      this.linings = new THREE.InstancedMesh(leafInnerGeometry(0.05), mat, all);
      this.linings.name = 'trains';
      this.linings.count = 0;
      this.linings.visible = false;
      this.linings.frustumCulled = false;
      this.group.add(this.linings);
    }
    this.gates = new THREE.InstancedMesh(gateGeometry(gateLen), mat, trains.gates.length);
    this.gates.name = 'trains';
    this.gates.castShadow = true;
    this.gates.frustumCulled = false;
    this.group.add(this.gates);
    this.arms = new THREE.InstancedMesh(armGeometry(), mat, Math.max(1, pivots.length));
    this.arms.name = 'trains';
    this.arms.frustumCulled = false;
    this.group.add(this.arms);
    this.group.add(this.exhaust.group);
  }

  private matrixOf(p: MoverPose, toScene: ToScene): THREE.Matrix4 {
    toScene(p.e, p.n, p.h, this.v);
    this.eul.set(p.pitch, -p.heading, 0, 'YXZ');
    this.q.setFromEuler(this.eul);
    return this.m4.compose(this.v, this.q, this.one);
  }

  /** (craft3) The inner face of the leaf just placed (`leafM`): towards the leaf's own −x, or (not `minus`) its +x. */
  private line(minus: boolean): void {
    const im = this.linings;
    if (!im) return;
    this.lineM.makeRotationY(minus ? 0 : Math.PI).setPosition(0, 0, CAR.door / 4);
    im.setMatrixAt(im.count++, this.lineM.premultiply(this.leafM));
  }

  /**
   * Place everything between the last two steps (`alpha`); `dark` 0 day to 1 night; `dt` the frame's seconds; `eye`
   * the camera's place in the scene. (craft3) A kind with a vehicle within TRAIN_NEAR_M of the eye is drawn with its
   * inside (its geometry is swapped: no draw more), and the doors' inner faces with it (one draw).
   */
  sync(alpha: number, toScene: ToScene, dark: number, dt: number, eye?: THREE.Vector3): void {
    const hidden = this.trains.gates[0]?.hidden ?? false;
    this.group.visible = !hidden;
    if (hidden) return;
    this.lit.value = Math.max(0, Math.min(1, (dark - 0.25) / 0.45));
    for (const im of this.meshes.values()) im.count = 0;
    for (const im of this.leaves.values()) im.count = 0;
    if (this.linings) this.linings.count = 0;
    this.near.clear();
    let lead: Mover | undefined;
    for (const m of this.trains.movers) {
      const im = this.meshes.get(m.kind as StockKind);
      if (!im || !m.active) continue;
      m.drawn(alpha, this.pose);
      im.setMatrixAt(im.count++, this.matrixOf(this.pose, toScene));
      const near = !!eye && Math.hypot(eye.x - this.v.x, eye.z - this.v.z) < TRAIN_NEAR_M;
      if (near) this.near.add(m.kind as StockKind);
      if (isCar(m.kind)) {
        // Its doors: the platform side's as far open as the game has them, the other side's shut.
        const lm = this.leaves.get(LEAF_OF[m.kind])!;
        const plan = CARS[m.kind];
        const side = this.trains.platformSide(m);
        this.carM.copy(this.m4);
        for (const sx of [-1, 1]) {
          const turn = sx === side ? sx * this.trains.ajar * DOOR_OPEN_RAD : 0;
          const x = sx * (CAR.width / 2 - CAR.wall / 2);
          for (const d of plan.doors) {
            // A pair of leaves: one hung at each side of the doorway, swinging out and apart.
            this.leafM.makeRotationY(turn).setPosition(x, 0, d - CAR.door / 2 - plan.len / 2);
            lm.setMatrixAt(lm.count++, this.leafM.premultiply(this.carM));
            if (near) this.line(sx > 0);
            this.leafM.makeRotationY(Math.PI - turn).setPosition(x, 0, d + CAR.door / 2 - plan.len / 2);
            lm.setMatrixAt(lm.count++, this.leafM.premultiply(this.carM));
            if (near) this.line(sx < 0);
          }
        }
      }
      if ((m.kind === 'dmu-motor' || m.kind === 'loco') && (!lead || Math.hypot(m.vel.e, m.vel.n) > Math.hypot(lead.vel.e, lead.vel.n))) lead = m;
    }
    for (const [kind, im] of this.meshes) {
      im.instanceMatrix.needsUpdate = true;
      const g = this.near.has(kind) ? stockNearGeometry(kind) : stockGeometry(kind);
      if (im.geometry !== g) im.geometry = g;
    }
    if (this.linings) {
      this.linings.visible = this.linings.count > 0;
      this.linings.instanceMatrix.needsUpdate = true;
    }
    for (const im of this.leaves.values()) im.instanceMatrix.needsUpdate = true;
    this.trains.gates.forEach((g, i) => {
      g.drawn(alpha, this.pose);
      this.gates.setMatrixAt(i, this.matrixOf(this.pose, toScene));
    });
    this.gates.instanceMatrix.needsUpdate = true;
    this.pivots.forEach((p, i) => {
      const a = this.trains.arms[p.id] ?? 0;
      toScene(p.e, p.n, p.y, this.v);
      // Lower quadrant: the arm's free end drops 45° when it is off.
      this.eul.set(0, Math.atan2(p.ln, p.le), (-Math.PI / 4) * a, 'YZX');
      this.q.setFromEuler(this.eul);
      this.arms.setMatrixAt(i, this.m4.compose(this.v, this.q, this.one));
    });
    this.arms.count = this.pivots.length;
    this.arms.instanceMatrix.needsUpdate = true;
    // A little exhaust from a unit or an engine getting away (below 6 m/s and gathering speed).
    let at: THREE.Vector3 | undefined;
    if (lead) {
      const sp = Math.hypot(lead.vel.e, lead.vel.n);
      if (sp > 0.2 && sp < 6) {
        lead.drawn(alpha, this.pose);
        at = toScene(this.pose.e, this.pose.n, this.pose.h + 4.0, new THREE.Vector3());
      }
    }
    this.exhaust.update(dt, at, at ? 4 : 0, true, this.drift.copy(this.blow).setY(0.3));
  }
}
