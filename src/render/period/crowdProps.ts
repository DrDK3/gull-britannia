import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONTRABASS } from './band';
import type { CrowdProp, PropId } from './crowd';
import { mergeParts, type Part } from './geom';

/**
 * Gull Britannia (agent townsfolk): the crowd's things, drawn in one merged mesh: the fisherman's rod and line, a
 * crabbing line, buckets, a ball, a dog and its lead, a cup of tea, an ice cream, a suitcase, a shopping basket, a lookout's
 * field glasses, the garrison's band's balalaikas, bayan, contrabass balalaika and tambourine, and at a checkpoint
 * a travel permit and the sentry's clipboard. Each
 * is built in its holder's frame (x to the right, y up from the feet, facing -z) at the holder's stature, where the
 * hands of src/render/people.ts's poses are: `hold` puts the right hand about 1.0 m up and 0.4 m ahead, `fish` and
 * `lean` both hands about 1.0 m up and 0.45 m ahead.
 */

const BUCKETS = [0xc0392b, 0x2e6db4, 0xe0b52a, 0x3a8a4a];
const DOGS: readonly [number, number][] = [
  [0x6b4a2b, 0xe8dcc8],
  [0x1e1c1a, 0xf0ece4],
  [0xb88a4a, 0xb88a4a],
  [0x8a8580, 0x3a3634],
];

