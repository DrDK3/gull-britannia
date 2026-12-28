import * as THREE from 'three';
import { CLOSE_GLSL, CLOTH } from './closeDetail';
import { shared } from './dispose';
import { drawNormalsWith } from './occlusion';
import { GAIT_FLOATS, LEG } from './gait';
import { FEET_ASIDE, FEET_TURN } from './footwork';
import { LOUNGE, SIT } from './sitting';
import { FACE_COLUMNS, FACE_ROWS, HAIR_COLUMNS, STREET_HEAD, SCARF, SET, SHORT, bothSides, ear, ease, evenly, frontOf, hairOver, hand, headAt, headSurface, hatter, laid, limb, outside, pinch, ribbon, rifle, setThick, shoe, shortThick, through, wrap, type Hair, type P3, type Section, type Surface } from './bodyShape';
// Gull Britannia: (faces) the same knife that cuts a star into a helicopter's belly cuts a shirt front into a trunk.
import { paint, type Patch } from '../gull/view/skin';

const { sin, cos, abs, max, PI } = Math;

/**
 * People ashore: a jointed low-poly figure drawn by the thousand as instanced meshes, posed and animated on the
 * GPU. Each vertex carries the part it belongs to (thighs, shins, arms, head, body); each instance its motion
 * (gait phase and rate, an activity and a seed), and the vertex shader turns the parts about their joints:
 * walkers stride and swing their arms at their pace, people standing shift their weight and look about,
 * chatting ones gesture, watchers lean on the rail, sitters sit with their knees bent. Built at the mean
 * adult stature (1.68 m: the mean of the men's and women's means, src/render/crew.ts STATURE) and scaled per
 * instance (about 1.55-1.80 m). Proportions are an adult's; the motions are illustrative (E).
 */

export const PERSON = {
  stature: 1.68,
  hipY: 0.87,
  kneeY: 0.47,
  shoulderY: 1.38,
  neckY: 1.46,
  hipX: 0.09,
  shoulderX: 0.19,
  /** Seat height when sitting on a bench (m). */
  seatY: 0.46,
  /** Stride: distance covered per gait cycle (two steps), m. */
  stride: 1.4,
};

/**
 * Gull Britannia: (the lead) a salute's four angles (rad), which the shader turns the right arm by: the upper arm
 * raised a little over level (`arm`) and swung out from the shoulder (`out`), the elbow bent (`elbow`) and the forearm
 * turned in about the upper arm (`turnIn`). Worked so that the fingertips, 0.34 m from the elbow, come to the right
 * temple at the brow: 0.09 m right of the head's middle, 0.24 m over the shoulder, 0.05 m forward of it.
 */
export const SALUTE = { arm: 1.9, out: 0.65, elbow: 2.29, turnIn: 0.44 } as const;

/** Where a saluting person's right fingertips are, in the person's own frame (x right, y up, forward −z), at stature 1. */
export function saluteFingertips(reach = 0.34): [number, number, number] {
  const upper = PERSON.shoulderY - LEG.elbow;
  // The forearm hanging, bent at the elbow, then turned in about the upper arm's own line.
  const se = Math.sin(SALUTE.elbow), ce = Math.cos(SALUTE.elbow);
  let x = -reach * se * Math.sin(SALUTE.turnIn);
  let y = -upper - reach * ce;
  let z = -reach * se * Math.cos(SALUTE.turnIn);
  // The whole arm raised about the shoulder's own axis...
  const ca = Math.cos(SALUTE.arm), sa = Math.sin(SALUTE.arm);
  [y, z] = [y * ca - z * sa, y * sa + z * ca];
  // ... and swung out.
  const co = Math.cos(-SALUTE.out), so = Math.sin(-SALUTE.out);
  [x, z] = [x * co + z * so, -x * so + z * co];
  return [PERSON.shoulderX + x, PERSON.shoulderY + y, z];
}

/**
 * Activities, as the shader knows them. Gull Britannia (agent townsfolk): `lounge` is sitting back in a deckchair,
 * `fish` both hands forward on a rod, `hold` the right hand forward (a cup of tea, an ice cream, a lead).
 */
export const ACT = { idle: 0, walk: 1, chat: 2, lean: 3, sit: 4, lounge: 5, fish: 6, hold: 7, run: 8, kick: 9, throw: 10, offer: 11, wave: 12, duck: 13, point: 14, salute: 15, look: 16, shield: 17, watch: 18 } as const;
// Gull Britannia: (people) `run` to `shield` are a townsperson's answers to a gull (src/gull/game/townsfolk.ts Pose).
// Running strides as walking does (its gait at a run's rate); for the others the instance's gait phase is how far
// through the answer they are (0 to 1, rate 0): the wind-up to the half, the act after. Waving arms hold still under
// "reduce motion", as the idle movement does. `watch` (the lead, O-47) is a lookout's own act: both hands up to the
// eyes with the field glasses (src/render/period/crowdProps.ts 'glasses'), the head held still.

const PART = { body: 0, thighL: 1, thighR: 2, shinL: 3, shinR: 4, armL: 5, armR: 6, head: 7 } as const;

// Gull Britannia (agent townsfolk): skin, hair and trousers are chosen per person (the instance's `iTone`), not per
// mesh, so that one mesh per look draws a varied crowd rather than clones.
export const SKIN = [0xd9a888, 0xc68d6a, 0xe8c09a, 0xd4a07e, 0x8d5a3b, 0xe0b294];
export const HAIR = [0x2a2018, 0x5a4632, 0x9a7a4a, 0x1c1c1c, 0xb8b2a8, 0x7a3e22];
export const TROUSERS = [0x3a3c40, 0x2b3442, 0x5d5a52, 0x6b5a45, 0x4a4a48, 0x1f2328, 0x8a8170, 0x4b4436];
/** What a vertex shows: its own colour, the clothing (instance colour), or the person's trousers, skin or hair. */
const ROLE = { fixed: 0, shirt: 1, trousers: 2, skin: 3, hair: 4 } as const;
/** The civilian looks (LOOKS 0-3); look 4 is the garrison off duty, drawn only where placed on purpose. */
export const CIVIL_LOOKS = 4;
export const GARRISON = 4;

// Gull Britannia: the crowd of a small Devon port in early June 1967 (docs/1967/wheels.md §7), in four looks. Each
// look is one geometry; the instance colour dresses it (jacket, dress, jumper or tunic), and the instance's seed
// picks one of three options (a hat, a headscarf, a cap...), which the shader shows while it hides the other two.

/** What each look wears, and the clothes it is seen in (sRGB hex, E: conventional provincial colours). */
export interface Look {
  name: string;
  /** Instance colours for its clothing. */
  clothes: readonly number[];
  /** The three options, by the seed's share (see optionOf). */
  options: readonly [string, string, string];
}

export const LOOKS: readonly Look[] = [
  { name: 'Man: jacket and tie', clothes: [0x2b3447, 0x3a3c40, 0x6b5a45, 0x7a7a74, 0x4f5a44, 0x23304a, 0xa88f64, 0xc8b896, 0xd6d2c4], options: ['trilby', 'flat cap', 'bare-headed'] },
  { name: 'Woman: knee-length dress or skirt', clothes: [0x8fb1cf, 0xd8775f, 0xe7dcc2, 0xc9a23a, 0x9cbf9a, 0x2b3447, 0x6a2a2e, 0xd99aa5, 0xa697c2, 0xb0302a], options: ['headscarf', 'set hair', 'set hair and handbag'] },
  { name: 'Shirtsleeves or a jumper', clothes: [0xeeeeea, 0xbcd2e4, 0x26304a, 0x2f4a36, 0x5a2428, 0xb39b75, 0xe6dcc4, 0xd8e4ec, 0xf0d890], options: ['bare-headed', 'flat cap', 'school cap'] },
  { name: 'Uniform: constable, postman, cadet', clothes: [0x1d2433], options: ['custodian helmet', 'peaked cap', 'white-topped cap'] },
  // Gull Britannia (agent townsfolk): the garrison off duty, in the field shirt and side cap of the ranks (as
  // src/gull/view/figures.ts dresses them), breeches and boots: a cup of tea or an ice cream, not a rifle.
  { name: 'Garrison off duty: field shirt and side cap', clothes: [0x6f6b47, 0x66643f, 0x7a744f], options: ['side cap', 'side cap pushed back', 'cap in the belt'] },
];

/** Which of a look's three options an instance's seed (0…1) shows: the shader makes the same choice. */
export function optionOf(seed: number): 1 | 2 | 3 {
  // (the lead, O-39) The seed's fraction: a seed of 1 and over is someone armed (OPT_ARMED).
  seed -= Math.floor(seed);
  return seed < 0.4 ? 1 : seed < 0.7 ? 2 : 3;
}

interface Part {
  geo: THREE.BufferGeometry;
  part: number;
  colour: number;
  shirt?: boolean;
  /** Gull Britannia (agent townsfolk): the person's own trousers, skin or hair (ROLE). */
  role?: number;
  /** Shown only with this option (1…3), or only on someone armed (OPT_ARMED); absent: always. */
  opt?: number;
  /** (faces) Darker than its colour by this (1 as it is): a lapel, the inside of a hem. It multiplies the instance's own colour too. */
  shade?: number;
  /** (faces) The geometry's own `color` attribute, in place of `colour`. */
  painted?: boolean;
}

/**
 * Gull Britannia: (the lead, O-39) a part shown only on someone armed: an instance whose seed is 1 or more
 * (ARMED_SEED, src/render/period/patrols.ts). The seed's fraction still picks the option, as for everyone.
 */
const OPT_ARMED = 4;

// ---- the trunks (faces), a section at a time from the hem to the collar: height, half width, front, back. The
// shoulders fall from the neck to the top of the sleeve, whose own egg-shaped cap (bodyShape.ts limb) closes the corner:
// the trunk's half width there is short of the arm's outside, so nothing stands proud of it in any act.
const SHOULDERS: readonly Section[] = [
  [1.375, 0.188, 0.094, 0.094, 0.002],
  [1.41, 0.203, 0.077, 0.081, 0.004],
  [1.43, 0.172, 0.066, 0.072, 0.006],
  [1.447, 0.132, 0.058, 0.065, 0.008],
  [1.464, 0.092, 0.052, 0.061, 0.009],
  [1.477, 0.066, 0.05, 0.058, 0.01],
];
const WOMANS_SHOULDERS: readonly Section[] = [
  [1.375, 0.18, 0.092, 0.088, 0.002],
  [1.41, 0.193, 0.074, 0.077, 0.004],
  [1.43, 0.164, 0.062, 0.068, 0.006],
  [1.447, 0.126, 0.055, 0.062, 0.008],
  [1.464, 0.088, 0.05, 0.057, 0.009],
  [1.477, 0.06, 0.047, 0.054, 0.01],
];
// A coat's and a tunic's skirts stand off the thighs in front, or a stride brings the thigh through the hem.
const JACKET: readonly Section[] = [[0.825, 0.182, 0.13, 0.122], [0.9, 0.173, 0.115, 0.117], [1.02, 0.155, 0.102, 0.1], [1.14, 0.163, 0.109, 0.102], [1.25, 0.173, 0.114, 0.108], [1.32, 0.178, 0.109, 0.106], ...SHOULDERS];
const SHIRT: readonly Section[] = [[0.945, 0.15, 0.1, 0.1], [0.985, 0.152, 0.102, 0.1], [1.06, 0.15, 0.1, 0.095], [1.15, 0.158, 0.105, 0.099], [1.25, 0.169, 0.111, 0.106], [1.32, 0.176, 0.107, 0.105], ...SHOULDERS];
const FIELD_SHIRT: readonly Section[] = [[0.83, 0.178, 0.138, 0.126], [0.9, 0.167, 0.12, 0.114], [0.96, 0.15, 0.101, 0.1], [1.02, 0.156, 0.104, 0.1], [1.14, 0.165, 0.109, 0.102], [1.25, 0.173, 0.113, 0.108], [1.32, 0.178, 0.108, 0.106], ...SHOULDERS];
const BODICE: readonly Section[] = [[0.99, 0.134, 0.092, 0.092], [1.04, 0.132, 0.091, 0.088], [1.12, 0.141, 0.101, 0.09], [1.21, 0.154, 0.121, 0.095], [1.275, 0.161, 0.124, 0.098], [1.33, 0.166, 0.111, 0.096], ...WOMANS_SHOULDERS];
const SKIRT: readonly Section[] = [[0.47, 0.25, 0.194, 0.198], [0.6, 0.23, 0.178, 0.184], [0.75, 0.204, 0.158, 0.167], [0.87, 0.18, 0.136, 0.15], [0.95, 0.15, 0.108, 0.115], [1.0, 0.135, 0.094, 0.094]];
/** The hips in trousers, between the shirt and the legs. */
const HIPS: readonly Section[] = [[0.8, 0.12, 0.085, 0.09], [0.835, 0.163, 0.104, 0.116], [0.9, 0.163, 0.105, 0.116], [0.965, 0.151, 0.1, 0.102], [0.993, 0.149, 0.099, 0.098]];

