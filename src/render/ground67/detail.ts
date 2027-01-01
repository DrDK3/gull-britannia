import * as THREE from 'three';
import { packLayer, SLOPE_MOST } from './pack';
import { GROUND_UNIFORMS } from './uniforms';

export { packLayer, SLOPE_MOST };

/**
 * Gull Britannia (paving; O-118): what a gull standing on the ground sees of it. One array texture, made by the program at
 * the start in the ground's own worker (./worker.ts): six grounds, a layer each, tiling without a seam. A texel holds the
 * lie of the surface (R and G: how it slopes east and north, metres a metre, −SLOPE_MOST to SLOPE_MOST), its height (B) and its tone (A,
 * mean a half). The slope tilts the normal, so the sun, the sky and the lamps light the ground as they light a wall; the
 * mipmaps bring every pattern to its mean before it is the size of a pixel, so nothing crawls.
 *
 * It is laid at two scales turned against one another (`gDetail`), and only within DETAIL_TO of the eye: beyond, today's paint.
 * A photograph can take a made layer's place: give `packLayer` its height and its tone (../photo/lay.ts does), and `setDetail` its tile. Pure arithmetic but for `setDetail`,
 * by place and never by chance. Illustrative (E).
 */
export const DETAIL_N = 512;
/** Each layer: its place in the array, the ground its tile covers (m) and how high its pattern stands (m). */
export const DETAIL = {
  /** Tar with its chippings showing. */
  tar: { layer: 0, tile: 1.0, rise: 0.0034 },
  /** A worked stone's face: granite, York stone, cast concrete. */
  stone: { layer: 1, tile: 0.8, rise: 0.0016 },
  /** Loose ground: gravel, cinders, ballast. */
  loose: { layer: 2, tile: 1.2, rise: 0.012 },
  /** Bare earth and mud. */
  earth: { layer: 3, tile: 2.2, rise: 0.03 },
  /** Turf: blades, laid by the wind and by feet. */
  turf: { layer: 4, tile: 1.1, rise: 0.0085 },
  /** Shingle: rounded pebbles in their fines. */
  shingle: { layer: 5, tile: 1.7, rise: 0.022 },
} as const;
export type DetailLayer = keyof typeof DETAIL;
export const DETAIL_LAYERS = 6;
/** The detail is whole within DETAIL_FROM of the eye (m) and gone by DETAIL_TO (the fine tier's own reach: ./paint.ts). */
export const DETAIL_FROM = 14;
export const DETAIL_TO = 25;
/** The second scale: this many times the first, turned by this angle (radians). Neither divides the other. At 3.4 times the
 * second reading's chippings were as large as cobbles, and tar and cinders looked like crazy paving. */
export const SECOND = { scale: 1.73, turn: 0.71 } as const;

const hash = (i: number, j: number, k: number): number => {
  let x = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 1442695041);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
const wrap = (i: number, n: number): number => ((i % n) + n) % n;

