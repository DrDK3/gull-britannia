/**
 * What the Section's service leaves at the nest (O-117; game/service.ts KEEPSAKES): the lid of a fish box beside the
 * straw, and on it one small thing for each grade and each tenth order, in the order they are kept. Drawing only:
 * nothing is solid, and none of it is fixed scenery (it is a prop of the mission's, which the bake never sees).
 *
 * Each is drawn as itself, at one and a half to twice its size (a gull's camera is a length and a half behind her), in
 * the matt props' material or in the tin's; the frame is the thing's: y up from what it stands on, metres.
 */
import * as THREE from 'three';
import { shared } from '../../render/dispose';
import { laid, laidRing, layOn, lettering, mix, speck, sweep, tinted, type P3 } from '../../render/period/smallShapes';
import { PAL } from './palette';
import { Mesher, type PropShop } from './props';
import { ball, tube } from './shapes';

/** Brass, steel and tinplate; and glass and glaze. Both keep some of the sky (finish.ts: under 0.55). */
const METAL = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6 }));
const GLAZE = shared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0 }));
METAL.name = 'keepsake-metal';
GLAZE.name = 'keepsake-glaze';

const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
const flat = (y: number) => () => y;
const BRASS = 0xb98f3e;
const STEEL = 0xaeb4b8;

/** The three meshes a thing may put its parts in, each part moved to the thing's place. */
class Tray {
  readonly matt = new Mesher();
  readonly metal = new Mesher();
  readonly glaze = new Mesher();
  at = new THREE.Matrix4();
  private put(m: Mesher, g: THREE.BufferGeometry, c: number | null, o?: THREE.Matrix4, flatShade = false): void {
    m.add(g, c, o ? this.at.clone().multiply(o) : this.at.clone(), flatShade ? { flat: true } : undefined);
  }
  t(g: THREE.BufferGeometry, c: number | null, o?: THREE.Matrix4, f = false): void {
    this.put(this.matt, g, c, o, f);
  }
  m(g: THREE.BufferGeometry, c: number | null, o?: THREE.Matrix4, f = false): void {
    this.put(this.metal, g, c, o, f);
  }
  g(g: THREE.BufferGeometry, c: number | null, o?: THREE.Matrix4, f = false): void {
    this.put(this.glaze, g, c, o, f);
  }
}

/** Worn metal: its colour, darker in patches. */
const worn = (c: number, d = 0.35) => (x: number, y: number, z: number) => mix(c, 0x3d3222, speck(Math.round(x * 260), Math.round(z * 260 + y * 410)) * d);
const turned = (rings: readonly (readonly [number, number])[], seg = 22) => tube('y', rings.map(([y, r]) => [y, r, r] as const), { seg });