/**
 * The figure, facing -z, feet at y = 0, with the attribute `aKind` (which part, ROLE and option each vertex is of).
 * `variant` picks the look (variant mod 4: LOOKS) and the skin, hair and trousers; `lookOf` a look outright.
 *
 * (faces) Two forms of the one figure, from the same sections (src/render/bodyShape.ts): `fine`, for anyone within a
 * few metres of the camera (PeopleDraw `closeRange`), and the near form, coarser and shaded flat. Nothing is hung on a
 * body that can be the body's own surface: a shirt front, a tie, lapels and pocket flaps are cut into the trunk's skin.
 */
export function personPartsGeometry(variant = 0, lookOf?: number, fine = false): THREE.BufferGeometry {
  const P = PERSON;
  // Gull Britannia (agent townsfolk): `lookOf` picks a look outright (GARRISON); skin, hair and civilian trousers
  // are the instance's (ROLE), the colours here only stand in for them where no tone is given.
  const look = lookOf ?? variant % CIVIL_LOOKS;
  const k = Math.floor(variant / CIVIL_LOOKS) + variant;
  const garrison = look === GARRISON;
  const uniform = look === 3;
  const woman = look === 1;
  const trousers = uniform ? 0x1d2433 : 0x4f4c35;
  const legRole = uniform || garrison ? undefined : ROLE.trousers;
  const stocking = 0xc9a48a;
  const leather = woman ? 0x3a2a22 : garrison ? 0x151412 : 0x1e1a17;
  const parts: Part[] = [];
  const add = (geo: THREE.BufferGeometry, part: number, colour: number, o: Partial<Part> = {}) => parts.push({ geo, part, colour, ...o });
  const cloth = { shirt: true } as const;
  const skin = { role: ROLE.skin } as const;
  const hair = { role: ROLE.hair } as const;

  // ---- the legs and the feet
  const leg = fine ? 10 : 5;
  for (const [s, thigh, shin, arm] of [[-1, PART.thighL, PART.shinL, PART.armL], [1, PART.thighR, PART.shinR, PART.armR]] as const) {
    const x = s * P.hipX;
    // The knee is a ball in both its halves, so a bent one shows no gap; a trouser's hem is turned in over the shoe.
    const [hip, knee, ankle] = woman ? [0.066, 0.05, 0.035] : garrison ? [0.078, 0.058, 0.05] : [0.078, 0.06, 0.053];
    const mid = garrison ? 0.088 : (hip + knee) / 2 + 0.004;
    if (woman) {
      // Striding, her thigh comes further forward than any skirt hangs: what comes through is the skirt's own cloth, as
      // the cloth would lie over it, and her stocking begins at the knee.
      const at = 0.535;
      add(limb(x, P.hipY, fine ? [[P.hipY, hip, hip * 1.1], [0.7, hip * 0.98, hip * 1.08], [at, 0.057, 0.06]] : [[P.hipY, hip, hip * 1.1], [at, 0.056, 0.06]], leg, fine ? { cap: 2 } : {}), thigh, 0xffffff, { shirt: true });
      add(limb(x, P.hipY, fine ? [[at + 0.012, 0.05, 0.053], [P.kneeY, knee, knee * 1.04]] : [[at, 0.054, 0.058], [P.kneeY, knee, knee * 1.04]], leg, fine ? { foot: 2 } : {}), thigh, stocking);
    } else add(limb(x, P.hipY, fine ? [[P.hipY, hip, hip * 1.1], [0.74, hip * 0.98, hip * 1.08], [0.6, mid, mid * 1.05], [P.kneeY, knee, knee * 1.04]] : [[P.hipY, hip, hip * 1.1], [P.kneeY, knee, knee * 1.04]], leg, fine ? { cap: 2, foot: 2 } : {}), thigh, trousers, { role: legRole });
    const calf = woman ? 0.05 : garrison ? 0.06 : 0.058;
    if (garrison && fine) {
      // Tall black boots, their tops standing off the breeches.
      add(limb(x, P.kneeY, [[P.kneeY, knee, knee * 1.04], [0.4, knee * 0.93, knee]], leg, { cap: 2 }), shin, trousers);
      add(limb(x, P.kneeY, [[0.445, 0.05, 0.054, 0, 0.004], [0.45, 0.063, 0.068, 0, 0.004], [0.36, 0.061, 0.067, 0, 0.008], [0.2, 0.05, 0.057, 0, 0.006], [0.085, 0.045, 0.053, 0, 0.002], [0.05, 0.044, 0.056]], leg), shin, leather);
    } else add(limb(x, P.kneeY, fine ? [[P.kneeY, knee, knee * 1.04], [0.35, calf, calf * 1.08, 0, woman ? 0.012 : 0.006], [0.2, (calf + ankle) / 2, (calf + ankle) / 1.9, 0, 0.006], [woman ? 0.06 : 0.078, ankle, ankle * 1.08]] : [[P.kneeY, knee, knee * 1.04], [woman ? 0.05 : 0.075, ankle, ankle * 1.08]], leg, fine ? { cap: 2, turnedIn: !woman } : {}), shin, woman ? stocking : garrison ? leather : trousers, { role: woman || garrison ? undefined : legRole });
    if (fine) add(shoe({ x, heel: 0.078, toe: 0.165, half: woman ? 0.038 : 0.049, high: woman ? 0.062 : 0.076, block: woman ? 0.028 : 0.017, narrow: woman }, 9), shin, leather);
    else add(new THREE.BoxGeometry(woman ? 0.075 : 0.095, 0.07, woman ? 0.22 : 0.25).translate(x, 0.035, -0.042), shin, leather);

    // ---- the arms: one sleeve from the shoulder's cap to the cuff, a ring at the elbow where the forearm turns
    const ax = s * P.shoulderX;
    const w = woman ? 0.9 : 1;
    const E = LEG.elbow;
    if (fine) {
      const cuffed = look === 0 || uniform;
      add(limb(ax, P.shoulderY, [[P.shoulderY, 0.05 * w, 0.044 * w], [1.31, 0.05 * w, 0.053 * w], [1.2, 0.045 * w, 0.05 * w], [E + 0.012, 0.043 * w, 0.047 * w], [E - 0.014, 0.042 * w, 0.046 * w], [1.02, 0.041 * w, 0.045 * w], [0.89, 0.035 * w, 0.038 * w]], 12, { cap: 4, turnedIn: true, slope: 0.42 }), arm, 0xffffff, cloth);
      if (cuffed) add(limb(ax, 0.9, [[0.9, 0.029, 0.032], [0.876, 0.029, 0.032]], 10, { turnedIn: true }), arm, 0xf2f0ea);
      for (const g of hand(ax, 0.888, 0, s, woman ? 0.86 : 0.95)) add(g, arm, 0, skin);
    } else {
      add(limb(ax, P.shoulderY, [[P.shoulderY, 0.05 * w, 0.044 * w], [E, 0.043 * w, 0.047 * w], [0.87, 0.035 * w, 0.038 * w]], 6, { cap: 1, slope: 0.42 }), arm, 0xffffff, cloth);
      add(new THREE.SphereGeometry(0.042, 5, 3).scale(0.6, 1.25, 1).translate(ax, 0.82, -0.004), arm, 0, skin);
    }
  }

  // ---- the trunk
  const round = fine ? bothSides([0, 0.22, 0.5, 0.85, 1.2, 1.55, 1.95, 2.35, 2.75, PI]) : evenly(6);
  const sections = woman ? BODICE : garrison ? FIELD_SHIRT : look === 2 ? SHIRT : JACKET;
  const trunk = through(sections, 2.35);
  const low = sections[0]![0];
  const heights = fine
    ? [low, ...sections.slice(1, -SHOULDERS.length).map((r) => r[0]), ...SHOULDERS.map((r) => r[0])]
    : [low, 1.27, 1.41, 1.433, 1.477];
  const skinned = trunkSkin(wrap(trunk, heights, round));
  const chest = frontFrame();
  // What is cut into it, in (x to the right seen from the front, height): each a convex outline.
  const both = (pts: readonly (readonly [number, number])[], paint: Omit<Patch, 'pts'>): Patch[] => [{ pts, ...paint }, { pts: pts.map(([x, y]) => [-x, y] as const), ...paint }];
  const own = (shade: number): Omit<Patch, 'pts'> => ({ rgb: [shade, shade, shade], gloss: ROLE.shirt });
  const plain = (hex: number): Omit<Patch, 'pts'> => {
    const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
    return { rgb: [c.r, c.g, c.b], gloss: ROLE.fixed };
  };
  const bare: Omit<Patch, 'pts'> = { rgb: [1, 1, 1], gloss: ROLE.skin };
  if (look === 0) {
    // The jacket's V: the shirt, the tie's knot and blade, and the lapels turned back beside it.
    paintOn(skinned, chest, [
      { pts: [[-0.052, 1.49], [0.052, 1.49], [0, 1.15]], ...plain(0xf2f0ea) },
      { pts: fine ? [[-0.0085, 1.452], [0.0085, 1.452], [0.0165, 1.258], [0, 1.15], [-0.0165, 1.258]] : [[-0.012, 1.49], [0.012, 1.49], [0, 1.15]], ...plain(0x5a2428) },
      ...(fine ? [{ pts: [[-0.0145, 1.49], [0.0145, 1.49], [0.009, 1.448], [-0.009, 1.448]] as const, ...plain(0x4a1c20) }] : []),
      ...(fine ? both([[0.052, 1.49], [0.083, 1.4], [0.013, 1.125], [0, 1.15]], own(0.8)) : []),
    ]);
  } else if (uniform) {
    if (fine) paintOn(skinned, chest, both([[0.045, 1.312], [0.115, 1.312], [0.113, 1.288], [0.08, 1.28], [0.047, 1.288]], own(0.7)));
  } else if (woman) {
    // A round neck, and the collar turned down about it.
    paintOn(skinned, chest, [
      ...(fine ? [{ pts: [[-0.062, 1.49], [0.062, 1.49], [0.05, 1.428], [0.024, 1.41], [-0.024, 1.41], [-0.05, 1.428]] as const, ...own(0.86) }] : []),
      { pts: [[-0.046, 1.49], [0.046, 1.49], [0.034, 1.444], [0, 1.43], [-0.034, 1.444]], ...bare },
    ]);
  } else if (look === 2) {
    // An open neck: a little skin in the V, the collar's points either side of it.
    paintOn(skinned, chest, [
      { pts: [[-0.036, 1.49], [0.036, 1.49], [0, 1.418]], ...bare },
      ...(fine ? both([[0.036, 1.49], [0.066, 1.452], [0.035, 1.412], [0, 1.418]], own(0.88)) : []),
    ]);
  } else {
    // The field shirt: its placket, and a pocket with a flap on each breast.
    paintOn(skinned, chest, [
      ...both([[0.04, 1.335], [0.112, 1.335], [0.112, 1.312], [0.076, 1.3], [0.04, 1.312]], own(0.72)),
      ...(fine ? [{ pts: [[-0.013, 1.49], [0.013, 1.49], [0.013, 1.25], [-0.013, 1.25]] as const, ...own(0.88) }] : []),
    ]);
  }
  for (const role of [ROLE.fixed, ROLE.shirt, ROLE.skin]) {
    const geo = ofRole(skinned, role);
    if (geo) parts.push({ geo, part: PART.body, colour: 0, painted: true, ...(role === ROLE.shirt ? cloth : { role }) });
  }
  // The hem's underside, for an eye below it: a coat has an edge and a dark inside.
  if (fine && !woman && look !== 2) add(wrap(outside(trunk, -0.012), [low, low + 0.05], round, true), PART.body, 0, { shirt: true, shade: 0.45 });
  if (woman) {
    const skirt = through(SKIRT, 2.1);
    const about = fine ? evenly(20) : evenly(9);
    add(wrap(skirt, fine ? [0.47, 0.55, 0.67, 0.78, 0.87, 0.94, 1.0] : [0.47, 0.87, 1.0], about), PART.body, 0xffffff, cloth);
    // The hem turned under, and the inside, for a gull's eye.
    if (fine) add(wrap(outside(skirt, (_a, y) => -0.004 - 0.05 * ease(0.47, 0.62, y)), [0.4702, 0.62, 0.85], about, true), PART.body, 0, { shirt: true, shade: 0.55 });
    if (fine) {
      // The belt of the dress.
      add(wrap(outside(through(BODICE, 2.35), 0.004), [0.992, 1.018], round), PART.body, 0, { shirt: true, shade: 0.62 });
    }
    // A handbag on the left arm (the third option): a framed bag, its clasp, and the handle over the wrist.
    const bx = -P.shoulderX - 0.052;
    add(limb(bx, 0.95, [[0.955, 0.016, 0.085], [0.93, 0.03, 0.098], [0.82, 0.036, 0.112]], fine ? 8 : 4, { sq: 3.4 }), PART.armL, 0x3a2a22, { opt: 3 });
    add(new THREE.BoxGeometry(0.036, 0.012, 0.176).translate(bx, 0.955, 0), PART.armL, 0xb89a55, { opt: 3 });
    if (fine) add(new THREE.TorusGeometry(0.06, 0.006, 5, 10, PI).rotateY(PI / 2).translate(bx, 0.957, 0), PART.armL, 0x3a2a22, { opt: 3 });
  } else if (look === 2) add(wrap(through(HIPS, 2.3), fine ? [0.8, 0.835, 0.9, 0.965, 0.993] : [0.82, 0.93], fine ? round : evenly(6)), PART.body, trousers, { role: legRole });
  else if (fine) add(wrap(through(HIPS, 2.3), [0.8, 0.82, 0.835], round), PART.body, trousers, { role: legRole });

  // ---- the neck, and what is about it
  const neck: readonly Section[] = [[1.42, 0.056, 0.05, 0.05, 0.012], [1.475, 0.05, 0.049, 0.05, 0.013], [1.545, 0.047, 0.047, 0.05, 0.016]];
  add(wrap(through(neck), fine ? [1.44, 1.475, 1.54] : [1.44, 1.53], evenly(fine ? 12 : 5)), PART.head, 0, skin);
  if (fine && !woman) {
    // A collar: the shirt's white one, the field shirt's stand collar with its white liner, the tunic's, a shirt's own.
    const stand = (grow: number, y0: number, y1: number, tip: number): readonly Section[] => [[y0, 0.062 + grow, 0.053 + grow, 0.06 + grow, 0.01], [y1, 0.053 + grow, 0.052 + grow - tip, 0.055 + grow, 0.013]];
    const collar = (s: readonly Section[], colour: number, o: Partial<Part>) => add(wrap(through(s), [s[0]![0], s[1]![0]], evenly(14)), PART.body, colour, o);
    if (look === 0) {
      collar(stand(0.001, 1.464, 1.496, 0), 0xf2f0ea, {});
      add(wrap((a, y) => through(stand(0.007, 1.455, 1.489, 0))(a, y), [1.455, 1.489], [-PI, -2.6, -2.2, -1.8, -1.35, -0.95, 0.95, 1.35, 1.8, 2.2, 2.6]), PART.body, 0, { shirt: true, shade: 0.8 });
    } else if (garrison) {
      collar(stand(0.004, 1.462, 1.5, 0), 0, { shirt: true, shade: 0.92 });
      collar(stand(0.002, 1.49, 1.506, 0), 0xe8e4d8, {});
    } else collar(stand(0.003, 1.462, uniform ? 1.5 : 1.489, 0), 0, { shirt: true, shade: uniform ? 1 : 0.9 });
  }

  if (garrison) {
    // The brown belt in its place on the shirt, and its buckle; then what a man on patrol carries.
    const belted = outside(trunk, fine ? 0.004 : 0.02);
    add(wrap(belted, [0.936, 0.982], round), PART.body, 0x5a3a22);
    if (fine) add(laid(frontOf(belted), (t) => [(t - 0.5) * 0.05, 0.938, 0.98], 3, 0.003), PART.body, 0xb08d3e);
    armed(add, trunk, fine);
  }

  // ---- the head
  const H = STREET_HEAD;
  const face = headSurface(H, fine);
  if (fine) {
    add(wrap(face, FACE_ROWS.map((v) => headAt(H, v)), FACE_COLUMNS), PART.head, 0, skin);
    if (!woman) for (const s of [-1, 1]) add(ear(H, s), PART.head, 0, skin);
  } else {
    add(wrap(face, [0, 0.1, 0.33, 0.66, 0.9].map((v) => headAt(H, v)), evenly(8)), PART.head, 0, skin);
  }
  const hairAngles = fine ? HAIR_COLUMNS : evenly(8);
  const hairRows = fine ? [0, 0.1, 0.3, 0.52, 0.76, 1] : [0, 0.3, 0.6, 1];
  // The plainer head has few rings, so its hair turns where they are or the skin comes through it.
  const rings = fine ? undefined : [0, 0.66, 0.9, 1];
  if (woman) {
    const scarf = [0xc9a23a, 0x9a3a3a, 0x6f8fb3, 0xe8e0cc][k % 4]!;
    // Her hair is set for the day, and a headscarf goes over the set (the first option): the scarf is the hair's shape.
    for (const opt of [2, 3]) add(hairOver(H, { line: SET, thick: setThick }, hairAngles, hairRows, rings), PART.head, 0, { ...hair, opt });
    add(hairOver(H, { line: SCARF, thick: (a, v) => 0.066 + setThick(a, v) }, hairAngles, hairRows, rings), PART.head, scarf, { opt: 1 });
    if (fine) {
      // Its ends come round the jaw to a knot under the chin, and hang from it.
      for (const s of [-1, 1]) {
        add(ribbon([{ p: [s * 0.075, 1.512, 0.0], n: [s, 0, -0.2] }, { p: [s * 0.066, 1.488, -0.04], n: [s * 0.8, -0.5, -0.5] }, { p: [s * 0.034, 1.463, -0.07], n: [s * 0.3, -0.6, -0.7] }, { p: [0, 1.455, -0.082], n: [0, -0.4, -0.9] }], 0.034, 0.006), PART.head, scarf, { opt: 1 });
        add(ribbon([{ p: [s * 0.004, 1.456, -0.086], n: [0, 0.1, -1] }, { p: [s * 0.02, 1.425, -0.098], n: [0, 0.2, -1] }, { p: [s * 0.03, 1.39, -0.106], n: [0, 0.2, -1] }], 0.026, 0.004), PART.head, scarf, { opt: 1 });
      }
      add(new THREE.SphereGeometry(0.013, 6, 5).scale(1.2, 0.9, 0.9).translate(0, 1.456, -0.09), PART.head, scarf, { opt: 1 });
    } else add(new THREE.ConeGeometry(0.03, 0.08, 4).translate(0, 1.45, -0.08), PART.head, scarf, { opt: 1 });
  } else {
    // Short back and sides, under whatever hat there is.
    add(hairOver(H, { line: SHORT, thick: shortThick }, hairAngles, hairRows, rings), PART.head, 0, hair);
    // (On the plainer head the last two are a low crown on the hair, no more.)
    const crown: Hair = { line: [[0, 0.92], [PI, 0.9]], thick: () => 0.06 };
    // A man without a hat (the third option of a jacket) has the top of it brushed up and back.
    if (look === 0) add(hairOver(H, !fine ? crown : { line: [[0, 0.85], [0.7, 0.87], [1.2, 0.84], [PI, 0.8]], thick: (a, v) => 0.05 + 0.055 * ease(0.8, 0.97, v) + 0.02 * cos(a) + 0.012 * sin(a) }, fine ? hairAngles : evenly(5), fine ? [0, 0.35, 0.7, 1] : [0, 1]), PART.head, 0, { ...hair, opt: 3 });
    // A lad of the year without one has it combed forward in a fringe.
    if (look === 2) add(hairOver(H, !fine ? crown : { line: [[0, 0.76], [0.6, 0.77], [0.9, 0.72], [1.3, 0.66], [1.8, 0.64], [PI, 0.5]], thick: (_a, v) => 0.045 + 0.04 * ease(0.7, 0.97, v) }, fine ? hairAngles : evenly(5), fine ? [0, 0.35, 0.7, 1] : [0, 1]), PART.head, 0, { ...hair, opt: 1 });
    hats(add, look, fine);
  }
  return partsToGeometry(parts, fine);
}

