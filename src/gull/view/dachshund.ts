/**
 * Comrade Coco, drawn as a dachshund is built (the owner, 23 December: "improve the graphic fidelity of the Daschund").
 *
 * A standard smooth-haired dachshund, black and tan: nearly twice as long as she is tall, the keel of the chest a
 * third of her height off the ground and ahead of the forelegs, short forearms turned a little in over big paws
 * turned a little out, a long head with hardly a stop, ears set high and hung to below the jaw, the tail carried on
 * from the line of the back. Trunk, neck, head, jaw, ears, tail and legs are skins lofted through cross-sections
 * (shapes.ts `tube`), and her markings are worked into each skin's own vertex colours (`Skin.add` with a mark), so
 * nothing is laid on her and nothing floats.
 *
 * She is jointed where a dog is: the neck at the shoulders and the head on the neck (so her nose goes down to what
 * she eats: the old head, turned the wrong way about its one joint, went up), a jaw that opens to bark, ears that
 * hang as the head tips, a tail in two pieces, four legs. `poseDachshund` sets them from what the game says of her
 * (m5dog.ts): her walk is worked from the ground covered, so a foot on the ground stays where it was put.
 *
 * The frame is hers: −z ahead, +x her right, y up, the ground at y = 0, in metres at life size; `DOG_SCALE` draws her
 * half as large again. Drawing only: where she is, what she does and where her collar is are the game's.
 */
import * as THREE from 'three';
import { PHASE_PER_M } from '../game/m5dog';
import { tube, type Ring } from './shapes';

/** Drawn half as large again as life (the fifth review, S-3: "a few brown pixels at a man's feet"), to read from 20 m. */
export const DOG_SCALE = 1.5;

/** Her colours. Black and tan, not red: a red dog is the deck's and the road's own grey in luminance. */
export const DOG_COLOURS = { black: 0x241b17, tan: 0xb5722f, pad: 0x8a5424, pink: 0xc9666e, collar: 0xc0281c, coat: 0x8a9484, coatEdge: 0x4d5649 } as const;
const C = DOG_COLOURS;

/** The materials she is drawn in. `fur` takes the skins' vertex colours; `wet` is her eyes and her nose. */
export interface DogMaterials {
  fur: THREE.Material;
  wet: THREE.Material;
  brass: THREE.Material;
  coat: THREE.Material;
  coatEdge: THREE.Material;
}

/** A set of her materials (the studio and the tests; File 5 keeps its own with its other props'). */
export function dogMaterials(): DogMaterials {
  return {
    fur: furMaterial(),
    wet: wetMaterial(),
    brass: new THREE.MeshStandardMaterial({ color: 0xd9a93c, roughness: 0.3, metalness: 0.6 }),
    coat: new THREE.MeshStandardMaterial({ color: C.coat, roughness: 0.9, side: THREE.DoubleSide }),
    coatEdge: new THREE.MeshStandardMaterial({ color: C.coatEdge, roughness: 0.9 }),
  };
}

/** A smooth coat has a sheen and no more: at 0.6 the sky is still seen in it a little (finish.ts fades it from 0.55). */
export const furMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
export const wetMaterial = () => new THREE.MeshStandardMaterial({ color: 0x0c0a0a, roughness: 0.16, metalness: 0 });

// ------------------------------------------------------------------ skins

/** How much of the second colour a point takes (0 to 1). */
type Mark = (x: number, y: number, z: number) => number;

/** From 0 at `a` to 1 at `b`, eased; `a` may be the greater. */
const ramp = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const CA = new THREE.Color();
const CB = new THREE.Color();
const V = new THREE.Vector3();
const N = new THREE.Vector3();
const NM = new THREE.Matrix3();

/** Pieces gathered into one geometry with colours at its vertices: one draw for a jointed part. */
class Skin {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];

  /** Add a piece (consumed) in colour `a`, shading to `b` where `mark` says; `m` turns and moves it afterwards. */
  add(geo: THREE.BufferGeometry, a: number, b: number = a, mark?: Mark, m?: THREE.Matrix4): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    CA.setHex(a, THREE.SRGBColorSpace);
    CB.setHex(b, THREE.SRGBColorSpace);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    if (m) NM.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      V.set(p.getX(i), p.getY(i), p.getZ(i));
      N.set(n.getX(i), n.getY(i), n.getZ(i));
      const w = mark ? Math.min(1, Math.max(0, mark(V.x, V.y, V.z))) : 0;
      if (m) {
        V.applyMatrix4(m);
        N.applyMatrix3(NM).normalize();
      }
      this.pos.push(V.x, V.y, V.z);
      this.nor.push(N.x, N.y, N.z);
      this.col.push(CA.r + (CB.r - CA.r) * w, CA.g + (CB.g - CA.g) * w, CA.b + (CB.b - CA.b) * w);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }

  /** Add another skin, turned and moved, with the colours it has. */
  take(other: Skin, m: THREE.Matrix4): this {
    NM.getNormalMatrix(m);
    for (let i = 0; i < other.pos.length; i += 3) {
      V.set(other.pos[i]!, other.pos[i + 1]!, other.pos[i + 2]!).applyMatrix4(m);
      N.set(other.nor[i]!, other.nor[i + 1]!, other.nor[i + 2]!).applyMatrix3(NM).normalize();
      this.pos.push(V.x, V.y, V.z);
      this.nor.push(N.x, N.y, N.z);
      this.col.push(other.col[i]!, other.col[i + 1]!, other.col[i + 2]!);
    }
    return this;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 12) => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))).scale(sx, sy, sz).translate(x, y, z);

// ------------------------------------------------------------------ her shape

/**
 * The trunk's cross-sections from the root of the tail to the breastbone: [z, half-width, the back above the centre,
 * 0, the centre's height, the belly below it]. The back is level at 0.30 to 0.31; the keel is at 0.10, a third of
 * her height, between and ahead of the forelegs; the loin is tucked up behind it.
 */
