import * as THREE from 'three';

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
export const ACT = { idle: 0, walk: 1, chat: 2, lean: 3, sit: 4, lounge: 5, fish: 6, hold: 7 } as const;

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
  return seed < 0.4 ? 1 : seed < 0.7 ? 2 : 3;
}

interface Part {
  geo: THREE.BufferGeometry;
  part: number;
  colour: number;
  shirt?: boolean;
  /** Gull Britannia (agent townsfolk): the person's own trousers, skin or hair (ROLE). */
  role?: number;
  /** Shown only with this option (1…3); absent: always. */
  opt?: number;
}

/** A tapered limb between two heights at x, radius r0 at the top and r1 at the bottom. */
const limb = (x: number, y0: number, y1: number, r0: number, r1: number, seg = 5) => new THREE.CylinderGeometry(r0, r1, y0 - y1, seg, 1).translate(x, (y0 + y1) / 2, 0);

/** A hat's brim (a disc) at height y. */
const brim = (r: number, y: number) => new THREE.CylinderGeometry(r, r, 0.012, 10, 1).translate(0, y, 0);

/**
 * The figure, facing -z, feet at y = 0, with attributes `aPart` (which part), `aRole` (ROLE: 1 where the instance colour,
 * the clothing, shows; 2-4 the person's own trousers, skin or hair) and `aOpt` (the option a part belongs to). `variant` picks the look (variant mod 4: LOOKS) and
 * the skin, hair and trousers.
 */
