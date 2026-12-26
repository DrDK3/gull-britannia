/**
 * The flock's species and ages (agent fauna, O-112): the game's gull (gullRig.ts, the adult herring gull) repainted and
 * resized for each bird of the flock. Every vertex is known by the colour it was built in (PAL) and the joint it
 * hangs on, so a plumage is a rule from those two, worked once a kind and kept.
 */
import * as THREE from 'three';
import type { GullAge } from '../../game/wildlife';
import { PAL } from '../palette';
import type { RigGeometry } from '../rig';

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

/** Broken brown: two tones, by the place on the bird. */
const mottle = (a: number, b: number, x: number, y: number, z: number, k = 95) => (Math.sin(x * k + z * k * 0.7) * Math.sin(z * k * 1.3 - y * k) > 0.05 ? a : b);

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
    if (back.has(hex)) return first || wing ? mottle(0x86735f, 0xb7a58d, x, y, z) : mottle(0x8f98a4, 0x9b8a74, x, y, z, 60);
    if (white.has(hex)) {
      if (tail) return first ? 0x3a2f28 : 0x5b4d42;
      if (bone === 'head') return first ? 0xb9a995 : 0xe0d6c8;
      return first ? mottle(0x9d8b77, 0xcdbfac, x, y, z) : mottle(0xcfc2b1, 0xe9e2d6, x, y, z);
    }
    return undefined;
  }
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

const cache = new Map<string, Float32Array>();
const C = new THREE.Color();

/** The colours of one copy of the flock's gull in this plumage (the same vertices, in the same order). */
export function plumage(geo: RigGeometry<string>, w: GullWear): Float32Array {
  const key = `${w.species}:${w.species === 'herring-gull' ? w.age : 'adult'}`;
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