type Add = (geo: THREE.BufferGeometry, part: number, colour: number, o?: Partial<Part>) => unknown;

/** A hat's sections on the street's head: from (height, how far outside the head at that hat's line, a shift in z). */
function hats(add: Add, look: number, fine: boolean): void {
  const { turned, tip, peak, brim, ring, sideCap } = hatter(fine);
  const HEAD = PART.head;
  if (look === 0) {
    // A trilby: the ribbon, a crown pinched at the front and creased along the top, the brim.
    const felt = 0x4a4238;
    add(turned([[1.655, 0.012], [1.679, 0.0115]], { closed: false }), HEAD, 0x26211b, { opt: 1 });
    const crown = turned(fine ? [[1.678, 0.012], [1.71, 0.008, 0, 0.007], [1.74, -0.001, 0.002, 0.002], [1.753, -0.014, 0.003, -0.008], [1.747, -0.038, 0.003, -0.02]] : [[1.678, 0.012], [1.735, 0, 0.002, 0.002], [1.75, -0.02, 0.003, -0.012]]);
    if (fine) pinch(crown);
    add(crown, HEAD, felt, { opt: 1 });
    add(brim(1.656, 0.05, 0.012), HEAD, felt, { opt: 1 });
  }
  if (look === 0 || look === 2) {
    // A flat cap: a soft crown pulled forward over a short stiff peak.
    const tweed = look === 0 ? 0x5b5346 : 0x4c4a40;
    add(turned(fine ? [[1.64, 0.011], [1.655, 0.016, 0, 0.018], [1.674, 0.017, -0.004, 0.023], [1.692, 0.006, -0.008, 0.013], [1.703, -0.022, -0.008, -0.014]] : [[1.642, 0.012], [1.672, 0.017, -0.004, 0.022], [1.7, -0.018, -0.008, -0.012]]), HEAD, tweed, { opt: 2 });
    add(peak(1.65, 0.042, 0.016, 0.014, 0.95), HEAD, tweed, { opt: 2, shade: 0.8 });
  }
  if (look === 2) {
    // A school cap: close to the skull, a small peak, a button on the crown.
    add(turned(fine ? [[1.642, 0.011], [1.665, 0.01], [1.684, -0.004], [1.695, -0.03]] : [[1.642, 0.011], [1.68, 0], [1.693, -0.028]]), HEAD, 0x5a2428, { opt: 3 });
    add(peak(1.648, 0.04, 0.012, 0.011, 0.85), HEAD, 0x5a2428, { opt: 3 });
    if (fine) add(new THREE.SphereGeometry(0.007, 6, 4).translate(0, 1.702, 0.002), HEAD, 0xc9b27a, { opt: 3 });
  }
  if (look === 3) {
    const blue = 0x161b26;
    // The constable's helmet: a tall shell, its rim, the band, the plate on its front and the boss on top.
    add(turned(fine ? [[1.65, 0.013], [1.69, 0.013], [1.73, 0.006], [1.765, -0.01], [1.79, -0.032], [1.8, -0.056]] : [[1.65, 0.013], [1.73, 0.006], [1.785, -0.026]]), HEAD, blue, { opt: 1 });
    add(brim(1.65, 0.021, 0.012, -0.012), HEAD, blue, { opt: 1 });
    if (fine) add(new THREE.SphereGeometry(0.011, 7, 5).translate(0, 1.808, 0.003), HEAD, 0xc9ccd0, { opt: 1 });
    const plate = (g: number, y0: number, y1: number) => {
      const [, half, front, , z] = ring(g);
      return (t: number): [number, number, number] => [(t - 0.5) * 0.05, y0 + 0.02 * abs(t - 0.5), y1 - 0.02 * abs(t - 0.5) + 0 * half * front * z!];
    };
    const [, half, front, , z] = ring(0.0105);
    const shell = (x: number, y: number) => z! - (front - (y - 1.7) * 0.16) * Math.sqrt(max(0, 1 - (x / half) ** 2));
    add(laid(shell, plate(0.01, 1.684, 1.742), fine ? 4 : 2, 0.003), HEAD, 0xc9ccd0, { opt: 1 });
    for (const opt of [2, 3]) {
      // A peaked cap: the band, the crown standing out over it, the shiny peak, a badge; the cadet's crown is white.
      add(turned([[1.65, 0.011], [1.688, 0.012]], { closed: false }), HEAD, blue, { opt });
      const crown = turned(fine ? [[1.686, 0.012], [1.71, 0.038, 0, 0.034], [1.722, 0.04, 0, 0.036], [1.728, 0.028, 0, 0.024], [1.73, -0.03, 0, -0.03]] : [[1.686, 0.012], [1.714, 0.038, 0, 0.034], [1.728, 0.02, 0, 0.018]]);
      add(crown.translate(0, -1.69, 0).rotateX(0.09).translate(0, 1.69, 0), HEAD, opt === 3 ? 0xf4f2ec : 0x1d2433, { opt });
      add(peak(1.655, 0.045, 0.024, 0.013, 1.0), HEAD, 0x111111, { opt });
      if (fine) add(new THREE.SphereGeometry(0.011, 6, 5).scale(1, 1.15, 0.4).translate(0, 1.676, z! - front - 0.002), HEAD, 0xc9b25a, { opt });
    }
  }
  if (look === GARRISON) {
    // The side cap: a folded boat of cloth, open along its crown, the flap turned up round it, the red star at the front.
    const khaki = 0x6a6744;
    for (const [opt, tilt] of [[1, -0.03], [2, 0.34]] as const) {
      const [crown, flap, star] = sideCap();
      for (const [g, colour, shade] of [[crown, khaki, 0.92], [flap, khaki, 1], [star, 0xb02a22, 1]] as const) add(tip(g, tilt).translate(0.004, 0, 0), HEAD, colour, { opt, shade });
    }
    // Option 3: the cap folded flat and tucked under the belt.
    add(limb(0.158, 0.95, [[0.965, 0.007, 0.05], [0.95, 0.011, 0.075], [0.87, 0.013, 0.09]], fine ? 8 : 4, { sq: 3 }), PART.body, khaki, { opt: 3 });
  }
}