export const TRUNK: readonly Ring[] = [
  [0.272, 0.012, 0.014, 0, 0.238, 0.014],
  [0.255, 0.045, 0.042, 0, 0.232, 0.045],
  [0.225, 0.066, 0.06, 0, 0.228, 0.066],
  [0.17, 0.08, 0.071, 0, 0.226, 0.078],
  [0.09, 0.077, 0.067, 0, 0.226, 0.076],
  [0.02, 0.08, 0.068, 0, 0.228, 0.086],
  [-0.06, 0.088, 0.071, 0, 0.231, 0.112],
  [-0.14, 0.092, 0.073, 0, 0.234, 0.134],
  [-0.2, 0.088, 0.072, 0, 0.238, 0.136],
  [-0.245, 0.07, 0.062, 0, 0.24, 0.118],
  [-0.272, 0.046, 0.045, 0, 0.24, 0.085],
  [-0.286, 0.016, 0.018, 0, 0.238, 0.035],
];

/** The trunk at `z`: its half-width, the height of the back and of the underline. */
export function trunkAt(z: number): { half: number; top: number; under: number; mid: number } {
  let i = 0;
  while (i < TRUNK.length - 2 && TRUNK[i + 1]![0] > z) i++;
  const a = TRUNK[i]!;
  const b = TRUNK[i + 1]!;
  const t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0])));
  const at = (k: number) => a[k]! + (b[k]! - a[k]!) * t;
  return { half: at(1), top: at(4) + at(2), under: at(4) - at(5), mid: at(4) };
}

/** Where her joints are: the neck on the shoulders, the head on the neck, the jaw and the ears on the head, the tail, the legs. */
export const JOINT = {
  neck: new THREE.Vector3(0, 0.252, -0.215),
  /** In the neck's frame. */
  head: new THREE.Vector3(0, 0.1, -0.074),
  /** In the head's frame. */
  jaw: new THREE.Vector3(0, -0.018, -0.03),
  ear: new THREE.Vector3(0.05, 0.042, 0.004),
  tail: new THREE.Vector3(0, 0.243, 0.262),
  fore: new THREE.Vector3(0.058, 0.14, -0.178),
  hind: new THREE.Vector3(0.058, 0.14, 0.182),
} as const;
/** A leg from its joint to the sole (m). */
export const LEG = 0.14;
/** The tip of her nose, in the head's frame. */
export const NOSE_TIP = new THREE.Vector3(0, -0.004, -0.222);

/** The neck's sections up from the shoulders: [y, half-width, to the nape, 0, the centre's z, to the throat]. */
const NECK: readonly Ring[] = [
  [-0.05, 0.068, 0.07, 0, 0.03, 0.07],
  [0, 0.064, 0.064, 0, 0, 0.066],
  [0.045, 0.054, 0.054, 0, -0.033, 0.056],
  [0.09, 0.047, 0.048, 0, -0.066, 0.05],
  [0.118, 0.04, 0.042, 0, -0.086, 0.042],
];
/** The neck's line: its centre's z at a height in its own frame. */
const neckZ = (y: number) => -0.733 * y;
/** The collar: its middle on the neck, the way the neck runs there, and its two half-axes (across, and fore and aft). */
const COLLAR = { at: new THREE.Vector3(0, 0.062, -0.0455), tilt: Math.atan2(0.1, 0.074), across: 0.054, along: 0.047 } as const;
/** The collar's lowest point at the throat, where the canister hangs, and its highest at the nape, where the lead is clipped (the neck's frame). */
const THROAT = new THREE.Vector3(0, COLLAR.at.y - COLLAR.along * Math.cos(COLLAR.tilt), COLLAR.at.z - COLLAR.along * Math.sin(COLLAR.tilt));
const NAPE = new THREE.Vector3(0, COLLAR.at.y + COLLAR.along * Math.cos(COLLAR.tilt), COLLAR.at.z + COLLAR.along * Math.sin(COLLAR.tilt));

/** The head from the occiput to the nose: [z, half-width, above, 0, the centre's height, below]. The upper jaw is part of it. */
const SKULL: readonly Ring[] = [
  [0.04, 0.014, 0.014, 0, 0.022, 0.014],
  [0.028, 0.04, 0.036, 0, 0.022, 0.04],
  [0, 0.055, 0.047, 0, 0.022, 0.054],
  [-0.035, 0.056, 0.046, 0, 0.02, 0.052],
  [-0.065, 0.047, 0.036, 0, 0.014, 0.044],
  [-0.09, 0.037, 0.028, 0, 0.008, 0.03],
  [-0.125, 0.031, 0.024, 0, 0.003, 0.021],
  [-0.16, 0.027, 0.021, 0, -0.001, 0.018],
  [-0.19, 0.022, 0.018, 0, -0.004, 0.015],
  [-0.207, 0.014, 0.012, 0, -0.005, 0.011],
  [-0.214, 0.004, 0.004, 0, -0.005, 0.004],
];
/** The lower jaw from its hinge, in its own frame. */
const JAW: readonly Ring[] = [
  [0.012, 0.012, 0.004, 0, -0.006, 0.006],
  [0, 0.03, 0.008, 0, -0.005, 0.015],
  [-0.03, 0.032, 0.008, 0, -0.006, 0.016],
  [-0.075, 0.026, 0.007, 0, -0.006, 0.013],
  [-0.115, 0.021, 0.006, 0, -0.005, 0.011],
  [-0.15, 0.016, 0.005, 0, -0.004, 0.009],
  [-0.168, 0.007, 0.003, 0, -0.003, 0.004],
];
/** An ear hung from its root: [y, thickness, to the rear, out from the head, the centre's z, to the front]. */
const ear = (s: number): Ring[] =>
  (
    [
      [0.004, 0.006, 0.014, 0, 0, 0.014],
      [-0.01, 0.009, 0.025, s * 0.006, -0.002, 0.026],
      [-0.038, 0.008, 0.033, s * 0.012, -0.007, 0.036],
      [-0.068, 0.007, 0.032, s * 0.013, -0.012, 0.035],
      [-0.092, 0.006, 0.023, s * 0.011, -0.015, 0.026],
      [-0.106, 0.004, 0.009, s * 0.009, -0.017, 0.01],
    ] as const
  ).map((r) => [...r] as unknown as Ring);