/** A thin rod from a to b (a cylinder of radius r). */
function rodBetween(a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 4): THREE.BufferGeometry {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r * 0.6, r, d.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** A prop's parts in its holder's frame, at stature 1 (`k` a small seeded variety). */
function parts(id: PropId, k: number, low: boolean): Part[] {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  switch (id) {
    case 'rod': {
      const hand = V(0.05, 1.02, -0.45);
      const tip = V(0.2, 2.6, -3.3);
      return [
        { geo: rodBetween(hand.clone().add(V(0, -0.25, 0.3)), tip, 0.018), role: 'trim', colour: 0x4a3a28 },
        { geo: rodBetween(tip, V(tip.x, tip.y - 4.2, tip.z - 0.4), 0.004, 3), role: 'trim', colour: 0xd8d8d0 },
      ];
    }
    case 'crabline':
      return [{ geo: rodBetween(V(0, 0.98, -0.5), V(0, -3.5, -0.75), 0.006, 3), role: 'trim', colour: 0xd8c8a0 }];
    case 'bucket':
      return [
        { geo: new THREE.CylinderGeometry(0.13, 0.1, 0.2, low ? 6 : 9, 1).translate(0, 0.1, 0), role: 'trim', colour: BUCKETS[k % BUCKETS.length]! },
        { geo: new THREE.TorusGeometry(0.12, 0.006, 3, 8, Math.PI).translate(0, 0.2, 0), role: 'trim', colour: 0x888888 },
      ];
    case 'ball':
      return [{ geo: new THREE.SphereGeometry(0.11, 8, 6).translate(0, 0.11, 0), role: 'trim', colour: [0xd23a2a, 0x2a62c4, 0xf2f2ea][k % 3]! }];
    case 'dog': {
      // Ahead on the holder's right, on a lead from the right hand to its collar.
      const [coat, chest] = DOGS[k % DOGS.length]!;
      const x = 0.55;
      const z = -0.85;
      const out: Part[] = [
        { geo: box(0.17, 0.18, 0.5, x, 0.32, z), role: 'trim', colour: coat },
        { geo: box(0.13, 0.13, 0.12, x, 0.46, z - 0.3), role: 'trim', colour: coat },
        { geo: box(0.08, 0.07, 0.1, x, 0.43, z - 0.41), role: 'trim', colour: chest },
        { geo: box(0.13, 0.1, 0.06, x, 0.3, z - 0.2), role: 'trim', colour: chest },
        { geo: rodBetween(V(x, 0.38, z + 0.25), V(x, 0.5, z + 0.42), 0.02, 3), role: 'trim', colour: coat },
        { geo: rodBetween(V(0.19, 0.99, -0.42), V(x, 0.44, z - 0.24), 0.007, 3), role: 'trim', colour: 0x5a2a1a },
      ];
      for (const [dx, dz] of [[-0.06, -0.18], [0.06, -0.18], [-0.06, 0.18], [0.06, 0.18]]) out.push({ geo: box(0.045, 0.24, 0.045, x + dx!, 0.12, z + dz!), role: 'trim', colour: coat });
      for (const dx of [-0.045, 0.045]) out.push({ geo: box(0.04, 0.06, 0.03, x + dx, 0.55, z - 0.28), role: 'trim', colour: coat });
      return out;
    }
    case 'cup':
      return [
        { geo: new THREE.CylinderGeometry(0.04, 0.032, 0.07, 6, 1).translate(0.19, 1.03, -0.45), role: 'trim', colour: 0xf2efe6 },
        { geo: new THREE.CylinderGeometry(0.065, 0.065, 0.01, 7, 1).translate(0.19, 0.99, -0.45), role: 'trim', colour: 0xf2efe6 },
      ];
    case 'cone':
      return [
        { geo: new THREE.ConeGeometry(0.035, 0.12, 6, 1).rotateX(Math.PI).translate(0.19, 1.02, -0.45), role: 'trim', colour: 0xd6a85a },
        { geo: new THREE.SphereGeometry(0.04, 6, 4).translate(0.19, 1.1, -0.45), role: 'trim', colour: [0xf6f0dc, 0xf0c6c8][k % 2]! },
      ];
    case 'case':
      return [
        { geo: box(0.55, 0.4, 0.16, 0, 0.2, 0), role: 'trim', colour: [0x6a4a2a, 0x4a3a2c, 0x7a2a22][k % 3]! },
        { geo: box(0.12, 0.03, 0.03, 0, 0.42, 0), role: 'trim', colour: 0x2a2018 },
      ];
    case 'basket':
      return [{ geo: box(0.34, 0.2, 0.22, 0, 0.72, 0), role: 'trim', colour: 0xa8844e }];
    case 'glasses': {
      // Gull Britannia: (the lead, O-47) a lookout's field glasses, held to the eyes (the people's `watch` pose brings
      // both hands to 1.58 m up and 0.19 m ahead): two barrels with their prism housings, a bridge, and the strap
      // down to the collar. Prismatic service glasses of the time, drawn plain: no maker's mark.
      const out: Part[] = [];
      for (const s of [-1, 1]) {
        out.push({ geo: new THREE.CylinderGeometry(0.021, 0.027, 0.13, low ? 5 : 7, 1).rotateX(Math.PI / 2).translate(s * 0.052, 1.6, -0.215), role: 'trim', colour: 0x1b1d1c });
        out.push({ geo: box(0.07, 0.05, 0.06, s * 0.062, 1.6, -0.165), role: 'trim', colour: 0x232624 });
        out.push({ geo: rodBetween(V(s * 0.09, 1.585, -0.15), V(s * 0.1, 1.44, -0.07), 0.006, 3), role: 'trim', colour: 0x4a3524 });
      }
      out.push({ geo: box(0.05, 0.016, 0.03, 0, 1.6, -0.18), role: 'trim', colour: 0x1b1d1c });
      return out;
    }
    // Gull Britannia: (the lead, O-43) the garrison's folk ensemble (./band.ts). Each instrument is built upright in
    // its own frame (the neck up +y, its face towards -z, the way its player faces), turned about z so that the neck
    // leans to the player's left, and put where the `fish` pose has both hands (1.0 m up, 0.45 m ahead).
    // Gull Britannia: (the lead, O-59; owner, 15 Dec 2026: "Please have Travel permits being checked at military
    // checkpoints") a travel permit held out in the right hand (`hold`): a buff form folded in two, the garrison's
    // stamp in its corner, its face to whoever it is held out to. A little larger than life, to be seen from a roof.
    case 'permit':
      return [
        { geo: box(0.18, 0.125, 0.008, 0.19, 1.07, -0.47), role: 'trim', colour: 0xe6dcb4 },
        { geo: box(0.045, 0.045, 0.014, 0.24, 1.092, -0.47), role: 'trim', colour: 0xa8322a },
      ];
    case 'clipboard': {
      // The sentry's clipboard in his right hand, tipped back to be read: the board, the list on it, the clip at its
      // head. (His side is +z: he faces -z.)
      const tip = (g: THREE.BufferGeometry) => g.rotateX(-0.6).translate(0.19, 1.1, -0.42);
      return [
        { geo: tip(new THREE.BoxGeometry(0.24, 0.33, 0.012)), role: 'trim', colour: 0x6a4a2a },
        { geo: tip(new THREE.BoxGeometry(0.21, 0.28, 0.004).translate(0, -0.012, 0.009)), role: 'trim', colour: 0xf0ece0 },
        { geo: tip(new THREE.BoxGeometry(0.09, 0.03, 0.02).translate(0, 0.15, 0.012)), role: 'trim', colour: 0x8a8d90 },
      ];
    }
    case 'balalaika':
      return balalaika(0.24, 0.09, 0.42, (58 * Math.PI) / 180, V(0.1, 1.0, -0.27), false);
    case 'contrabass':
      // The big one stands on a spike at its lower corner, before the player and to his right (./band.ts).
      return balalaika(CONTRABASS.r, CONTRABASS.deep, CONTRABASS.neck, CONTRABASS.lean, V(...CONTRABASS.at), true);
    case 'bayan': {
      // The button accordion, on the chest: red bellows between two black ends, the buttons pale on each.
      const y = 1.12;
      const z = -0.25;
      const out: Part[] = [
        { geo: box(0.2, 0.33, 0.17, 0, y, z), role: 'trim', colour: 0x7a1f1f },
        { geo: box(0.1, 0.36, 0.19, -0.15, y, z), role: 'trim', colour: 0x16161a },
        { geo: box(0.1, 0.36, 0.19, 0.15, y, z), role: 'trim', colour: 0x16161a },
        { geo: box(0.05, 0.27, 0.012, 0.15, y, z - 0.1), role: 'trim', colour: 0xe8e4d8 },
        { geo: box(0.06, 0.2, 0.012, -0.15, y, z - 0.1), role: 'trim', colour: 0xcfcabb },
      ];
      // The folds of the bellows, and the straps over the shoulders.
      for (const x of [-0.06, 0, 0.06]) out.push({ geo: box(0.012, 0.34, 0.178, x, y, z), role: 'trim', colour: 0x3a0f10 });
      for (const sx of [-1, 1]) out.push({ geo: rodBetween(V(sx * 0.13, y + 0.16, z + 0.06), V(sx * 0.14, 1.46, -0.02), 0.012, 3), role: 'trim', colour: 0x2a1c12 });
      return out;
    }
    case 'tambourine': {
      // In the right hand (`hold`), its skin to the lawn: a wooden hoop, a pale skin, brass jingles round the rim.
      const c = V(0.19, 1.13, -0.47);
      const seg = low ? 8 : 12;
      const out: Part[] = [
        { geo: new THREE.CylinderGeometry(0.13, 0.13, 0.05, seg, 1).rotateX(Math.PI / 2).translate(c.x, c.y, c.z), role: 'trim', colour: 0x8a5a2a },
        { geo: new THREE.CylinderGeometry(0.115, 0.115, 0.054, seg, 1).rotateX(Math.PI / 2).translate(c.x, c.y, c.z), role: 'trim', colour: 0xe8dcc0 },
      ];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.4;
        out.push({ geo: box(0.03, 0.03, 0.02, c.x + Math.sin(a) * 0.132, c.y + Math.cos(a) * 0.132, c.z), role: 'trim', colour: 0xc8b560 });
      }
      return out;
    }
  }
}