/**
 * (the lead, O-39) On patrol: a rifle slung muzzle up behind the right shoulder, on a webbing sling, and an ammunition
 * pouch on the belt. A plain rifle of no named pattern. All of it rides the trunk. (faces) The sling follows the body:
 * from the fore-end over the shoulder, down the chest on the shirt, and round under the arm to the butt.
 */
function armed(add: Add, trunk: Surface, fine: boolean): void {
  const opt = OPT_ARMED;
  // The rifle is built about the shoulder (y 1.4) and leans its muzzle a little outboard.
  const slung = (geo: THREE.BufferGeometry) => geo.rotateZ(-0.06).translate(0.15, 1.4, 0.142);
  for (const { geo, wood } of rifle(fine)) add(slung(geo), PART.body, wood ? 0x6b4526 : 0x222325, { opt });
  // The sling: off the fore-end, over the shoulder close to the neck side of the sleeve, down the chest, under the arm.
  const web = 0x8c7d57;
  const s = outside(trunk, 0.001);
  const on = (a: number, y: number) => {
    const p = s(a, y);
    const q = trunk(a, y);
    const n: P3 = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    const l = Math.hypot(...n) || 1;
    return { p, n: [n[0] / l, n[1] / l, n[2] / l] as P3 };
  };
  const over: { p: P3; n: P3 }[] = [{ p: [0.146, 1.36, 0.135], n: [0, 0.3, 1] }, { p: [0.135, 1.43, 0.09], n: [0, 0.6, 0.8] }];
  const crest = trunk(1.35, 1.447);
  over.push({ p: [crest[0], crest[1] + 0.004, 0.012], n: [0.3, 0.95, 0] });
  const down: readonly (readonly [number, number])[] = fine ? [[0.98, 1.434], [0.86, 1.4], [0.85, 1.35], [0.88, 1.28], [0.95, 1.2], [1.1, 1.12], [1.4, 1.05], [1.8, 1.0], [2.2, 0.96]] : [[0.95, 1.43], [0.85, 1.35], [0.95, 1.2], [1.4, 1.05], [2.2, 0.96]];
  for (const [a, y] of down) over.push(on(a, y));
  over.push({ p: [0.125, 0.93, 0.15], n: [0, -0.3, 1] });
  add(ribbon(over, 0.032, fine ? 0.0045 : 0.007), PART.body, web, { opt });
  // The pouch on the belt, its flap and its stud.
  const pouch = (g: THREE.BufferGeometry) => g.rotateY(0.42).translate(-0.088, 0.945, -0.104);
  if (fine) {
    add(pouch(limb(0, 0, [[0.03, 0.043, 0.02], [0.012, 0.045, 0.022], [-0.05, 0.042, 0.019], [-0.055, 0.036, 0.014]], 10, { sq: 5, cap: 1 })), PART.body, 0x4a3320, { opt });
    add(pouch(new THREE.BoxGeometry(0.084, 0.006, 0.006).translate(0, -0.012, -0.021)), PART.body, 0x33220f, { opt });
  } else add(pouch(new THREE.BoxGeometry(0.09, 0.08, 0.035)), PART.body, 0x4a3320, { opt });
}

// ---- a trunk's skin, for the paint (src/gull/view/skin.ts): each vertex's role rides where a machine's gloss does
interface TrunkSkin { pos: number[]; nor: number[]; col: number[]; gloss: number[] }
function trunkSkin(g: THREE.BufferGeometry): TrunkSkin {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const s: TrunkSkin = { pos: [], nor: [], col: [], gloss: [] };
  for (let k = 0; k < g.index!.count; k++) {
    const i = g.index!.getX(k);
    s.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    s.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    s.col.push(1, 1, 1);
    s.gloss.push(ROLE.shirt);
  }
  return s;
}
/** Looked at from the front: x to the figure's right as given (the outlines are alike on both sides), y the height. */
const frontFrame = () => ({ at: new THREE.Vector3(), u: new THREE.Vector3(-1, 0, 0), v: new THREE.Vector3(0, 1, 0) });
const paintOn = (s: TrunkSkin, f: ReturnType<typeof frontFrame>, patches: readonly Patch[]) => paint(s, f, patches, 0.01);
/** The triangles of a painted skin that are of one role. */
function ofRole(s: TrunkSkin, role: number): THREE.BufferGeometry | undefined {
  const [pos, nor, col]: number[][] = [[], [], []];
  for (let t = 0; t < s.gloss.length; t += 3) {
    if (Math.round(s.gloss[t]!) !== role) continue;
    for (let i = t * 3; i < t * 3 + 9; i++) {
      pos!.push(s.pos[i]!);
      nor!.push(s.nor[i]!);
      col!.push(s.col[i]!);
    }
  }
  if (!pos!.length) return undefined;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos!, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor!, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col!, 3));
  return g;
}

/**
 * Gull Britannia (agent townsfolk): the far form, for people more than a few tens of metres off: the same parts as
 * boxes (about 100 triangles instead of about 530), posed by the same shader, so a sitter still sits and a walker
 * still walks. Clothing, trousers, skin and hair as the near form's roles.
 */
