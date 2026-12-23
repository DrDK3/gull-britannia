/**
 * Comrade Coco is drawn as a dachshund is built (the owner, 23 December 2026: "improve the graphic fidelity of the
 * Daschund"). The old model was capsules and balls with a cone for a muzzle, and its head, on one joint turned the
 * wrong way, went up when she ate and down when she barked. This holds her proportions, her markings, her feet on
 * the ground, her nose at what she eats, and her skins whole and facing out.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PHASE_PER_M } from '../../src/gull/game/m5dog';
import { COAT_BUTTONS, DOG_COLOURS, DOG_SCALE, EAR_DROP, JOINT, LEG, STRIDE, TRUNK, buildDachshund, coatFrontZ, dogMaterials, footAt, leadClip, noseOf, poseDachshund, sleepingDachshund, trunkAt, type DogPose } from '../../src/gull/view/dachshund';

const T = dogMaterials();
const pose = (doing: string, more: Partial<DogPose> = {}): DogPose => ({ doing, phase: 0, walking: false, barking: false, t: 0.4, ...more });

/** A dog posed and settled, with every matrix worked. */
function settled(p: DogPose, coat = false): THREE.Group {
  const dog = buildDachshund(T, coat);
  for (let i = 0; i < 120; i++) poseDachshund(dog, p, 1 / 30);
  dog.updateMatrixWorld(true);
  return dog;
}

/** Every vertex of her (or of the part named), in the frame she stands in. */
function points(dog: THREE.Object3D, under?: string): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  (under ? dog.getObjectByName(under)! : dog).traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible) return;
    const p = m.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) out.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m.matrixWorld));
  });
  return out;
}

const lowest = (pts: THREE.Vector3[]) => Math.min(...pts.map((p) => p.y));
const linear = (hex: number) => new THREE.Color().setHex(hex, THREE.SRGBColorSpace);

/** A closed skin's volume, signed: positive when its faces look out. */
function volume(g: THREE.BufferGeometry): number {
  const p = g.getAttribute('position');
  let v = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const centre = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute).getCenter(new THREE.Vector3());
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i).sub(centre);
    b.fromBufferAttribute(p, i + 1).sub(centre);
    c.fromBufferAttribute(p, i + 2).sub(centre);
    v += a.dot(b.cross(c)) / 6;
  }
  return v;
}

