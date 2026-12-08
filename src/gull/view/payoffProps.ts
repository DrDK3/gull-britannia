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
import { BANNER } from '../game/m2';
import type { Prop } from '../game/mission';
import { PAL } from './palette';
import { Mesher, PropShop, STAND_TEXTS, buildSamovar } from './props';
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

/**
 * The field kitchen's sugar (File 1): an enamel bowl, white with a blue rim, heaped with lumps. Its foot at y 0.
 */
function buildSugar(m: Mesher): void {
  const prof = [
    [0.0, 0.0],
    [0.045, 0.0],
    [0.05, 0.008],
    [0.068, 0.04],
    [0.075, 0.062],
    [0.07, 0.064],
    [0.062, 0.042],
    [0.0, 0.034],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  m.add(new THREE.LatheGeometry(prof, 14), PAL.enamel);
  m.add(new THREE.TorusGeometry(0.073, 0.0045, 4, 16).rotateX(Math.PI / 2), PAL.enamelRim, new THREE.Matrix4().makeTranslation(0, 0.063, 0));
  // The lumps, heaped above the rim: two layers, a little askew.
  const lumps: [number, number, number, number][] = [
    [-0.03, 0.05, -0.02, 0.3],
    [0.02, 0.05, -0.03, -0.2],
    [0.035, 0.05, 0.02, 0.5],
    [-0.015, 0.05, 0.035, 0.1],
    [-0.04, 0.05, 0.015, -0.4],
    [0.0, 0.068, 0.0, 0.7],
    [0.025, 0.07, -0.005, 0.2],
    [-0.02, 0.07, 0.012, -0.3],
    [0.005, 0.088, 0.01, 0.4],
  ];
  for (const [x, y, z, r] of lumps) m.add(new THREE.BoxGeometry(0.022, 0.018, 0.022), 0xf6f4ec, new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z));
}

// ------------------------------------------------------------------ File 2: the banner and its guy-rope

const RED = 0x9c1f17;
/** The banner's rows across its depth (0 its top edge, 1 its foot): gold hem, red, red, gold hem. */
const ROWS = [0, 0.06, 0.94, 1] as const;
/** Columns along its length. */
const NU = 40;
/** The lettering's columns, its rows, and its depth as a share of the banner's. */
const NT = 32;
const TEXT_DEPTH = 0.72;
const TEXT_ROWS = [(1 - TEXT_DEPTH) / 2, 1 - (1 - TEXT_DEPTH) / 2] as const;
const ROPE = 0xcbb98f;
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * Where a point of the banner is, `u` along it (0 the fixed north end, 1 the free south end), `v` across it (0 the
 * top edge), `f` of the way down (0 hung, 1 down). Hung, it is a flat cloth under the canopy's front edge. Down, it
 * hangs from its north corner and lies along a line across the deck, over the Adjutant's head and shoulders at about
 * head height, its south end on the boards. On the way it falls as cloth: the free end first, billowing out a little.
 */
function bannerPoint(u: number, v: number, f: number, deck: number, out: THREE.Vector3): THREE.Vector3 {
  const L = BANNER.len;
  const top = deck + BANNER.top;
  // Hung.
  const rx = BANNER.x;
  const ry = top - v * BANNER.depth;
  const rz = -L / 2 + L * u;
  // Down: along a line from the north corner, past the Adjutant (her place: x −0.65, z 0.9 of the stand) to the deck.
  const end = { x: 0.05, z: 4.6 };
  const cx = BANNER.x + (end.x - BANNER.x) * u;
  const cz = -L / 2 + (end.z + L / 2) * u;
  const head = deck + 1.72;
  const cy = u < 0.3 ? top + (head - top) * smooth(u / 0.3) : u < 0.8 ? head - 0.06 * Math.sin(((u - 0.3) / 0.5) * Math.PI) : head + (deck + 0.03 - head) * smooth((u - 0.8) / 0.2);
  // Across: near the fixed corner it still hangs (its depth downwards); along the heads it lies across them and sags.
  const k = smooth(u / 0.18);
  const dx = end.x - BANNER.x;
  const dz = end.z + L / 2;
  const dl = Math.hypot(dx, dz);
  const w = (v - 0.5) * BANNER.depth;
  const sag = 0.28 * (2 * Math.abs(v - 0.5)) ** 2;
  const ax = cx + k * (dz / dl) * w;
  const ay = cy - (1 - k) * v * BANNER.depth - k * sag;
  const az = cz - k * (dx / dl) * w;
  // The free end goes first; it swings out and down a little on its way.
  const fu = smooth((f - 0.35 * (1 - u)) / 0.65);
  const swing = Math.sin(Math.PI * fu) * u;
  return out.set(rx + (ax - rx) * fu - 0.5 * swing, ry + (ay - ry) * fu - 0.35 * swing, rz + (az - rz) * fu);
}