export function personFarGeometry(): THREE.BufferGeometry {
  const P = PERSON;
  const parts: Part[] = [];
  const boxAt = (w: number, h: number, d: number, x: number, y: number, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  for (const [s, thigh, shin, arm] of [[-1, PART.thighL, PART.shinL, PART.armL], [1, PART.thighR, PART.shinR, PART.armR]] as const) {
    const x = s * P.hipX;
    parts.push({ geo: boxAt(0.13, P.hipY - P.kneeY, 0.14, x, (P.hipY + P.kneeY) / 2), part: thigh, colour: 0, role: ROLE.trousers });
    parts.push({ geo: boxAt(0.1, P.kneeY, 0.12, x, P.kneeY / 2, -0.02), part: shin, colour: 0, role: ROLE.trousers });
    parts.push({ geo: boxAt(0.08, P.shoulderY - 0.8, 0.09, s * P.shoulderX, (P.shoulderY + 0.8) / 2), part: arm, colour: 0, shirt: true });
  }
  parts.push({ geo: boxAt(0.34, P.neckY - 0.86, 0.21, 0, (P.neckY + 0.86) / 2), part: PART.body, colour: 0, shirt: true });
  parts.push({ geo: boxAt(0.17, 0.2, 0.19, 0, 1.56), part: PART.head, colour: 0, role: ROLE.skin });
  parts.push({ geo: boxAt(0.18, 0.06, 0.2, 0, 1.67, 0.01), part: PART.head, colour: 0, role: ROLE.hair });
  return partsToGeometry(parts);
}

function partsToGeometry(parts: Part[], smooth = false): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const partA: number[] = [];
  const roleA: number[] = [];
  const optA: number[] = [];
  const c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    // handoff: (figures2) the close form keeps each shape's own smooth normals (a round head shaded round); the near
    // and far forms are shaded flat, facet by facet, as before.
    if (!smooth || !g.getAttribute('normal')) g.computeVertexNormals();
    // The person's own trousers, skin and hair come from the shader's palettes (white here, tinted there).
    c.setHex(p.role || p.shirt ? 0xffffff : p.colour, THREE.SRGBColorSpace);
    const ps = g.getAttribute('position');
    const ns = g.getAttribute('normal');
    const own = p.painted ? g.getAttribute('color') : undefined;
    if (p.shade !== undefined) c.multiplyScalar(p.shade);
    for (let i = 0; i < ps.count; i++) {
      if (own) c.setRGB(own.getX(i), own.getY(i), own.getZ(i));
      pos.push(ps.getX(i), ps.getY(i), ps.getZ(i));
      nor.push(ns.getX(i), ns.getY(i), ns.getZ(i));
      col.push(c.r, c.g, c.b);
      partA.push(p.part);
      roleA.push(p.shirt ? ROLE.shirt : (p.role ?? ROLE.fixed));
      optA.push(p.opt ?? 0);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // Gull Britannia: (the lead) the part, the role and the option in one attribute (`aKind`: x, y, z), which leaves
  // room among a program's sixteen for the four that carry a walker's joints (iGaitA to iGaitD).
  const kind = new Float32Array(partA.length * 3);
  for (let i = 0; i < partA.length; i++) {
    kind[i * 3] = partA[i]!;
    kind[i * 3 + 1] = roleA[i]!;
    kind[i * 3 + 2] = optA[i]!;
  }
  out.setAttribute('aKind', new THREE.BufferAttribute(kind, 3));
  out.computeBoundingSphere();
  return out;
}

/** Shared clock for every people material (seconds). */
export const peopleTime = { value: 0 };
/**
 * Gull Britannia (agent townsfolk): 1 for the idle movement of people standing and sitting (the weight shift, the
 * arms, a chatter's gestures, the turning head), 0 under the reader's "reduce motion" (src/render/flagMotion.ts),
 * which holds them still. Walkers still walk.
 */
export const peopleIdle = { value: 1 };

/** A GLSL array of linear colours from sRGB hex. */
const glslColours = (name: string, list: readonly number[]) => {
  const c = new THREE.Color();
  const v = list.map((h) => {
    c.setHex(h, THREE.SRGBColorSpace);
    return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
  });
  return `const vec3 ${name}[${list.length}] = vec3[${list.length}](${v.join(', ')});`;
};

const POSE_GLSL = /* glsl */ `
attribute vec3 aKind;
#define aPart aKind.x
#define aRole aKind.y
#define aOpt aKind.z
attribute vec4 iMotion;
attribute vec4 iTone;
// Gull Britannia: (the lead) a walker's joints for this frame (src/render/gait.ts G): A the right leg's hip, knee and
// foot and the pelvis's rise; B the left leg's and how far the person is in stride (0 standing); C the trunk's twist,
// roll and lean; D the arms' swing (right, left) and the elbows' bend.
// Gull Britannia: (standing) somebody standing or sitting near to has the same sixteen from their idle pose
// (src/render/idle.ts), with C's last the pelvis's shift to the right (m; sitting, the right leg's over the left);
// and, not answering a gull, iMotion's x and y are the head's nod and turn, iTone's w the forearms' turns in (packed).
attribute vec4 iGaitA;
attribute vec4 iGaitB;
attribute vec4 iGaitC;
attribute vec4 iGaitD;
uniform float uPeopleTime;
uniform float uPeopleIdle;
${glslColours('P_SKIN', SKIN)}
${glslColours('P_HAIR', HAIR)}
${glslColours('P_TROUSERS', TROUSERS)}
vec3 pRotX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }
vec3 pRotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }
vec3 pRotZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z); }
// Gull Britannia (agent townsfolk): the person's own trousers, skin or hair, by the vertex's role.
vec3 personTone() {
  if (aRole > 1.5 && aRole < 2.5) return P_TROUSERS[int(iTone.x) % ${TROUSERS.length}];
  if (aRole > 2.5 && aRole < 3.5) return P_SKIN[int(iTone.y) % ${SKIN.length}];
  if (aRole > 3.5) return P_HAIR[int(iTone.z) % ${HAIR.length}];
  return vec3(1.0);
}
// (portrait) How far the joint this vertex's cloth lies over is bent: 0 straight, 1 doubled (closeDetail.ts pdCrook).
float pBend = 0.0;
// Pose a vertex (and its normal) of part 'part' for the instance's motion.
void personPose(inout vec3 p, inout vec3 n) {
  float part = aPart;
  float act = iMotion.z;
  // Gull Britannia (agent townsfolk): a negative seed is a child (drawn smaller by its instance scale; the head here
  // a third larger, as a child's is to its height).
  float child = iMotion.w < 0.0 ? 1.0 : 0.0;
  float seed = abs(iMotion.w);
  // Gull Britannia: (the lead, O-39) a seed of 1 and over is someone armed; its fraction is the seed as before.
  float armed = seed >= 1.0 ? 1.0 : 0.0;
  seed = fract(seed);
  // Gull Britannia: a part of another option (a hat this one is not wearing) collapses to a point (optionOf); so
  // does what only someone armed carries (OPT_ARMED) on anyone who is not.
  float opt = seed < 0.4 ? 1.0 : (seed < 0.7 ? 2.0 : 3.0);
  bool gone = aOpt > 3.5 ? armed < 0.5 : (aOpt > 0.5 && abs(aOpt - opt) > 0.5);
  if (gone) { p = vec3(0.0); n = vec3(0.0, 1.0, 0.0); return; }
  // Where the vertex is on the figure as built: which side of a joint it is on is read from this.
  float restY = p.y;
  if (child > 0.5 && part > 6.5) p = vec3(0.0, ${PERSON.neckY.toFixed(3)}, 0.0) + (p - vec3(0.0, ${PERSON.neckY.toFixed(3)}, 0.0)) * 1.3;
  float t = uPeopleTime;
  // The idle clock: stopped under reduced motion (each person keeps the pose of its own seed).
  float ti = t * uPeopleIdle;
  // Gull Britannia: (the lead; owner, 12 December 2026) the walk and the run are worked once a person a frame
  // (src/render/gait.ts): each foot planted from its heel's strike to its toe's leaving, the knees, the pelvis, the
  // hips and shoulders, the arms and their elbows. Here the parts are only turned by what it found. 0 standing, 1 in
  // full stride: what a person does standing still fades out as they set off.
  float walking = iGaitB.w;
  float answering = act > 8.5 ? 1.0 : 0.0;
  float sitting = act > 3.5 && act < 5.5 ? 1.0 : 0.0;
  float lounge = act > 4.5 && act < 5.5 ? 1.0 : 0.0;
  float fish = act > 5.5 && act < 6.5 ? 1.0 : 0.0;
  float hold = act > 6.5 && act < 7.5 ? 1.0 : 0.0;
  // Legs: sitting, the thighs along the seat and the feet flat on the ground a little ahead of the knees; in a
  // deckchair, the thighs up to its front bar and the feet on the grass (src/render/sitting.ts: the chair's own side).
  // (A positive turn about x swings a hanging limb forward, towards -z; a negative one tips an upright part forward.)
  float hipL = iGaitB.x + sitting * ${SIT.thigh.toFixed(4)} + lounge * ${(LOUNGE.thigh[0] - SIT.thigh).toFixed(4)};
  float hipR = iGaitA.x + sitting * ${SIT.thigh.toFixed(4)} + lounge * ${(LOUNGE.thigh[1] - SIT.thigh).toFixed(4)};
  float kneeL = iGaitB.y + sitting * ${SIT.knee.toFixed(4)} + lounge * ${(LOUNGE.knee[0] - SIT.knee).toFixed(4)};
  float kneeR = iGaitA.y + sitting * ${SIT.knee.toFixed(4)} + lounge * ${(LOUNGE.knee[1] - SIT.knee).toFixed(4)};
  float footL = iGaitB.z + sitting * ${SIT.foot.toFixed(4)} + lounge * ${(LOUNGE.foot[0] - SIT.foot).toFixed(4)};
  float footR = iGaitA.z + sitting * ${SIT.foot.toFixed(4)} + lounge * ${(LOUNGE.foot[1] - SIT.foot).toFixed(4)};
  // Gull Britannia: (people) a kick (the leg drawn back, then swung through) and a duck (down on the haunches).
  float pr = clamp(iMotion.x, 0.0, 1.0);
  float kickA = act > 8.5 && act < 9.5 ? 1.0 : 0.0;
  float kk = pr < 0.5 ? -0.7 * smoothstep(0.0, 0.5, pr) : (pr < 0.7 ? mix(-0.7, 1.05, smoothstep(0.5, 0.7, pr)) : mix(1.05, 0.0, smoothstep(0.7, 1.0, pr)));
  hipR += kickA * kk;
  kneeR -= kickA * 0.9 * (pr < 0.5 ? smoothstep(0.0, 0.5, pr) : 1.0 - smoothstep(0.5, 0.65, pr));
  float duck = act > 12.5 && act < 13.5 ? smoothstep(0.0, 0.35, pr) * (1.0 - smoothstep(0.85, 1.0, pr)) : 0.0;
  hipL += duck * 0.9;
  hipR += duck * 0.9;
  kneeL -= duck * 1.3;
  kneeR -= duck * 1.3;
  footL += duck * 0.4;
  footR += duck * 0.4;
  // Standing still: the weight shifts from foot to foot now and then.
  float still = (1.0 - walking) * (1.0 - sitting);
  // (manner) Each at their own measure and by their own amount, or a far crowd sways as one.
  float own = fract(seed * 17.31);
  float shift = still * (0.02 + 0.05 * own) * sin(ti * (0.24 + 0.3 * fract(seed * 5.37)) + seed * 47.0);
  // Gull Britannia: (standing) the forearms' turns in towards the body's middle (left, right), from one number.
  vec2 turnIn = iTone.w > 0.5 ? vec2(floor(iTone.w) / 256.0 - 4.0, fract(iTone.w) * 8.001 - 4.0) : vec2(0.0);
  pBend = part < 0.5 ? sitting : (part < 4.5 ? clamp(-(part < 1.5 || (part > 2.5 && part < 3.5) ? kneeL : kneeR) / 1.4, 0.0, 1.0) : 0.0);
  vec3 hipLp = vec3(-${PERSON.hipX.toFixed(3)}, ${PERSON.hipY.toFixed(3)}, 0.0);
  vec3 hipRp = vec3(${PERSON.hipX.toFixed(3)}, ${PERSON.hipY.toFixed(3)}, 0.0);
  vec3 kneeLp = vec3(-${PERSON.hipX.toFixed(3)}, ${PERSON.kneeY.toFixed(3)}, 0.0);
  vec3 kneeRp = vec3(${PERSON.hipX.toFixed(3)}, ${PERSON.kneeY.toFixed(3)}, 0.0);
  if (part > 2.5 && part < 4.5) {
    bool left = part < 3.5;
    // The foot turns at the ankle: it lies flat while the shin goes over it, and rolls from the heel to the toe.
    if (restY < ${LEG.footTop.toFixed(3)}) {
      // Gull Britannia: (manner) and it is turned out, or stays as it was put while its owner turns over it.
      float fq = fract(left ? iTone.y : iTone.x);
      vec3 av = vec3(left ? -${PERSON.hipX.toFixed(3)} : ${PERSON.hipX.toFixed(3)}, 0.0, 0.0);
      if (fq > 0.0005) {
        float fy = (fq * 2.0 - 1.0) * ${FEET_TURN.toFixed(3)};
        p = av + pRotY(p - av, -fy);
        n = pRotY(n, -fy);
      }
      vec3 ap = vec3(left ? -${PERSON.hipX.toFixed(3)} : ${PERSON.hipX.toFixed(3)}, ${LEG.ankle.toFixed(3)}, 0.0);
      float fa = left ? footL : footR;
      p = ap + pRotX(p - ap, fa);
      n = pRotX(n, fa);
    }
    vec3 kp = left ? kneeLp : kneeRp;
    float ka = left ? kneeL : kneeR;
    p = kp + pRotX(p - kp, ka);
    n = pRotX(n, ka);
  }
  if (part > 0.5 && part < 4.5) {
    bool left = part < 1.5 || (part > 2.5 && part < 3.5);
    vec3 hp = left ? hipLp : hipRp;
    float ha = left ? hipL : hipR;
    p = hp + pRotX(p - hp, ha);
    n = pRotX(n, ha);
    // Gull Britannia: (standing) the pelvis over one foot: the legs lean from soles that stay where they are. Sitting,
    // the same figure is the right leg going over the left, from the knee down.
    if (sitting < 0.5) {
      float lt = clamp((p.y - ${LEG.footTop.toFixed(3)}) / ${(PERSON.hipY - LEG.footTop).toFixed(3)}, 0.0, 1.0);
      p.x += iGaitC.w * lt;
      // (manner) The foot is not always under its hip: how far to the side it is put.
      float fx = fract(iTone.z) * 1024.0;
      if (fx > 0.001) p.x += (((left ? fract(fx) : floor(fx) / 1024.0) * 2.0 - 1.0) * ${FEET_ASIDE.toFixed(3)}) * (1.0 - lt);
    }
    else if (!left) p.x += iGaitC.w * clamp((${PERSON.hipY.toFixed(3)} - restY) / 0.4, 0.0, 1.4);
  }
#if PEOPLE_LOOK == 1
  // Gull Britannia: (the lead) a skirt lies over the thighs of a woman sitting (it stood as a cone through her lap).
  if (part < 0.5 && restY < 0.965 && sitting > 0.5) {
    vec3 lp = vec3(0.0, 0.9, 0.0);
    vec3 q = p - lp;
    q.z *= 0.55;
    // (faces) In a deckchair the trunk's own lean back is taken off it, or the skirt stands up off her lap.
    float la = (0.5 * (hipL + hipR) - lounge * ${LOUNGE.back.toFixed(4)}) * smoothstep(0.965, 0.87, restY);
    p = lp + pRotX(q, la);
    n = pRotX(n, la);
  }
#endif
  // Arms: swing against the legs walking, the elbow bending as the hand comes forward; chatting, the right hand
  // gestures from the elbow; leaning, both forward on the rail; fishing, both forward on the rod; holding, the right
  // forward (a cup, a cone, a lead); sitting, the hands on the lap.
  float chat = act > 1.5 && act < 2.5 ? 1.0 : 0.0;
  float lean = act > 2.5 && act < 3.5 ? 1.0 : 0.0;
  float talk = chat * (1.0 - walking) * smoothstep(-0.3, 0.3, sin(ti * 0.31 + seed * 3.0));
  float lap = sitting * ${SIT.arm.toFixed(3)} + lounge * ${(LOUNGE.arm - SIT.arm).toFixed(3)};
  float lapElbow = sitting * ${SIT.elbow.toFixed(3)} + lounge * ${(LOUNGE.elbow - SIT.elbow).toFixed(3)};
  float armL = still * (0.07 * own + 0.04 * sin(ti * (0.3 + 0.4 * own) + seed * 31.0)) + lean * 0.9 + lap + fish * 0.85;
  float armR = still * (0.07 - 0.12 * own + 0.04 * sin(ti * (0.6 - 0.3 * own) + seed * 23.0)) + lean * 0.9 + lap + fish * 0.95 + hold * 0.8
    + talk * (0.32 + 0.16 * sin(ti * 1.9 + seed * 5.0));
  float elbL = lapElbow;
  float elbR = lapElbow + talk * (1.05 + 0.35 * sin(ti * 1.9 + seed * 5.0 + 0.9));
  // Gull Britannia: (people) the arms in an answer: thrown back and over (a throw), out with something (an offer),
  // both up and waving (a shoo, a swat, fists at the sky), up at the gull (a point), to the brow (a salute), hugged in
  // (shielding the chips), over the head (a duck), out for balance (a kick).
  float thr = act > 9.5 && act < 10.5 ? 1.0 : 0.0;
  float ta = pr < 0.5 ? -2.5 * smoothstep(0.0, 0.5, pr) : (pr < 0.65 ? mix(-2.5, 1.3, smoothstep(0.5, 0.65, pr)) : mix(1.3, 0.2, smoothstep(0.65, 1.0, pr)));
  float off = act > 10.5 && act < 11.5 ? 1.0 : 0.0;
  float oa = smoothstep(0.0, 0.4, pr) * 1.2 + 0.4 * (smoothstep(0.48, 0.55, pr) - smoothstep(0.55, 0.75, pr));
  float wav = act > 11.5 && act < 12.5 ? smoothstep(0.0, 0.25, pr) : 0.0;
  float pnt = act > 13.5 && act < 14.5 ? smoothstep(0.0, 0.3, pr) : 0.0;
  float sal = act > 14.5 && act < 15.5 ? smoothstep(0.0, 0.3, pr) * (1.0 - smoothstep(0.85, 1.0, pr)) : 0.0;
  float lookUp = act > 15.5 && act < 16.5 ? 1.0 : 0.0;
  float shd = act > 16.5 && act < 17.5 ? smoothstep(0.0, 0.3, pr) : 0.0;
  armL = armL * (1.0 - answering) + wav * (2.5 + 0.45 * sin(ti * 13.0 + seed * 3.0 + 1.6)) + shd * 0.9 + duck * 2.6 + kickA * 0.5 + thr * 0.4;
  armR = armR * (1.0 - answering) + thr * ta + off * oa + wav * (2.5 + 0.45 * sin(ti * 13.0 + seed * 3.0)) + pnt * 2.1 + sal * ${SALUTE.arm.toFixed(3)} + shd * 0.9 + duck * 2.6;
  // The elbows in an answer: the hand to the brow (a salute), the forearms across the chest (shielding), over the head.
  elbL = elbL * (1.0 - answering) + shd * 1.6 + duck * 1.0 + wav * 0.25;
  elbR = elbR * (1.0 - answering) + sal * ${SALUTE.elbow.toFixed(3)} + shd * 1.6 + duck * 1.0 + wav * 0.25;
  // Gull Britannia: (the lead, O-47) a lookout: the upper arms forward and the forearms folded back and up, which
  // brings both hands before the eyes (0.2 m over the shoulders, 0.19 m ahead), where the glasses are drawn.
  float watch = act > 17.5 && act < 18.5 ? 1.0 : 0.0;
  armL += watch * 1.25;
  armR += watch * 1.25;
  elbL += watch * 2.25;
  elbR += watch * 2.25;
  // Gull Britannia: (standing) what the walk or the idle pose adds to the act's own arms. (For somebody answering a
  // gull the street sends the walk's as nought, src/render/population.ts, and what is left of the pose they had.)
  armL += iGaitD.y;
  armR += iGaitD.x;
  elbL += iGaitD.w;
  elbR += iGaitD.z;
  if (part > 4.5 && part < 6.5) {
    bool left = part < 5.5;
    pBend = clamp((left ? elbL : elbR) / 1.6, 0.0, 1.0);
    float sx = left ? -${PERSON.shoulderX.toFixed(3)} : ${PERSON.shoulderX.toFixed(3)};
    // (portrait) Fingers close on what is held: at the knuckles and again at the middle joint, towards the palm (which faces the
    // thigh); the thumb stays along the other side of it. Both hands on a rod, the glasses or a rail; one round a cup or a paper.
    float grip = max(max(fish, watch), max(lean * 0.6, left ? 0.0 : max(hold, off * 0.7)));
    if (grip > 0.0 && aRole > 2.5 && aRole < 3.5 && restY < 0.8215 && p.z > -0.045) {
      float c1 = (left ? 1.0 : -1.0) * grip;
      if (restY < 0.79) {
        vec2 j = vec2(sx, 0.79);
        p.xy = j + pRotZ(vec3(p.xy - j, 0.0), c1 * 1.15).xy;
        n = pRotZ(n, c1 * 1.15);
      }
      vec2 j1 = vec2(sx, 0.8215);
      p.xy = j1 + pRotZ(vec3(p.xy - j1, 0.0), c1 * 1.2).xy;
      n = pRotZ(n, c1 * 1.2);
    }
    if (restY < ${(LEG.elbow - 0.005).toFixed(3)}) {
      vec3 ep = vec3(sx, ${LEG.elbow.toFixed(3)}, 0.0);
      float ea = left ? elbL : elbR;
      p = ep + pRotX(p - ep, ea);
      n = pRotX(n, ea);
      float ti2 = left ? -turnIn.x : turnIn.y;
      if (ti2 != 0.0) {
        p = ep + pRotY(p - ep, ti2);
        n = pRotY(n, ti2);
      }
      // Gull Britannia: (the lead) a salute: the forearm turned in about the upper arm, so the fingers come to the
      // brow. Bent in one plane only, the hand stood in the air beside the cap, a hand's breadth clear of the head.
      if (!left && sal > 0.0) {
        p = ep + pRotY(p - ep, sal * ${SALUTE.turnIn.toFixed(3)});
        n = pRotY(n, sal * ${SALUTE.turnIn.toFixed(3)});
      }
    }
    vec3 sp = vec3(sx, ${PERSON.shoulderY.toFixed(3)}, 0.0);
    float aa = left ? armL : armR;
    p = sp + pRotX(p - sp, aa);
    n = pRotX(n, aa);
    // ... and the upper arm level and out from the shoulder, the elbow forward of the body's side.
    if (!left && sal > 0.0) {
      p = sp + pRotY(p - sp, -sal * ${SALUTE.out.toFixed(3)});
      n = pRotY(n, -sal * ${SALUTE.out.toFixed(3)});
    }
  }
  // Head: looking about when still (now and then over a shoulder), down at the water leaning.
  if (part > 6.5) {
    vec3 np = vec3(0.0, ${PERSON.neckY.toFixed(3)}, 0.0);
    // Gull Britannia: (standing) near to, the turn and the nod are the idle pose's, and the shader's own turn gives way.
    if (answering < 0.5) {
      p = np + pRotX(p - np, iMotion.x);
      n = pRotX(n, iMotion.x);
    }
    float yaw = iMotion.y + (1.0 - walking) * (still + sitting) * (1.0 - fish) * (1.0 - answering) * 0.6 * sin(ti * (0.15 + 0.14 * own) + seed * 41.0) * smoothstep(0.1, 0.7, sin(ti * (0.1 + 0.09 * own) + seed * 29.0));
    p = np + pRotY(p - np, yaw);
    n = pRotY(n, yaw);
    // Gull Britannia: (people) up at the gull (looking, pointing, waving at it), down behind the shoulders (shielding, ducking).
    // In a deckchair most watch the band, the chin down from the canvas; one in five has the head back, dozing.
    float nod = lean * -0.35 + lounge * (fract(seed * 7.3) > 0.8 ? 0.2 : -0.3) + lookUp * 0.4 + pnt * 0.45 + wav * 0.25 + sal * 0.1 - shd * 0.3 - duck * 0.4;
    p = np + pRotX(p - np, nod);
    n = pRotX(n, nod);
  }
  // Upper body: the hips turn with the leading leg and the shoulders against them (the head keeps its eyes ahead);
  // leaning forward on the rail, into a walk and more into a run; back in a deckchair; over the standing leg.
  if (part < 0.5 || part > 4.5) {
    vec3 wp = vec3(0.0, 0.95, 0.0);
    float tw = part > 6.5 ? 0.0 : (part > 4.5 ? -iGaitC.x : iGaitC.x * (1.0 - 2.0 * smoothstep(0.9, ${PERSON.shoulderY.toFixed(3)}, restY)));
    p = pRotY(p, tw);
    n = pRotY(n, tw);
    float bend = -lean * 0.3 - iGaitC.z + lounge * ${LOUNGE.back.toFixed(4)} - duck * 0.55 - shd * 0.35 - off * 0.15 + kickA * 0.12 + thr * (pr < 0.5 ? 0.15 : -0.2);
    p = wp + pRotX(p - wp, bend);
    n = pRotX(n, bend);
    float roll = shift + iGaitC.y;
    p = wp + pRotZ(p - wp, roll);
    n = pRotZ(n, roll);
    p.x += (1.0 - sitting) * iGaitC.w;
  }
  // Sitting: down onto the seat (a deckchair's hollow is lower). Walking: the pelvis rides on the legs.
  p.y -= sitting * ${(PERSON.hipY - SIT.hipY).toFixed(3)} + lounge * ${(SIT.hipY - LOUNGE.hipY).toFixed(3)} + duck * 0.2;
  p.y += iGaitA.w;
}
`;


/**
 * Gull Britannia (agent closeup): the figure close to, in the material (fresh-eyes review R-14: "smooth figures against
 * a textured town"). The rest pose's position, the part, the role and the seed go to the fragment shader, which draws
 * on the same triangles: cloth that reads as cloth (a weave or a tweed, seams at the sides, the hems of jackets,
 * trousers and sleeves, creases at elbow and knee, a trouser crease, lapels, buttons and pocket flaps on a jacket, a
 * button placket and collar on a shirt, a ribbed jumper's welt), dresses of 1967 by the seed (plain, polka dot,
 * gingham, stripe, a small flower print), hair broken into strands, and a face: eyes with their whites, brows, the
 * shadow under the nose, a mouth. Everything fades out as it gets smaller than a pixel (fwidth), so it costs only
 * where it is seen and never sparkles; the far form leaves it out (PEOPLE_FAR). No triangles are added.
 */
const DETAIL_VERT = /* glsl */ `
varying float vBend;
varying vec3 vRest;
varying float vRole;
varying float vPart;
varying float vSeed;
varying vec3 vHair;
`;

const DETAIL_FRAG = /* glsl */ `
varying vec3 vRest;
varying float vRole;
varying float vPart;
varying float vSeed;
varying vec3 vHair;
varying float vBend;
${CLOSE_GLSL}
vec3 personDetail(vec3 base) {
#ifdef PEOPLE_FAR
  return base;
#else
  vec3 p = vRest;
  float fw = max(length(fwidth(p)), 1e-5);
  // How much fine detail shows: all of it at about a centimetre a pixel (a figure a few metres off), none by 3.5 cm.
  float near = 1.0 - smoothstep(0.011, 0.035, fw);
  pdRise = 0.0;
  pdRough = 0.86;
  if (near <= 0.0) return base;
  // The finest grain (weave, flecks, knitted ribs) only where a pixel is a few millimetres.
  float fine = 1.0 - smoothstep(0.004, 0.012, fw);
  float role = vRole;
  float part = vPart;
  float seed = vSeed;
  float k = 1.0;
  vec3 col = base;
  bool clothes = role > 0.5 && role < 2.5;
  bool front = p.z < -0.02;
  bool arm = part > 4.5 && part < 6.5;
  bool leg = part > 0.5 && part < 4.5;
#if PEOPLE_LOOK == 3 || PEOPLE_LOOK == 4
  // (portrait) A uniform's trousers bring their own colour (role 0), and are cloth all the same; its boots are leather.
  bool own = role < 0.5 && leg && max(base.r, max(base.g, base.b)) > 0.012 && p.y > 0.09;
  clothes = clothes || own;
#endif
  if (role < 0.5 && leg && !clothes && base.r < 0.06) col = pdLeather(col, p, fw, near);
  if (clothes) {
    // (portrait) The cloth, by the look, the seed and which garment it is (closeDetail.ts CLOTH), and how it hangs.
    vec2 st = vec2(p.x * 0.8 + p.z * 0.6, p.y);
#if PEOPLE_LOOK == 0
    float kind = role > 1.5 || fract(seed * 5.3) < 0.45 ? ${CLOTH.serge}.0 : ${CLOTH.tweed}.0;
#elif PEOPLE_LOOK == 2
    float kind = role > 1.5 ? ${CLOTH.serge}.0 : (fract(seed * 7.3) < 0.5 ? ${CLOTH.cotton}.0 : ${CLOTH.knit}.0);
#elif PEOPLE_LOOK == 3
    float kind = ${CLOTH.serge}.0;
#else
    float kind = ${CLOTH.cotton}.0;
#endif
    col = pdWeave(col, st, kind, fine, near);
    if (part < 0.5) {
#if PEOPLE_LOOK == 1
      // A skirt hangs from the waist in folds; over a lap it lies.
      k *= p.y < 1.0 ? pdHang(p, 1.0, 0.485, 0.0065 * (1.0 - 0.7 * vBend), seed, near) : pdDrag(p, seed, near);
#else
      k *= pdDrag(p, seed, near);
      // What a jacket's hem keeps the light off, and the pits of the arms.
      if (role > 1.5 && p.y < 0.86) k *= 1.0 - 0.3 * near * smoothstep(0.77, 0.84, p.y);
#endif
      k *= 1.0 - 0.22 * near * smoothstep(0.12, 0.17, abs(p.x)) * smoothstep(1.16, 1.28, p.y) * smoothstep(1.42, 1.34, p.y);
      // Under the collar.
      k *= 1.0 - 0.2 * near * smoothstep(1.452, 1.482, p.y);
    }
    if (part < 0.5) {
      // Side seams down the body.
      if (abs(p.x) > 0.09) k *= 1.0 - 0.28 * near * pdLine(p.z, 0.0018, fw);
    }
    if (arm) {
      float sx = p.x < 0.0 ? -${PERSON.shoulderX.toFixed(3)} : ${PERSON.shoulderX.toFixed(3)};
      // The cuff; creases in the crook of the elbow.
      k *= 1.0 - 0.3 * near * pdLine(p.y - 0.9, 0.003, fw);
      k *= pdCrook(p.y - ${LEG.elbow.toFixed(3)}, p.x - sx, vBend, p.z < 0.0 ? 1.0 : 0.0, near);
      k *= pdCrook((p.y - 1.33) * 0.8, p.x - sx, 0.35, 1.0, near);
    }
    if (leg) {
      float lx = p.x < 0.0 ? -${PERSON.hipX.toFixed(3)} : ${PERSON.hipX.toFixed(3)};
      // The trouser crease down the front of each leg, the turn-up at the foot, and creases behind the knee.
      if (front) col = mix(col, col * 1.35 + 0.02, 0.6 * near * pdLine(p.x - lx, 0.0016, fw));
      k *= 1.0 - 0.35 * near * pdLine(p.y - 0.11, 0.003, fw);
      k *= pdCrook(p.y - ${PERSON.kneeY.toFixed(3)}, p.x - lx, vBend, p.z > 0.0 ? 1.0 : 0.0, near);
      // The break over the shoe, and the drag from the fork.
      k *= pdCrook((p.y - 0.17) * 0.9, p.x - lx, 0.45, front ? 1.0 : 0.3, near);
      k *= pdCrook((p.y - 0.84) * 0.8, p.x - lx, 0.3 + 0.7 * vBend, front ? 1.0 : 0.2, near);
      // The waistband.
      if (part < 2.5) k *= 1.0 - 0.18 * near * pdLine(p.y - 0.995, 0.004, fw);
    }
#if PEOPLE_LOOK == 0 || PEOPLE_LOOK == 3
    if (part < 0.5 && role < 1.5) {
      // A jacket or tunic: its hem, the lapels' edges down to the top button, buttons, pocket flaps, a breast pocket.
      k *= 1.0 - 0.35 * near * pdLine(p.y - 0.84, 0.003, fw);
      if (front) {
#if PEOPLE_LOOK == 0
        float lapel = 0.013 + (p.y - 1.125) * 0.2545;
        if (p.y > 1.125 && p.y < 1.4) k *= 1.0 - 0.4 * near * pdLine(abs(p.x) - lapel, 0.0025, fw);
        k *= 1.0 - 0.3 * near * pdLine(p.x, 0.0015, fw) * step(p.y, 1.12) * step(0.84, p.y);
        for (int i = 0; i < 2; i++) {
          vec2 b = vec2(p.x - 0.012, p.y - 1.06 + float(i) * 0.1);
          col = mix(col, vec3(0.08, 0.07, 0.06), 0.8 * near * pdDot(b, 0.0075, fw));
        }
        for (int s = 0; s < 2; s++) {
          float side = s == 0 ? -1.0 : 1.0;
          float inPocket = step(abs(side * p.x - 0.1), 0.045);
          k *= 1.0 - 0.35 * near * inPocket * pdLine(p.y - 0.95, 0.0025, fw);
        }
        k *= 1.0 - 0.3 * near * step(abs(p.x + 0.1), 0.03) * pdLine(p.y - 1.27, 0.002, fw);
#else
        k *= 1.0 - 0.3 * near * pdLine(p.x, 0.0015, fw) * step(0.84, p.y);
        // (faces) Its buttons, dull metal, down the front: they were boxes standing off it.
        float by3 = clamp(floor((p.y - 0.9) / 0.11 + 0.5), 0.0, 4.0) * 0.11 + 0.9;
        col = mix(col, vec3(0.5, 0.48, 0.42), 0.8 * near * pdDot(vec2(p.x, p.y - by3), 0.0065, fw));
#endif
      }
    }
#endif
#if PEOPLE_LOOK == 4
    if (part < 0.5 && front) {
      // (faces) The field shirt's three buttons down its placket.
      float by4 = clamp(floor((p.y - 1.28) / 0.07 + 0.5), 0.0, 2.0) * 0.07 + 1.28;
      col = mix(col, vec3(0.34, 0.3, 0.17), 0.8 * near * pdDot(vec2(p.x, p.y - by4), 0.0055, fw));
    }
#endif
#if PEOPLE_LOOK == 1
    if (role < 1.5 && !arm) {
      // A dress of 1967, by the seed: plain, polka dot, gingham, stripe, or a small flower print; a waist seam, a hem.
      float kind = fract(seed * 13.7);
      vec2 q = vec2(p.x * 0.8 + p.z * 0.6, p.y);
      vec3 light = mix(col, vec3(0.95, 0.93, 0.88), 0.75);
      if (kind < 0.3) {
        k *= 1.0;
      } else if (kind < 0.5) {
        vec2 c = fract(q / 0.034 + vec2(0.5 * step(0.5, fract(q.y / 0.068)), 0.0)) - 0.5;
        col = mix(col, light, near * pdDot(c * 0.034, 0.0065, fw));
      } else if (kind < 0.7) {
        vec2 g = step(0.5, fract(q / 0.022));
        col = mix(col, light, near * 0.45 * (g.x + g.y) * 0.5);
      } else if (kind < 0.85) {
        col = mix(col, light, near * 0.7 * pdLine(fract(q.x / 0.028) - 0.5, 0.12, fw / 0.028));
      } else {
        float bloom = smoothstep(0.62, 0.72, pdNoise(q * 70.0)) ;
        vec3 petal = mix(vec3(0.92, 0.85, 0.55), vec3(0.85, 0.35, 0.3), step(0.5, pdHash(floor(q * 70.0))));
        col = mix(col, petal, near * 0.8 * bloom);
      }
      k *= 1.0 - 0.3 * near * pdLine(p.y - 1.0, 0.003, fw);
      k *= 1.0 - 0.3 * near * pdLine(p.y - 0.485, 0.003, fw);
    }
#endif
#if PEOPLE_LOOK == 2
    if (part < 0.5 && role < 1.5) {
      if (fract(seed * 7.3) < 0.5) {
        // A shirt: the button placket and buttons, the collar; now and then a check.
        if (front) {
          k *= 1.0 - 0.3 * near * pdLine(abs(p.x) - 0.012, 0.0012, fw);
          float by = fract((p.y - 1.0) / 0.075) - 0.5;
          col = mix(col, vec3(0.92), 0.6 * near * pdDot(vec2(p.x, by * 0.075), 0.0045, fw) * step(0.96, p.y));
        }
        if (fract(seed * 3.1) < 0.4) {
          vec2 g = step(0.5, fract(vec2(p.x * 0.8 + p.z * 0.6, p.y) / 0.03));
          k *= 1.0 - near * 0.12 * (g.x + g.y);
        }
      } else {
        // A jumper: knitted ribs, and a deeper ribbed welt at the waist and a round neck.
        float rib = pdLine(fract((p.x * 0.8 + p.z * 0.6) / 0.006) - 0.5, 0.18, fw / 0.006);
        float welt = step(p.y, 1.0) + step(1.455, p.y);
        k *= 1.0 - fine * 0.14 * welt * rib;
        k *= 1.0 - 0.25 * near * pdLine(p.y - 1.0, 0.003, fw);
      }
    }
#endif
  }
  if (role > 3.5) {
#if PEOPLE_LOOK == 1
    col = pdHair(col, p, 0.0, fw, near);
#else
    col = pdHair(col, p, 1.0, fw, near);
#endif
  }
  if (role > 2.5 && role < 3.5) {
    col = pdSkin(col, p, near);
    if (arm) col = pdHand(col, p, p.x < 0.0 ? -${PERSON.shoulderX.toFixed(3)} : ${PERSON.shoulderX.toFixed(3)}, 0.888, 0.95, fw, near);
#if PEOPLE_LOOK == 0
    float brim = seed < 0.4 ? 1.0 : (seed < 0.7 ? 0.8 : 0.0);
#elif PEOPLE_LOOK == 2
    float brim = seed < 0.4 ? 0.0 : 0.8;
#elif PEOPLE_LOOK == 3
    float brim = 1.0;
#else
    float brim = 0.0;
#endif
    if (part > 6.5) col = pdHead(col, p, brim, fw, near);
  }
  if (role > 2.5 && role < 3.5 && part > 6.5 && p.y > 1.5) {
    // The face, on the front of the head (faces: where headSurface has its sockets, brow, nose and lips, bodyShape.ts):
    // an eye between its lids, the brows in the hair's colour, the nostrils' shade, the line of a mouth.
    float faceOn = smoothstep(-0.045, -0.066, p.z) * near;
    vec2 e = vec2(abs(p.x) - 0.0335, p.y - 1.588);
    float almond = 1.0 - (e.x / 0.0128) * (e.x / 0.0128);
    float open = smoothstep(-fw, fw, 0.0046 * almond - abs(e.y + 0.0004)) * step(0.0, almond);
    // The hollow under the brow is in shade, so a pale face has its eyes at five metres; the white takes half the skin's tone.
    vec2 sq = vec2(e.x / 0.018, (e.y - 0.002) / 0.0095);
    col *= 1.0 - 0.3 * faceOn * exp(-dot(sq, sq));
    col = mix(col, vec3(0.66, 0.62, 0.57), 0.5 * faceOn * open);
    // (portrait) The iris has a colour of the person's own and a darker rim; the pupil in it; and the whole eye is wet.
    float tint = fract(seed * 19.3);
    vec3 iris = tint < 0.45 ? vec3(0.085, 0.045, 0.022) : (tint < 0.8 ? vec3(0.11, 0.17, 0.22) : vec3(0.1, 0.11, 0.055));
    vec2 ic = e - vec2(0.0, 0.0008);
    col = mix(col, iris * (1.25 - 0.8 * smoothstep(0.0028, 0.0046, length(ic))), faceOn * open * pdDot(ic, 0.0046, fw));
    col = mix(col, vec3(0.006), faceOn * open * pdDot(ic, 0.0019, fw));
    // The upper lid keeps the light off the top of it.
    col *= 1.0 - 0.45 * faceOn * open * smoothstep(-0.0005, 0.0045, e.y);
    pdRough = mix(pdRough, 0.12, faceOn * open);
    // The lid's own fold, over the lashes.
    col *= 1.0 - 0.22 * faceOn * pdLine(e.y - 0.0046 * almond - 0.0034, 0.0009, fw) * step(0.0, almond);
    float lid = pdLine(e.y - 0.0046 * almond, 0.0013, fw) * step(-0.12, almond);
    col = mix(col, col * 0.42, faceOn * lid);
    col = mix(col, col * 0.8, 0.7 * faceOn * pdLine(e.y + 0.0052 * almond, 0.001, fw) * step(0.0, almond));
    float bx = (abs(p.x) - 0.0345) / 0.0185;
    float brow = pdLine(p.y - 1.6075 - 0.0035 * (1.0 - bx * bx), 0.0024 * (1.0 - 0.45 * smoothstep(0.0, 1.0, bx)), fw) * step(abs(bx), 1.0);
    col = mix(col, mix(vHair, col, 0.25), faceOn * 0.85 * brow);
    vec2 nq = vec2((abs(p.x) - 0.0065) / 0.0055, (p.y - 1.5435) / 0.004);
    k *= 1.0 - 0.34 * faceOn * exp(-dot(nq, nq));
    vec2 cq = vec2((abs(p.x) - 0.046) / 0.02, (p.y - 1.558) / 0.018);
    col = mix(col, col * vec3(1.08, 0.94, 0.92), 0.5 * faceOn * exp(-dot(cq, cq)));
    // The lips a shade redder than the face, and the line between them.
    vec2 lq = vec2(p.x / 0.02, (p.y - 1.5285) / 0.0062);
    col = mix(col, col * vec3(0.95, 0.72, 0.7), 0.6 * faceOn * smoothstep(1.0, 0.55, dot(lq, lq)));
    float mouth = pdLine(p.y - 1.529 + 0.0016 * (p.x / 0.02) * (p.x / 0.02), 0.0013, fw) * step(abs(p.x), 0.0215);
    col = mix(col, col * vec3(0.45, 0.3, 0.29), faceOn * mouth);
  }
  return col * k;
#endif
}
`;
/**
 * Gull Britannia (the lead): a person beside the camera dissolves through a screen door instead of filling the picture.
 * The chase camera follows a gull on foot through the people on a quay, and it is not kept out of them: at a metre
 * and a half a jacket was a third of the screen. Whole at PEOPLE_WHOLE_M from the camera and further, gone at
 * PEOPLE_GONE_M; the pattern is fixed to the screen (nothing moves), and what is left casts no shadow of its own.
 */
export const PEOPLE_WHOLE_M = 2.2;
export const PEOPLE_GONE_M = 1.2;
const BESIDE_CAMERA_GLSL = `
{
  float pdCam = length(vViewPosition);
  if (pdCam < ${PEOPLE_WHOLE_M.toFixed(2)}) {
    float pdKeep = smoothstep(${PEOPLE_GONE_M.toFixed(2)}, ${PEOPLE_WHOLE_M.toFixed(2)}, pdCam);
    float pdDoor = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (pdKeep <= pdDoor) discard;
  }
}`;

/**
 * The same dissolve for what people hold and lead (a cup, a rod, a dog on its lead), so that no lead is left in the air
 * when its holder has gone. Keeps whatever patch and program key the material already has.
 */
export function dissolveBesideCamera<T extends THREE.Material>(m: T): T {
  const patch = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    patch.call(m, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + BESIDE_CAMERA_GLSL);
  };
  m.customProgramCacheKey = () => `${key}|beside-camera-v1`;
  drawNormalsWith(m, normalsMaterial(undefined));
  return m;
}