/**
 * Gull Britannia: (the lead, O-43) a balalaika of body radius `r` (its three corners' distance from its middle),
 * `deep` front to back, with a neck `neck` long: the three-cornered body with its pale face and dark back, the sound
 * hole, the neck and the head with its pegs, leant `lean` (rad) to the player's left about its middle at `at`. With
 * `spike`, a rod from its lowest corner to the floor (the contrabass).
 */
function balalaika(r: number, deep: number, neck: number, lean: number, at: THREE.Vector3, spike: boolean): Part[] {
  // A three-sided prism on its side: one corner up (the neck's), its faces to -z and +z.
  const prism = (rad: number, d: number, z: number) => new THREE.CylinderGeometry(rad, rad, d, 3, 1).rotateX(-Math.PI / 2).translate(0, 0, z);
  const w = r * 0.15;
  const own: { geo: THREE.BufferGeometry; colour: number }[] = [
    { geo: prism(r, deep * 0.5, deep * 0.25), colour: 0x5a2f18 },
    { geo: prism(r * 0.96, deep * 0.5, -deep * 0.25), colour: 0xd2a25a },
    { geo: new THREE.CylinderGeometry(r * 0.13, r * 0.13, 0.006, 8, 1).rotateX(Math.PI / 2).translate(0, -r * 0.08, -deep * 0.5 - 0.002), colour: 0x1c130c },
    { geo: new THREE.BoxGeometry(w, neck + r * 0.25, w * 0.8).translate(0, r * 0.88 + neck / 2, -deep * 0.2), colour: 0x2e1b10 },
    { geo: new THREE.BoxGeometry(w * 1.7, r * 0.42, w * 0.7).translate(0, r + neck + r * 0.16, -deep * 0.2 + w * 0.2), colour: 0x2e1b10 },
    // The dark corner above the sound hole that every such instrument has.
    { geo: prism(r * 0.3, 0.006, -deep * 0.5 - 0.002).translate(0, r * 0.62, 0), colour: 0x3a1a12 },
  ];
  for (const sx of [-1, 1]) own.push({ geo: new THREE.BoxGeometry(w * 0.6, w * 0.45, w * 0.45).translate(sx * w * 1.1, r + neck + r * 0.2, -deep * 0.2 + w * 0.2), colour: 0xd8d2c0 });
  const out: Part[] = own.map((p) => ({ geo: p.geo.rotateZ(lean).translate(at.x, at.y, at.z), role: 'trim' as const, colour: p.colour }));
  if (spike) {
    // The lowest of the two lower corners after the lean, and the floor under it.
    const a = (210 * Math.PI) / 180 + lean;
    const corner = new THREE.Vector3(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, at.z);
    out.push({ geo: rodBetween(corner, new THREE.Vector3(corner.x, 0, corner.z), 0.012, 4), role: 'trim', colour: 0x2a2a2c });
  }
  return out;
}