/** Smooth noise of `cells` cells a tile, at (u, v) in tiles: 0 … 1, the same at both edges. */
export function tileNoise(u: number, v: number, cells: number, seed: number): number {
  const x = u * cells;
  const y = v * cells;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const i0 = wrap(i, cells);
  const i1 = wrap(i + 1, cells);
  const j0 = wrap(j, cells);
  const j1 = wrap(j + 1, cells);
  const a = hash(i0, j0, seed);
  const b = hash(i1, j0, seed);
  const c = hash(i0, j1, seed);
  const d = hash(i1, j1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

const bed = { rise: 0, tone: 0 };
/** A bed of stones, `cells` a tile: how high the nearest stands here (0 in the gaps, 1 on its crown) and its own tone. */
function stones(u: number, v: number, cells: number, seed: number, flat: number, round = false): typeof bed {
  const x = u * cells;
  const y = v * cells;
  const i = Math.floor(x);
  const j = Math.floor(y);
  let best = 9;
  let next = 9;
  let ci = 0;
  let cj = 0;
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      const a = wrap(i + di, cells);
      const b = wrap(j + dj, cells);
      const dx = x - (i + di) - 0.15 - 0.7 * hash(a, b, seed);
      const dy = y - (j + dj) - 0.15 - 0.7 * hash(a, b, seed + 1);
      const r = Math.sqrt(dx * dx + dy * dy);
      if (r < best) {
        next = best;
        best = r;
        ci = a;
        cj = b;
      } else if (r < next) next = r;
    }
  }
  // From the gap (where two stones are as near) up a rounded shoulder to a crown worn more or less flat.
  const t = Math.min(1, (next - best) / flat);
  bed.rise = Math.sqrt(1 - (1 - t) * (1 - t)) * (0.55 + 0.45 * hash(ci, cj, seed + 2));
  // A pebble is round of itself, whatever lies about it.
  if (round) bed.rise = Math.min(bed.rise, Math.sqrt(Math.max(0, 1 - (best / (0.4 + 0.3 * hash(ci, cj, seed + 4))) ** 2)));
  bed.tone = hash(ci, cj, seed + 3);
  return bed;
}

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const step3 = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Texel = (u: number, v: number, out: { h: number; t: number }) => void;

/** The five grounds that are a rule of place; turf is drawn blade by blade (`turfLayer`). */
const RULES: Record<Exclude<DetailLayer, 'turf'>, Texel> = {
  tar(u, v, o) {
    const worn = tileNoise(u, v, 7, 11);
    const s = stones(u, v, 74, 21, 0.5, true);
    // The stones stand out of the binder where it has worn, and are drowned in it where it has not.
    const out = 0.35 + 0.65 * step3(0.1, 0.8, worn + 0.5 * (s.tone - 0.5));
    const grit = tileNoise(u, v, 150, 5);
    o.h = s.rise * (0.35 + 0.65 * out) + 0.18 * grit + 0.35 * tileNoise(u, v, 12, 8);
    o.t = 0.36 + (0.2 + 0.52 * (s.tone - 0.32)) * out * step3(0.1, 0.55, s.rise) + 0.1 * (grit - 0.5);
  },
  stone(u, v, o) {
    const a = tileNoise(u, v, 19, 31);
    const b = tileNoise(u, v, 58, 32);
    const c = tileNoise(u, v, 170, 33);
    const pit = step3(0.62, 0.95, 0.6 * tileNoise(u, v, 82, 34) + 0.4 * tileNoise(u, v, 61, 36));
    o.h = 0.5 * a + 0.35 * b + 0.3 * c - 0.55 * pit;
    o.t = 0.5 + 0.22 * (a - 0.5) + 0.26 * (b - 0.5) + 0.5 * (hash(Math.floor(u * 230), Math.floor(v * 230), 35) - 0.5) - 0.16 * pit;
  },
  loose(u, v, o) {
    const big = { ...stones(u, v, 31, 41, 0.5, true) };
    const small = stones(u, v, 86, 51, 0.45);
    const lies = big.tone > 0.42 ? big.rise : 0;
    const fines = 0.42 * small.rise + 0.12 * tileNoise(u, v, 9, 44);
    const over = lies > fines;
    o.h = over ? lies : fines;
    o.t = over ? 0.34 + 0.5 * hash(Math.floor(big.tone * 9999), 3, 45) : 0.24 + 0.42 * small.tone * small.rise + 0.1;
  },
  earth(u, v, o) {
    const a = tileNoise(u, v, 5, 61);
    const b = tileNoise(u, v, 13, 62);
    const c = tileNoise(u, v, 37, 63);
    const d = tileNoise(u, v, 110, 64);
    const crumb = stones(u, v, 97, 65, 0.6, true);
    o.h = 0.42 * a + 0.3 * b + 0.17 * c + 0.05 * d + 0.045 * crumb.rise * step3(0.5, 0.8, b);
    o.t = 0.5 + 0.3 * (b - 0.5) + 0.3 * (c - 0.5) + 0.22 * (d - 0.5) + 0.12 * (crumb.tone - 0.5);
  },
  shingle(u, v, o) {
    const big = { ...stones(u, v, 27, 71, 0.5, true) };
    const small = stones(u, v, 70, 81, 0.55);
    const lies = big.tone > 0.3 ? big.rise : 0;
    const fines = 0.45 * small.rise;
    const over = lies > fines;
    o.h = over ? lies : fines;
    o.t = over ? 0.26 + 0.52 * hash(Math.floor(big.tone * 9999), 5, 85) : 0.22 + 0.34 * small.tone;
  },
};