/** A grid of the banner, `cols` columns by `rows`, its triangles facing west when hung (`front`), or east. */
function bannerGrid(cols: number, rows: readonly number[], front: boolean): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const n = (cols + 1) * rows.length;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const idx: number[] = [];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows.length - 1; j++) {
      const a = i * rows.length + j;
      const b = a + rows.length;
      // Hung, u runs south (+z) and v down (−y): (a, a+1, b) faces −x, the road.
      if (front) idx.push(a, a + 1, b, b, a + 1, b + 1);
      else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  g.setIndex(idx);
  return g;
}

/** Vertex colours and uvs for a grid: by row (the cloth), or into the text's cell (the lettering). */
function paintGrid(g: THREE.BufferGeometry, cols: number, rows: readonly number[], colour: (j: number) => number, uv?: (i: number, j: number) => [number, number]): void {
  const n = (cols + 1) * rows.length;
  const c = new Float32Array(n * 3);
  const t = new Float32Array(n * 2);
  const [wu, wv] = PropShop.WHITE;
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j < rows.length; j++) {
      const k = i * rows.length + j;
      COL.setHex(colour(j), THREE.SRGBColorSpace);
      c.set([COL.r, COL.g, COL.b], k * 3);
      t.set(uv ? uv(i, j) : [wu, wv], k * 2);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(t, 2));
}

interface BannerParts {
  deck: number;
  /** The lettering's extent along the banner (u). */
  t0: number;
  t1: number;
  /** The `fall` it is laid out for. */
  shown: number;
}

/** The banner (front, back, lettering), the guy-rope, the peg and its hitch, and the rope run slack once it has gone. */
function buildBanner(shop: PropShop, data: Record<string, unknown> | undefined): THREE.Object3D {
  const deck = (data?.['deck'] as number) ?? 1.6;
  const peg = (data?.['peg'] as number) ?? 0;
  const g = new THREE.Group();
  g.name = 'banner';
  const hem = (j: number) => (j === 0 || j === ROWS.length - 1 ? PAL.gold : RED);
  for (const front of [true, false]) {
    const cloth = bannerGrid(NU, ROWS, front);
    paintGrid(cloth, NU, ROWS, hem);
    const mesh = new THREE.Mesh(cloth, shop.material);
    mesh.name = front ? 'cloth' : 'cloth-back';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    g.add(mesh);
  }
  // The slogan, on the front, in gold letters (the shop's own lettering: the same cell the stand's skirt used).
  const cell = shop.text(STAND_TEXTS[1]);
  const parts: BannerParts = { deck, t0: 0.5, t1: 0.5, shown: -1 };
  if (cell) {
    const th = BANNER.depth * TEXT_DEPTH;
    const tw = Math.min(BANNER.len - 0.6, th * cell.aspect);
    parts.t0 = 0.5 - tw / BANNER.len / 2;
    parts.t1 = 0.5 + tw / BANNER.len / 2;
    const lg = bannerGrid(NT, TEXT_ROWS, true);
    paintGrid(lg, NT, TEXT_ROWS, () => 0xffffff, (i, j) => [cell.uv[0] + (cell.uv[2] - cell.uv[0]) * (i / NT), j === 0 ? cell.uv[3] : cell.uv[1]]);
    const lm = new THREE.Mesh(lg, shop.material);
    lm.name = 'lettering';
    lm.frustumCulled = false;
    g.add(lm);
  }
  g.userData['banner'] = parts;
  // The peg, the hitch on it, and the guy-rope (a unit rod, stretched each frame from the hitch to the corner).
  const pm = new Mesher();
  pm.post(0x2b2b2b, 0.022, 0.026, peg - 0.05, peg + BANNER.knot + 0.12, BANNER.peg.x, BANNER.peg.z, 6);
  pm.add(new THREE.SphereGeometry(0.035, 6, 4), 0x2b2b2b, new THREE.Matrix4().makeTranslation(BANNER.peg.x, peg + BANNER.knot + 0.13, BANNER.peg.z));
  for (const dy of [-0.02, 0.02]) pm.add(new THREE.TorusGeometry(0.034, 0.011, 5, 10), ROPE, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(BANNER.peg.x, peg + BANNER.knot + dy, BANNER.peg.z));
  g.add(meshOf(pm, shop, 'peg'));
  const rm = new Mesher();
  rm.post(ROPE, 0.011, 0.011, 0, 1, 0, 0, 5);
  const rope = meshOf(rm, shop, 'rope');
  rope.position.set(BANNER.peg.x, peg + BANNER.knot, BANNER.peg.z);
  g.add(rope);
  // Run slack: a tail from the peg across the pavement.
  const sm = new Mesher();
  const k0: [number, number, number] = [BANNER.peg.x, peg + BANNER.knot, BANNER.peg.z];
  const k1: [number, number, number] = [BANNER.peg.x + 0.15, peg + 0.03, BANNER.peg.z - 0.4];
  const k2: [number, number, number] = [BANNER.peg.x + 0.55, peg + 0.03, BANNER.peg.z - 1.5];
  sm.rod(ROPE, 0.011, k0, k1, 5).rod(ROPE, 0.011, k1, k2, 5);
  const slack = meshOf(sm, shop, 'slack', false);
  slack.visible = false;
  g.add(slack);
  return g;
}