const DRAW: Readonly<Record<string, (k: Tray) => void>> = {
  /** A ferry ticket: buff card, a red overprint, two punched holes. */
  ticket: (k) => {
    k.t(new THREE.BoxGeometry(0.088, 0.0016, 0.05), 0xd9c08a, M4(0, 0.001, 0, 0, 0.18, 0.02));
    const o = M4(0, 0.0012, 0, 0, 0.18, 0.02);
    k.t(layOn(lettering('SINGLE', 0.011, 0.19), 0, -0.012, 0.0012, flat(0)), 0x2c2a2a, o);
    k.t(layOn(lettering('0417', 0.012, 0.19), 0.012, 0.012, 0.0012, flat(0)), PAL.red, o);
    for (const x of [-0.031, 0.036]) k.t(laidRing(x, 0.011, 0, 0.0036, 10, 0.0014, flat(0)), 0x2a221a, o);
  },
  /** A tunic button: domed brass, a rope border, a five-pointed badge of nobody's in particular, dents. */
  button: (k) => {
    k.m(tinted(turned([[0, 0.02], [0.002, 0.0235], [0.006, 0.0235], [0.0085, 0.021], [0.0115, 0.014], [0.0125, 0.005], [0.0126, 0.0004]]), worn(BRASS)), null, M4(0, 0, 0, 0.16));
    k.m(new THREE.TorusGeometry(0.0205, 0.0016, 6, 30).rotateX(Math.PI / 2), 0x9a7430, M4(0, 0.0078, 0, 0.16));
    k.m(new THREE.CylinderGeometry(0.0095, 0.0095, 0.003, 4), 0xd0a853, M4(0, 0.0125, 0, 0.16, 0.3), true);
  },
  /** A champagne cork: the mushroom's head, the pressed waist, the wire's marks, one end stained. */
  cork: (k) => {
    k.t(tinted(turned([[0, 0.017], [0.002, 0.019], [0.022, 0.0165], [0.03, 0.0158], [0.034, 0.0195], [0.04, 0.0225], [0.05, 0.0215], [0.055, 0.015], [0.0565, 0.0005]], 18), (x, y, z) => mix(mix(0xc99b63, 0x8a5f36, speck(Math.round(x * 420), Math.round(y * 420 + z * 230)) * 0.7), 0x7b2d2b, y < 0.004 ? 0.6 : 0)), null, M4(0, 0, 0));
    for (let i = 0; i < 4; i++) k.t(new THREE.BoxGeometry(0.0016, 0.021, 0.0016), 0x7d5a35, M4(Math.sin(i * 1.57) * 0.0208, 0.043, Math.cos(i * 1.57) * 0.0208));
  },
  /** A green glass marble, a paler twist inside showing through. */
  marble: (k) => {
    k.g(tinted(new THREE.SphereGeometry(0.0185, 22, 16), (x, y, z) => {
      const a = Math.sin(Math.atan2(z, x) * 2 + y * 190);
      return a > 0.55 ? 0xbfe3b0 : mix(0x1f6b3a, 0x57a86a, 0.5 + 0.5 * a);
    }), null, M4(0, 0.0185, 0, 0.5, 0, 0.4));
  },
  /** An indelible pencil: six sides of red paint, the wood sharpened with a knife, a purple lead, teeth marks. */
  pencil: (k) => {
    const o = M4(0, 0.0068, 0, 0, 0.42, 0);
    k.t(new THREE.CylinderGeometry(0.0068, 0.0068, 0.115, 6).rotateZ(Math.PI / 2), 0xa3281f, o, true);
    k.t(new THREE.CylinderGeometry(0.0021, 0.0068, 0.022, 6).rotateZ(-Math.PI / 2), 0xd9b27a, M4(0, 0.0068, 0, 0, 0.42, 0).multiply(M4(0.0685, 0, 0)), true);
    k.t(new THREE.CylinderGeometry(0.0003, 0.0021, 0.008, 6).rotateZ(-Math.PI / 2), 0x3a2a55, M4(0, 0.0068, 0, 0, 0.42, 0).multiply(M4(0.0835, 0, 0)), true);
    k.m(new THREE.CylinderGeometry(0.0072, 0.0072, 0.009, 12).rotateZ(Math.PI / 2), BRASS, M4(0, 0.0068, 0, 0, 0.42, 0).multiply(M4(-0.056, 0, 0)));
    for (let i = 0; i < 3; i++) k.t(new THREE.BoxGeometry(0.0016, 0.0012, 0.007), 0x6d1a14, M4(0, 0.0068, 0, 0, 0.42, 0).multiply(M4(-0.045 + i * 0.006, 0.006, 0)));
  },
  /** A teaspoon, garrison issue: the bowl, the neck, the handle spreading to a stamped end. */
  teaspoon: (k) => {
    const o = M4(0, 0, 0, 0, -0.3, 0);
    const bowl = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    k.m(tinted(bowl.clone().scale(0.027, 0.0105, 0.0175), worn(STEEL, 0.15)), null, o.clone().multiply(M4(-0.05, 0.012, 0)));
    k.m(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(0.0262, 1, 0.0168), 0x868d92, o.clone().multiply(M4(-0.05, 0.0098, 0)));
    k.m(new THREE.TorusGeometry(1, 0.045, 5, 24).rotateX(Math.PI / 2).scale(0.0268, 0.018, 0.0172), 0xc6ccd0, o.clone().multiply(M4(-0.05, 0.012, 0)));
    const stem: P3[] = [[-0.024, 0.012, 0], [-0.008, 0.0145, 0], [0.03, 0.012, 0], [0.066, 0.0055, 0], [0.076, 0.004, 0]];
    k.m(sweep(stem, (u) => 0.0032 + 0.0046 * Math.max(0, u - 0.45) ** 1.2, 8, { flat: 0.4 }), STEEL, o);
    k.m(laidRing(0.068, 0, 0.002, 0.0032, 4, 0.0092, flat(0)), 0x59606a, o);
  },
  /** A black pawn of turned wood, its base felted, a chip out of the collar. */
  pawn: (k) => {
    k.g(tinted(turned([[0, 0.017], [0.003, 0.0185], [0.008, 0.018], [0.011, 0.0135], [0.016, 0.0125], [0.032, 0.0068], [0.037, 0.0062], [0.039, 0.0112], [0.0415, 0.0112], [0.0435, 0.0062]], 20), (x, y) => mix(0x17120f, 0x3b2a20, speck(Math.round(x * 300), Math.round(y * 300)) * 0.5)), null);
    k.g(ball(0.0108, 0, 0.0525, 0, 1, 1, 1, 16), 0x1b1512);
    k.t(new THREE.CylinderGeometry(0.0168, 0.0168, 0.0012, 18), 0x2f5a3a, M4(0, 0.0006, 0));
  },
  /** An iron key on a loop of string: the bow, the shank, two wards, a tag. */
  key: (k) => {
    const o = M4(0, 0.004, 0, 0, 0.55, 0);
    const iron = 0x4c443c;
    k.m(new THREE.TorusGeometry(0.0145, 0.0034, 7, 20).rotateX(Math.PI / 2), iron, o.clone().multiply(M4(-0.038, 0, 0)));
    k.m(new THREE.CylinderGeometry(0.0035, 0.0035, 0.068, 9).rotateZ(Math.PI / 2), iron, o.clone().multiply(M4(0.011, 0, 0)));
    k.m(new THREE.CylinderGeometry(0.0052, 0.0052, 0.005, 9).rotateZ(Math.PI / 2), iron, o.clone().multiply(M4(-0.017, 0, 0)));
    for (const [x, l] of [[0.03, 0.016], [0.04, 0.02]] as const) k.m(new THREE.BoxGeometry(0.0055, 0.0032, l), iron, o.clone().multiply(M4(x, 0, l / 2)));
    k.t(sweep([[-0.05, 0.001, 0], [-0.062, 0.0015, 0.012], [-0.052, 0.0015, 0.026], [-0.036, 0.0015, 0.024], [-0.034, 0.002, 0.012]], () => 0.0012, 5), 0xc8b58a, o);
    k.t(laid([[-0.06, 0.024], [-0.03, 0.026], [-0.032, 0.046], [-0.062, 0.044]], 2, 2, 0.0002, flat(0)), 0xd7c08c, o);
  },
  /** A sentry's whistle: the barrel, the mouthpiece, the slot, the ring, a bit of its chain. */
  whistle: (k) => {
    const o = M4(0, 0, 0, 0, -0.5, 0);
    k.m(tinted(new THREE.CylinderGeometry(0.0145, 0.0145, 0.022, 20).rotateX(Math.PI / 2), worn(0xc0a24e, 0.25)), null, o.clone().multiply(M4(-0.012, 0.0145, 0)));
    k.m(new THREE.BoxGeometry(0.042, 0.0095, 0.0185), 0xb89945, o.clone().multiply(M4(0.018, 0.0225, 0)));
    k.m(new THREE.BoxGeometry(0.007, 0.0014, 0.016), 0x1d1a14, o.clone().multiply(M4(0.006, 0.0278, 0)));
    k.m(new THREE.TorusGeometry(0.0055, 0.0011, 6, 14), 0x8d8f90, o.clone().multiply(M4(-0.031, 0.0145, 0)));
    for (let i = 0; i < 6; i++) k.m(new THREE.TorusGeometry(0.0034, 0.0009, 5, 10), 0x8d8f90, o.clone().multiply(M4(-0.037 - i * 0.0052, 0.0036 + Math.max(0, 0.007 - i * 0.004), i * 0.002, i % 2 ? 0.2 : 1.5)));
  },
  /** A medal of somebody else's: a gilt disc with a clock's face on it, on a striped ribbon with its pin. */
  medal: (k) => {
    const o = M4(0, 0, 0, 0, 0.2, 0);
    const stripes = [0x274a7c, 0xe4dfcf, 0xa3281f, 0xe4dfcf, 0x274a7c];
    stripes.forEach((c, i) => k.t(new THREE.BoxGeometry(0.0062, 0.0016, 0.044), c, o.clone().multiply(M4(-0.0124 + i * 0.0062, 0.0028, -0.026, 0.03))));
    k.m(new THREE.BoxGeometry(0.036, 0.0034, 0.0058), BRASS, o.clone().multiply(M4(0, 0.0036, -0.0495)));
    k.m(new THREE.TorusGeometry(0.0048, 0.0012, 6, 14).rotateX(Math.PI / 2), BRASS, o.clone().multiply(M4(0, 0.0032, 0)));
    k.m(tinted(turned([[0, 0.0195], [0.001, 0.021], [0.0036, 0.021], [0.0046, 0.019], [0.0038, 0.0178], [0.0038, 0.0002]], 28), worn(0xcfa040, 0.2)), null, o.clone().multiply(M4(0, 0, 0.024)));
    for (let i = 0; i < 12; i++) k.m(new THREE.BoxGeometry(0.0012, 0.0012, i % 3 ? 0.0024 : 0.0042), 0x6f5218, o.clone().multiply(M4(0, 0.0044, 0.024, 0, (i * Math.PI) / 6, 0)).multiply(M4(0, 0, -0.0142)));
    k.m(new THREE.BoxGeometry(0.0014, 0.0014, 0.0112), 0x5c4413, o.clone().multiply(M4(0, 0.005, 0.0195)));
    k.m(new THREE.BoxGeometry(0.0078, 0.0014, 0.0014), 0x5c4413, o.clone().multiply(M4(0.0035, 0.005, 0.024)));
  },
  /** A square glass inkwell with its brass collar, the ink half way up it, a stain down one side. */
  inkwell: (k) => {
    const o = M4(0, 0, 0, 0, 0.35, 0);
    k.g(tube('y', [[0, 0.024, 0.024], [0.002, 0.0262, 0.0262], [0.02, 0.0262, 0.0262]], { seg: 28, sq: 7 }), 0x16204a, o);
    k.g(tube('y', [[0.02, 0.0262, 0.0262], [0.036, 0.0258, 0.0258], [0.041, 0.022, 0.022], [0.043, 0.0135, 0.0135], [0.047, 0.0135, 0.0135]], { seg: 28, sq: 7 }), 0x9fc0bd, o);
    k.m(new THREE.CylinderGeometry(0.0152, 0.0152, 0.007, 20), BRASS, o.clone().multiply(M4(0, 0.0485, 0)));
    k.m(new THREE.CylinderGeometry(0.0095, 0.0095, 0.0006, 16), 0x0b0e1c, o.clone().multiply(M4(0, 0.0522, 0)));
    k.m(turned([[0, 0.0155], [0.004, 0.0155], [0.0085, 0.011], [0.01, 0.0003]], 20), 0xa57e33, o.clone().multiply(M4(-0.0205, 0.056, 0, 0, 0, 1.25)));
  },
  /** An egg cup, white with two blue bands and a blue rim, a hairline crack down it. */
  eggcup: (k) => {
    const g = turned([[0, 0.0175], [0.002, 0.0195], [0.005, 0.0185], [0.009, 0.0085], [0.015, 0.0072], [0.02, 0.0095], [0.026, 0.018], [0.036, 0.0232], [0.047, 0.0236], [0.0482, 0.0225], [0.047, 0.0214], [0.036, 0.0205], [0.028, 0.013], [0.027, 0.0004]], 26);
    k.g(tinted(g, (x, y, z) => {
      const r = Math.hypot(x, z);
      if (y > 0.0465 || (r > 0.0205 && y > 0.0355 && y < 0.0385) || (y < 0.0035 && r > 0.0185)) return 0x27508f;
      return Math.abs(Math.atan2(z, x) - 1.1 - Math.sin(y * 300) * 0.05) < 0.03 && r > 0.012 ? 0x8a8578 : 0xf0eee6;
    }), null);
  },
  /** A pocket watch lying open on its back: silver case, white dial, blued hands at five to one, its chain. */
  watch: (k) => {
    const o = M4(0, 0, 0, 0, -0.25, 0);
    k.m(tinted(turned([[0, 0.02], [0.002, 0.0245], [0.006, 0.0268], [0.01, 0.026], [0.0115, 0.0238], [0.0105, 0.0225]], 32), worn(0xb9b7ac, 0.15)), null, o);
    k.g(new THREE.CylinderGeometry(0.0228, 0.0228, 0.0008, 32), 0xf4f0e2, o.clone().multiply(M4(0, 0.0104, 0)));
    for (let i = 0; i < 12; i++) k.g(new THREE.BoxGeometry(0.0013, 0.0007, i % 3 ? 0.003 : 0.0052), 0x22242c, o.clone().multiply(M4(0, 0.0111, 0, 0, (i * Math.PI) / 6, 0)).multiply(M4(0, 0, -0.0185)));
    for (const [a, l, w] of [[(55 / 60) * 2 * Math.PI, 0.0165, 0.0011], [(12.92 / 12) * 2 * Math.PI, 0.0108, 0.0018]] as const) k.g(new THREE.BoxGeometry(w, 0.0007, l), 0x25305e, o.clone().multiply(M4(0, 0.0116, 0, 0, -a, 0)).multiply(M4(0, 0, -l / 2)));
    k.m(new THREE.CylinderGeometry(0.0036, 0.0036, 0.008, 10).rotateX(Math.PI / 2), 0x9d9a8e, o.clone().multiply(M4(0, 0.0062, -0.0305)));
    k.m(new THREE.TorusGeometry(0.0075, 0.0013, 6, 18).rotateX(Math.PI / 2), 0x9d9a8e, o.clone().multiply(M4(0, 0.0062, -0.0405)));
    for (let i = 0; i < 9; i++) k.m(new THREE.TorusGeometry(0.0036, 0.0009, 5, 10), 0x9d9a8e, o.clone().multiply(M4(0.004 + i * 0.0058, 0.0024, -0.0475 - Math.sin(i * 0.55) * 0.004, i % 2 ? 0.25 : 1.5)));
  },
};
/** The kinds this file draws, for the test that holds it to the ladder. */
export const DRAWN_KEEPSAKES: readonly string[] = Object.keys(DRAW);