/** Turf: some thousands of blades, each a tapered stroke rooted low and lifted at its tip, one over another, wrapped at the edges. */
function turfLayer(n: number, h: Float32Array, t: Float32Array): void {
  h.fill(0);
  t.fill(0.2);
  const blades = Math.round(n * n * 0.034);
  for (let b = 0; b < blades; b++) {
    const u = hash(b, 1, 91);
    const v = hash(b, 2, 91);
    // They lie by company: a slow swirl of place, and each its own way about it.
    const lie = 6.283 * tileNoise(u, v, 3, 92) * 1.4 + 1.7 * (hash(b, 3, 91) - 0.5);
    const long = (0.028 + 0.045 * hash(b, 4, 91)) * n;
    const wide = (0.0022 + 0.0022 * hash(b, 5, 91)) * n;
    const bend = 0.7 * (hash(b, 6, 91) - 0.5);
    const top = 0.45 + 0.55 * hash(b, 7, 91);
    const tone = 0.34 + 0.4 * hash(b, 8, 91) + (hash(b, 9, 91) > 0.93 ? 0.22 : 0);
    const steps = Math.ceil(long * 1.3);
    let x = u * n;
    let y = v * n;
    for (let s = 0; s <= steps; s++) {
      const k = s / steps;
      const a = lie + bend * k;
      const c = Math.cos(a);
      const d = Math.sin(a);
      x += (c * long) / steps;
      y += (d * long) / steps;
      const w = wide * (1 - 0.85 * k * k);
      const r = Math.ceil(w);
      const lift = top * (0.25 + 0.75 * Math.sin(Math.min(1, k * 1.25) * 1.5708));
      for (let q = -r; q <= r; q++) {
        const off = Math.abs(q) / Math.max(w, 0.5);
        if (off > 1.2) continue;
        const i = wrap(Math.round(x - d * q), n);
        const j = wrap(Math.round(y + c * q), n);
        const at = j * n + i;
        const z = lift - 0.12 * off * off;
        if (z <= h[at]!) continue;
        h[at] = z;
        t[at] = tone * (0.72 + 0.28 * k);
      }
    }
  }
  // Softened by a texel: a blade's edge is a fall of a few millimetres, not a cliff.
  const src = h.slice();
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let q = 0; q < 9; q++) s += src[wrap(j + ((q / 3) | 0) - 1, n) * n + wrap(i + (q % 3) - 1, n)]!;
      h[j * n + i] = s / 9;
    }
  }
}

/** Every layer's bytes, one after another (RGBA, rows south to north). About half a second of one core at 512. */
export function buildDetail(n: number = DETAIL_N): Uint8Array {
  const out = new Uint8Array(n * n * 4 * DETAIL_LAYERS);
  const h = new Float32Array(n * n);
  const t = new Float32Array(n * n);
  const o = { h: 0, t: 0 };
  for (const [name, d] of Object.entries(DETAIL) as [DetailLayer, (typeof DETAIL)[DetailLayer]][]) {
    if (name === 'turf') turfLayer(n, h, t);
    else {
      const rule = RULES[name];
      for (let k = 0; k < n * n; k++) {
        rule(((k % n) + 0.5) / n, (Math.floor(k / n) + 0.5) / n, o);
        h[k] = o.h;
        t[k] = o.t;
      }
    }
    packLayer(out, d.layer * n * n * 4, n, h, t, d.tile, d.rise);
  }
  return out;
}

