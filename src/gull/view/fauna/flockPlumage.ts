/**
 * The flock's species and ages (agent fauna, O-112): the game's gull (gullRig.ts, the adult herring gull) repainted and
 * resized for each bird of the flock. Every vertex is known by the colour it was built in (PAL) and the joint it
 * hangs on, so a plumage is a rule from those two, worked once a kind and kept.
 */
import * as THREE from 'three';
import type { GullAge } from '../../game/wildlife';
import { PAL } from '../palette';
import type { RigGeometry } from '../rig';
import { COATS, COAT_STEP, coatNumber } from './flockSkin';

export interface GullWear {
  species: string;
  age: GullAge;
}
/** Of the herring gull's size (0.6 m): great black-back 0.7, lesser 0.55, black-headed 0.38. */
export const GULL_SIZE: Readonly<Record<string, number>> = { 'herring-gull': 1, 'great-black-backed-gull': 1.18, 'lesser-black-backed-gull': 0.94, 'black-headed-gull': 0.66 };

const back = new Set<number>([PAL.mantle, PAL.mantleDark, PAL.mantleEdge]);
const white = new Set<number>([PAL.gullWhite, PAL.gullShade]);
const legs = new Set<number>([PAL.leg, PAL.web]);
const bill = new Set<number>([PAL.bill, PAL.billPale, PAL.gonys]);

const YOUNG = COATS['herring-gull:first']!;
const SECOND = COATS['herring-gull:second']!;

/** The new colour of a vertex built in `hex` on `bone` at (x, y, z), or undefined to leave it. */
function repaint(w: GullWear, hex: number, bone: string, x: number, y: number, z: number): number | undefined {
  const wing = bone.startsWith('hum') || bone.startsWith('fore') || bone.startsWith('hand') || bone.startsWith('tip') || bone.startsWith('fold');
  const tail = bone.startsWith('tail');
  if (w.species === 'herring-gull') {
    if (w.age === 'adult') return undefined;
    const first = w.age === 'first';
    if (hex === PAL.iris) return first ? 0x3a2a1c : 0xa8946a;
    if (hex === PAL.orbital) return 0x4a3a2c;
    if (bill.has(hex)) return first ? (z < -0.27 ? 0x1f1c1b : 0x5a4a42) : z < -0.3 ? 0x2a2624 : 0xc7a08c;
    if (legs.has(hex)) return 0xc79a92;
    if (hex === PAL.primary) return 0x2b2521;
    if (hex === PAL.wingUnder) return first ? 0x9c8a76 : 0xb9ab99;
    if (back.has(hex)) return first || wing ? YOUNG.back : SECOND.back; // (flock) broken brown by the shader, out of this its middle tone
    if (white.has(hex)) {
      if (tail) return first ? 0x3a2f28 : 0x5b4d42;
      if (bone === 'head') return first ? 0xb9a995 : 0xe0d6c8;
      return first ? YOUNG.white : SECOND.white;
    }
    return undefined;
  }
  // (File 7) The gull of the Baltic Fleet (Larus fuscus fuscus): the same bird with a back nearly black.
  if (w.species === 'baltic-gull') return back.has(hex) ? (hex === PAL.mantleEdge ? 0x3a3d43 : COATS['baltic-gull:adult']!.back) : undefined;
  if (w.species === 'great-black-backed-gull' || w.species === 'lesser-black-backed-gull') {
    const great = w.species === 'great-black-backed-gull';
    if (back.has(hex)) return great ? (hex === PAL.mantleEdge ? 0x3a3d43 : 0x22242a) : hex === PAL.mantleEdge ? 0x636a75 : 0x474d57;
    if (legs.has(hex)) return great ? 0xdba9a4 : 0xe9b52c;
    if (hex === PAL.primary) return 0x141518;
    if (hex === PAL.orbital) return 0xc8361f;
    return undefined;
  }
  if (w.species === 'black-headed-gull') {
    // A chocolate hood to the nape, dark red bill and legs, a white blade to the front of the outer wing.
    if (hex === PAL.iris || hex === PAL.orbital) return hex === PAL.iris ? 0x1a1210 : 0xd9d2c8;
    if (bill.has(hex) || hex === PAL.nostril) return 0x7e1f1c;
    if (legs.has(hex)) return 0xa3241e;
    if (bone === 'head' && white.has(hex)) return z > -0.18 && y > 0.02 ? 0xe9e4dc : 0x46281c;
    if (back.has(hex)) return bone.startsWith('hand') && z < 0 ? 0xf3f2ec : 0xa9b3bf;
    return undefined;
  }
  return undefined;
}

const coatOf = (w: GullWear) => `${w.species}:${w.species === 'herring-gull' ? w.age : 'adult'}`;
const marks = new Map<string, Float32Array>();
/** (flock) What each vertex of one copy is, and the coat it wears (flockSkin.ts). */
export function coated(geo: RigGeometry<string>, w: GullWear): Float32Array {
  const key = coatOf(w);
  let out = marks.get(key);
  if (!out) {
    out = new Float32Array(geo.plume!);
    for (let i = 3; i < out.length; i += 4) out[i]! += COAT_STEP * coatNumber(key);
    marks.set(key, out);
  }
  return out;
}

const cache = new Map<string, Float32Array>();
const C = new THREE.Color();

/** The colours of one copy of the flock's gull in this plumage (the same vertices, in the same order). */
export function plumage(geo: RigGeometry<string>, w: GullWear): Float32Array {
  const key = coatOf(w);
  let out = cache.get(key);
  if (out) return out;
  out = new Float32Array(geo.color);
  const names = Object.keys(geo.def.index);
  for (let v = 0; v < geo.position.length / 3; v++) {
    const hex = C.setRGB(out[v * 3]!, out[v * 3 + 1]!, out[v * 3 + 2]!).getHex(THREE.SRGBColorSpace);
    // The heaviest joint: a vertex at an elbow hangs on two.
    let b = 0;
    for (let k = 1; k < 4; k++) if (geo.skinWeight[v * 4 + k]! > geo.skinWeight[v * 4 + b]!) b = k;
    const to = repaint(w, hex, names[geo.skinIndex[v * 4 + b]!]!, geo.position[v * 3]!, geo.position[v * 3 + 1]!, geo.position[v * 3 + 2]!);
    if (to === undefined) continue;
    C.setHex(to, THREE.SRGBColorSpace);
    out[v * 3] = C.r;
    out[v * 3 + 1] = C.g;
    out[v * 3 + 2] = C.b;
  }
  cache.set(key, out);
  return out;
}