/** How far the ear hangs below its root (m). */
export const EAR_DROP = 0.106;

/** The tail's rise at a distance back from its root: carried on from the back, a little up, in a slight curve. */
const tailRise = (z: number) => 0.3 * z + 0.9 * z * z;
/** The tail's length, and where its second piece begins (m). */
const TAIL = { len: 0.25, mid: 0.11 } as const;
const tailRing = (z: number, z0: number): Ring => {
  const t = Math.max(0, z) / TAIL.len;
  const r = 0.022 - 0.0175 * Math.pow(t, 0.8);
  return [z - z0, r, r, 0, tailRise(z) - tailRise(z0), r];
};

/**
 * A foreleg down from its joint: [y, half-width, to the rear, in under her, the centre's z, to the front]. A leg ends
 * in its foot, short of the ground: swung to the end of its stride, a leg that reached the ground went into it.
 */
const foreleg = (s: number): Ring[] => [
  [0.035, 0.029, 0.034, 0, 0.006, 0.032],
  [0, 0.03, 0.034, 0, 0.004, 0.032],
  [-0.045, 0.027, 0.029, -s * 0.004, 0, 0.028],
  [-0.085, 0.024, 0.025, -s * 0.007, -0.003, 0.025],
  [-0.105, 0.024, 0.024, -s * 0.005, -0.006, 0.025],
  [-0.119, 0.021, 0.02, -s * 0.003, -0.008, 0.022],
];
/** A hind leg down from the stifle, back to the hock and down. */
const HINDLEG: readonly Ring[] = [
  [0.035, 0.03, 0.042, 0, -0.008, 0.04],
  [0, 0.029, 0.038, 0, 0, 0.034],
  [-0.04, 0.025, 0.03, 0, 0.02, 0.026],
  [-0.075, 0.021, 0.023, 0, 0.04, 0.021],
  [-0.1, 0.02, 0.02, 0, 0.04, 0.02],
  [-0.119, 0.019, 0.019, 0, 0.036, 0.019],
];
/** A paw, its sole on y = 0, toes to −z: large, as a digging dog's are. */
const PAW: readonly Ring[] = [
  [0.03, 0.01, 0.008, 0, 0.012, 0.008],
  [0.018, 0.022, 0.016, 0, 0.015, 0.015],
  [-0.01, 0.028, 0.02, 0, 0.016, 0.016],
  [-0.035, 0.029, 0.016, 0, 0.014, 0.014],
  [-0.052, 0.024, 0.011, 0, 0.011, 0.011],
  [-0.06, 0.01, 0.006, 0, 0.008, 0.008],
];

// ------------------------------------------------------------------ her markings

/** Tan on the forechest in two patches, either side of the breastbone, and under the tail. */
const trunkMark: Mark = (x, y, z) => Math.max(ramp(-0.212, -0.24, z) * ramp(0.245, 0.215, y) * ramp(0.006, 0.02, Math.abs(x)), ramp(0.238, 0.256, z) * ramp(0.236, 0.218, y));
/** Tan at the throat, down to the forechest. */
const neckMark: Mark = (_x, y, z) => ramp(-0.012, -0.04, z - neckZ(y)) * ramp(0.07, 0.04, y);
/** The top of the muzzle at `z` (the head's frame). */
const bridge = (z: number) => 0.036 + (z + 0.09) * 0.22;
/** Tan on the sides of the muzzle and the lips, on the cheeks, and in a pip over each eye. */
const headMark: Mark = (x, y, z) => {
  const muzzle = ramp(-0.074, -0.094, z) * ramp(bridge(z) - 0.007, bridge(z) - 0.017, y);
  const cheek = ramp(-0.022, -0.05, z) * ramp(0.006, -0.008, y);
  const pip = 1 - ramp(0.008, 0.013, Math.hypot(Math.abs(x) - PIP.x, y - PIP.y, z - PIP.z));
  return Math.max(muzzle, cheek, pip);
};
const PIP = new THREE.Vector3(0.03, 0.052, -0.046);
const EYE = new THREE.Vector3(0.035, 0.037, -0.061);
/** Tan under the first third of the tail. */
const tailMark: Mark = (_x, y, z) => ramp(0.075, 0.03, z) * ramp(tailRise(z) - 0.002, tailRise(z) - 0.012, y);
/** Tan from below the elbow and the hock down. */
const foreMark: Mark = (_x, y) => ramp(-0.012, -0.05, y);
const hindMark: Mark = (_x, y) => ramp(-0.03, -0.07, y);

// ------------------------------------------------------------------ her parts

function trunkSkin(): Skin {
  const s = new Skin();
  s.add(tube('z', TRUNK, { seg: 22, smooth: 2 }), C.black, C.tan, trunkMark);
  for (const sx of [-1, 1]) {
    // The shoulder and the thigh, over the joints of the legs.
    s.add(ball(0.062, sx * 0.064, 0.2, -0.178, 0.46, 1.12, 0.9, 12), C.black);
    s.add(ball(0.07, sx * 0.052, 0.198, 0.185, 0.5, 1.08, 1, 12), C.black);
  }
  return s;
}