export function personPartsGeometry(variant = 0, lookOf?: number): THREE.BufferGeometry {
  const P = PERSON;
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
    parts.push({ geo: new THREE.BoxGeometry(woman ? 0.075 : 0.095, 0.07, woman ? 0.22 : 0.26).translate(x, 0.035, -0.04), part: shin, colour: woman ? 0x3a2a22 : 0x1e1a17 });
    const ax = s * P.shoulderX;
    parts.push({ geo: limb(ax, P.shoulderY, 0.86, 0.046, 0.038), part: arm, colour: 0xffffff, shirt: true });
    parts.push({ geo: new THREE.SphereGeometry(0.042, 5, 3).translate(ax, 0.82, 0), part: arm, colour: skin, role: ROLE.skin });
  }
  if (woman) {
    // Knee-length: a dress, or a skirt and cardigan, in the instance colour from the waist to just below the knee.
    parts.push({ geo: new THREE.CylinderGeometry(0.15, 0.25, 0.5, 9, 1).scale(1, 1, 0.78).translate(0, 0.72, 0), part: PART.body, colour: 0xffffff, shirt: true });
    // A handbag on the left arm (the third option).
    parts.push({ geo: new THREE.BoxGeometry(0.06, 0.16, 0.22).translate(-P.shoulderX - 0.05, 0.98, 0), part: PART.armL, colour: 0x3a2a22, opt: 3 });
  } else {
    parts.push({ geo: new THREE.CylinderGeometry(0.15, 0.16, 0.18, 7, 1).scale(1, 1, 0.62).translate(0, 0.92, 0), part: PART.body, colour: trousers, role: ownTrousers });
  }
  // The torso (the clothing), slimmer at the waist (a jacket's skirts over the hips); shoulders rounded.
  const jacket = look === 0 || uniform;
  parts.push({ geo: new THREE.CylinderGeometry(0.185, jacket ? 0.165 : 0.145, jacket ? 0.62 : 0.5, 7, 1).scale(1, 1, 0.6).translate(0, jacket ? 1.14 : 1.2, 0), part: PART.body, colour: 0xffffff, shirt: true });
  parts.push({ geo: new THREE.SphereGeometry(0.19, 7, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 0.6).translate(0, 1.44, 0), part: PART.body, colour: 0xffffff, shirt: true });
  if (look === 0) {
    // A white shirt front and a dark tie in the jacket's V.
    parts.push({ geo: new THREE.BoxGeometry(0.1, 0.2, 0.02).translate(0, 1.34, -0.112), part: PART.body, colour: 0xf2f0ea });
    parts.push({ geo: new THREE.BoxGeometry(0.035, 0.2, 0.02).translate(0, 1.32, -0.122), part: PART.body, colour: 0x5a2428 });
  }
  if (garrison) {
    // The field shirt's stand collar with its white liner, a brown belt, the breast pockets.
    parts.push({ geo: new THREE.CylinderGeometry(0.06, 0.07, 0.05, 7, 1).translate(0, 1.44, 0), part: PART.body, colour: 0xe8e4d8 });
    parts.push({ geo: new THREE.CylinderGeometry(0.152, 0.152, 0.05, 7, 1).scale(1, 1, 0.62).translate(0, 0.96, 0), part: PART.body, colour: 0x5a3a22 });
    for (const x of [-0.08, 0.08]) parts.push({ geo: new THREE.BoxGeometry(0.07, 0.07, 0.015).translate(x, 1.3, -0.108), part: PART.body, colour: 0x5d5a3b });
  }
  if (uniform) {
    // Silver buttons down the tunic.
    for (let i = 0; i < 4; i++) parts.push({ geo: new THREE.BoxGeometry(0.02, 0.02, 0.01).translate(0, 1.0 + i * 0.1, -0.115), part: PART.body, colour: 0xc9ccd0 });
  }
  // Neck and head.
  parts.push({ geo: limb(0, P.neckY + 0.04, 1.42, 0.048, 0.05, 5), part: PART.head, colour: skin, role: ROLE.skin });
  parts.push({ geo: new THREE.SphereGeometry(0.1, 8, 5).scale(0.9, 1.08, 0.98).translate(0, 1.575, 0), part: PART.head, colour: skin, role: ROLE.skin });
  const top = 1.68;
  const shortHair = (opt?: number): Part => ({ geo: new THREE.SphereGeometry(0.104, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.92, 1.05, 1.0).translate(0, 1.59, 0.012), part: PART.head, colour: hair, role: ROLE.hair, opt });
  const flatCap = (colour: number, opt: number): Part[] => [
    { geo: new THREE.SphereGeometry(0.115, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1.12).translate(0, top - 0.035, 0), part: PART.head, colour, opt },
    { geo: new THREE.BoxGeometry(0.17, 0.015, 0.07).translate(0, top - 0.04, -0.12), part: PART.head, colour, opt },
  ];
  if (look === 0) {
    // A trilby (a brim and a pinched crown), a flat cap, or bare-headed with short hair.
    parts.push({ geo: brim(0.16, top - 0.03), part: PART.head, colour: 0x4a4238, opt: 1 });
    parts.push({ geo: new THREE.CylinderGeometry(0.085, 0.1, 0.1, 8, 1).translate(0, top + 0.02, 0), part: PART.head, colour: 0x4a4238, opt: 1 });
    parts.push(...flatCap(0x5b5346, 2));
    parts.push(shortHair(3));
  } else if (woman) {
    // A headscarf tied under the chin, or a set (bouffant) hairdo.
    const scarf = [0xc9a23a, 0x9a3a3a, 0x6f8fb3, 0xe8e0cc][k % 4]!;
    parts.push({ geo: new THREE.SphereGeometry(0.118, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(0.95, 1.05, 1.02).translate(0, 1.585, 0.01), part: PART.head, colour: scarf, opt: 1 });
    parts.push({ geo: new THREE.ConeGeometry(0.03, 0.08, 4).translate(0, 1.47, -0.07), part: PART.head, colour: scarf, opt: 1 });
    for (const opt of [2, 3]) parts.push({ geo: new THREE.SphereGeometry(0.125, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(1.0, 1.0, 1.05).translate(0, 1.6, 0.02), part: PART.head, colour: hair, role: ROLE.hair, opt });
  } else if (look === 2) {
    // Longer at the fringe, a flat cap (fishermen, workmen), or a school cap (the children, drawn smaller).
    parts.push({ geo: new THREE.SphereGeometry(0.11, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(0.95, 1.05, 1.04).translate(0, 1.59, 0), part: PART.head, colour: hair, role: ROLE.hair, opt: 1 });
    parts.push(...flatCap(0x4c4a40, 2));
    parts.push({ geo: new THREE.SphereGeometry(0.106, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, top - 0.04, 0), part: PART.head, colour: 0x5a2428, opt: 3 });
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
    parts.push({ geo: new THREE.SphereGeometry(0.12, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2.0, 1.1).translate(0, top - 0.06, 0), part: PART.head, colour: 0x161b26, opt: 1 });
    parts.push({ geo: brim(0.14, top - 0.06), part: PART.head, colour: 0x161b26, opt: 1 });
    parts.push({ geo: new THREE.BoxGeometry(0.04, 0.06, 0.01).translate(0, top + 0.06, -0.125), part: PART.head, colour: 0xc9ccd0, opt: 1 });
    for (const opt of [2, 3]) {
      parts.push({ geo: new THREE.CylinderGeometry(0.105, 0.1, 0.06, 9, 1).translate(0, top - 0.02, 0), part: PART.head, colour: 0x161b26, opt });
      parts.push({ geo: new THREE.CylinderGeometry(0.13, 0.115, 0.03, 9, 1).translate(0, top + 0.02, 0.005), part: PART.head, colour: opt === 3 ? 0xf4f2ec : 0x1d2433, opt });
      parts.push({ geo: new THREE.BoxGeometry(0.15, 0.012, 0.06).translate(0, top - 0.045, -0.11), part: PART.head, colour: 0x111111, opt });
    }
  }

  return partsToGeometry(parts);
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

function partsToGeometry(parts: Part[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const partA: number[] = [];
  const roleA: number[] = [];
  const optA: number[] = [];
  const c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    g.computeVertexNormals();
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
  out.setAttribute('aPart', new THREE.Float32BufferAttribute(partA, 1));
  out.setAttribute('aRole', new THREE.Float32BufferAttribute(roleA, 1));
  out.setAttribute('aOpt', new THREE.Float32BufferAttribute(optA, 1));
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
attribute float aPart;
attribute float aRole;
attribute float aOpt;
attribute vec4 iMotion;
attribute vec3 iTone;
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
  // Gull Britannia: a part of another option (a hat this one is not wearing) collapses to a point (optionOf).
  float opt = seed < 0.4 ? 1.0 : (seed < 0.7 ? 2.0 : 3.0);
  if (aOpt > 0.5 && abs(aOpt - opt) > 0.5) { p = vec3(0.0); n = vec3(0.0, 1.0, 0.0); return; }
  if (child > 0.5 && part > 6.5) p = vec3(0.0, ${PERSON.neckY.toFixed(3)}, 0.0) + (p - vec3(0.0, ${PERSON.neckY.toFixed(3)}, 0.0)) * 1.3;
  float t = uPeopleTime;
  // The idle clock: stopped under reduced motion (each person keeps the pose of its own seed).
  float ti = t * uPeopleIdle;
  float gait = iMotion.x + t * iMotion.y;
  float walking = act > 0.5 && act < 1.5 ? 1.0 : 0.0;
  float sitting = act > 3.5 && act < 5.5 ? 1.0 : 0.0;
  float lounge = act > 4.5 && act < 5.5 ? 1.0 : 0.0;
  float fish = act > 5.5 && act < 6.5 ? 1.0 : 0.0;
  float hold = act > 6.5 && act < 7.5 ? 1.0 : 0.0;
  // Legs: hips swing, knees flex in the swing; sitting, thighs forward and knees bent (in a deckchair, less bent).
  float swing = walking * 0.42 * sin(gait);
  // (A positive turn about x swings a hanging limb forward, towards -z; a negative one tips an upright part forward.)
  float hipL = swing + sitting * 1.5 - lounge * 0.2;
  float hipR = -swing + sitting * 1.5 - lounge * 0.35;
  float kneeL = -walking * 0.65 * max(0.0, -sin(gait - 0.6)) - sitting * 1.5 + lounge * 0.75;
  float kneeR = -walking * 0.65 * max(0.0, sin(gait - 0.6)) - sitting * 1.5 + lounge * 0.95;
  // Standing still: the weight shifts from foot to foot now and then.
  float still = 1.0 - walking - sitting;
  float shift = still * 0.05 * sin(ti * 0.37 + seed * 7.0);
  vec3 hipLp = vec3(-${PERSON.hipX.toFixed(3)}, ${PERSON.hipY.toFixed(3)}, 0.0);
  vec3 hipRp = vec3(${PERSON.hipX.toFixed(3)}, ${PERSON.hipY.toFixed(3)}, 0.0);
  vec3 kneeLp = vec3(-${PERSON.hipX.toFixed(3)}, ${PERSON.kneeY.toFixed(3)}, 0.0);
  vec3 kneeRp = vec3(${PERSON.hipX.toFixed(3)}, ${PERSON.kneeY.toFixed(3)}, 0.0);
  if (part > 2.5 && part < 4.5) {
    bool left = part < 3.5;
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
  // Arms: swing against the legs walking; chatting, the right hand gestures; leaning, both forward on the rail;
  // fishing, both forward on the rod; holding, the right forward (a cup, a cone, a lead).
  float chat = act > 1.5 && act < 2.5 ? 1.0 : 0.0;
  float lean = act > 2.5 && act < 3.5 ? 1.0 : 0.0;
  float armL = -swing * 0.9 + still * 0.04 * sin(ti * 0.5 + seed) + lean * 0.9 + sitting * 0.35 + fish * 0.85;
  float armR = swing * 0.9 + still * 0.04 * sin(ti * 0.45 + seed * 2.0) + lean * 0.9 + sitting * 0.35 + fish * 0.95 + hold * 0.8
    + chat * (0.55 + 0.35 * sin(ti * 1.9 + seed * 5.0)) * smoothstep(-0.3, 0.3, sin(ti * 0.31 + seed * 3.0));
  if (part > 4.5 && part < 6.5) {
    bool left = part < 5.5;
    vec3 sp = vec3(left ? -${PERSON.shoulderX.toFixed(3)} : ${PERSON.shoulderX.toFixed(3)}, ${PERSON.shoulderY.toFixed(3)}, 0.0);
    float aa = left ? armL : armR;
    p = sp + pRotX(p - sp, aa);
    n = pRotX(n, aa);
  }
  // Head: looking about when still (now and then over a shoulder), down at the water leaning.
  if (part > 6.5) {
    vec3 np = vec3(0.0, ${PERSON.neckY.toFixed(3)}, 0.0);
    float yaw = (still + sitting) * (1.0 - fish) * 0.5 * sin(ti * 0.21 + seed * 11.0) * smoothstep(0.2, 0.8, sin(ti * 0.13 + seed * 2.0));
    p = np + pRotY(p - np, yaw);
    n = pRotY(n, yaw);
    p = np + pRotX(p - np, lean * -0.35 + lounge * 0.25);
    n = pRotX(n, lean * -0.35 + lounge * 0.25);
  }
  // Upper body: leaning forward on the rail; back in a deckchair; a slight sway; the weight shift tilts the hips.
  if (part < 0.5 || part > 4.5) {
    vec3 wp = vec3(0.0, 0.95, 0.0);
    float bend = -(lean * 0.3 + walking * 0.05) + lounge * 0.55;
    p = wp + pRotX(p - wp, bend);
    n = pRotX(n, bend);
    float roll = shift + walking * 0.04 * sin(gait);
    p = wp + pRotZ(p - wp, roll);
    n = pRotZ(n, roll);
  }
  // Sitting: down onto the seat (a deckchair's is lower); walking, a little bob.
  p.y -= sitting * ${(PERSON.hipY - PERSON.seatY).toFixed(3)} + lounge * 0.16;
  p.y += walking * 0.025 * abs(sin(gait));
}
`;

/** A material for people: vertex colours, the instance colour on the clothing only, posed by the shader. */
export function peopleMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uPeopleTime = peopleTime;
    shader.uniforms.uPeopleIdle = peopleIdle;
    shader.vertexShader = POSE_GLSL + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\nvec3 posedPos = vec3(position);\npersonPose(posedPos, objectNormal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = posedPos;')
      .replace('#include <color_vertex>', 'vColor = vec4(1.0);\n#ifdef USE_COLOR\nvColor.rgb *= color.rgb * personTone();\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aRole > 0.5 && aRole < 1.5 ? 1.0 : 0.0);\n#endif');
  };
  m.customProgramCacheKey = () => 'people-v5';
  return m;
}

/** A people mesh with room for `count`, its own motion (gait phase, rate rad/s, activity, seed) and tone attributes. */
export function peopleMesh(count: number, variant: number, name: string, geometry?: THREE.BufferGeometry): THREE.InstancedMesh {
  const geo = geometry ?? personPartsGeometry(variant);
  geo.setAttribute('iMotion', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 4), 4));
  geo.setAttribute('iTone', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 3), 3));
  const mesh = new THREE.InstancedMesh(geo, peopleMaterial(), Math.max(1, count));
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

/** Gait rate (rad/s) for a walking speed (m/s) and a stature scale: a full cycle per stride. */
export function gaitRate(speed: number, scale = 1): number {
  return (2 * Math.PI * speed) / (PERSON.stride * scale);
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
  phase: number;
  rate: number;
  act: number;
  /** In [0, 1); negative for a child. */
  seed: number;
}

/** A person's clothing colour and tones, seeded: one of the look's clothes, any trousers, skin and hair. */
export function dressPerson(look: number, rng: { next(): number }): Pick<DrawnPerson, 'r' | 'g' | 'b' | 'tone'> {
  const clothes = LOOKS[look]!.clothes;
  const c = new THREE.Color(clothes[Math.floor(rng.next() * clothes.length)]!);
  const tone: [number, number, number] = [Math.floor(rng.next() * TROUSERS.length), Math.floor(rng.next() * SKIN.length), Math.floor(rng.next() * HAIR.length)];
  return { r: c.r, g: c.g, b: c.b, tone };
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

  constructor(capacity: number, readonly nearRange: number, readonly farRange: number, name = 'people') {
    this.near = LOOKS.map((_, look) => peopleMesh(capacity, look, `${name}-near-${look}`, personPartsGeometry(look, look)));
    this.far = peopleMesh(capacity, 0, `${name}-far`, personFarGeometry());
    this.meshes = [...this.near, this.far];
    this.used = this.near.map(() => 0);
    for (const m of this.meshes) {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = true;
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, capacity) * 3), 3);
      m.count = 0;
      m.visible = false;
    }
  }

  begin(): void {
    this.used.fill(0);
    this.farUsed = 0;
  }

  /** Draw a person at (x, y, z) in the group's frame, facing compass `yaw`, `d2` the squared distance to the camera. */
  push(p: DrawnPerson, x: number, y: number, z: number, yaw: number, d2: number): void {
    if (d2 > this.farRange * this.farRange) return;
    const near = d2 <= this.nearRange * this.nearRange;
    const mesh = near ? this.near[p.look]! : this.far;
    const i = near ? this.used[p.look]! : this.farUsed;
    if (i >= mesh.instanceMatrix.count) return;
    if (near) this.used[p.look]!++;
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
    };
    this.near.forEach((m, k) => set(m, this.used[k]!));
    set(this.far, this.farUsed);
  }

  /** People drawn now: near, far. */
  get drawn(): { near: number; far: number } {
    return { near: this.near.reduce((a, m) => a + m.count, 0), far: this.far.count };
  }
}