const P0 = new THREE.Vector3();
const PU = new THREE.Vector3();
const PV = new THREE.Vector3();
const NRM = new THREE.Vector3();

/** Lay out one grid of the banner at `f`, over u0..u1 (`lift` metres off its face, for the lettering). */
function layGrid(mesh: THREE.Mesh, cols: number, rows: readonly number[], u0: number, u1: number, f: number, deck: number, lift: number, flip: boolean): void {
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  const nor = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
  const e = 0.004;
  for (let i = 0; i <= cols; i++) {
    const u = u0 + (u1 - u0) * (i / cols);
    for (let j = 0; j < rows.length; j++) {
      const v = rows[j]!;
      bannerPoint(u, v, f, deck, P0);
      bannerPoint(Math.min(1, u + e), v, f, deck, PU).sub(bannerPoint(Math.max(0, u - e), v, f, deck, W));
      bannerPoint(u, Math.min(1, v + e), f, deck, PV).sub(bannerPoint(u, Math.max(0, v - e), f, deck, W));
      // Hung, du is +z and dv is −y: dv × du is −x, the front.
      NRM.crossVectors(PV, PU).normalize();
      if (flip) NRM.negate();
      const k = i * rows.length + j;
      pos.setXYZ(k, P0.x + NRM.x * lift, P0.y + NRM.y * lift, P0.z + NRM.z * lift);
      nor.setXYZ(k, NRM.x, NRM.y, NRM.z);
    }
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

/** Pose the banner from the game's `fall` (0 hung, 1 down); under reduced motion it is simply hung or down. */
function syncBanner(o: THREE.Object3D, d: Record<string, unknown> | undefined, still: boolean): void {
  const parts = o.userData['banner'] as BannerParts | undefined;
  if (!parts) return;
  let f = (d?.['fall'] as number) ?? 0;
  if (still) f = f > 0 ? 1 : 0;
  if (f === parts.shown) return;
  parts.shown = f;
  const cloth = o.getObjectByName('cloth') as THREE.Mesh | undefined;
  const back = o.getObjectByName('cloth-back') as THREE.Mesh | undefined;
  const letters = o.getObjectByName('lettering') as THREE.Mesh | undefined;
  if (cloth) layGrid(cloth, NU, ROWS, 0, 1, f, parts.deck, 0, false);
  if (back) layGrid(back, NU, ROWS, 0, 1, f, parts.deck, 0, true);
  if (letters) layGrid(letters, NT, TEXT_ROWS, parts.t0, parts.t1, f, parts.deck, 0.012, false);
  // The rope runs out through the hitch with the corner, and is gone in the first moment of the fall.
  const rope = o.getObjectByName('rope');
  const slack = o.getObjectByName('slack');
  if (rope) {
    rope.visible = f < 0.12;
    if (rope.visible) {
      bannerPoint(1, 0, f, parts.deck, V);
      V.sub(rope.position);
      const len = V.length();
      rope.quaternion.setFromUnitVectors(UP, V.divideScalar(len));
      rope.scale.set(1, len, 1);
    }
  }
  if (slack) slack.visible = f > 0;
}

// ------------------------------------------------------------------ the builders, by kind

/** The payoffs' props, or undefined for any other kind. */
export function buildPayoffProp(p: Prop, shop: PropShop): THREE.Object3D | undefined {
  switch (p.kind) {
    case 'friend':
      return buildFriend(shop);
    case 'banner':
      return buildBanner(shop, p.data);
    case 'samovar': {
      // File 2's samovar, on the refreshment table or in the Adjutant's hands (the game moves the prop).
      const g = new THREE.Group();
      g.name = 'samovar';
      const m = new Mesher();
      buildSamovar(m);
      g.add(meshOf(m, shop, 'samovar-mesh'));
      return g;
    }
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
    case 'banner':
      syncBanner(o, p.data, still);
      return true;
    case 'samovar':
      return true;
    default:
      return false;
  }
}

/** The kinds of item drawn here. */
export const PAYOFF_ITEMS = new Set(['mackerel', 'sugar']);

/** One of the payoffs' items, or undefined for any other kind. */
export function buildPayoffItem(kind: string, shop: PropShop): THREE.Object3D | undefined {
  if (!PAYOFF_ITEMS.has(kind)) return undefined;
  const m = new Mesher();
  if (kind === 'mackerel') buildMackerel(m);
  if (kind === 'sugar') buildSugar(m);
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
