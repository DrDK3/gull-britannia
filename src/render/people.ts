import * as THREE from 'three';
import { GAIT_FLOATS, LEG } from './gait';
import { LOUNGE, SIT } from './sitting';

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
}

/**
 * Gull Britannia: (the lead, O-39) a part shown only on someone armed: an instance whose seed is 1 or more
 * (ARMED_SEED, src/render/period/patrols.ts). The seed's fraction still picks the option, as for everyone.
 */
const OPT_ARMED = 4;

/** (figures2) A round shape turned from a profile of (radius, height), bottom to top, with `seg` sides. */
const lathe = (profile: readonly (readonly [number, number])[], seg: number) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/**
 * The figure, facing -z, feet at y = 0, with attributes `aPart` (which part), `aRole` (ROLE: 1 where the instance colour,
 * the clothing, shows; 2-4 the person's own trousers, skin or hair) and `aOpt` (the option a part belongs to). `variant` picks the look (variant mod 4: LOOKS) and
 * the skin, hair and trousers.
 */
export function personPartsGeometry(variant = 0, lookOf?: number, fine = false): THREE.BufferGeometry {
  const P = PERSON;
  // handoff: (figures2) `fine` is the close form, for anyone within a few metres of the camera (fresh-eyes review S-5:
  // "Lego people" at 2 to 4 m): the same parts and joints, so the same shader poses it, but round where the near form
  // is faceted (limbs of 10 sides, not 5; a 16-sided torso with a chest and a waist, not a 7-sided tube), shoulders
  // and elbows, hands and shoes with a shape, a nose and ears on the head. About four times the near form's triangles,
  // drawn for the few people that close (PeopleDraw `closeRange`).
  const S = (n: number) => (fine ? Math.round(n * 2.2) : n);
  /** A tapered limb between two heights at x, radius r0 at the top and r1 at the bottom; a hat's brim (a disc) at height y. */
  const limb = (x: number, y0: number, y1: number, r0: number, r1: number, seg = 5) => new THREE.CylinderGeometry(r0, r1, y0 - y1, S(seg), 1).translate(x, (y0 + y1) / 2, 0);
  const brim = (r: number, y: number) => new THREE.CylinderGeometry(r, r, 0.012, S(10), 1).translate(0, y, 0);
  const sphere = (r: number, w: number, h: number, phiLen = Math.PI * 2, thetaLen = Math.PI) => new THREE.SphereGeometry(r, S(w), fine ? Math.round(h * 1.6) : h, 0, phiLen, 0, thetaLen);
  // Gull Britannia (agent townsfolk): `lookOf` picks a look outright (GARRISON); skin, hair and civilian trousers
  // are the instance's (ROLE), the colours here only stand in for them where no tone is given.
  const look = lookOf ?? variant % CIVIL_LOOKS;
  const k = Math.floor(variant / CIVIL_LOOKS) + variant;
  const skin = SKIN[k % SKIN.length]!;
  const hair = HAIR[(k * 3) % HAIR.length]!;
  const garrison = look === GARRISON;
  const uniform = look === 3;
  const woman = look === 1;
  const trousers = uniform ? 0x1d2433 : garrison ? 0x4f4c35 : TROUSERS[(k * 7) % TROUSERS.length]!;
  const ownTrousers = uniform || garrison ? undefined : ROLE.trousers;
  const stocking = 0xc9a48a;
  const parts: Part[] = [];
  for (const [s, thigh, shin, arm] of [[-1, PART.thighL, PART.shinL, PART.armL], [1, PART.thighR, PART.shinR, PART.armR]] as const) {
    const x = s * P.hipX;
    // The garrison's breeches flare at the thigh, into tall black boots.
    parts.push({ geo: limb(x, P.hipY, P.kneeY, woman ? 0.062 : garrison ? 0.09 : 0.078, woman ? 0.05 : 0.06), part: thigh, colour: woman ? stocking : trousers, role: woman ? undefined : ownTrousers });
    parts.push({ geo: limb(x, P.kneeY, 0.07, woman ? 0.048 : 0.058, woman ? 0.036 : 0.045), part: shin, colour: woman ? stocking : garrison ? 0x151412 : trousers, role: woman || garrison ? undefined : ownTrousers });
    // (figures2) Close to, a shoe with a rounded toe and heel rather than a block.
    const shoe = fine
      ? sphere(0.05, 8, 4, Math.PI * 2, Math.PI / 2).scale(woman ? 0.72 : 0.92, 1.4, woman ? 2.2 : 2.55).translate(x, 0, -0.045)
      : new THREE.BoxGeometry(woman ? 0.075 : 0.095, 0.07, woman ? 0.22 : 0.26).translate(x, 0.035, -0.04);
    parts.push({ geo: shoe, part: shin, colour: woman ? 0x3a2a22 : 0x1e1a17 });
    const ax = s * P.shoulderX;
    if (fine) {
      // The upper arm and the forearm, a little narrower at the elbow; a rounded shoulder; a hand with a shape.
      parts.push({ geo: limb(ax, P.shoulderY, 1.1, 0.05, 0.041), part: arm, colour: 0xffffff, shirt: true });
      parts.push({ geo: limb(ax, 1.1, 0.86, 0.042, 0.034), part: arm, colour: 0xffffff, shirt: true });
      parts.push({ geo: sphere(0.041, 5, 3).translate(ax, 1.1, 0), part: arm, colour: 0xffffff, shirt: true });
      parts.push({ geo: sphere(0.062, 5, 3).scale(1, 1, 0.9).translate(ax - s * 0.008, P.shoulderY - 0.005, 0), part: arm, colour: 0xffffff, shirt: true });
      parts.push({ geo: sphere(0.036, 5, 3).scale(0.75, 1.35, 0.95).translate(ax, 0.815, -0.004), part: arm, colour: skin, role: ROLE.skin });
    } else {
      // Gull Britannia: (the lead) a ring at the elbow, so the forearm turns there (the shader takes an arm's vertices
      // under LEG.elbow as the forearm's): ten triangles an arm more than the one tube it was.
      const tube = new THREE.CylinderGeometry(0.046, 0.038, P.shoulderY - 0.86, S(5), 2).translate(ax, (P.shoulderY + 0.86) / 2, 0);
      const ty = tube.getAttribute('position');
      for (let i = 0; i < ty.count; i++) if (Math.abs(ty.getY(i) - (P.shoulderY + 0.86) / 2) < 1e-4) ty.setY(i, LEG.elbow);
      parts.push({ geo: tube, part: arm, colour: 0xffffff, shirt: true });
      parts.push({ geo: sphere(0.042, 5, 3).translate(ax, 0.82, 0), part: arm, colour: skin, role: ROLE.skin });
    }
  }
  if (woman) {
    // Knee-length: a dress, or a skirt and cardigan, in the instance colour from the waist to just below the knee.
    // (figures2) Close to, an A-line that falls from the hips and kicks out a little at the hem, not a cone.
    const skirt = fine
      ? lathe([[0.25, 0.47], [0.247, 0.5], [0.232, 0.6], [0.205, 0.75], [0.175, 0.88], [0.152, 0.97]], 20).scale(1, 1, 0.78)
      : new THREE.CylinderGeometry(0.15, 0.25, 0.5, S(9), 1).scale(1, 1, 0.78).translate(0, 0.72, 0);
    parts.push({ geo: skirt, part: PART.body, colour: 0xffffff, shirt: true });
    // Its inside, for a gull's eye at the hem (the profile turned top to bottom faces inwards).
    if (fine) parts.push({ geo: lathe([[0.15, 0.96], [0.172, 0.88], [0.202, 0.75], [0.229, 0.6], [0.244, 0.5], [0.247, 0.475]], 20).scale(1, 1, 0.78), part: PART.body, colour: 0xffffff, shirt: true });
    // A handbag on the left arm (the third option).
    parts.push({ geo: new THREE.BoxGeometry(0.06, 0.16, 0.22).translate(-P.shoulderX - 0.05, 0.98, 0), part: PART.armL, colour: 0x3a2a22, opt: 3 });
  } else {
    parts.push({ geo: new THREE.CylinderGeometry(0.15, 0.16, 0.18, S(7), 1).scale(1, 1, 0.62).translate(0, 0.92, 0), part: PART.body, colour: trousers, role: ownTrousers });
  }
  // The torso (the clothing), slimmer at the waist (a jacket's skirts over the hips); shoulders rounded.
  const jacket = look === 0 || uniform;
  // (figures2) Close to: a chest, a waist and the hips, round in section (16 sides), not a seven-sided tube.
  const torso = fine
    ? jacket
      ? lathe([[0.168, 0.83], [0.163, 0.9], [0.152, 1.0], [0.168, 1.14], [0.185, 1.26], [0.187, 1.36], [0.178, 1.45]], 16).scale(1, 1, 0.62)
      : lathe([[0.15, 0.95], [0.143, 1.02], [0.16, 1.14], [0.18, 1.26], [0.186, 1.36], [0.176, 1.45]], 16).scale(1, 1, 0.6)
    : new THREE.CylinderGeometry(0.185, jacket ? 0.165 : 0.145, jacket ? 0.62 : 0.5, S(7), 1).scale(1, 1, 0.6).translate(0, jacket ? 1.14 : 1.2, 0);
  parts.push({ geo: torso, part: PART.body, colour: 0xffffff, shirt: true });
  parts.push({ geo: sphere(0.19, 7, 2, Math.PI * 2, Math.PI / 2).scale(1, 0.35, 0.6).translate(0, 1.44, 0), part: PART.body, colour: 0xffffff, shirt: true });
  if (look === 0) {
    // A white shirt front and a dark tie in the jacket's V.
    parts.push({ geo: new THREE.BoxGeometry(0.1, 0.2, 0.02).translate(0, 1.34, -0.112), part: PART.body, colour: 0xf2f0ea });
    parts.push({ geo: new THREE.BoxGeometry(0.035, 0.2, 0.02).translate(0, 1.32, -0.122), part: PART.body, colour: 0x5a2428 });
  }
  if (garrison) {
    // The field shirt's stand collar with its white liner, a brown belt, the breast pockets.
    parts.push({ geo: new THREE.CylinderGeometry(0.06, 0.07, 0.05, S(7), 1).translate(0, 1.44, 0), part: PART.body, colour: 0xe8e4d8 });
    parts.push({ geo: new THREE.CylinderGeometry(0.152, 0.152, 0.05, S(7), 1).scale(1, 1, 0.62).translate(0, 0.96, 0), part: PART.body, colour: 0x5a3a22 });
    for (const x of [-0.08, 0.08]) parts.push({ geo: new THREE.BoxGeometry(0.07, 0.07, 0.015).translate(x, 1.3, -0.108), part: PART.body, colour: 0x5d5a3b });
    // (the lead, O-39) On patrol: a rifle slung muzzle up behind the right shoulder (a wooden stock and fore-end, the
    // barrel dark above them), on a webbing sling that comes over the shoulder and down the chest to the belt, and an
    // ammunition pouch on the belt. A plain rifle of no named pattern. All of it rides the trunk.
    // The rifle is built about the shoulder (y 1.4) and leans its muzzle a little outboard.
    const slung = (geo: THREE.BufferGeometry) => geo.rotateZ(-0.06).translate(0.15, 1.4, 0.13);
    parts.push({ geo: slung(new THREE.BoxGeometry(0.045, 0.45, 0.06).translate(0, -0.455, 0)), part: PART.body, colour: 0x6b4526, opt: OPT_ARMED });
    parts.push({ geo: slung(new THREE.BoxGeometry(0.03, 0.27, 0.035).translate(0, -0.095, -0.006)), part: PART.body, colour: 0x6b4526, opt: OPT_ARMED });
    parts.push({ geo: slung(new THREE.CylinderGeometry(0.011, 0.011, 0.55, S(5), 1).translate(0, 0.045, 0.006)), part: PART.body, colour: 0x222325, opt: OPT_ARMED });
    parts.push({ geo: new THREE.BoxGeometry(0.03, 0.5, 0.012).translate(0.115, 1.23, -0.114), part: PART.body, colour: 0x8c7d57, opt: OPT_ARMED });
    parts.push({ geo: new THREE.BoxGeometry(0.03, 0.012, 0.25).translate(0.125, 1.497, 0.01), part: PART.body, colour: 0x8c7d57, opt: OPT_ARMED });
    parts.push({ geo: new THREE.BoxGeometry(0.09, 0.08, 0.035).translate(-0.085, 0.95, -0.092), part: PART.body, colour: 0x4a3320, opt: OPT_ARMED });
  }
  if (uniform) {
    // Silver buttons down the tunic.
    for (let i = 0; i < 4; i++) parts.push({ geo: new THREE.BoxGeometry(0.02, 0.02, 0.01).translate(0, 1.0 + i * 0.1, -0.115), part: PART.body, colour: 0xc9ccd0 });
  }
  // Neck and head.
  parts.push({ geo: limb(0, P.neckY + 0.04, 1.42, 0.048, 0.05, 5), part: PART.head, colour: skin, role: ROLE.skin });
  parts.push({ geo: sphere(0.1, 8, 5).scale(0.9, 1.08, 0.98).translate(0, 1.575, 0), part: PART.head, colour: skin, role: ROLE.skin });
  if (fine) {
    // (figures2) A nose and the ears: what makes a ball a head at two metres.
    parts.push({ geo: sphere(0.019, 4, 3).scale(0.8, 1.15, 1.1).translate(0, 1.566, -0.097), part: PART.head, colour: skin, role: ROLE.skin });
    for (const s of [-1, 1]) parts.push({ geo: sphere(0.024, 4, 3).scale(0.45, 1, 0.75).translate(s * 0.089, 1.575, 0.004), part: PART.head, colour: skin, role: ROLE.skin });
    // The jaw and chin, a little forward and down of the skull.
    parts.push({ geo: sphere(0.078, 6, 4).scale(0.95, 0.75, 0.95).translate(0, 1.528, -0.018), part: PART.head, colour: skin, role: ROLE.skin });
  }
  const top = 1.68;
  const shortHair = (opt?: number): Part => ({ geo: sphere(0.104, 8, 3, Math.PI * 2, Math.PI * 0.55).scale(0.92, 1.05, 1.0).translate(0, 1.59, 0.012), part: PART.head, colour: hair, role: ROLE.hair, opt });
  const flatCap = (colour: number, opt: number): Part[] => [
    { geo: sphere(0.115, 8, 3, Math.PI * 2, Math.PI / 2).scale(1, 0.45, 1.12).translate(0, top - 0.035, 0), part: PART.head, colour, opt },
    { geo: new THREE.BoxGeometry(0.17, 0.015, 0.07).translate(0, top - 0.04, -0.12), part: PART.head, colour, opt },
  ];
  if (look === 0) {
    // A trilby (a brim and a pinched crown), a flat cap, or bare-headed with short hair.
    parts.push({ geo: brim(0.16, top - 0.03), part: PART.head, colour: 0x4a4238, opt: 1 });
    parts.push({ geo: new THREE.CylinderGeometry(0.085, 0.1, 0.1, S(8), 1).translate(0, top + 0.02, 0), part: PART.head, colour: 0x4a4238, opt: 1 });
    parts.push(...flatCap(0x5b5346, 2));
    parts.push(shortHair(3));
  } else if (woman) {
    // A headscarf tied under the chin, or a set (bouffant) hairdo.
    const scarf = [0xc9a23a, 0x9a3a3a, 0x6f8fb3, 0xe8e0cc][k % 4]!;
    parts.push({ geo: sphere(0.118, 8, 4, Math.PI * 2, Math.PI * 0.62).scale(0.95, 1.05, 1.02).translate(0, 1.585, 0.01), part: PART.head, colour: scarf, opt: 1 });
    parts.push({ geo: new THREE.ConeGeometry(0.03, 0.08, 4).translate(0, 1.47, -0.07), part: PART.head, colour: scarf, opt: 1 });
    for (const opt of [2, 3]) parts.push({ geo: sphere(0.125, 8, 4, Math.PI * 2, Math.PI * 0.6).scale(1.0, 1.0, 1.05).translate(0, 1.6, 0.02), part: PART.head, colour: hair, role: ROLE.hair, opt });
  } else if (look === 2) {
    // Longer at the fringe, a flat cap (fishermen, workmen), or a school cap (the children, drawn smaller).
    parts.push({ geo: sphere(0.11, 8, 3, Math.PI * 2, Math.PI * 0.6).scale(0.95, 1.05, 1.04).translate(0, 1.59, 0), part: PART.head, colour: hair, role: ROLE.hair, opt: 1 });
    parts.push(...flatCap(0x4c4a40, 2));
    parts.push({ geo: sphere(0.106, 8, 3, Math.PI * 2, Math.PI / 2).scale(1, 0.55, 1).translate(0, top - 0.04, 0), part: PART.head, colour: 0x5a2428, opt: 3 });
    parts.push({ geo: new THREE.BoxGeometry(0.13, 0.012, 0.06).translate(0, top - 0.035, -0.11), part: PART.head, colour: 0x5a2428, opt: 3 });
  } else if (garrison) {
    // The side cap (pilotka) square on the head with its red star, the same pushed back, or bare-headed (short hair).
    const cap = 0x6a6744;
    for (const [opt, tilt, back] of [[1, 0, 0], [2, -0.35, 0.04]] as const) {
      parts.push({ geo: new THREE.BoxGeometry(0.11, 0.075, 0.25).rotateX(tilt).translate(0, top - 0.02, back), part: PART.head, colour: cap, opt });
      parts.push({ geo: new THREE.BoxGeometry(0.025, 0.025, 0.01).rotateX(tilt).translate(0, top - 0.025, back - 0.128), part: PART.head, colour: 0xb02a22, opt });
      parts.push(shortHair(opt));
    }
    parts.push(shortHair(3));
    // Option 3: the cap tucked under the belt.
    parts.push({ geo: new THREE.BoxGeometry(0.03, 0.1, 0.2).translate(0.15, 0.9, 0.02), part: PART.body, colour: cap, opt: 3 });
  } else {
    // The constable's custodian helmet (a silver plate on its front), the postman's peaked cap, the cadet's
    // white-topped cap with its navy band.
    parts.push({ geo: sphere(0.12, 8, 5, Math.PI * 2, Math.PI / 2).scale(1, 2.0, 1.1).translate(0, top - 0.06, 0), part: PART.head, colour: 0x161b26, opt: 1 });
    parts.push({ geo: brim(0.14, top - 0.06), part: PART.head, colour: 0x161b26, opt: 1 });
    parts.push({ geo: new THREE.BoxGeometry(0.04, 0.06, 0.01).translate(0, top + 0.06, -0.125), part: PART.head, colour: 0xc9ccd0, opt: 1 });
    for (const opt of [2, 3]) {
      parts.push({ geo: new THREE.CylinderGeometry(0.105, 0.1, 0.06, S(9), 1).translate(0, top - 0.02, 0), part: PART.head, colour: 0x161b26, opt });
      parts.push({ geo: new THREE.CylinderGeometry(0.13, 0.115, 0.03, S(9), 1).translate(0, top + 0.02, 0.005), part: PART.head, colour: opt === 3 ? 0xf4f2ec : 0x1d2433, opt });
      parts.push({ geo: new THREE.BoxGeometry(0.15, 0.012, 0.06).translate(0, top - 0.045, -0.11), part: PART.head, colour: 0x111111, opt });
    }
  }

  return partsToGeometry(parts, fine);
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
    for (let i = 0; i < ps.count; i++) {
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
attribute vec3 iTone;
// Gull Britannia: (the lead) a walker's joints for this frame (src/render/gait.ts G): A the right leg's hip, knee and
// foot and the pelvis's rise; B the left leg's and how far the person is in stride (0 standing); C the trunk's twist,
// roll and lean; D the arms' swing (right, left) and the elbows' bend.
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
  float shift = still * 0.05 * sin(ti * 0.37 + seed * 7.0);
  vec3 hipLp = vec3(-${PERSON.hipX.toFixed(3)}, ${PERSON.hipY.toFixed(3)}, 0.0);
  vec3 hipRp = vec3(${PERSON.hipX.toFixed(3)}, ${PERSON.hipY.toFixed(3)}, 0.0);
  vec3 kneeLp = vec3(-${PERSON.hipX.toFixed(3)}, ${PERSON.kneeY.toFixed(3)}, 0.0);
  vec3 kneeRp = vec3(${PERSON.hipX.toFixed(3)}, ${PERSON.kneeY.toFixed(3)}, 0.0);
  if (part > 2.5 && part < 4.5) {
    bool left = part < 3.5;
    // The foot turns at the ankle: it lies flat while the shin goes over it, and rolls from the heel to the toe.
    if (restY < ${LEG.footTop.toFixed(3)}) {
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
  }
#if PEOPLE_LOOK == 1
  // Gull Britannia: (the lead) a skirt lies over the thighs of a woman sitting (it stood as a cone through her lap).
  if (part < 0.5 && restY < 0.965 && sitting > 0.5) {
    vec3 lp = vec3(0.0, 0.9, 0.0);
    vec3 q = p - lp;
    q.z *= 0.55;
    float la = 0.5 * (hipL + hipR) * smoothstep(0.965, 0.87, restY);
    p = lp + pRotX(q, la);
    n = pRotX(n, la);
  }
#endif
  // Arms: swing against the legs walking, the elbow bending as the hand comes forward; chatting, the right hand
  // gestures from the elbow; leaning, both forward on the rail; fishing, both forward on the rod; holding, the right
  // forward (a cup, a cone, a lead); sitting, the hands on the lap.
  float chat = act > 1.5 && act < 2.5 ? 1.0 : 0.0;
  float lean = act > 2.5 && act < 3.5 ? 1.0 : 0.0;
  float talk = chat * smoothstep(-0.3, 0.3, sin(ti * 0.31 + seed * 3.0));
  float lap = sitting * ${SIT.arm.toFixed(3)} + lounge * ${(LOUNGE.arm - SIT.arm).toFixed(3)};
  float lapElbow = sitting * ${SIT.elbow.toFixed(3)} + lounge * ${(LOUNGE.elbow - SIT.elbow).toFixed(3)};
  float armL = iGaitD.y + still * 0.04 * sin(ti * 0.5 + seed) + lean * 0.9 + lap + fish * 0.85;
  float armR = iGaitD.x + still * 0.04 * sin(ti * 0.45 + seed * 2.0) + lean * 0.9 + lap + fish * 0.95 + hold * 0.8
    + talk * (0.32 + 0.16 * sin(ti * 1.9 + seed * 5.0));
  float elbL = iGaitD.w + lapElbow;
  float elbR = iGaitD.z + lapElbow + talk * (1.05 + 0.35 * sin(ti * 1.9 + seed * 5.0 + 0.9));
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
  armR = armR * (1.0 - answering) + thr * ta + off * oa + wav * (2.5 + 0.45 * sin(ti * 13.0 + seed * 3.0)) + pnt * 2.1 + sal * 1.9 + shd * 0.9 + duck * 2.6;
  // The elbows in an answer: the hand to the brow (a salute), the forearms across the chest (shielding), over the head.
  elbL = elbL * (1.0 - answering) + shd * 1.6 + duck * 1.0 + wav * 0.25;
  elbR = elbR * (1.0 - answering) + sal * 2.0 + shd * 1.6 + duck * 1.0 + wav * 0.25;
  // Gull Britannia: (the lead, O-47) a lookout: the upper arms forward and the forearms folded back and up, which
  // brings both hands before the eyes (0.2 m over the shoulders, 0.19 m ahead), where the glasses are drawn.
  float watch = act > 17.5 && act < 18.5 ? 1.0 : 0.0;
  armL += watch * 1.25;
  armR += watch * 1.25;
  elbL += watch * 2.25;
  elbR += watch * 2.25;
  if (part > 4.5 && part < 6.5) {
    bool left = part < 5.5;
    float sx = left ? -${PERSON.shoulderX.toFixed(3)} : ${PERSON.shoulderX.toFixed(3)};
    if (restY < ${(LEG.elbow - 0.005).toFixed(3)}) {
      vec3 ep = vec3(sx, ${LEG.elbow.toFixed(3)}, 0.0);
      float ea = left ? elbL : elbR;
      p = ep + pRotX(p - ep, ea);
      n = pRotX(n, ea);
    }
    vec3 sp = vec3(sx, ${PERSON.shoulderY.toFixed(3)}, 0.0);
    float aa = left ? armL : armR;
    p = sp + pRotX(p - sp, aa);
    n = pRotX(n, aa);
  }
  // Head: looking about when still (now and then over a shoulder), down at the water leaning.
  if (part > 6.5) {
    vec3 np = vec3(0.0, ${PERSON.neckY.toFixed(3)}, 0.0);
    float yaw = (still + sitting) * (1.0 - fish) * (1.0 - answering) * 0.5 * sin(ti * 0.21 + seed * 11.0) * smoothstep(0.2, 0.8, sin(ti * 0.13 + seed * 2.0));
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
float pdHash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float pdNoise(vec2 q) {
  vec2 i = floor(q);
  vec2 f = fract(q);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(pdHash(i), pdHash(i + vec2(1.0, 0.0)), f.x), mix(pdHash(i + vec2(0.0, 1.0)), pdHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// 1 on a line of half-width w at signed distance d, softened by the pixel's footprint fw.
// A line thinner than a pixel is drawn a pixel wide and as much fainter, so it neither vanishes nor crawls.
float pdLine(float d, float w, float fw) { float W = max(w, 0.6 * fw); return (w / W) * (1.0 - smoothstep(W, W + 1.5 * fw, abs(d))); }
// 1 inside a disc of radius r about the origin.
float pdDot(vec2 d, float r, float fw) { float R = max(r, 0.6 * fw); return (r * r) / (R * R) * (1.0 - smoothstep(R, R + 1.5 * fw, length(d))); }

vec3 personDetail(vec3 base) {
#ifdef PEOPLE_FAR
  return base;
#else
  vec3 p = vRest;
  float fw = max(length(fwidth(p)), 1e-5);
  // How much fine detail shows: all of it at about a centimetre a pixel (a figure a few metres off), none by 3.5 cm.
  float near = 1.0 - smoothstep(0.011, 0.035, fw);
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
  if (clothes) {
    // The cloth: a soft weave or a tweed (coarser and flecked on a jacket), along the surface.
    vec2 st = vec2(p.x * 0.8 + p.z * 0.6, p.y);
    float weave = pdNoise(st * 420.0) * 0.5 + pdNoise(st * 140.0) * 0.5;
#if PEOPLE_LOOK == 0
    weave = mix(weave, pdNoise(st * 900.0), 0.35);
    float fleck = step(0.93, pdHash(floor(st * 300.0)));
    col = mix(col, col * 1.5 + 0.05, fleck * 0.35 * fine);
#endif
    k *= 1.0 + (weave - 0.5) * 0.16 * fine;
    if (part < 0.5) {
      // Side seams down the body.
      if (abs(p.x) > 0.09) k *= 1.0 - 0.28 * near * pdLine(p.z, 0.0018, fw);
    }
    if (arm) {
      float sx = p.x < 0.0 ? -${PERSON.shoulderX.toFixed(3)} : ${PERSON.shoulderX.toFixed(3)};
      // The cuff and the seam where the sleeve is set in; creases in the crook of the elbow.
      k *= 1.0 - 0.3 * near * pdLine(p.y - 0.9, 0.003, fw);
      k *= 1.0 - 0.22 * near * pdLine(p.y - 1.33, 0.002, fw);
      float elbow = smoothstep(0.07, 0.0, abs(p.y - 1.1)) * (p.z < 0.0 ? 1.0 : 0.4);
      float folds = smoothstep(0.55, 0.95, sin(p.y * 260.0 + (p.x - sx) * 90.0));
      k *= 1.0 - 0.22 * near * elbow * folds;
    }
    if (leg && role > 1.5) {
      float lx = p.x < 0.0 ? -${PERSON.hipX.toFixed(3)} : ${PERSON.hipX.toFixed(3)};
      // The trouser crease down the front of each leg, the turn-up at the foot, and creases behind the knee.
      if (front) col = mix(col, col * 1.35 + 0.02, 0.6 * near * pdLine(p.x - lx, 0.0016, fw));
      k *= 1.0 - 0.35 * near * pdLine(p.y - 0.11, 0.003, fw);
      float knee = smoothstep(0.08, 0.0, abs(p.y - ${PERSON.kneeY.toFixed(3)})) * (p.z > 0.0 ? 1.0 : 0.5);
      float folds = smoothstep(0.5, 0.95, sin(p.y * 210.0 + (p.x - lx) * 120.0));
      k *= 1.0 - 0.2 * near * knee * folds;
      // The waistband.
      if (part < 2.5) k *= 1.0 - 0.18 * near * pdLine(p.y - 0.995, 0.004, fw);
    }
#if PEOPLE_LOOK == 0 || PEOPLE_LOOK == 3
    if (part < 0.5 && role < 1.5) {
      // A jacket or tunic: its hem, the lapels' edges down to the top button, buttons, pocket flaps, a breast pocket.
      k *= 1.0 - 0.35 * near * pdLine(p.y - 0.84, 0.003, fw);
      if (front) {
#if PEOPLE_LOOK == 0
        float lapel = 0.032 + (1.43 - p.y) * 0.3;
        if (p.y > 1.12 && p.y < 1.43) k *= 1.0 - 0.4 * near * pdLine(abs(p.x) - lapel, 0.0025, fw);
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
        k *= 1.0 - 0.3 * near * step(abs(abs(p.x) - 0.08), 0.04) * pdLine(p.y - 1.32, 0.0025, fw);
#endif
      }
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
        k *= 1.0 - 0.3 * near * pdLine(p.y - 1.41, 0.003, fw);
        if (fract(seed * 3.1) < 0.4) {
          vec2 g = step(0.5, fract(vec2(p.x * 0.8 + p.z * 0.6, p.y) / 0.03));
          k *= 1.0 - near * 0.12 * (g.x + g.y);
        }
      } else {
        // A jumper: knitted ribs, and a deeper ribbed welt at the waist and a round neck.
        float rib = pdLine(fract((p.x * 0.8 + p.z * 0.6) / 0.006) - 0.5, 0.18, fw / 0.006);
        float welt = step(p.y, 1.0) + step(1.4, p.y);
        k *= 1.0 - fine * (0.06 + 0.12 * welt) * rib;
        k *= 1.0 - 0.25 * near * pdLine(p.y - 1.0, 0.003, fw);
      }
    }
#endif
  }
  if (role > 3.5) {
    // Hair: strands from the crown, combed down and back, a darker parting.
    float a = atan(p.x, p.z);
    float strands = pdNoise(vec2(a * 46.0, p.y * 90.0)) * 0.6 + pdNoise(vec2(a * 140.0, p.y * 30.0)) * 0.4;
    k *= 0.82 + 0.36 * mix(0.5, strands, near);
    k *= 1.0 - 0.3 * near * pdLine(p.x - 0.025, 0.002, fw) * step(1.63, p.y);
  }
  if (role > 2.5 && role < 3.5 && part > 6.5 && p.y > 1.5) {
    // The face, on the front of the head: eyes and their whites, brows in the hair's colour, the nose's shadow, a mouth.
    float faceOn = smoothstep(-0.05, -0.08, p.z) * near;
    vec2 e = vec2(abs(p.x) - 0.034, p.y - 1.592);
    float white = pdDot(e / vec2(1.0, 0.55), 0.0105, fw);
    float iris = pdDot(e, 0.0058, fw);
    col = mix(col, vec3(0.86, 0.84, 0.8), 0.85 * faceOn * white);
    col = mix(col, vec3(0.09, 0.07, 0.06), faceOn * iris);
    float lid = pdLine(e.y - 0.0065 - 0.004 * (1.0 - (e.x / 0.012) * (e.x / 0.012)), 0.0016, fw) * step(abs(e.x), 0.013);
    col = mix(col, col * 0.55, faceOn * lid);
    float bx = (abs(p.x) - 0.034) / 0.018;
    float brow = pdLine(p.y - 1.611 - 0.004 * (1.0 - bx * bx), 0.0028, fw) * step(abs(bx), 1.0);
    col = mix(col, vHair, faceOn * 0.9 * brow);
    vec2 nq = vec2(p.x / 0.011, (p.y - 1.563) / 0.0055);
    float nose = exp(-dot(nq, nq));
    k *= 1.0 - 0.28 * faceOn * nose;
    vec2 cq = vec2((abs(p.x) - 0.045) / 0.02, (p.y - 1.56) / 0.018);
    float cheek = exp(-dot(cq, cq));
    col = mix(col, col * vec3(1.08, 0.94, 0.92), 0.5 * faceOn * cheek);
    float mouth = pdLine(p.y - 1.538 + 0.003 * (p.x / 0.02) * (p.x / 0.02), 0.0022, fw) * step(abs(p.x), 0.021);
    col = mix(col, col * vec3(0.62, 0.38, 0.36), faceOn * mouth);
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
  return m;
}

/**
 * A material for people: vertex colours, the instance colour on the clothing only, posed by the shader. Gull Britannia
 * (agent closeup): `look` (LOOKS) picks the close-to detail drawn on the clothes (personDetail); `far` leaves it out.
 */
export function peopleMaterial(look = 0, far = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  m.defines = { PEOPLE_LOOK: look, ...(far ? { PEOPLE_FAR: '' } : {}) };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uPeopleTime = peopleTime;
    shader.uniforms.uPeopleIdle = peopleIdle;
    shader.vertexShader = POSE_GLSL + DETAIL_VERT + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\nvec3 posedPos = vec3(position);\npersonPose(posedPos, objectNormal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', `vec3 transformed = posedPos;\nvRest = position;\nvRole = aRole;\nvPart = aPart;\nvSeed = fract(abs(iMotion.w));\nvHair = P_HAIR[int(iTone.z) % ${HAIR.length}];`)
      .replace('#include <color_vertex>', 'vColor = vec4(1.0);\n#ifdef USE_COLOR\nvColor.rgb *= color.rgb * personTone();\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aRole > 0.5 && aRole < 1.5 ? 1.0 : 0.0);\n#endif');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + DETAIL_FRAG)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = personDetail(diffuseColor.rgb);' + (far ? '' : BESIDE_CAMERA_GLSL));
  };
  // Gull Britannia (agent closeup): v7 has the close-to detail (was people-v5); v8 dissolves beside the camera.
  // (the lead) v10: the joints of the walk come as instance attributes (iGaitA to iGaitD), the part's kind as one.
  m.customProgramCacheKey = () => `people-v10-${look}${far ? '-far' : ''}`;
  return m;
}

/** A people mesh with room for `count`, its own motion (gait phase, rate rad/s, activity, seed) and tone attributes. */
export function peopleMesh(count: number, variant: number, name: string, geometry?: THREE.BufferGeometry, far = false): THREE.InstancedMesh {
  const geo = geometry ?? personPartsGeometry(variant);
  geo.setAttribute('iMotion', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 4), 4));
  geo.setAttribute('iTone', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 3), 3));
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
  /** How far through an answer to a gull the person is (0 to 1): the shader's `iMotion.x`. */
  phase: number;
  /** Not read by the shader since the walk has been worked on the CPU (`gait`); kept for the callers that set it. */
  rate: number;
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
    const m = mesh.instanceMatrix.array as Float32Array;
    const o = i * 16;
    m[o] = c; m[o + 1] = 0; m[o + 2] = -sn; m[o + 3] = 0;
    m[o + 4] = 0; m[o + 5] = tall; m[o + 6] = 0; m[o + 7] = 0;
    m[o + 8] = sn; m[o + 9] = 0; m[o + 10] = c; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    const col = mesh.instanceColor!.array as Float32Array;
    const lift = near ? 0 : 0.28;
    col[i * 3] = p.r + (1 - p.r) * lift; col[i * 3 + 1] = p.g + (1 - p.g) * lift; col[i * 3 + 2] = p.b + (1 - p.b) * lift;
    const mo = (mesh.geometry.getAttribute('iMotion') as THREE.InstancedBufferAttribute).array as Float32Array;
    mo[i * 4] = p.phase; mo[i * 4 + 1] = p.rate; mo[i * 4 + 2] = p.act; mo[i * 4 + 3] = p.seed;
    const ga = (mesh.geometry.getAttribute('iGaitA') as THREE.InterleavedBufferAttribute).data.array as Float32Array;
    const go = i * GAIT_FLOATS;
    if (p.gait) {
      const from = p.gaitAt ?? 0;
      for (let k = 0; k < GAIT_FLOATS; k++) ga[go + k] = p.gait[from + k]!;
    } else ga.fill(0, go, go + GAIT_FLOATS);
    const to = (mesh.geometry.getAttribute('iTone') as THREE.InstancedBufferAttribute).array as Float32Array;
    to[i * 3] = p.tone[0]; to[i * 3 + 1] = p.tone[1]; to[i * 3 + 2] = p.tone[2];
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