function neckSkin(collar = true): Skin {
  const s = new Skin();
  s.add(tube('y', NECK, { seg: 18, smooth: 1, open: 'both' }), C.black, C.tan, neckMark);
  // The crest of the neck into the withers, so that no gap opens behind it when the head goes down.
  s.add(ball(0.063, 0, 0, 0.004, 1, 1, 1, 14), C.black);
  // Her collar: red leather, a band round the neck across the way it runs.
  if (collar) s.add(new THREE.TorusGeometry(1, 0.0065 / COLLAR.along, 8, 30).scale(COLLAR.across, COLLAR.along, COLLAR.along * 2.1).rotateX(COLLAR.tilt).translate(COLLAR.at.x, COLLAR.at.y, COLLAR.at.z), C.collar);
  return s;
}

function headSkin(): Skin {
  return new Skin().add(tube('z', SKULL, { seg: 20, smooth: 2 }), C.black, C.tan, headMark);
}

/** Her eyes and her nose (the wet material). `shut` leaves the eyes out. */
function wetGeo(shut = false): THREE.BufferGeometry {
  const s = new Skin();
  s.add(ball(0.0125, NOSE_TIP.x, NOSE_TIP.y + 0.001, NOSE_TIP.z + 0.011, 1.15, 0.95, 0.9, 10), 0x0c0a0a);
  if (!shut) for (const sx of [-1, 1]) s.add(ball(0.0088, sx * EYE.x, EYE.y, EYE.z, 1, 1, 1, 10), 0x0c0a0a);
  return s.build();
}

function jawSkin(): Skin {
  const s = new Skin();
  s.add(tube('z', JAW, { seg: 14, smooth: 1 }), C.tan);
  // Her tongue, seen when she barks.
  s.add(new THREE.BoxGeometry(0.024, 0.004, 0.09).translate(0, 0.0035, -0.09), C.pink);
  return s;
}

function earSkin(s: number): Skin {
  return new Skin().add(tube('y', ear(s), { seg: 12, smooth: 2 }), C.black);
}

function tailSkin(tip: boolean): Skin {
  const z0 = tip ? TAIL.mid : 0;
  const at = tip ? [TAIL.mid - 0.006, 0.14, 0.17, 0.2, 0.225, 0.243, TAIL.len] : [-0.03, 0, 0.03, 0.06, 0.09, TAIL.mid + 0.004];
  const rings = at.map((z) => tailRing(z, z0));
  if (tip) rings[rings.length - 1] = [TAIL.len - z0, 0.002, 0.002, 0, tailRise(TAIL.len) - tailRise(z0), 0.002];
  const mark: Mark = (x, y, z) => tailMark(x, y + tailRise(z0), z + z0);
  return new Skin().add(tube('z', rings, { seg: 10, smooth: 1 }), C.black, C.tan, mark);
}

function pawSkin(): Skin {
  const s = new Skin();
  s.add(tube('z', PAW, { seg: 12, smooth: 1 }), C.tan);
  for (const [x, z] of [
    [-0.02, -0.049],
    [-0.0075, -0.056],
    [0.0075, -0.056],
    [0.02, -0.049],
  ] as const)
    s.add(ball(0.0085, x, 0.0085, z, 1, 0.95, 1.35, 6), C.pad);
  return s;
}

function legSkin(front: boolean, s: number): Skin {
  return new Skin().add(tube('y', front ? foreleg(s) : HINDLEG, { seg: 12, smooth: 1 }), C.black, C.tan, front ? foreMark : hindMark);
}

/** A foot about the point of the ground under its leg's joint: the forefeet turn a little out; the hind feet stand under the hocks. */
function footSkin(front: boolean, s: number): Skin {
  return new Skin().take(pawSkin(), new THREE.Matrix4().makeRotationY(front ? -s * 0.22 : -s * 0.06).setPosition(front ? -s * 0.002 : 0, 0, front ? -0.012 : 0.026));
}

/** The canister on her collar: the week's post to Rostock, in brass, with its caps and the ring it hangs by. */
function canisterGeo(): THREE.BufferGeometry {
  const s = new Skin();
  s.add(new THREE.CylinderGeometry(0.015, 0.015, 0.05, 14).rotateZ(Math.PI / 2).translate(0, -0.024, 0), 0xffffff);
  for (const sx of [-1, 1]) s.add(new THREE.CylinderGeometry(0.0168, 0.0168, 0.007, 14).rotateZ(Math.PI / 2).translate(sx * 0.026, -0.024, 0), 0xffffff);
  s.add(new THREE.TorusGeometry(0.007, 0.0018, 5, 12).rotateY(Math.PI / 2).translate(0, -0.005, 0), 0xffffff);
  return s.build();
}

// ------------------------------------------------------------------ the dog

/** What `poseDachshund` turns. */
interface Rig {
  neck: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  ears: [THREE.Group, THREE.Group];
  tail: THREE.Group;
  tailTip: THREE.Group;
  /** Fore left, fore right, hind left, hind right; and the foot of each, which stays flat as its leg swings. */
  legs: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  feet: THREE.Group[];
  can: THREE.Object3D;
  /** Each leg's place in its stride (m ahead of its joint, eased), and how much of a walk she is in (0 to 1). */
  reach: [number, number, number, number];
  gait: number;
  coat?: { halves: [THREE.Group, THREE.Group]; buttons: [THREE.Object3D, THREE.Object3D] };
}

/**
 * Comrade Coco: a group named `dog`, on the ground at its origin, looking along −z. With `coat`, the coat Krull has
 * had cut for her in File 5's second sitting.
 */
