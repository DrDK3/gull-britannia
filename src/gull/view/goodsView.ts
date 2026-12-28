/**
 * The goods yard's vehicles (src/gull/game/goodsYard.ts), drawn where the game has them, between the last two steps, as
 * the passenger trains are (./trainsView.ts) and with their shader: one instanced mesh a kind, in a matt paint of its
 * own (a wagon is not varnished). Within NEAR_M of the eye a kind is drawn as its near model, which is made after the
 * title (`later`); until then, and from further off, as its plain one. A kind out of the picture is not drawn.
 *
 * The meshes are named `trains`, which the bake leaves out: they move.
 */
import * as THREE from 'three';
import { later } from '../../render/later';
import { CABIN_PIPE } from '../../render/layout67/goodsYard67';
import { Exhaust } from '../../render/railway';
import { GOODS_STOCK, type GoodsKind, type GoodsYard } from '../game/goodsYard';
import type { MoverPose } from '../game/movers';
import { goodsGeometry, goodsNearGeometry } from './goodsModels';
import { stockGeometry, stockNearGeometry } from './trainModels';
import { stockMaterial } from './trainsView';

const NEAR_M = 55;
type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;
type Kind = GoodsKind | 'loco';

export class GoodsView {
  readonly group = new THREE.Group();
  readonly blow = new THREE.Vector3();
  private readonly lit = { value: 0 };
  private readonly meshes = new Map<Kind, THREE.InstancedMesh>();
  private readonly made = new Set<Kind>();
  private readonly near = new Set<Kind>();
  private readonly exhaust = new Exhaust();
  /** The shunters' cabin's stove (src/render/layout67/goodsYard67.ts), lit all day: a thread of smoke, seen from the yard. */
  private readonly stove = new Exhaust();
  private readonly drift = new THREE.Vector3();
  private readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly eul = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly v = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);

  constructor(private readonly yard: GoodsYard) {
    this.group.name = 'trains';
    const matt = stockMaterial(this.lit);
    matt.roughness = 0.92;
    matt.metalness = 0;
    const gloss = stockMaterial(this.lit);
    const count = new Map<Kind, number>();
    for (const m of yard.movers) count.set(m.kind as Kind, (count.get(m.kind as Kind) ?? 0) + 1);
    for (const [kind, n] of count) {
      const im = new THREE.InstancedMesh(kind === 'loco' ? stockGeometry('loco') : goodsGeometry(kind), kind === 'loco' ? gloss : matt, n);
      im.name = 'trains';
      im.castShadow = true;
      im.receiveShadow = true;
      im.count = 0;
      // Its own sphere, kept to where its vehicles are now (`sync`): out of the picture, it costs nothing.
      im.boundingSphere = new THREE.Sphere();
      this.meshes.set(kind, im);
      this.group.add(im);
    }
    const made = this.made;
    later('goods stock, near', function* () {
      for (const kind of Object.keys(GOODS_STOCK) as GoodsKind[]) {
        goodsNearGeometry(kind);
        made.add(kind);
        yield;
      }
      stockNearGeometry('loco');
      made.add('loco');
    });
    this.group.add(this.exhaust.group, this.stove.group);
  }

  sync(alpha: number, toScene: ToScene, dark: number, dt: number, eye?: THREE.Vector3): void {
    this.lit.value = Math.max(0, Math.min(1, (dark - 0.25) / 0.45));
    for (const im of this.meshes.values()) {
      im.count = 0;
      im.visible = false;
    }
    this.near.clear();
    let at: THREE.Vector3 | undefined;
    for (const m of this.yard.movers) {
      if (!m.solid) continue;
      const kind = m.kind as Kind;
      const im = this.meshes.get(kind)!;
      m.drawn(alpha, this.pose);
      toScene(this.pose.e, this.pose.n, this.pose.h, this.v);
      this.eul.set(this.pose.pitch, -this.pose.heading, 0, 'YXZ');
      this.q.setFromEuler(this.eul);
      im.setMatrixAt(im.count++, this.m4.compose(this.v, this.q, this.one));
      if (eye && eye.distanceTo(this.v) < NEAR_M && this.made.has(kind)) this.near.add(kind);
      // One sphere round every vehicle of the kind.
      const b = im.boundingSphere!;
      if (im.count === 1) b.set(this.v, 11);
      else {
        const d = b.center.distanceTo(this.v);
        if (d + 11 > b.radius) {
          const r = (d + 11 + b.radius) / 2;
          if (d > 0) b.center.lerp(this.v, (r - b.radius) / d);
          b.radius = r;
        }
      }
      im.visible = true;
      // The chimney of whichever engine is working hardest: the shunter as it moves off, the train's engine likewise.
      const sp = Math.hypot(m.vel.e, m.vel.n);
      if ((kind === 'shunter' || (kind === 'loco' && !at)) && sp > 0.15 && sp < 4.5) at = this.v.clone().setY(this.v.y + (kind === 'loco' ? 4.0 : 3.3)).add(new THREE.Vector3(Math.sin(this.pose.heading), 0, -Math.cos(this.pose.heading)).multiplyScalar(kind === 'loco' ? 0 : 1.98));
    }
    for (const [kind, im] of this.meshes) {
      if (!im.count) continue;
      im.instanceMatrix.needsUpdate = true;
      const near = this.near.has(kind);
      const g = kind === 'loco' ? (near ? stockNearGeometry('loco') : stockGeometry('loco')) : near ? goodsNearGeometry(kind) : goodsGeometry(kind);
      if (im.geometry !== g) im.geometry = g;
    }
    const near = eye && CABIN_PIPE.h > 0 && eye.distanceTo(toScene(CABIN_PIPE.e, CABIN_PIPE.n, CABIN_PIPE.h, this.v)) < 220;
    this.stove.update(dt, near ? this.v.clone() : undefined, near ? 1.1 : 0, true, this.drift.copy(this.blow).setY(-0.9));
    this.exhaust.update(dt, at, at ? 3 : 0, true, this.drift.copy(this.blow).setY(0.3));
  }
}
