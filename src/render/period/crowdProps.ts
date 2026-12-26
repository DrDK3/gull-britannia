import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONTRABASS } from './band';
import type { CrowdProp, PropId } from './crowd';
import { mergeParts, type Part } from './geom';
import { balalaika, ball, basket, bayan, bucket, clipboard, cone, crabline, cup, fieldGlasses, greatcoatSkirts, own, permit, rod, ropeCoil, satchel, suitcase, tambourine, ticketRack } from './handThings';
import { sweep, type P3 } from './smallShapes';
import { LEAD_RING, streetDog } from './streetDog';

/**
 * Gull Britannia (agent townsfolk): the crowd's things, drawn in one merged mesh: the fisherman's rod and line, a
 * crabbing line, buckets, a ball, a dog and its lead, a cup of tea, an ice cream, a suitcase, a shopping basket, a lookout's
 * field glasses, the garrison's band's balalaikas, bayan, contrabass balalaika and tambourine, and at a checkpoint
 * a travel permit and the sentry's clipboard. Each
 * is built in its holder's frame (x to the right, y up from the feet, facing -z) at the holder's stature, where the
 * hands of src/render/people.ts's poses are: `hold` puts the right hand about 1.0 m up and 0.4 m ahead, `fish` and
 * `lean` both hands about 1.0 m up and 0.45 m ahead.
 */

/** Where the dog stands in its holder's frame: ahead on the right. */
export const DOG_AT: readonly [number, number] = [0.55, -0.88];