export function buildDachshund(T: DogMaterials, coat = false): THREE.Group {
  const d = new THREE.Group();
  d.name = 'dog';
  d.scale.setScalar(DOG_SCALE);
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, name?: string) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    if (name) m.name = name;
    parent.add(m);
    return m;
  };
  const joint = (name: string, at: THREE.Vector3, parent: THREE.Object3D, sx = 1) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(at.x * sx, at.y, at.z);
    parent.add(g);
    return g;
  };
  mesh(trunkSkin().build(), T.fur, d, 'trunk');
  const neck = joint('neck', JOINT.neck, d);
  mesh(neckSkin().build(), T.fur, neck);
  // The buckle at the side of the collar, and the canister on its ring at the throat: it hangs, whatever the neck does.
  mesh(new THREE.BoxGeometry(0.008, 0.02, 0.018).rotateX(COLLAR.tilt - Math.PI / 2).translate(-COLLAR.across - 0.004, COLLAR.at.y, COLLAR.at.z), T.brass, neck);
  const can = joint('can', THROAT, neck);
  mesh(canisterGeo(), T.brass, can);
  const head = joint('head', JOINT.head, neck);
  mesh(headSkin().build(), T.fur, head, 'skull');
  mesh(wetGeo(), T.wet, head, 'eyes');
  const jaw = joint('jaw', JOINT.jaw, head);
  mesh(jawSkin().build(), T.fur, jaw);
  const ears = [-1, 1].map((s) => {
    const e = joint(s < 0 ? 'earL' : 'earR', JOINT.ear, head, s);
    e.rotation.z = s * EAR_SPLAY;
    mesh(earSkin(s).build(), T.fur, e);
    return e;
  }) as [THREE.Group, THREE.Group];
  const tail = joint('tail', JOINT.tail, d);
  mesh(tailSkin(false).build(), T.fur, tail);
  const tailTip = joint('tailTip', new THREE.Vector3(0, tailRise(TAIL.mid), TAIL.mid), tail);
  mesh(tailSkin(true).build(), T.fur, tailTip);
  const legs = (
    [
      ['legFL', true, -1],
      ['legFR', true, 1],
      ['legBL', false, -1],
      ['legBR', false, 1],
    ] as const
  ).map(([name, front, s]) => {
    const l = joint(name, front ? JOINT.fore : JOINT.hind, d, s);
    mesh(legSkin(front, s).build(), T.fur, l, 'shank');
    mesh(footSkin(front, s).build(), T.fur, joint('foot', FOOT, l), 'paw');
    return l;
  }) as Rig['legs'];
  const rig: Rig = { neck, head, jaw, ears, tail, tailTip, legs, feet: legs.map((l) => l.getObjectByName('foot') as THREE.Group), can, reach: [0, 0, 0, 0], gait: 0 };
  if (coat) rig.coat = buildCoat(d, T, mesh);
  d.userData['rig'] = rig;
  return d;
}
/** How far the ears stand off the head (rad). */
const EAR_SPLAY = 0.12;
/** The point of the ground under a leg's joint, in the leg's frame: the foot turns about it. */
const FOOT = new THREE.Vector3(0, -LEG, 0);

// ------------------------------------------------------------------ her coat (File 5's second sitting, D218)

/** The coat covers her from the shoulders to the loin (z), and its front is a ball about this point, of these half-axes. */
export const COAT = { from: -0.24, to: 0.12, proud: 0.012, front: new THREE.Vector3(0, 0.224, -0.222), r: 0.118, rx: 0.93, ry: 1.07, hinge: new THREE.Vector3(0, 0.2, -0.13), neckHole: 0.5, holeTilt: -0.5 } as const;
/** The front's two buttons: their heights (the lower first). */
export const COAT_BUTTONS = [0.185, 0.25] as const;
/** The coat's front at a height on her centre line (z). */
export const coatFrontZ = (y: number) => COAT.front.z - COAT.r * Math.sqrt(Math.max(0, 1 - ((y - COAT.front.y) / (COAT.r * COAT.ry)) ** 2));

/**
 * The coat Krull has had cut for her, a size too small: field grey over the back and the flanks, cut to her own
 * sections, a half-belt on two buttons, and a front in two halves that meets over the canister on two brass buttons.
 * `poseDachshund` opens it as they go.
 */
function buildCoat(d: THREE.Group, T: DogMaterials, mesh: (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, name?: string) => THREE.Mesh): NonNullable<Rig['coat']> {
  const over = (z: number, more: number): Ring => {
    const t = trunkAt(z);
    return [z, t.half + more, t.top - t.mid + more, 0, t.mid, t.mid - t.under + more * 0.7];
  };
  const along = [COAT.to, 0.06, 0, -0.06, -0.12, -0.18, COAT.from];
  mesh(tube('z', along.map((z) => over(z, COAT.proud)), { seg: 22, smooth: 1, open: 'both' }), T.coat, d, 'coat');
  // Its bound edge behind, and the half-belt across the loin with a button at each end.
  mesh(tube('z', [over(COAT.to + 0.006, COAT.proud + 0.004), over(COAT.to - 0.012, COAT.proud + 0.004)], { seg: 22, open: 'both' }), T.coatEdge, d);
  const belt = trunkAt(0.045);
  mesh(new THREE.BoxGeometry(0.1, 0.007, 0.03).translate(0, belt.top + COAT.proud + 0.002, 0.045), T.coatEdge, d);
  for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 10).translate(sx * 0.04, belt.top + COAT.proud + 0.007, 0.045), T.brass, d);
  const halves = [-1, 1].map((s) => {
    const half = new THREE.Group();
    half.name = s < 0 ? 'coatL' : 'coatR';
    half.position.copy(COAT.hinge);
    d.add(half);
    // Half a ball about her forechest, with a hole for the neck where the neck comes out of it.
    const geo = new THREE.SphereGeometry(COAT.r, 14, 16, s < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, COAT.neckHole, Math.PI - COAT.neckHole)
      .rotateX(COAT.holeTilt)
      .scale(COAT.rx, COAT.ry, 1)
      .translate(COAT.front.x - COAT.hinge.x, COAT.front.y - COAT.hinge.y, COAT.front.z - COAT.hinge.z);
    mesh(geo, T.coat, half);
    return half;
  }) as [THREE.Group, THREE.Group];
  const buttons = COAT_BUTTONS.map((y, i) => {
    const b = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 12).rotateX(Math.PI / 2), T.brass, d, `button${i}`);
    b.position.set(0, y, coatFrontZ(y) - 0.004);
    return b;
  }) as unknown as [THREE.Object3D, THREE.Object3D];
  return { halves, buttons };
}