const NORMALS = new Map<string, THREE.MeshNormalMaterial>();
/**
 * (portrait) The people's normals for the occlusion pass (occlusion.ts), posed and dissolved as they are in the picture; with no
 * `look`, those of what they hold. Built when a preset has that pass and first draws with it.
 */
function normalsMaterial(look: number | undefined): THREE.MeshNormalMaterial {
  const id = look === undefined ? 'held' : look === 1 ? 'skirt' : 'person';
  let m = NORMALS.get(id);
  if (m) return m;
  m = new THREE.MeshNormalMaterial({ blending: THREE.NoBlending });
  if (look !== undefined) m.defines = { ...m.defines, PEOPLE_LOOK: look === 1 ? 1 : 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uPeopleTime = peopleTime;
    shader.uniforms.uPeopleIdle = peopleIdle;
    let v = shader.vertexShader;
    if (look !== undefined) {
      v = POSE_GLSL + v
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\nvec3 posedPos = vec3(position);\npersonPose(posedPos, objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed = posedPos;');
    }
    shader.vertexShader = 'varying vec3 vBeside;\n' + v.replace('#include <project_vertex>', '#include <project_vertex>\nvBeside = -mvPosition.xyz;');
    shader.fragmentShader = 'varying vec3 vBeside;\n' + shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + BESIDE_CAMERA_GLSL.replace('vViewPosition', 'vBeside'));
  };
  m.customProgramCacheKey = () => `people-normals-1-${id}`;
  NORMALS.set(id, shared(m));
  return m;
}