/** A thin rod from a to b (a cylinder of radius r). */
function rodBetween(a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 4): THREE.BufferGeometry {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r * 0.6, r, d.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** Parts built about a hand (or a middle), put where it is. */
const put = (list: Part[], x: number, y: number, z: number, turn?: (g: THREE.BufferGeometry) => THREE.BufferGeometry): Part[] => {
  for (const p of list) (turn ? turn(p.geo) : p.geo).translate(x, y, z);
  return list;
};

/**
 * A prop's parts in its holder's frame, at stature 1 (`k` a small seeded variety). Gull Britannia: (things) each is
 * drawn in ./handThings.ts. `held`: the thing stands where its holder does (population.ts), so a basket is in the
 * hand held out, and a case or a bucket is set down at the right foot; otherwise it was given a place of its own
 * beside them (crowd.ts), and a basket there hangs from the hand at the holder's side.
 */
function parts(id: PropId, k: number, low: boolean, held = false): Part[] {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  switch (id) {
    case 'rod':
      return rod([0.19, 1.05, -0.46], [0.24, 2.6, -3.3], low);
    case 'crabline':
      return crabline(low);
    case 'bucket':
      return held ? put(bucket(k, low), 0.42, 0, -0.05) : bucket(k, low);
    case 'ball':
      return ball(k, low);
    case 'dog': {
      // Gull Britannia: (things) ahead on the holder's right (./streetDog.ts), on a lead from the right hand that
      // hangs a little and is clipped at the nape.
      const [x, z] = DOG_AT;
      const out: Part[] = streetDog(k, low).map((p) => own(p.geo.translate(x, 0, z), p.wet ? 'light' : 'load'));
      const [a, b] = [V(0.19, 0.99, -0.42), V(x + LEAD_RING[0], LEAD_RING[1], z + LEAD_RING[2])];
      const lead: P3[] = [0, 0.3, 0.6, 0.85, 1].map((u) => [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 0.16 * u * (1 - u) * 2, a.z + (b.z - a.z) * u]);
      out.push({ geo: sweep(low ? [lead[0]!, lead[2]!, lead[4]!] : lead, () => 0.006, low ? 3 : 4, { caps: false }), role: 'canvas', colour: 0x5a2a1a });
      // The loop of it over the hand.
      if (!low) out.push({ geo: new THREE.TorusGeometry(0.045, 0.006, 4, 9).rotateY(0.5).translate(a.x, a.y - 0.005, a.z), role: 'canvas', colour: 0x5a2a1a });
      return out;
    }
    case 'cup':
      return put(cup(low), 0.19, 0.985, -0.46);
    case 'cone':
      return put(cone(k, low), 0.19, 1.02, -0.45);
    case 'case':
      return held ? put(suitcase(k, low), 0.4, 0, -0.02, (g) => g.rotateY(Math.PI / 2)) : suitcase(k, low);
    case 'basket':
      // On the arm held out before her; or from the hand at her side, which is 0.13 m nearer her than the thing's place.
      return held ? put(basket(k, low), 0.19, 0.995, -0.47) : put(basket(k, low, -0.065), 0.0, 0.83, 0.135, (g) => g.rotateY(Math.PI / 2));
    case 'glasses': {
      // Gull Britannia: (the lead, O-47) a lookout's field glasses, held to the eyes (the people's `watch` pose brings
      // both hands to 1.58 m up and 0.19 m ahead): two barrels with their prism housings, a bridge, and the strap
      // down to the collar. Prismatic service glasses of the time, drawn plain: no maker's mark.
      return put(fieldGlasses(low), 0, 1.6, -0.18);
    }
    // Gull Britannia: (the lead, O-43) the garrison's folk ensemble (./band.ts). Each instrument is built upright in
    // its own frame (the neck up +y, its face towards -z, the way its player faces), turned about z so that the neck
    // leans to the player's left, and put where the `fish` pose has both hands (1.0 m up, 0.45 m ahead).
    // Gull Britannia: (the lead, O-59; owner, 15 Dec 2026: "Please have Travel permits being checked at military
    // checkpoints") a travel permit held out in the right hand (`hold`): a buff form folded in two, the garrison's
    // stamp in its corner, its face to whoever it is held out to. A little larger than life, to be seen from a roof.
    case 'permit':
      return put(permit(low), 0.19, 1.07, -0.47);
    case 'clipboard': {
      // The sentry's clipboard in his right hand, tipped back to be read: the board, the list on it, the clip at its
      // head. (His side is +z: he faces -z.)
      return put(clipboard(low), 0.19, 1.1, -0.42, (g) => g.rotateX(-0.6));
    }
    // Gull Britannia: (crew) worn: a collector's bag at the hip with its strap and the ticket machine on his chest; a
    // greatcoat's skirts. In the right hand: a rack of tickets; a heaving line in its coil.
    case 'satchel':
      return satchel(low);
    case 'greatcoat':
      return greatcoatSkirts(low);
    case 'tickets':
      return put(ticketRack(low), 0.19, 1.04, -0.44, (g) => g.rotateX(-0.5));
    case 'heavingline':
      return put(ropeCoil(low), 0.19, 0.86, -0.43);
    case 'balalaika':
      return strung(0.24, 0.09, 0.42, (58 * Math.PI) / 180, V(0.1, 1.0, -0.27), false, low);
    case 'contrabass':
      // The big one stands on a spike at its lower corner, before the player and to his right (./band.ts).
      return strung(CONTRABASS.r, CONTRABASS.deep, CONTRABASS.neck, CONTRABASS.lean, V(...CONTRABASS.at), true, low);
    case 'bayan': {
      // The button accordion, on the chest: red bellows between two black ends, the buttons pale on each.
      const y = 1.12;
      const z = -0.25;
      const out = put(bayan(low), 0, y, z);
      // The straps over the shoulders.
      for (const sx of [-1, 1]) out.push({ geo: sweep([[sx * 0.13, y + 0.15, z + 0.085], [sx * 0.135, 1.36, -0.1], [sx * 0.14, 1.46, -0.02]], () => 0.016, low ? 3 : 4, { flat: 0.4, caps: false }), role: 'canvas', colour: 0x2a1c12 });
      return out;
    }
    case 'tambourine': {
      // In the right hand (`hold`), its skin to the lawn: a wooden hoop, a pale skin, brass jingles round the rim.
      return put(tambourine(low), 0.19, 1.13, -0.47);
    }
  }
}

/**
 * Gull Britannia: (the lead, O-43) a balalaika of body radius `r` (its three corners' distance from its middle),
 * `deep` front to back, with a neck `neck` long (./handThings.ts), leant `lean` (rad) to the player's left about its
 * middle at `at`. With `spike`, a rod from its lowest corner to the floor (the contrabass).
 */
function strung(r: number, deep: number, neck: number, lean: number, at: THREE.Vector3, spike: boolean, low: boolean): Part[] {
  const out = put(balalaika(r, deep, neck, low), at.x, at.y, at.z, (g) => g.rotateZ(lean));
  if (spike) {
    // The lowest of the two lower corners after the lean, and the floor under it.
    const a = (210 * Math.PI) / 180 + lean;
    const corner = new THREE.Vector3(at.x + Math.cos(a) * r * 0.86, at.y + Math.sin(a) * r * 0.86, at.z);
    out.push({ geo: rodBetween(corner, new THREE.Vector3(corner.x, 0, corner.z), 0.012, 4), role: 'trim', colour: 0x2a2a2c });
  }
  return out;
}

/**
 * Gull Britannia: (the lead, O-82) one thing by itself in its holder's frame, at stature 1: for what moves with its
 * holder (./bandProps.ts: the band's instruments), which cannot be in the one merged mesh.
 */
export function propGeometry(id: PropId, low: boolean, k = 0, held = false): THREE.BufferGeometry {
  return mergeParts(parts(id, k, low, held), true, true);
}

/**
 * Gull Britannia: (the lead, O-79's last part) one held thing in its holder's frame at stature 1, the `i`th of its
 * list, with the same pick among its colours as the merged mesh makes: for ./heldProps.ts, where it goes with its
 * holder.
 */
export function heldGeometry(p: Pick<CrowdProp, 'id' | 'e' | 'n'>, i: number, low: boolean): THREE.BufferGeometry {
  return mergeParts(parts(p.id, Math.abs(Math.floor(p.e * 7.3 + p.n * 3.1)) + i, low), true, true);
}

/**
 * All the crowd's things in one geometry (frame: x east, y m ODN, z = -north), or undefined if there are none.
 * Gull Britannia: (things) `held` says whether a thing's place is its holder's own (see `parts`).
 */
export function crowdPropsGeometry(props: readonly CrowdProp[], low: boolean, held: (p: CrowdProp) => boolean = () => false): THREE.BufferGeometry | undefined {
  if (!props.length) return undefined;
  const geos: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  // (fauna) The dogs in turn, so that the few there are are not all of a kind.
  let dogs = 0;
  props.forEach((p, i) => {
    const k = p.id === 'dog' ? dogs++ : Math.abs(Math.floor(p.e * 7.3 + p.n * 3.1)) + i;
    const g = mergeParts(parts(p.id, k, low, held(p)), true, true);
    q.setFromAxisAngle(up, -p.yaw);
    // Things on the ground are drawn at their own size; things held, at the holder's.
    const s = p.id === 'bucket' || p.id === 'ball' || p.id === 'case' ? 1 : p.scale;
    m.compose(new THREE.Vector3(p.e, p.y, -p.n), q, new THREE.Vector3(s, s, s));
    geos.push(g.applyMatrix4(m));
  });
  return mergeGeometries(geos) ?? undefined;
}