/** How much over its own size a thing is drawn. */
const UP = 1.9;
/** Each thing's own place on the lid (m from its middle) and turn: it is put there the day it comes, and stays. */
const PLACE: Readonly<Record<string, readonly [x: number, z: number, turn: number]>> = {
  ticket: [0.02, 0.12, 0.1],
  button: [-0.13, 0.1, 0],
  cork: [0.16, 0.0, 0.4],
  marble: [-0.24, 0.16, 0],
  pencil: [0.29, 0.15, -0.35],
  teaspoon: [-0.4, -0.12, 0.2],
  pawn: [0.02, -0.02, 0],
  key: [0.33, -0.12, -0.45],
  whistle: [-0.41, 0.12, 0.3],
  medal: [-0.13, -0.1, 0.1],
  inkwell: [0.12, -0.13, 0.2],
  eggcup: [0.48, 0.0, 0],
  watch: [-0.29, 0.03, 0.3],
};

/** The box's lid: five weathered boards on two battens, the port's stencil on it, nail heads. */
function lid(k: Tray): void {
  k.at = new THREE.Matrix4();
  for (const x of [-0.4, 0.4]) k.t(new THREE.BoxGeometry(0.06, 0.028, 0.42), 0x6f6350, M4(x, 0.014, 0));
  for (let i = 0; i < 5; i++) {
    const z = -0.172 + i * 0.086;
    const g = new THREE.BoxGeometry(1.14 - speck(i, 3) * 0.03, 0.016, 0.081, 24, 1, 3);
    const p = g.getAttribute('position');
    // Weathered: each board a little cupped, and grey along the grain.
    for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) + 0.0016 * Math.sin(p.getX(j) * 5 + i * 2) + (p.getZ(j) / 0.04) ** 2 * 0.0012);
    g.computeVertexNormals();
    k.t(tinted(g, (x, _y, z1) => mix(mix(0xa9997c, 0x7d705a, speck(Math.round(z1 * 300) + i * 7, Math.round(x * 7))), 0x5d5344, speck(Math.round(x * 24), i * 5 + Math.round(z1 * 120)) > 0.86 ? 0.5 : 0)), null, M4((speck(i, 1) - 0.5) * 0.012, 0.036, z, 0, (speck(i, 2) - 0.5) * 0.008, 0));
    for (const x of [-0.41, -0.39, 0.39, 0.41]) k.m(new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 7), 0x5a4a3c, M4(x, 0.0455, z + (x > 0 ? 0.012 : -0.012)));
  }
}

/** The lid with what is held on it. `ids` as game/service.ts keeps them. */
export function buildKeepsakes(ids: readonly string[], shop: PropShop): THREE.Group {
  const g = new THREE.Group();
  g.name = 'keepsakes';
  const k = new Tray();
  lid(k);
  for (const id of ids) {
    const draw = DRAW[id];
    const at = PLACE[id];
    if (!draw || !at) continue;
    k.at = M4(at[0], 0.045, at[1], 0, at[2], 0).multiply(new THREE.Matrix4().makeScale(UP, UP, UP));
    draw(k);
  }
  for (const [m, material, name] of [[k.matt, shop.material, 'keepsakes-matt'], [k.metal, METAL, 'keepsakes-metal'], [k.glaze, GLAZE, 'keepsakes-glaze']] as const) {
    if (!m.vertices) continue;
    const mesh = new THREE.Mesh(m.build(), material);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = m === k.matt;
    g.add(mesh);
  }
  return g;
}