/**
 * Gull Britannia: (the lead, O-82) one thing by itself in its holder's frame, at stature 1: for what moves with its
 * holder (./bandProps.ts: the band's instruments), which cannot be in the one merged mesh.
 */
export function propGeometry(id: PropId, low: boolean): THREE.BufferGeometry {
  return mergeParts(parts(id, 0, low));
}

/**
 * Gull Britannia: (the lead, O-79's last part) one held thing in its holder's frame at stature 1, the `i`th of its
 * list, with the same pick among its colours as the merged mesh makes: for ./heldProps.ts, where it goes with its
 * holder.
 */
export function heldGeometry(p: Pick<CrowdProp, 'id' | 'e' | 'n'>, i: number, low: boolean): THREE.BufferGeometry {
  return mergeParts(parts(p.id, Math.abs(Math.floor(p.e * 7.3 + p.n * 3.1)) + i, low));
}

/** All the crowd's things in one geometry (frame: x east, y m ODN, z = -north), or undefined if there are none. */
export function crowdPropsGeometry(props: readonly CrowdProp[], low: boolean): THREE.BufferGeometry | undefined {
  if (!props.length) return undefined;
  const geos: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  props.forEach((p, i) => {
    const k = Math.abs(Math.floor(p.e * 7.3 + p.n * 3.1)) + i;
    const g = mergeParts(parts(p.id, k, low));
    q.setFromAxisAngle(up, -p.yaw);
    // Things on the ground are drawn at their own size; things held, at the holder's.
    const s = p.id === 'bucket' || p.id === 'ball' || p.id === 'case' ? 1 : p.scale;
    m.compose(new THREE.Vector3(p.e, p.y, -p.n), q, new THREE.Vector3(s, s, s));
    geos.push(g.applyMatrix4(m));
  });
  return mergeGeometries(geos) ?? undefined;
}