// ------------------------------------------------------------------ her pose

/** What the game says of her (m5dog.ts, through the prop's data). */
export interface DogPose {
  /** heel | pull | food | eat | loose | held | carried (| gone). */
  doing: string;
  /** Her walk's phase (rad: `PHASE_PER_M` to the metre) and whether she is walking. */
  phase: number;
  walking: boolean;
  barking: boolean;
  /** The mission's clock (s). */
  t: number;
  /** The coat's buttons still done up (2, 1, 0), in the second sitting. */
  buttons?: number;
  /** Is the canister still on her collar? */
  film?: boolean;
}

/**
 * Half a stride at the foot (m, her frame). A leg's turn is a phase of π: with the phase at `PHASE_PER_M` to the
 * metre she is on each foot for half of that, and in that half the ground goes by under her at her own speed.
 */
export const STRIDE = Math.PI / (4 * PHASE_PER_M * DOG_SCALE);
/** How high a foot is lifted as it comes forward (m). */
const STEP_LIFT = 0.02;
/** The diagonal pairs of a trot: fore left with hind right. */
const DIAGONAL = [0, 0.5, 0.5, 0] as const;

/** A foot's place in its stride at `u` of a turn (0 to 1): how far ahead of the joint (m) and how high (m). */
export function footAt(u: number): { ahead: number; lift: number } {
  const f = u - Math.floor(u);
  // On the ground for the first half, going back at the ground's speed; then lifted and brought forward.
  if (f < 0.5) return { ahead: STRIDE * (1 - 4 * f), lift: 0 };
  const v = (f - 0.5) * 2;
  return { ahead: -STRIDE * Math.cos(Math.PI * v), lift: STEP_LIFT * Math.sin(Math.PI * v) };
}

/** Her neck's and her head's pitch for what she is doing (rad; negative is down), the jaw's gape and the tail's carriage. */
function attitude(p: DogPose): { neck: number; head: number; jaw: number; tail: number; lean: number } {
  const t = p.t;
  // Barking: the head thrown up and the jaw going.
  if (p.barking) return { neck: 0.3, head: 0.22 + Math.sin(t * 30) * 0.06, jaw: 0.26 + 0.22 * (0.5 + 0.5 * Math.sin(t * 28)), tail: -0.25, lean: 0 };
  switch (p.doing) {
    case 'eat':
      return { neck: -1.1 + Math.sin(t * 12) * 0.04, head: -0.02, jaw: 0.1 * (0.5 + 0.5 * Math.sin(t * 12)), tail: -0.35, lean: 0 };
    case 'food':
      return { neck: -0.75, head: 0.12, jaw: 0.08, tail: -0.3, lean: -0.05 };
    case 'pull':
      return { neck: -0.45, head: 0.3, jaw: 0.1, tail: 0.18, lean: -0.07 };
    case 'loose':
      return p.walking ? { neck: -1 + Math.sin(t * 9) * 0.03, head: 0, jaw: 0, tail: -0.15, lean: 0 } : { neck: -0.1, head: 0, jaw: 0, tail: -0.15, lean: 0 };
    case 'held':
      return { neck: 0.12, head: 0.1, jaw: 0.08, tail: -0.2, lean: 0 };
    case 'carried':
      return { neck: -0.15, head: 0.1, jaw: 0, tail: 0.5, lean: 0 };
    default:
      return p.walking ? { neck: -0.05, head: 0, jaw: 0, tail: -0.1, lean: 0 } : { neck: 0.1, head: 0.05, jaw: 0, tail: -0.1, lean: 0 };
  }
}