/**
 * A material for people: vertex colours, the instance colour on the clothing only, posed by the shader. Gull Britannia
 * (agent closeup): `look` (LOOKS) picks the close-to detail drawn on the clothes (personDetail); `far` leaves it out.
 */
export function peopleMaterial(look = 0, far = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  m.defines = { PEOPLE_LOOK: look, ...(far ? { PEOPLE_FAR: '' } : {}) };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uPeopleTime = peopleTime;
    shader.uniforms.uPeopleIdle = peopleIdle;
    shader.vertexShader = POSE_GLSL + DETAIL_VERT + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\nvec3 posedPos = vec3(position);\npersonPose(posedPos, objectNormal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', `vec3 transformed = posedPos;\nvRest = position;\nvRole = aRole;\nvPart = aPart;\nvSeed = fract(abs(iMotion.w));\nvBend = pBend;\nvHair = P_HAIR[int(iTone.z) % ${HAIR.length}];`)
      .replace('#include <color_vertex>', 'vColor = vec4(1.0);\n#ifdef USE_COLOR\nvColor.rgb *= color.rgb * personTone();\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aRole > 0.5 && aRole < 1.5 ? 1.0 : 0.0);\n#endif');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + DETAIL_FRAG)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = personDetail(diffuseColor.rgb);' + (far ? '' : BESIDE_CAMERA_GLSL));
    // (portrait) How what is worn takes the light: its shine and its folds (closeDetail.ts).
    if (!far) shader.fragmentShader = shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = pdRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = pdTilt(normal, vec2(dFdx(pdRise), dFdy(pdRise)));');
  };
  // Gull Britannia (agent closeup): v7 has the close-to detail (was people-v5); v8 dissolves beside the camera.
  // (faces) v11: the face, the lapels and the buttons drawn where the new shape has them (was v10).
  // (the lead) v10: the joints of the walk come as instance attributes (iGaitA to iGaitD), the part's kind as one.
  m.customProgramCacheKey = () => `people-v16-${look}${far ? '-far' : ''}`;
  drawNormalsWith(m, normalsMaterial(look));
  return m;
}

