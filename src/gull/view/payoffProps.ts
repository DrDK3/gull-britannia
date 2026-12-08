/**
 * The payoffs' things (reports/agents/payoffs.md): File 1's friend at the Dorothy May's wheelhouse door and his
 * mackerel, the field kitchen's sugar; File 2's samovar and the banner over the stand with its guy-rope. Each is
 * built in the props' one material (props.ts PropShop: vertex colours, no new materials) and posed each frame from
 * the game's own state (Prop.data), which is all that moves them.
 *
 * Model frame, as props.ts: x to starboard (east at yaw 0), y up from the prop's `pos.h`, z aft (south).
 */
import * as THREE from 'three';
import { FRIEND } from '../game/m1';
import type { Prop } from '../game/mission';
import { PAL } from './palette';
import { Mesher, type PropShop } from './props';
import { place, slab } from './shapes';

const UP = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const COL = new THREE.Color();

/** A mesh of the shop's material. */
function meshOf(m: Mesher, shop: PropShop, name: string, shadow = true): THREE.Mesh {
  const mesh = new THREE.Mesh(m.build(), shop.material);
  mesh.name = name;
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** Linear vertex colours for a geometry, from a function of each vertex (sRGB hex out). */
function paint(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    COL.setHex(f(p.getX(i), p.getY(i), p.getZ(i)), THREE.SRGBColorSpace);
    c[i * 3] = COL.r;
    c[i * 3 + 1] = COL.g;
    c[i * 3 + 2] = COL.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// ------------------------------------------------------------------ File 1: the friend in the wheelhouse

/** The wheelhouse door (props.ts buildBoat, the crabber): its middle, its size, its outboard hinge. */
const DOOR = { x: 0.4, y: 1.83, z: -0.53, w: 0.62, h: 1.66 };
/** His shoulder, inside the wheelhouse: the arm runs from here to the hand. */
const SHOULDER = new THREE.Vector3(0.43, 2.0, -1.0);

/**
 * The friend, of whom an arm is all anyone sees: the wheelhouse door opened on its hinge with the dark of the
 * wheelhouse behind it, a navy jersey sleeve, and a hand. In the boat's frame (the prop stands where she floats).
 */
function buildFriend(shop: PropShop): THREE.Object3D {
  const g = new THREE.Group();
  g.name = 'friend';
  const dark = new Mesher().box(0x121417, DOOR.w - 0.02, DOOR.h - 0.02, 0.01, 0, 0, 0);
  const opening = meshOf(dark, shop, 'doorway', false);
  opening.position.set(DOOR.x, DOOR.y, DOOR.z + 0.018);
  g.add(opening);
  // The door leaf, hinged on its outboard edge: varnished, its window, its handle.
  const leaf = new THREE.Group();
  leaf.name = 'leaf';
  leaf.position.set(DOOR.x + DOOR.w / 2, DOOR.y, DOOR.z + 0.02);
  const lm = new Mesher();
  lm.box(0x6a4529, DOOR.w, DOOR.h, 0.035, -DOOR.w / 2, 0, 0.018);
  lm.box(0x26323b, 0.36, 0.32, 0.02, -DOOR.w / 2, DOOR.h / 2 - 0.42, 0.04);
  lm.box(PAL.brass, 0.03, 0.1, 0.03, -DOOR.w + 0.08, -0.05, 0.05);
  leaf.add(meshOf(lm, shop, 'leaf-mesh'));
  g.add(leaf);
  // The sleeve: a navy gansey, a unit long up its y axis (stretched each frame from the shoulder to the wrist), a
  // ribbed cuff at the end.
  const sm = new Mesher();
  sm.post(PAL.jersey, 0.06, 0.05, 0, 0.93, 0, 0, 10);
  sm.post(PAL.navyDark, 0.052, 0.052, 0.93, 1.0, 0, 0, 10);
  const sleeve = meshOf(sm, shop, 'sleeve');
  g.add(sleeve);
  // The hand, palm down, fingers along +y: palm, four fingers together, a thumb; weathered.
  const hm = new Mesher();
  const skin = PAL.skinRuddy;
  hm.add(new THREE.SphereGeometry(1, 10, 6).scale(0.045, 0.06, 0.022), skin, new THREE.Matrix4().makeTranslation(0, 0.05, 0));
  hm.add(new THREE.CapsuleGeometry(0.02, 0.05, 3, 8).scale(1.6, 1, 0.7), skin, new THREE.Matrix4().makeTranslation(0, 0.12, -0.004));
  hm.add(new THREE.CapsuleGeometry(0.011, 0.035, 3, 6), skin, new THREE.Matrix4().makeRotationZ(-0.7).setPosition(0.045, 0.06, -0.006));
  const hand = meshOf(hm, shop, 'hand');
  g.add(hand);
  sleeve.visible = hand.visible = false;
  return g;
}

/** Pose the friend from the game's data: the door open by `door` (0 to 1), the hand `reach` of the way to the pot. */
function syncFriend(o: THREE.Object3D, d: Record<string, unknown> | undefined, still: boolean): void {
  let door = (d?.['door'] as number) ?? 0;
  let reach = (d?.['reach'] as number) ?? 0;
  // Reduced motion: the door is open or shut, the arm out or in; nothing swings between.
  if (still) {
    door = door > 0.05 ? 1 : 0;
    reach = reach >= 0.5 ? 1 : 0;
  }
  const opening = o.getObjectByName('doorway');
  const leaf = o.getObjectByName('leaf');
  const sleeve = o.getObjectByName('sleeve');
  const hand = o.getObjectByName('hand');
  if (!opening || !leaf || !sleeve || !hand) return;
  opening.visible = leaf.visible = door > 0.02;
  leaf.rotation.y = door * 1.75;
  const out = reach > 0.02;
  sleeve.visible = hand.visible = out;
  if (!out) return;
  const a = FRIEND.doorway;
  const b = FRIEND.overPot;
  // The game's hand is where the things it holds are; the wrist is a little short of it.
  W.set(a.x + (b.x - a.x) * reach, a.y + (b.y - a.y) * reach + 0.02, a.z + (b.z - a.z) * reach);
  V.copy(W).sub(SHOULDER);
  const len = V.length();
  V.divideScalar(len);
  const wrist = W.clone().addScaledVector(V, -0.07);
  sleeve.position.copy(SHOULDER);
  sleeve.quaternion.setFromUnitVectors(UP, V);
  sleeve.scale.set(1, wrist.distanceTo(SHOULDER), 1);
  hand.position.copy(wrist);
  hand.quaternion.setFromUnitVectors(UP, V);
}

/**
 * A mackerel, about 30 cm, lying on its side: silver below, blue-green above with the dark wavy bars a mackerel
 * is known by, a forked tail, a dark eye. Its length along x (head to +x), its flank facing up.
 */
function buildMackerel(m: Mesher): void {
  const L = 0.15;
  const body = new THREE.SphereGeometry(1, 16, 10).scale(L, 0.02, 0.036);
  // Taper the tail end: the body narrows behind the middle.
  const p = body.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    if (x < 0) {
      const k = 1 - 0.55 * Math.pow(-x / L, 1.6);
      p.setY(i, p.getY(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
  }
  body.computeVertexNormals();
  paint(body, (x, y, z) => {
    // The back (towards +z) blue-green with wavy black bars; the belly silver; a dark line along the lateral line.
    if (z > 0.004) {
      const bar = Math.sin(x * 105 + Math.sin(z * 180) * 1.4) > 0.45 && Math.abs(y) > 0.004;
      return bar ? 0x141e24 : 0x2e6b70;
    }
    if (z > -0.002) return 0x58757c;
    return y > 0 ? 0xd6dde0 : 0xc4ccd0;
  });
  m.add(body, null);
  // The tail: a fork of two thin blades.
  const blade = (sz: number) => slab([[-L + 0.02, 0], [-L - 0.06, sz * 0.045], [-L - 0.045, sz * 0.012], [-L - 0.035, 0]], 0.003);
  m.add(blade(1), 0x2a3b42);
  m.add(blade(-1), 0x2a3b42);
  // Fins: two small dorsals on the back, one under.
  m.add(slab([[0.02, 0.03], [-0.03, 0.05], [-0.05, 0.03]], 0.003), 0x2a3b42);
  m.add(slab([[-0.07, 0.025], [-0.1, 0.04], [-0.11, 0.02]], 0.003), 0x2a3b42);
  m.add(slab([[-0.04, -0.03], [-0.08, -0.042], [-0.09, -0.025]], 0.003), 0xb9c2c6);
  // The eye, on the upper flank, and the gill line.
  m.add(new THREE.SphereGeometry(0.009, 8, 6), 0xe9e4cf, new THREE.Matrix4().makeTranslation(0.118, 0.016, 0.006));
  m.add(new THREE.SphereGeometry(0.006, 8, 6), 0x0d0d0e, new THREE.Matrix4().makeTranslation(0.12, 0.022, 0.006));
  m.add(place(new THREE.TorusGeometry(0.03, 0.0025, 3, 10, 1.6), 0.1, 0.016, 0, Math.PI / 2, 0, -0.8), 0x3a4a50);
}

// ------------------------------------------------------------------ the builders, by kind

/** The payoffs' props, or undefined for any other kind. */
export function buildPayoffProp(p: Prop, shop: PropShop): THREE.Object3D | undefined {
  switch (p.kind) {
    case 'friend':
      return buildFriend(shop);
    default:
      return undefined;
  }
}

/** Pose a payoff prop from the game's state; false if it is not one of them. */
export function syncPayoffProp(o: THREE.Object3D, p: Prop, _dt: number, still: boolean): boolean {
  switch (p.kind) {
    case 'friend':
      syncFriend(o, p.data, still);
      return true;
    default:
      return false;
  }
}

/** The kinds of item drawn here. */
export const PAYOFF_ITEMS = new Set(['mackerel']);

/** One of the payoffs' items, or undefined for any other kind. */
export function buildPayoffItem(kind: string, shop: PropShop): THREE.Object3D | undefined {
  if (!PAYOFF_ITEMS.has(kind)) return undefined;
  const m = new Mesher();
  if (kind === 'mackerel') buildMackerel(m);
  const g = new THREE.Group();
  g.name = `item:${kind}`;
  const mesh = meshOf(m, shop, kind, false);
  // Resting on what it lies on (the body is drawn about its middle).
  // A good big one (about 37 cm), so it reads on the pot from the chase camera.
  if (kind === 'mackerel') {
    mesh.scale.setScalar(1.25);
    mesh.position.y = 0.025;
  }
  g.add(mesh);
  return g;
}