/** Set her joints for what the game says she is doing. `dt` eases them (0 leaves them where they are). */
export function poseDachshund(dog: THREE.Object3D, p: DogPose, dt: number): void {
  const rig = dog.userData['rig'] as Rig | undefined;
  if (!rig) return;
  const k = Math.min(1, dt * 10);
  const carried = p.doing === 'carried';
  const a = attitude(p);
  rig.neck.rotation.x += (a.neck - rig.neck.rotation.x) * k;
  rig.head.rotation.x += (a.head - rig.head.rotation.x) * k;
  // Standing at heel she looks about her.
  const look = p.doing === 'heel' && !p.walking && !p.barking ? Math.sin(p.t * 0.6) * 0.22 : 0;
  rig.head.rotation.y += (look - rig.head.rotation.y) * k;
  rig.jaw.rotation.x += (-a.jaw - rig.jaw.rotation.x) * Math.min(1, dt * 30);
  // The canister hangs from its ring whatever the neck does, and is gone when the film is.
  rig.can.rotation.x = -rig.neck.rotation.x;
  rig.can.visible = p.film !== false;
  // The ears hang as the head tips, and swing as she goes.
  const hang = Math.min(1.3, Math.max(-0.5, -(rig.neck.rotation.x + rig.head.rotation.x) * 0.85));
  const swing = p.walking ? Math.sin(p.phase * 2) * 0.16 : 0;
  for (const e of rig.ears) e.rotation.x = hang + swing;
  // The tail wags all the time she is on her feet, wider when there is food: it is what the eye finds first.
  const keen = p.doing === 'eat' || p.doing === 'food';
  const rate = keen || p.doing === 'held' ? 14 : 8;
  const wag = carried ? 0 : keen ? 0.46 : 0.3;
  rig.tail.rotation.x += (a.tail - rig.tail.rotation.x) * k;
  rig.tail.rotation.y = carried ? 0.1 : Math.sin(p.t * rate) * wag;
  rig.tailTip.rotation.y = carried ? 0.1 : Math.sin(p.t * rate - 1) * wag * 0.9;
  // Her walk: a trot, the diagonal pairs together, each foot on the ground for half its turn and still while it is.
  rig.gait += ((p.walking && !carried ? 1 : 0) - rig.gait) * (p.walking ? 1 : k);
  for (let i = 0; i < 4; i++) {
    const leg = rig.legs[i]!;
    let turn: number;
    let lift = 0;
    if (carried) {
      rig.reach[i] = 0;
      turn = i < 2 ? 0.7 : 0.5;
      leg.rotation.x += (turn - leg.rotation.x) * k;
    } else {
      const f = footAt(p.phase / Math.PI + DIAGONAL[i]!);
      // Walking, the foot is where the stride puts it; stopped, it comes back under her.
      rig.reach[i] = p.walking ? f.ahead : rig.reach[i]! * (1 - k);
      lift = p.walking ? f.lift : 0;
      turn = Math.asin(Math.max(-0.9, Math.min(0.9, rig.reach[i]! / LEG)));
      leg.rotation.x = turn;
    }
    // A leg turned is a leg shortened: let it down so that the sole stays on the ground, and keep the foot flat on it.
    leg.position.y = (i < 2 ? JOINT.fore.y : JOINT.hind.y) - (carried ? 0 : LEG * (1 - Math.cos(leg.rotation.x))) + lift;
    rig.feet[i]!.rotation.x = carried ? -0.3 : -leg.rotation.x;
  }
  // Up in Krull's arms she lies along them; else she stands, leans into the lead when she pulls, and bobs as she trots.
  dog.rotation.z = carried ? 0.1 : 0;
  dog.rotation.x += ((carried ? 0 : a.lean) - dog.rotation.x) * k;
  dog.rotation.y = rig.gait * Math.sin(p.phase * 2) * 0.03;
  dog.position.y = (carried ? -0.15 : 0) + rig.gait * Math.abs(Math.sin(p.phase * 2)) * 0.004 * DOG_SCALE;
  // (D218) The coat as it is buttoned: closed, gaping, open with the canister out.
  if (rig.coat && p.buttons !== undefined) {
    const gape = p.buttons >= 2 ? 0 : p.buttons === 1 ? 0.3 : 1.15;
    rig.coat.halves[0].rotation.y += (gape - rig.coat.halves[0].rotation.y) * Math.min(1, dt * 12);
    rig.coat.halves[1].rotation.y += (-gape - rig.coat.halves[1].rotation.y) * Math.min(1, dt * 12);
    rig.coat.buttons[0].visible = p.buttons > 1;
    rig.coat.buttons[1].visible = p.buttons > 0;
  }
}

const P = new THREE.Vector3();
const AX = new THREE.Vector3(1, 0, 0);
/** A point of the neck's frame as the neck now is, in the frame the dog stands in (the prop's: metres as drawn). */
function fromNeck(dog: THREE.Object3D, at: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const rig = dog.userData['rig'] as Rig;
  return out.copy(at).applyAxisAngle(AX, rig.neck.rotation.x).add(JOINT.neck).multiplyScalar(DOG_SCALE).applyEuler(dog.rotation).add(dog.position);
}
/** Where the lead is clipped to her collar, at the nape. */
export const leadClip = (dog: THREE.Object3D, out: THREE.Vector3) => fromNeck(dog, NAPE, out);
/** The tip of her nose. */
export function noseOf(dog: THREE.Object3D, out: THREE.Vector3): THREE.Vector3 {
  const rig = dog.userData['rig'] as Rig;
  P.copy(NOSE_TIP).applyEuler(rig.head.rotation).add(JOINT.head);
  return fromNeck(dog, P, out);
}

// ------------------------------------------------------------------ asleep

/** A skin along a level curve: [x, z, half-width, above the centre, below it], lying with its underside on y = 0. */
function sweep(st: readonly (readonly [number, number, number, number, number])[], seg: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const n = st.length;
  for (let i = 0; i < n; i++) {
    const a = st[Math.max(0, i - 1)]!;
    const b = st[Math.min(n - 1, i + 1)]!;
    const c = st[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / len;
    const tz = (b[1] - a[1]) / len;
    for (let s = 0; s < seg; s++) {
      const th = (s / seg) * Math.PI * 2;
      const u = Math.cos(th) * c[2];
      const v = Math.sin(th);
      pos.push(c[0] + tz * u, c[4] + (v >= 0 ? c[3] : c[4]) * v, c[1] - tx * u);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let s = 0; s < seg; s++) {
      const a = i * seg + s;
      const b = i * seg + ((s + 1) % seg);
      idx.push(a, b, a + seg, b, b + seg, a + seg);
    }
  for (const end of [0, n - 1]) {
    const c = st[end]!;
    const centre = pos.length / 3;
    pos.push(c[0], c[4], c[1]);
    for (let s = 0; s < seg; s++) {
      const a = end * seg + s;
      const b = end * seg + ((s + 1) % seg);
      if (end) idx.push(centre, a, b);
      else idx.push(centre, b, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  outwards(g);
  g.computeVertexNormals();
  return g;
}

/** Stations between the ones given, on a smooth curve through them (Catmull-Rom), `per` to a span: ten stations round a ring drew her as a ten-sided nut. */
function between(st: readonly (readonly number[])[], per: number): number[][] {
  const at = (i: number) => st[Math.max(0, Math.min(st.length - 1, i))]!;
  const out: number[][] = [];
  for (let i = 0; i < st.length - 1; i++)
    for (let k = 0; k < per; k++) {
      const t = k / per;
      out.push(
        at(i).map((p1, j) => {
          const p0 = at(i - 1)[j]!;
          const p2 = at(i + 1)[j]!;
          const p3 = at(i + 2)[j]!;
          return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
        }),
      );
    }
  out.push([...at(st.length - 1)]);
  return out;
}

/** Turn a closed skin's triangles to face out, by the sign of its volume. */
function outwards(g: THREE.BufferGeometry): void {
  const p = g.getAttribute('position');
  const ix = g.index!;
  let vol = 0;
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i);
    const b = ix.getX(i + 1);
    const c = ix.getX(i + 2);
    vol += p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c)) - p.getY(a) * (p.getX(b) * p.getZ(c) - p.getZ(b) * p.getX(c)) + p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c));
  }
  if (vol >= 0) return;
  for (let i = 0; i < ix.count; i += 3) {
    const b = ix.getX(i + 1);
    ix.setX(i + 1, ix.getX(i + 2));
    ix.setX(i + 2, b);
  }
}

