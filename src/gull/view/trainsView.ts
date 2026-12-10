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
import { armGeometry, gateGeometry, stockGeometry } from './trainModels';

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** The stock's material: vertex colours, and the windows (`aPaint`) dark glass by day, lit after dark. */
function stockMaterial(lit: { value: number }): THREE.MeshStandardMaterial {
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

  /** Place everything between the last two steps (`alpha`); `dark` 0 day to 1 night; `dt` the frame's seconds. */
  sync(alpha: number, toScene: ToScene, dark: number, dt: number): void {
    const hidden = this.trains.gates[0]?.hidden ?? false;
    this.group.visible = !hidden;
    if (hidden) return;
    this.lit.value = Math.max(0, Math.min(1, (dark - 0.25) / 0.45));
    for (const im of this.meshes.values()) im.count = 0;
    let lead: Mover | undefined;
    for (const m of this.trains.movers) {
      const im = this.meshes.get(m.kind as StockKind);
      if (!im || !m.active) continue;
      m.drawn(alpha, this.pose);
      im.setMatrixAt(im.count++, this.matrixOf(this.pose, toScene));
      if ((m.kind === 'dmu-motor' || m.kind === 'loco') && (!lead || Math.hypot(m.vel.e, m.vel.n) > Math.hypot(lead.vel.e, lead.vel.n))) lead = m;
    }
    for (const im of this.meshes.values()) im.instanceMatrix.needsUpdate = true;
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
    this.exhaust.update(dt, at, at ? 2 : 0, true, new THREE.Vector3(0, 0.3, 0));
  }
}