describe('Comrade Coco, as drawn', () => {
  it('is a dachshund: nearly twice as long as tall, the keel a third of her height off the ground, the ears to below the jaw', () => {
    const length = TRUNK[0]![0] - TRUNK[TRUNK.length - 1]![0];
    const withers = trunkAt(-0.2).top;
    const keel = Math.min(...[-0.2, -0.17, -0.14, -0.1].map((z) => trunkAt(z).under));
    expect(length / withers).toBeGreaterThan(1.7);
    expect(length / withers).toBeLessThan(2.1);
    expect(keel / withers).toBeGreaterThan(0.27);
    expect(keel / withers).toBeLessThan(0.38);
    // The loin is tucked up behind the chest, and the back is level within a centimetre and a half.
    expect(trunkAt(0.09).under - keel).toBeGreaterThan(0.03);
    expect(Math.abs(trunkAt(0.17).top - withers)).toBeLessThan(0.015);
    // The legs are short: the joint a little under half her height. The ears hang to below the jaw's hinge.
    expect(LEG / withers).toBeLessThan(0.5);
    expect(JOINT.ear.y - EAR_DROP).toBeLessThan(JOINT.jaw.y - 0.02);
  });

  it('stands on the ground: every paw on it, nothing of her under it', () => {
    const dog = settled(pose('heel'));
    for (const leg of ['legFL', 'legFR', 'legBL', 'legBR']) {
      const y = lowest(points(dog, leg));
      expect(y, leg).toBeGreaterThan(-0.004);
      expect(y, leg).toBeLessThan(0.006);
    }
    expect(lowest(points(dog))).toBeGreaterThan(-0.004);
  });

  it('is black and tan: a black back, tan on the muzzle, the forechest, the legs and under the tail', () => {
    const dog = settled(pose('heel'));
    const black = linear(DOG_COLOURS.black);
    const tan = linear(DOG_COLOURS.tan);
    const share = (name: string, where: (p: THREE.Vector3) => boolean, part?: string) => {
      let n = 0;
      let t = 0;
      (part ? dog.getObjectByName(name)!.getObjectByName(part)! : dog.getObjectByName(name)!).traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || m.material !== T.fur) return;
        const p = m.geometry.getAttribute('position');
        const c = m.geometry.getAttribute('color');
        for (let i = 0; i < p.count; i++) {
          if (!where(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)))) continue;
          n++;
          const toTan = Math.hypot(c.getX(i) - tan.r, c.getY(i) - tan.g, c.getZ(i) - tan.b);
          const toBlack = Math.hypot(c.getX(i) - black.r, c.getY(i) - black.g, c.getZ(i) - black.b);
          if (toTan < toBlack) t++;
        }
      });
      expect(n, name).toBeGreaterThan(8);
      return t / n;
    };
    // The back and the flanks, black; the breastbone's two patches, tan.
    expect(share('trunk', (p) => p.y > 0.22 && p.z > -0.2 && p.z < 0.22)).toBe(0);
    expect(share('trunk', (p) => p.z < -0.255 && p.y < 0.2 && Math.abs(p.x) > 0.025)).toBeGreaterThan(0.8);
    expect(share('trunk', (p) => p.z > 0.258 && p.y < 0.215)).toBeGreaterThan(0.8);
    // The head: black over the skull, tan down the sides of the muzzle.
    expect(share('skull', (p) => p.z > -0.03 && p.y > 0.03)).toBeLessThan(0.12);
    expect(share('skull', (p) => p.z < -0.11 && p.y < 0)).toBeGreaterThan(0.9);
    // The legs: black at the top, tan at the foot.
    for (const leg of ['legFL', 'legBR']) {
      expect(share(leg, (p) => p.y > 0.01, 'shank'), leg).toBe(0);
      expect(share(leg, (p) => p.y < -0.09, 'shank'), leg).toBeGreaterThan(0.95);
      expect(share(leg, () => true, 'paw'), leg).toBe(1);
    }
  });

  it('puts her nose down to what she eats, and up to bark, with the jaw open', () => {
    const at = (p: DogPose) => {
      const dog = settled(p);
      const nose = noseOf(dog, new THREE.Vector3());
      // The jaw's tip against the upper jaw's, by how far the jaw hangs.
      const jaw = (dog.getObjectByName('jaw') as THREE.Group).rotation.x;
      return { y: nose.y / DOG_SCALE, z: nose.z / DOG_SCALE, jaw, low: lowest(points(dog)) };
    };
    const heel = at(pose('heel'));
    const eat = at(pose('eat'));
    const bark = at(pose('heel', { barking: true }));
    const sniff = at(pose('loose', { walking: true }));
    // At heel her nose is above her back; eating it is within a pasty's height of the ground and ahead of her chest.
    expect(heel.y).toBeGreaterThan(0.3);
    expect(eat.y).toBeLessThan(0.06);
    expect(eat.y).toBeGreaterThan(0.004);
    expect(eat.z).toBeLessThan(TRUNK[TRUNK.length - 1]![0] - 0.04);
    expect(sniff.y).toBeLessThan(0.12);
    expect(bark.y).toBeGreaterThan(heel.y + 0.03);
    expect(bark.jaw).toBeLessThan(-0.2);
    expect(Math.abs(heel.jaw)).toBeLessThan(0.01);
    // In no pose is any of her under the ground.
    for (const p of [eat, bark, sniff]) expect(p.low).toBeGreaterThan(-0.006);
  });

  it('walks by the ground covered: a foot on the ground stays where it was put, and the diagonal pairs go together', () => {
    // A leg's turn is a phase of π; she is on each foot for half of it, and covers the ground under it meanwhile.
    const turn = Math.PI / PHASE_PER_M;
    expect(2 * STRIDE * DOG_SCALE).toBeCloseTo(turn / 2, 6);
    // On the ground the foot goes back as fast as she goes forward; in the air it is lifted and brought forward.
    for (let u = 0.02; u < 0.48; u += 0.02) {
      const a = footAt(u);
      const b = footAt(u + 0.01);
      expect(a.lift).toBe(0);
      expect(((a.ahead - b.ahead) * DOG_SCALE) / (0.01 * turn)).toBeCloseTo(1, 5);
    }
    expect(footAt(0.75).lift).toBeGreaterThan(0.015);
    expect(footAt(0.999).ahead).toBeCloseTo(footAt(0).ahead, 2);
    // As drawn: through a whole turn the sole of a foot on the ground is on the ground, and where it was put.
    const dog = buildDachshund(T);
    let trod = 0;
    for (let k = 0; k < 40; k++) {
      const phase = (k / 40) * Math.PI;
      poseDachshund(dog, pose('heel', { walking: true, phase }), 1 / 60);
      dog.rotation.set(0, 0, 0);
      dog.position.set(0, 0, 0);
      dog.updateMatrixWorld(true);
      const u = [0, 0.5, 0.5, 0].map((d) => (phase / Math.PI + d) % 1);
      ['legFL', 'legFR', 'legBL', 'legBR'].forEach((name, i) => {
        const y = lowest(points(dog, name));
        if (u[i]! < 0.5) {
          trod++;
          expect(Math.abs(y), `${name} at ${k}`).toBeLessThan(0.006 * DOG_SCALE);
        } else if (u[i]! > 0.6 && u[i]! < 0.9) expect(y, `${name} at ${k}`).toBeGreaterThan(0.008);
      });
      // The pairs: fore left with hind right, fore right with hind left.
      const legs = ['legFL', 'legFR', 'legBL', 'legBR'].map((n) => (dog.getObjectByName(n) as THREE.Group).rotation.x);
      expect(legs[0]).toBeCloseTo(legs[3]!, 6);
      expect(legs[1]).toBeCloseTo(legs[2]!, 6);
    }
    expect(trod).toBe(80);
  });

  it('wears her collar on her neck, with the canister at her throat until the film is taken', () => {
    const dog = settled(pose('heel'));
    const can = dog.getObjectByName('can')!;
    expect(can.visible).toBe(true);
    const at = can.getWorldPosition(new THREE.Vector3()).divideScalar(DOG_SCALE);
    // Under her chin, ahead of her forechest, on her centre line.
    expect(Math.abs(at.x)).toBeLessThan(0.001);
    expect(at.z).toBeLessThan(TRUNK[TRUNK.length - 1]![0] - 0.005);
    expect(at.y).toBeGreaterThan(0.22);
    expect(at.y).toBeLessThan(0.32);
    // The lead is clipped at the nape, above the withers and behind the throat.
    const clip = leadClip(dog, new THREE.Vector3()).divideScalar(DOG_SCALE);
    expect(clip.y).toBeGreaterThan(trunkAt(-0.2).top);
    expect(clip.z).toBeGreaterThan(at.z + 0.05);
    poseDachshund(dog, pose('heel', { film: false }), 1 / 30);
    expect(can.visible).toBe(false);
  });

  it('wears the second sitting’s coat over her own shape, closed over the canister until both buttons go', () => {
    const dog = settled(pose('held', { buttons: 2 }), true);
    const coat = points(dog, 'coat').map((p) => p.divideScalar(DOG_SCALE));
    // The coat is proud of her everywhere along it: no point of it inside her trunk's own section.
    for (const p of coat) {
      const t = trunkAt(p.z);
      const up = p.y >= t.mid ? t.top - t.mid : t.mid - t.under;
      expect(Math.hypot(p.x / t.half, (p.y - t.mid) / up), `${p.x.toFixed(3)} ${p.y.toFixed(3)} ${p.z.toFixed(3)}`).toBeGreaterThan(1);
    }
    // Buttoned, the canister is behind the front; the two buttons are on it.
    const can = dog.getObjectByName('can')!.getWorldPosition(new THREE.Vector3()).divideScalar(DOG_SCALE);
    // (The canister hangs 24 mm under its ring, and its caps are 17 mm in radius.)
    expect(coatFrontZ(can.y - 0.024)).toBeLessThan(can.z - 0.0168 - 0.004);
    for (const [i, y] of COAT_BUTTONS.entries()) {
      const b = dog.getObjectByName(`button${i}`)!;
      expect(b.visible).toBe(true);
      expect(b.position.z).toBeCloseTo(coatFrontZ(y) - 0.004, 6);
    }
    const halves = () => ['coatL', 'coatR'].map((n) => (dog.getObjectByName(n) as THREE.Group).rotation.y);
    expect(halves().every((r) => Math.abs(r) < 1e-6)).toBe(true);
    // One button gone, it gapes; both gone, it is open, each half its own way.
    for (let i = 0; i < 60; i++) poseDachshund(dog, pose('held', { buttons: 1 }), 1 / 30);
    expect(dog.getObjectByName('button0')!.visible).toBe(false);
    expect(dog.getObjectByName('button1')!.visible).toBe(true);
    expect(halves()[0]).toBeCloseTo(0.3, 2);
    for (let i = 0; i < 60; i++) poseDachshund(dog, pose('held', { buttons: 0 }), 1 / 30);
    expect(dog.getObjectByName('button1')!.visible).toBe(false);
    expect(halves()[0]).toBeCloseTo(1.15, 2);
    expect(halves()[1]).toBeCloseTo(-1.15, 2);
  });

  it('has whole skins that face out, and costs what one dog should', () => {
    const dog = settled(pose('heel'), true);
    let triangles = 0;
    let meshes = 0;
    dog.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      meshes++;
      const g = m.geometry;
      triangles += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
      // The coat's cloth is open sheets, drawn from both sides.
      if ((m.material as THREE.Material).side === THREE.DoubleSide) return;
      const flat = g.index ? g.toNonIndexed() : g;
      expect(volume(flat), m.name || m.parent!.name).toBeGreaterThan(0);
      const p = flat.getAttribute('position');
      for (let i = 0; i < p.count; i++) expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(true);
    });
    expect(triangles).toBeLessThan(10000);
    expect(meshes).toBeLessThan(34);
  });

  it('sleeps curled on the captain’s cushion in the same colours', () => {
    const g = sleepingDachshund();
    const box = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
    // She lies on the cushion, nose to tail in a ring under 0.4 m across, and no higher than a sleeping dog.
    expect(box.min.y).toBeGreaterThan(-0.002);
    expect(box.min.y).toBeLessThan(0.004);
    expect(box.max.y).toBeLessThan(0.15);
    expect(box.max.x - box.min.x).toBeLessThan(0.42);
    expect(box.max.z - box.min.z).toBeLessThan(0.42);
    expect(volume(g)).toBeGreaterThan(0);
    const c = g.getAttribute('color');
    const tan = linear(DOG_COLOURS.tan);
    const red = linear(DOG_COLOURS.collar);
    let tans = 0;
    let reds = 0;
    for (let i = 0; i < c.count; i++) {
      if (Math.hypot(c.getX(i) - tan.r, c.getY(i) - tan.g, c.getZ(i) - tan.b) < 0.02) tans++;
      if (Math.hypot(c.getX(i) - red.r, c.getY(i) - red.g, c.getZ(i) - red.b) < 0.02) reds++;
    }
    expect(tans / c.count).toBeGreaterThan(0.08);
    expect(tans / c.count).toBeLessThan(0.45);
    expect(reds).toBeGreaterThan(50);
  });
});