/** The ring she lies in, asleep: its radius (m), and a point of it at an angle (degrees from her rump, round to her head). */
const CURL = 0.105;
const curl = (deg: number, r = CURL): [number, number] => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];

/**
 * Comrade Coco asleep (File 4, on the captain's cushion): curled nose to tail, her chin on her paws, in the same
 * skins and markings, as one geometry with its colours at its vertices. She lies on y = 0 about the origin, 0.37 m
 * across at life size.
 */
export function sleepingDachshund(): THREE.BufferGeometry {
  const s = new Skin();
  // Round the ring: [degrees, half-width, above the centre, below it, the ring's radius there], smoothed.
  const round = (st: readonly (readonly [number, number, number, number, number])[], per: number, seg: number) =>
    sweep(
      between(st, per).map(([deg, half, up, down, r]) => [...curl(deg!, r), Math.max(0.002, half!), Math.max(0.002, up!), Math.max(0.002, down!)] as const),
      seg,
    );
  // The trunk, rump to neck: the haunch, the tucked loin, the deep chest, the neck.
  s.add(
    round(
      [
        [-12, 0.01, 0.01, 0.012, 0.112],
        [0, 0.046, 0.046, 0.034, 0.11],
        [26, 0.066, 0.062, 0.04, CURL],
        [66, 0.058, 0.054, 0.038, CURL],
        [106, 0.064, 0.06, 0.042, CURL],
        [146, 0.07, 0.068, 0.045, CURL],
        [182, 0.064, 0.064, 0.04, CURL],
        [212, 0.05, 0.05, 0.036, CURL],
        [234, 0.042, 0.042, 0.03, CURL],
        [246, 0.02, 0.02, 0.02, CURL],
      ],
      3,
      16,
    ),
    C.black,
  );
  // Her thigh, folded against the haunch on the outside of the ring.
  const [tx, tz] = curl(24, 0.142);
  s.add(ball(0.05, tx, 0.036, tz, 0.9, 0.62, 1.25, 10), C.black);
  // The tail, on round the ring to meet her nose.
  s.add(
    round(
      [
        [-4, 0.02, 0.018, 0.016, 0.12],
        [-22, 0.017, 0.015, 0.014, 0.13],
        [-42, 0.013, 0.012, 0.011, 0.134],
        [-60, 0.009, 0.008, 0.008, 0.132],
        [-76, 0.003, 0.003, 0.004, 0.126],
      ],
      3,
      8,
    ),
    C.black,
  );
  // Her collar, across the neck.
  const [cx, cz] = curl(222);
  s.add(new THREE.TorusGeometry(1, 0.12, 6, 20).scale(0.047, 0.041, 0.09).rotateY((-222 * Math.PI) / 180).translate(cx, 0.0468, cz), C.collar);
  // Her head, laid along the ring with the chin down on her paws, and the ears fallen to either side.
  const [hx, hz] = curl(238, 0.108);
  const along = ((238 + 22) * Math.PI) / 180;
  const head = new THREE.Matrix4().makeRotationY(Math.atan2(Math.sin(along), -Math.cos(along))).setPosition(hx, 0.047, hz);
  const lie = new Skin().add(tube('z', SKULL, { seg: 16, smooth: 1 }), C.black, C.tan, headMark);
  lie.add(tube('z', JAW, { seg: 10, smooth: 1 }), C.tan, C.tan, undefined, new THREE.Matrix4().setPosition(JOINT.jaw));
  lie.add(ball(0.0125, NOSE_TIP.x, NOSE_TIP.y + 0.001, NOSE_TIP.z + 0.011, 1.15, 0.95, 0.9, 8), 0x0c0a0a);
  for (const sx of [-1, 1]) lie.add(tube('y', ear(sx), { seg: 10, smooth: 1 }), C.black, C.black, undefined, new THREE.Matrix4().makeRotationZ(sx * 0.7).multiply(new THREE.Matrix4().makeRotationX(0.5)).setPosition(sx * JOINT.ear.x, JOINT.ear.y - 0.012, JOINT.ear.z));
  s.take(lie, head);
  // Her forepaws under her chin, and a hind foot beside them.
  for (const [deg, r, turn] of [
    [268, 0.062, 262],
    [286, 0.07, 275],
    [322, 0.066, 200],
  ] as const) {
    const [px, pz] = curl(deg, r);
    const t = (turn * Math.PI) / 180;
    s.take(pawSkin(), new THREE.Matrix4().makeRotationY(Math.atan2(Math.sin(t), -Math.cos(t))).setPosition(px, 0, pz));
  }
  return s.build();
}