/** The metres each made layer's tile covers, in the array's order. */
export const MADE_TILES: readonly number[] = Object.values(DETAIL).map((d) => d.tile);

/**
 * Hand the built layers to the shaders, with the metres each one's tile covers (the made ones' own, unless a photograph has a
 * layer's place). Until then the array is one level texel a layer, and the ground is today's.
 */
export function setDetail(bytes: Uint8Array, n: number = DETAIL_N, tiles: readonly number[] = MADE_TILES): void {
  const t = new THREE.DataArrayTexture(bytes, n, n, DETAIL_LAYERS);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  GROUND_UNIFORMS.uDetail.value.dispose();
  GROUND_UNIFORMS.uDetail.value = t;
  GROUND_UNIFORMS.uDetailTile.value.set(tiles);
}

const f = (x: number): string => x.toFixed(4);
const C2 = Math.cos(SECOND.turn);
const S2 = Math.sin(SECOND.turn);

/**
 * GLSL: `gDetail(name)` reads a layer at two scales. Its answer is the slope east and north (metres a metre) in xy, the height in z
 * and the tone about nought (−0.5 … 0.5) in w. The place's own derivatives are taken once by the caller, outside every
 * branch, since most of the ground is read inside one.
 */
export const DETAIL_GLSL = /* glsl */ `
uniform sampler2DArray uDetail;
uniform float uDetailTile[${DETAIL_LAYERS}];
uniform float uWet;
// The town's one wetness (../patina.ts: rain 1, the night's dew 0.6, a low lid 0.5) as the ground takes it: a dew is nothing in a street, then its
// hollows fill, and they are full before a roof streams.
#define gDrench smoothstep(0.15, 0.72, uWet)
vec4 gDetail(float layer, vec2 p, vec2 px, vec2 py) {
  const mat2 turn = mat2(${f(C2)}, ${f(S2)}, ${f(-S2)}, ${f(C2)});
  float k = 1.0 / uDetailTile[int(layer)];
  vec4 a = textureGrad(uDetail, vec3(p * k, layer), px * k, py * k);
  float k2 = k * ${f(1 / SECOND.scale)};
  vec4 b = textureGrad(uDetail, vec3(turn * p * k2 + 0.37, layer), turn * px * k2, turn * py * k2);
  vec2 sa = a.rg * 2.0 - ${f(256 / 255)};
  // The second reading's slope, turned back.
  vec2 sb = (b.rg * 2.0 - ${f(256 / 255)}) * turn;
  return vec4(${f(SLOPE_MOST)} * (sa + 0.45 * sb), 0.7 * a.b + 0.3 * b.b, 0.72 * (a.a - 0.5) + 0.42 * (b.a - 0.5));
}
// A slope of the ground (east and north, metres a metre) on a normal in the eye's frame.
vec3 gTilt(vec3 n, vec2 slope) {
  vec3 d = (viewMatrix * vec4(-slope.x, 0.0, slope.y, 0.0)).xyz;
  return normalize(n + d - n * dot(d, n));
}
`;
/** GLSL: the call for a layer by name, with the place and its derivatives as the shader has them. */
export const readDetail = (name: DetailLayer, p: string, px: string, py: string): string => `gDetail(${DETAIL[name].layer}.0, ${p}, ${px}, ${py})`;
/** GLSL: how much of the detail shows at a distance `d` (an expression, m). */
export const detailNear = (d: string): string => `(1.0 - smoothstep(${DETAIL_FROM.toFixed(1)}, ${DETAIL_TO.toFixed(1)}, ${d}))`;

/**
 * The dark by a wall (step 3): how much of the sky the ground sees at `d` metres from a wall's foot: a third at the foot,
 * all of it a few metres out. It takes the sky's light and the sky's mirror (`CONTACT_AO`), never the sun's or a lamp's, so
 * it is shade and not dirt, and is gone at night under a lamp.
 */