/** A people mesh with room for `count`, its own motion (gait phase, rate rad/s, activity, seed) and tone attributes. */
export function peopleMesh(count: number, variant: number, name: string, geometry?: THREE.BufferGeometry, far = false): THREE.InstancedMesh {
  const geo = geometry ?? personPartsGeometry(variant);
  geo.setAttribute('iMotion', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 4), 4));
  geo.setAttribute('iTone', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 4), 4));
  // Gull Britannia: (the lead) each person's sixteen figures of the walk (src/render/gait.ts G) in one buffer, read
  // as four vec4s. All nothing is standing still.
  const gait = new THREE.InstancedInterleavedBuffer(new Float32Array(Math.max(1, count) * GAIT_FLOATS), GAIT_FLOATS);
  for (const [k, name] of ['iGaitA', 'iGaitB', 'iGaitC', 'iGaitD'].entries()) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(gait, 4, k * 4));
  const mesh = new THREE.InstancedMesh(geo, peopleMaterial(variant % LOOKS.length, far), Math.max(1, count));
  mesh.name = name;
  mesh.count = count;
  mesh.frustumCulled = false;
  return mesh;
}

/** Set an instance's motion. */
export function setMotion(mesh: THREE.InstancedMesh, i: number, phase: number, rate: number, act: number, seed: number): void {
  const a = mesh.geometry.getAttribute('iMotion') as THREE.InstancedBufferAttribute;
  a.setXYZW(i, phase, rate, act, seed);
  a.needsUpdate = true;
}

/** A stature scale for a seeded random number in [0, 1): about 0.92 … 1.07 of 1.68 m (1.55 … 1.80 m). */
export function statureScale(r: number): number {
  return 0.92 + 0.15 * r;
}

/** Gull Britannia (agent townsfolk): a child's stature scale (about 1.0 to 1.3 m of 1.68 m). A child's seed is negative. */
export const childScale = (r: number): number => 0.6 + 0.17 * r;

/** One person as drawn: look, size, clothing (linear rgb), tones, motion. Position and facing are given per frame. */
export interface DrawnPerson {
  look: number;
  scale: number;
  r: number;
  g: number;
  b: number;
  /** Trousers, skin and hair (indices into TROUSERS, SKIN, HAIR). */
  tone: readonly [number, number, number];
  /**
   * How far through an answer to a gull the person is (0 to 1): the shader's `iMotion.x`. Gull Britannia: (standing) in
   * any other act the head's nod (rad, up positive), from the idle pose (./idle.ts).
   */
  phase: number;
  /** Gull Britannia: (standing) the head's turn (rad, to the left positive), from the idle pose: the shader's `iMotion.y`. */
  rate: number;
  /** Gull Britannia: (standing) the forearms' turns in, packed (./idle.ts packTurns); none: nought. */
  turns?: number;
  /** Gull Britannia: (manner) the shoes' turns and their places aside, packed (./footwork.ts); they go in the fractions of the tones, which are whole numbers. None: nought. */
  footR?: number;
  footL?: number;
  footPlaces?: number;
  act: number;
  /** In [0, 1); negative for a child. */
  seed: number;
  /** Gull Britannia: (the lead) the walk's sixteen figures for this frame (src/render/gait.ts), at `gaitAt` in `gait`; none: standing. */
  gait?: ArrayLike<number>;
  gaitAt?: number;
}

/** A person's clothing colour and tones, seeded: one of the look's clothes, any trousers, skin and hair. */
export function dressPerson(look: number, rng: { next(): number }): Pick<DrawnPerson, 'r' | 'g' | 'b' | 'tone'> {
  const clothes = LOOKS[look]!.clothes;
  const c = new THREE.Color(clothes[Math.floor(rng.next() * clothes.length)]!);
  const tone: [number, number, number] = [Math.floor(rng.next() * TROUSERS.length), Math.floor(rng.next() * SKIN.length), Math.floor(rng.next() * HAIR.length)];
  return { r: c.r, g: c.g, b: c.b, tone };
}

/** Gull Britannia: (the lead, O-39) a person dressed by plan, not by a stream: the look's clothes by number, and the tones. */
export function dressAs(look: number, clothes: number, tone: [number, number, number]): Pick<DrawnPerson, 'r' | 'g' | 'b' | 'tone'> {
  const list = LOOKS[look]!.clothes;
  const c = new THREE.Color(list[clothes % list.length]!);
  return { r: c.r, g: c.g, b: c.b, tone: [tone[0] % TROUSERS.length, tone[1] % SKIN.length, tone[2] % HAIR.length] };
}

/**
 * Gull Britannia (agent townsfolk): every person in the street drawn in six instanced meshes: one per look near the
 * camera, and one plain far form for everyone further than `nearRange` (m) out to `farRange`. Each frame the people
 * are written afresh, the near ones into the near meshes; nobody beyond `farRange` is drawn at all, so the triangles
 * counted are the people in range, not every person in the town.
 */
export class PeopleDraw {
  readonly meshes: THREE.InstancedMesh[];
  private readonly near: THREE.InstancedMesh[];
  private readonly far: THREE.InstancedMesh;
  private readonly used: number[];
  private farUsed = 0;
  // handoff: (figures2) the close form (personPartsGeometry `fine`) for anyone within `closeRange` m, one mesh per
  // look, room for `closeCapacity` each (beyond that, the near form).
  private readonly close: THREE.InstancedMesh[];
  private readonly closeUsed: number[];
  private readonly buffers = new Map<THREE.InstancedMesh, { m: Float32Array; col: Float32Array; mo: Float32Array; ga: Float32Array; to: Float32Array }>();

  constructor(capacity: number, readonly nearRange: number, readonly farRange: number, name = 'people', readonly closeRange = 0, closeCapacity = 96) {
    this.near = LOOKS.map((_, look) => peopleMesh(capacity, look, `${name}-near-${look}`, personPartsGeometry(look, look)));
    this.far = peopleMesh(capacity, 0, `${name}-far`, personFarGeometry(), true);
    this.close = closeRange > 0 ? LOOKS.map((_, look) => peopleMesh(closeCapacity, look, `${name}-close-${look}`, personPartsGeometry(look, look, true))) : [];
    this.closeUsed = this.close.map(() => 0);
    this.meshes = [...this.near, this.far, ...this.close];
    this.used = this.near.map(() => 0);
    for (const m of this.meshes) {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = true;
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3);
      m.count = 0;
      m.visible = false;
      this.buffers.set(m, {
        m: m.instanceMatrix.array as Float32Array,
        col: m.instanceColor.array as Float32Array,
        mo: m.geometry.getAttribute('iMotion').array as Float32Array,
        ga: (m.geometry.getAttribute('iGaitA') as THREE.InterleavedBufferAttribute).data.array as Float32Array,
        to: m.geometry.getAttribute('iTone').array as Float32Array,
      });
    }
  }

  begin(): void {
    this.used.fill(0);
    this.closeUsed.fill(0);
    this.farUsed = 0;
  }

  /** Draw a person at (x, y, z) in the group's frame, facing compass `yaw`, `d2` the squared distance to the camera. */
  push(p: DrawnPerson, x: number, y: number, z: number, yaw: number, d2: number): void {
    if (d2 > this.farRange * this.farRange) return;
    const near = d2 <= this.nearRange * this.nearRange;
    const closeMesh = d2 <= this.closeRange * this.closeRange ? this.close[p.look] : undefined;
    const close = !!closeMesh && this.closeUsed[p.look]! < closeMesh.instanceMatrix.count;
    const mesh = close ? closeMesh! : near ? this.near[p.look]! : this.far;
    const i = close ? this.closeUsed[p.look]! : near ? this.used[p.look]! : this.farUsed;
    if (i >= mesh.instanceMatrix.count) return;
    if (close) this.closeUsed[p.look]!++;
    else if (near) this.used[p.look]!++;
    else this.farUsed++;
    const s = p.scale;
    // Round 2 (lead's review): the far form fills out with distance, so that from a gull's height at 60 to 120 m a
    // person still reads as a person (about three pixels wide rather than one): up to twice as broad and 1.3
    // times as tall at 120 m and beyond. Its clothes are a little lighter, to stand off the paving.
    const far = near ? 0 : Math.min(1, Math.max(0, (Math.sqrt(d2) - this.nearRange) / (120 - this.nearRange)));
    const wide = s * (1 + 1.0 * far);
    const tall = s * (1 + 0.3 * far);
    const c = Math.cos(-yaw) * wide;
    const sn = Math.sin(-yaw) * wide;
    // Gull Britannia: (standing) the buffers looked up once a mesh, not five times a person.
    const { m, col, mo, ga, to } = this.buffers.get(mesh)!;
    const o = i * 16;
    m[o] = c; m[o + 1] = 0; m[o + 2] = -sn; m[o + 3] = 0;
    m[o + 4] = 0; m[o + 5] = tall; m[o + 6] = 0; m[o + 7] = 0;
    m[o + 8] = sn; m[o + 9] = 0; m[o + 10] = c; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    const lift = near ? 0 : 0.28;
    col[i * 3] = p.r + (1 - p.r) * lift; col[i * 3 + 1] = p.g + (1 - p.g) * lift; col[i * 3 + 2] = p.b + (1 - p.b) * lift;
    mo[i * 4] = p.phase; mo[i * 4 + 1] = p.rate; mo[i * 4 + 2] = p.act; mo[i * 4 + 3] = p.seed;
    const go = i * GAIT_FLOATS;
    if (p.gait) {
      const from = p.gaitAt ?? 0;
      for (let k = 0; k < GAIT_FLOATS; k++) ga[go + k] = p.gait[from + k]!;
    } else ga.fill(0, go, go + GAIT_FLOATS);
    to[i * 4] = p.tone[0] + (p.footR ?? 0); to[i * 4 + 1] = p.tone[1] + (p.footL ?? 0); to[i * 4 + 2] = p.tone[2] + (p.footPlaces ?? 0); to[i * 4 + 3] = p.turns ?? 0;
  }

  end(): void {
    const set = (mesh: THREE.InstancedMesh, count: number) => {
      mesh.count = count;
      mesh.visible = count > 0;
      if (!count) return;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
      mesh.geometry.getAttribute('iMotion').needsUpdate = true;
      mesh.geometry.getAttribute('iTone').needsUpdate = true;
      (mesh.geometry.getAttribute('iGaitA') as THREE.InterleavedBufferAttribute).data.needsUpdate = true;
    };
    this.near.forEach((m, k) => set(m, this.used[k]!));
    this.close.forEach((m, k) => set(m, this.closeUsed[k]!));
    set(this.far, this.farUsed);
  }

  /** People drawn now: near (the close form among them), far. */
  get drawn(): { near: number; far: number } {
    return { near: this.near.reduce((a, m) => a + m.count, 0) + this.closeDrawn, far: this.far.count };
  }

  /** (figures2) Of the near, how many in the close form. */
  get closeDrawn(): number {
    return this.close.reduce((a, m) => a + m.count, 0);
  }
}