export const CONTACT = { most: 0.66, reach: 0.8 } as const;
export const skySeen = (d: number): number => 1 - CONTACT.most * Math.exp(-Math.abs(d) / CONTACT.reach);
export const CONTACT_GLSL = `float gSkySeen(float d) { return 1.0 - ${f(CONTACT.most)} * exp(-abs(d) * ${f(1 / CONTACT.reach)}); }\n`;
/**
 * GLSL: a height's change a pixel across and up the screen (its derivatives, metres) on a normal: for a pattern laid along a
 * street, whose own directions the shader does not hold. three.js's rule for a bump map, in true metres.
 */
export const TILT_BY_GLSL = /* glsl */ `
vec3 gTiltBy(vec3 n, vec2 dH) {
  vec3 sx = dFdx(-vViewPosition);
  vec3 sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, n);
  vec3 r2 = cross(n, sx);
  float det = dot(sx, r1);
  return normalize(abs(det) * n - sign(det) * (dH.x * r1 + dH.y * r2));
}
`;
/**
 * GLSL (a statement): after rain, what the standing water's edge follows below a metre, added to `dip`, how low the ground lies here
 * (0 … 1). Without it a puddle has the noise's own long straight sides. `noise` is the shader's noise of place.
 */
export const wetFringe = (dip: string, noise: string, p: string): string => `if (gDrench > 0.0) ${dip} += gDrench * (0.13 * (${noise}(${p} * 2.7 + 11.0) - 0.5) + 0.06 * (${noise}(${p} * 7.9 + 4.0) - 0.5));`;
/** GLSL: how low a place must lie to be dry of water: lower after rain. */
export const WET_BRIM = '(0.8 - 0.165 * gDrench)';
/** Gull Britannia: (groundwork) GLSL: the broad noise's share of `dip` under which nothing the smaller ones add (0.3, and `wetFringe`'s 0.095) can bring it to water or silt. */
export const DIP_LEAST = '(0.46 - 0.2 * gDrench)';
/** GLSL: a film of water levels the small of the pattern: without this a wet pavement glittered under a lamp. */
export const WET_LEVELS = '(1.0 - 0.5 * gDrench * gPaved)';
/** How a wet ground shines (step 2): a film's roughness in the hollows of its pattern and on its crowns, and standing water's. */
export const WET = { low: 0.3, lowDay: 0.42, high: 0.64, pool: 0.07 } as const;
/** GLSL, after the roughness is known: the film and the pools (finish.ts MATT then gives them the sky). */
export const WET_GROUND = /* glsl */ `if (gDrench > 0.0) {
          // (groundwork) Without the cascades the film's mirror is the whole sky and all its blue, by day: there it is a smoother film only as the lamps come up.
          float gFilm = ${f(WET.low)};
          #ifndef USE_CSM
          gFilm = mix(${f(WET.lowDay)}, gFilm, uLamp.z);
          #endif
          roughnessFactor = mix(roughnessFactor, mix(gFilm, ${f(WET.high)}, gHigh), gDrench * gPaved);
          roughnessFactor = mix(roughnessFactor, ${f(WET.pool)}, gPool);
        }`;
/**
 * Gull Britannia: (groundwork) what a street's lit windows and lamps send back on its paving from the walls and the haze: this share more of the
 * sky's light with the lamps up (`uLamp.z`, src/gull/view/lamplight.ts), so that the ground between two lamps is dark and not a void. Paving in
 * the towns alone; the sky, the walls and the guards' own dark (Mission6.darkness) are as they were.
 */
export const NIGHT_BOUNCE = 0.45;
export const CONTACT_AO = /* glsl */ `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= gContact * (1.0 + ${NIGHT_BOUNCE.toFixed(2)} * uLamp.z * gPaved);
reflectedLight.indirectSpecular *= gContact;
reflectedLight.directDiffuse *= 0.1 + 0.9 * gOpen;
reflectedLight.directSpecular *= gOpen;`;
