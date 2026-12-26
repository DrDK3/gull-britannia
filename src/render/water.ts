import * as THREE from 'three';
import { WATER_MASK_ORDER } from './squibModel';
import { TONE } from '../gull/view/finish'; // Gull Britannia: the display's curve (toDisplay, fromDisplay below)
import { AIR_DISPLAY, AIR_GLSL } from '../gull/view/air'; // Gull Britannia (agent cinema): the haze over the river

/**
 * The sea surface, driven by the modelled sea state (src/sim/env/seaState.ts): significant height, peak
 * wavelength, whitecap cover and steepness are sampled on a 32 × 32 field (50 m cells) round the camera and
 * read by the shaders, so the waves change from place to place - short, steep and breaking where the stream
 * runs against them (wind over tide), small in a lee. Eight Gerstner wave trains span 0.45 … 1.7 times the
 * reference wavelength; each place weights them by how near they are to its own peak wavelength (a
 * log-normal spectrum) and scales them to its own height, which shifts the energy to shorter waves without
 * the phase breaks a stretched wave would show. Normals are evaluated per pixel; foam forms where crests are
 * compressed, in proportion to the whitecap cover. Visual only: the physics reads the sea state itself.
 */
const N_COMP = 8;
const FIELD_N = 32;
const FIELD_CELL = 50;
/** How far onto the bank (m, beyond the tidal water outline) the water may be drawn: high water springs, E. */
export const MASK_MARGIN_M = 24;
const FACTORS = [0.45, 0.58, 0.72, 0.86, 1.0, 1.17, 1.38, 1.7];
/** Directions of the trains about the mean (rad): a wide spread keeps the crests short, as a wind sea's are. */
const SPREAD = [-0.85, 0.5, -0.3, 0.12, -0.06, 0.35, -0.6, 0.8];
const SPECTRUM_WIDTH = 0.32;
/** The bed texture's range (m ODN): deeper reads as deep, higher as dry land. */
const BED_MIN = -12;
const BED_MAX = 12;
/** Wind-ripple trains drawn per pixel: all of them with detailed water, the first few (coarser) with simple. */
const N_RIP = 13;
const G = 9.81;
// Gull Britannia: how many vessels' wakes and moored things' stream marks the shader draws (nearest the camera).
export const N_WAKE = 6;
export const N_TIDE = 16;
/** Gull Britannia (agent water2): rings spreading on the water (a gull landing, paddling, taking off, swimming). */
export const N_RING = 10;
/**
 * Gull Britannia (the lead, for the owner, 24 Dec 2026: "too shimmery and almost mirror like"): the wind's ruffle, the
 * slope of the water that is too fine to draw (the fragment shader says where it goes). `still` and `perMs`: its mean
 * square slope in no wind and for each metre a second of it, after Cox and Munk's measurements of the sun's glitter
 * (0.003 + 0.0051 U; the calm figure is smaller here, because a sheltered river in no wind is glass); `most`: its
 * limit, so a gale is not chalk. `rough`, `tilt`, `lift`: how much of it goes into the roughness, into the facets'
 * tilt towards the eye and into how high in the sky the reflected ray looks (at 0.25 and 0.2 the whole river took
 * the dark of its own depth). `mirror`: the most of the planar reflection the surface ever shows, and `gone`: the
 * ruffle at which none of it is left (a blurred remnant to there keeps the far water light). `patch`: how fast the
 * reflected sky becomes its own mean as the surface roughens. `shade`: how much the ripples' faces are lit by the
 * sun. `glint`: the sun's highlight (it was 1.8 on a surface a quarter as rough). `pace` and `slope`: the drawn
 * ripples' speed and steepness against their natural ones: the shortest of them beat at 3.6 Hz, which is the shimmer.
 * The figures, and the pictures before and after: docs/screenshots/water/README.md (`tools/water`).
 */
export const RUFFLE = { still: 0.0006, perMs: 0.0046, most: 0.22, rough: 0.6, tilt: 0.1, lift: 0.1, mirror: 0.75, gone: 0.24, shade: 1.6, glint: 1.4, pace: 0.65, slope: 0.7, patch: 3 } as const;

/** A number as GLSL writes a float (`3` is an int there, and `3 * x` does not compile). */
const glf = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/**
 * Gull Britannia (the lead, 24 Dec 2026): the surface's colours are chosen for the display, and it tones its sky and
 * its mirror itself before it mixes them in. Drawn straight to the screen that is right. Drawn into a picture that is
 * toned afterwards (Ultra's finishing pass, src/render/post.ts) the curve was laid over the water a second time and its
 * sky and its mirror went in as raw light: on Ultra alone the river was a bright, glossy blue, half as contrasty again
 * and twice as restless as on Balanced. So the curve (src/gull/view/finish.ts) is here as the water's own, and into
 * such a picture the colour is written through its inverse: the finishing pass then gives back the colour meant.
 * three.js's ACES matrices (tonemapping_pars_fragment), by columns as GLSL writes them.
 */
type M3 = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
const ACES_IN: M3 = [[0.59719, 0.076, 0.0284], [0.35458, 0.90834, 0.13383], [0.04823, 0.01566, 0.83777]];
const ACES_OUT: M3 = [[1.60475, -0.10208, -0.00327], [-0.53108, 1.10813, -0.07276], [-0.07367, -0.00605, 1.07602]];
/** The inverse of a 3 × 3 matrix (by columns in, by columns out: the transpose's inverse is the inverse's transpose). */
function inverse3(m: M3): M3 {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h;
  const B = f * g - d * i;
  const C = d * h - e * g;
  const k = 1 / (a * A + b * B + c * C);
  return [[A * k, (c * h - b * i) * k, (b * f - c * e) * k], [B * k, (a * i - c * g) * k, (c * d - a * f) * k], [C * k, (b * g - a * h) * k, (a * e - b * d) * k]];
}
const ACES_IN_INV = inverse3(ACES_IN);
const ACES_OUT_INV = inverse3(ACES_OUT);
/** The curve's top is TONE.A: nothing brighter than this much under it is asked back through the inverse. */
const TONE_TOP = TONE.A - 0.02;
const mul3 = (m: M3, v: readonly number[]): [number, number, number] => [0, 1, 2].map((r) => m[0][r]! * v[0]! + m[1][r]! * v[1]! + m[2][r]! * v[2]!) as [number, number, number];
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** Linear light to the display, as the renderer's curve does it (no grade). The shader's `toDisplay` is this. */
export function toDisplay(c: readonly number[], exposure: number): [number, number, number] {
  const v = mul3(ACES_IN, c.map((x) => (x * exposure) / 0.6)).map((x) => Math.max(x, 0));
  return mul3(ACES_OUT, v.map((x) => (x * (TONE.A * x + TONE.B)) / (x * (x + TONE.D) + TONE.E))).map(clamp01) as [number, number, number];
}

/** A display colour as the light that the renderer's curve turns into it. The shader's `fromDisplay` is this. */
export function fromDisplay(y: readonly number[], exposure: number): [number, number, number] {
  const u = mul3(ACES_OUT_INV, y.map(clamp01)).map((x) => Math.min(TONE_TOP, Math.max(0, x)));
  const v = u.map((x) => {
    const b = TONE.B - x * TONE.D;
    return (-b + Math.sqrt(b * b + 4 * (TONE.A - x) * x * TONE.E)) / (2 * (TONE.A - x));
  });
  return mul3(ACES_IN_INV, v).map((x) => (x * 0.6) / exposure) as [number, number, number];
}

const glm = (m: M3): string => `mat3(${m.map((c) => `vec3(${c.map((x) => x.toFixed(6)).join(', ')})`).join(', ')})`;
const TONE_GLSL = /* glsl */ `
vec3 toDisplay(vec3 c) {
  vec3 v = max(${glm(ACES_IN)} * (c * (uExposure / 0.6)), 0.0);
  v = v * (${glf(TONE.A)} * v + ${glf(TONE.B)}) / (v * (v + ${glf(TONE.D)}) + ${glf(TONE.E)});
  return clamp(${glm(ACES_OUT)} * v, 0.0, 1.0);
}
vec3 fromDisplay(vec3 y) {
  vec3 u = clamp(${glm(ACES_OUT_INV)} * clamp(y, 0.0, 1.0), 0.0, ${glf(TONE_TOP)});
  vec3 b = ${glf(TONE.B)} - u * ${glf(TONE.D)};
  vec3 v = (-b + sqrt(b * b + 4.0 * (${glf(TONE.A)} - u) * u * ${glf(TONE.E)})) / (2.0 * (${glf(TONE.A)} - u));
  return ${glm(ACES_IN_INV)} * v * (0.6 / uExposure);
}
`;

/** Gull Britannia: compass directions in the skyline the water reflects (setSkyline). */
export const SKYLINE_N = 64;
/** Gull Britannia: the skyline texture's scales: elevation as a tangent up to this, distance (m) as sqrt up to this. */
export const SKYLINE_TAN_MAX = 0.6;
export const SKYLINE_DIST_MAX = 3600;
/**
 * Gull Britannia (agent water2): the skyline's second row, the near shore (a basin's own quay, a wall beside a swimming
 * gull): its height above the water (m) up to this, its distance (m, as sqrt) up to this.
 */
export const SKYLINE_NEAR_H_MAX = 30;
export const SKYLINE_NEAR_DIST_MAX = 600;

/** The sea's wave trains and sea-state field (GLSL), shared with everything that lies on the surface (foam). */
export const SEA_COMMON = /* glsl */ `
uniform float uTime;
uniform vec4 uComp[${N_COMP}];   // (dirX, dirZ, wavelength, phase seed)
uniform vec2 uCurrent;           // stream (Three.js xz, m/s): advects the waves
uniform sampler2D uField;        // (Hs, peak wavelength, whitecaps, steepness)
uniform vec2 uFieldOrigin;       // xz of texel (0, 0)'s centre
uniform float uFieldCell;
const float FIELD_N = ${FIELD_N}.0;

vec4 seaField(vec2 xz) {
  vec2 uv = (xz - uFieldOrigin) / (uFieldCell * FIELD_N) + 0.5 / FIELD_N;
  return texture2D(uField, uv);
}

// Amplitude of each component here: log-normal weights about the local peak, scaled to the local Hs.
void amplitudes(vec4 f, out float amp[${N_COMP}]) {
  float lp = max(f.g, 0.3);
  float wsum = 0.0;
  float w[${N_COMP}];
  for (int i = 0; i < ${N_COMP}; i++) {
    float r = log(uComp[i].z / lp);
    w[i] = exp(-r * r / (2.0 * ${SPECTRUM_WIDTH} * ${SPECTRUM_WIDTH}));
    wsum += w[i];
  }
  // Hs = 4 sqrt(m0), m0 = sum a^2 / 2.
  for (int i = 0; i < ${N_COMP}; i++) amp[i] = f.r * 0.25 * sqrt(2.0 * w[i] / max(wsum, 1e-4));
}

float crestQ(vec4 f) { return mix(0.25, 0.9, smoothstep(0.02, 0.09, f.a)); }

float phaseOf(int i, vec2 xz) {
  vec2 d = uComp[i].xy;
  float k = 6.2831853 / uComp[i].z;
  float omega = sqrt(9.81 * k) + k * dot(d, uCurrent);
  return k * dot(d, xz) - omega * uTime + uComp[i].w;
}
`;
const common = SEA_COMMON;

/** The surface at a world point: the Gerstner displacement the sea's vertices get (needs SEA_COMMON). */
export const SEA_DISPLACE = /* glsl */ `
vec3 seaDisplace(vec3 world) {
  vec2 xz = world.xz;
  vec4 f = seaField(xz);
  float amp[${N_COMP}];
  amplitudes(f, amp);
  float q = crestQ(f);
  vec3 p = world;
  for (int i = 0; i < ${N_COMP}; i++) {
    float ph = phaseOf(i, xz);
    float k = 6.2831853 / uComp[i].z;
    float qi = min(q / (k * max(amp[i], 1e-4) * ${N_COMP}.0), 1.0);
    p.xz += qi * amp[i] * uComp[i].xy * cos(ph);
    p.y += amp[i] * sin(ph);
  }
  return p;
}
`;

const vertex = /* glsl */ `
${common}
${SEA_DISPLACE}
varying vec3 vWorld;
varying vec2 vPlanar;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  // The far plane (its corners 20 km out) stays flat: displaced only there, it would tilt and cut up through
  // the near sea's troughs, flattening them and hiding the wake that lies in them.
  vec3 p = dot(position.xz, position.xz) > 2.5e7 ? world.xyz : seaDisplace(world.xyz);
  vWorld = p;
  vPlanar = world.xz;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
${common}
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uShallowBank;
uniform vec3 uSky;
uniform vec3 uHorizon;
uniform vec3 uFogColor;
uniform float uFogDensity;
${AIR_GLSL}
uniform float uRipple;
uniform float uGlint;
uniform float uLight;
uniform float uCloud;
uniform vec2 uWindTo;        // unit xz direction the wind blows towards (the ripples run with it)
uniform vec4 uPuffs[16];     // (x, z, radius, strength) in world metres; strength 0 = unused
uniform sampler2D uMask;     // signed distance to tidal water (m) = (v·255 - 128) / 2, > 0 in the water
uniform vec4 uMaskBox;       // e0, n0, width, height (m); width 0 = no mask
uniform sampler2D uBed;      // bed and ground elevation, 8 m grid (0 … 1 over ±12 m ODN): LIDAR near the shore, provisional mid-channel
uniform vec4 uBedBox;        // e0, n0, width, height (m); width 0 = no bed
uniform float uWaterLevel;   // the tide (m ODN)
uniform vec3 uBedColour;
#ifdef SKY_ENV
uniform sampler2D envMap;    // the sky's light (PMREM of the sky without the sun's disc)
#include <cube_uv_reflection_fragment>
#endif
#ifdef PLANAR_REFLECT
uniform sampler2D uReflect;  // the scene mirrored in the water (reflection.ts), linear light
uniform mat4 uReflectMatrix; // world → its projective texture coordinates
uniform float uReflectOn;    // 0 … 1: how calm the wind leaves the water (setWind); 0 = not drawn this frame
#endif
// Gull Britannia: the river read from the air (agent water). The wind's speed, for its gust patches; how fast the
// large patterns drift (1, or less under reduced motion); the far shore's skyline as seen in the water from the
// camera's place (setSkyline: per compass direction, the skyline's elevation, how built up the shore is, its
// distance), the colours of wooded and built shore in this light, and how dark it is (the shore's lit windows).
uniform float uWindSpeed;
uniform float uDrift;
uniform sampler2D uSkyline;
uniform float uSkylineOn;
uniform vec3 uLandWood;
uniform vec3 uLandTown;
uniform float uNight;
uniform float uExposure;     // Gull Britannia: the renderer's exposure (setExposure), for toDisplay and fromDisplay
// Round 2: the moon's glitter path (File 6): its direction and strength (0 = none).
uniform vec3 uMoonDir;
uniform float uMoon;
// Wakes of moving vessels: (x, z, heading x, heading z), (speed m/s, length, beam, 0); count in uWakeCount.
uniform vec4 uWakeA[${N_WAKE}];
uniform vec4 uWakeB[${N_WAKE}];
uniform float uWakeCount;
// The stream's mark behind moored boats, buoys and piles: (x, z, size m, strength 0 … 1); count in uTideCount.
uniform vec4 uTide[${N_TIDE}];
uniform float uTideCount;
// Gull Britannia (agent water2): rings spreading where a gull lands, paddles, takes off or swims: (x, z, uTime at birth,
// strength 0 … 1; 0 = unused). The swimming gull's body in the water: (x, z, heading x, heading z) and (half length,
// half width, how afloat 0 … 1, 0), for the meniscus round it.
uniform vec4 uRing[${N_RING}];
uniform vec4 uRingBound;
uniform vec4 uBodyA;
uniform vec4 uBodyB;
varying vec3 vWorld;
varying vec2 vPlanar;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// How far one pixel reaches along a train's direction (m): a train aliases only when its crests pass faster than
// the pixels across them, so at a glancing view the trains running across the line of sight keep their detail
// while those running along it fade (anisotropic, as texture filtering is). dx, dy: the pixel's steps on the water.
float reach(vec2 dir, vec2 dx, vec2 dy) { return max(abs(dot(dir, dx)) + abs(dot(dir, dy)), 1e-4); }

// Wind ripples: short wave trains (0.12 … 3 m) spread about the wind, each with its slope; a train finer than
// the pixel can show fades out and its slope variance goes into the roughness instead (no shimmer, no tiling).
// Each train's constants come from the CPU (setRipples): (dirX, dirZ, wavelength, slope factor), (k, omega, phase).
const int NR = ${N_RIP};
uniform vec4 uRipA[${N_RIP}];
uniform vec4 uRipB[${N_RIP}];
uniform float uRipCount;
vec2 ripples(vec2 xz, vec2 dx, vec2 dy, float strength, float footK, out float lostVar) {
  vec2 g = vec2(0.0);
  lostVar = 0.0;
  // Gull Britannia: the trains' fronts bent by a slow warp (about 2 m over 30 m) and their strengths varied from place
  // to place, so the few plane waves never line up into the lattice that read as a repeating texture from the air.
  vec2 warp = vec2(noise(xz * 0.033), noise(xz * 0.029 + 17.3)) - 0.5;
  float mixA = noise(xz * 0.021 + 41.7);
  // Gull Britannia (agent water): a train fades earlier, and also as the pixel's whole footprint grows, not only along
  // the train: the trains running across the line of sight kept their crests to the horizon and drew straight rows
  // converging on it, like a tiled texture. What they lose goes into the roughness, so the far water still sparkles.
  // Gull Britannia (agent water2): close to a low eye (footK → 1) the footprint is the pixel's short side: at a swimming
  // gull's grazing view the long side runs metres out along the line of sight and faded every ripple within a few metres
  // of the bill, leaving a blurred grey smear. Far off and from the air (footK 0) nothing changes.
  float foot = 0.35 * mix(max(length(dx), length(dy)), min(length(dx), length(dy)), footK);
  for (int i = 0; i < NR; i++) {
    if (float(i) >= uRipCount) break;
    vec4 a = uRipA[i];
    float slope = strength * a.w;
    float vis = 1.0 - smoothstep(a.z * 0.12, a.z * 0.45, max(reach(a.xy, dx, dy), foot));
    lostVar += 0.5 * slope * slope * (1.0 - vis);
    // A train finer than the pixel costs nothing more.
    if (vis <= 0.0) continue;
    vec4 b = uRipB[i];
    float ph = b.x * dot(a.xy, xz + warp * (2.0 + 2.0 * fract(float(i) * 0.618))) - b.y * uTime + b.z;
    float vary = mix(0.45, 1.55, fract(float(i) * 0.618) < 0.5 ? mixA : 1.0 - mixA);
    g += a.xy * slope * vary * cos(ph) * vis;
  }
  return g;
}

${TONE_GLSL}
vec3 skyLight(vec3 r, float rough) {
  // A ray reflected downwards off a steep facet meets another wave and then the sky: fold it up.
  r.y = abs(r.y);
  // Gull Britannia (the lead, 24 Dec 2026): a rough surface gives back a patch of sky and not a point of it: the
  // rougher, the nearer the patch's mean. Without this each ripple's face flashed between the pale horizon and the blue.
  float skyT = mix(clamp(r.y * 2.0, 0.0, 1.0), 0.45, clamp(${glf(RUFFLE.patch)} * (rough - 0.035), 0.0, 0.7));
  vec3 grad = mix(uHorizon, uSky, skyT);
#ifdef SKY_ENV
  vec3 env = textureCubeUV(envMap, normalize(vec3(r.x, max(r.y, 0.015), r.z)), max(rough, 0.12)).rgb;
  #if defined(PERIOD_GRADE) && defined(TONE_MAPPING)
  env = ACESFilmicToneMapping(env); // Gull Britannia: the grade is applied once, at the end
  #elif defined(TONE_MAPPING)
  env = toneMapping(env);
  #else
  env = toDisplay(env); // Gull Britannia: into a picture toned afterwards (TONE_GLSL)
  #endif
  // The sky's own colours (golden at sunset, pale at the horizon) tempered by the water's usual sky tones, so
  // the ripples' tilt does not flash between white and blue; under cloud (drawn by its own dome, not in the
  // sky's map) the grey sky takes over.
  return mix(mix(grad, env, 0.65), grad, clamp(uCloud * 1.1, 0.0, 1.0));
#else
  return grad;
#endif
}

void main() {
  // Only tidal water and its banks: low ground inland (below the tide but not connected) stays dry.
  // Distance into the water from its edge (m); far out at sea, off the mask.
  float inWater = 60.0;
  if (uMaskBox.z > 0.0) {
    vec2 muv = (vec2(vWorld.x, -vWorld.z) - uMaskBox.xy) / uMaskBox.zw;
    if (muv.x > 0.0 && muv.y > 0.0 && muv.x < 1.0 && muv.y < 1.0) {
      inWater = (texture2D(uMask, muv).r * 255.0 - 128.0) * 0.5;
      if (inWater < -${MASK_MARGIN_M.toFixed(1)}) discard;
    }
  }
  // Depth here (m) from the bed grid and the tide; far out of the grid, deep.
  float depthHere = 1e4;
  bool onBed = false;
  if (uBedBox.z > 0.0) {
    vec2 buv = (vec2(vPlanar.x, -vPlanar.y) - uBedBox.xy) / uBedBox.zw;
    if (buv.x > 0.0 && buv.y > 0.0 && buv.x < 1.0 && buv.y < 1.0) {
      depthHere = uWaterLevel - (${BED_MIN.toFixed(1)} + texture2D(uBed, buv).r * ${(BED_MAX - BED_MIN).toFixed(1)});
      onBed = true;
    }
  }
  float dist = length(cameraPosition - vWorld);
  // The pixel's steps across the water (m): the finest detail it can show, in each direction.
  vec2 pdx = dFdx(vPlanar);
  vec2 pdy = dFdy(vPlanar);
  vec4 f = seaField(vPlanar);
  float amp[${N_COMP}];
  amplitudes(f, amp);
  float q = crestQ(f);
  // Gerstner normal and crest compression (Jacobian) at this pixel; a train finer than the pixel fades out and
  // adds to the roughness.
  vec3 n = vec3(0.0, 1.0, 0.0);
  float jac = 1.0;
  float h = 0.0;
  float lostVar = 0.0;
  // Gull Britannia (agent water): as the ripples (above), the chop's trains fade earlier and with the whole footprint.
  // Gull Britannia (agent water2): close to a low eye, the pixel's short side (see ripples()).
  float footK = (1.0 - smoothstep(4.0, 14.0, cameraPosition.y)) * (1.0 - smoothstep(8.0, 45.0, dist));
  float footG = 0.35 * mix(max(length(pdx), length(pdy)), min(length(pdx), length(pdy)), footK);
  // Gull Britannia (agent water): each train's slope waxes and wanes from place to place (tens of metres), so a strong
  // breeze's chop does not lie in long, even rows across the whole river. The displacement (and heightAt) is unchanged.
  float gmA = noise(vPlanar * 0.027 + 3.7);
  float gmB = noise(vPlanar * 0.019 + 21.1);
  for (int i = 0; i < ${N_COMP}; i++) {
    float lambda = uComp[i].z;
    float fade = 1.0 - smoothstep(lambda * 0.1, lambda * 0.4, max(reach(uComp[i].xy, pdx, pdy), footG));
    float ph = phaseOf(i, vPlanar);
    float k = 6.2831853 / lambda;
    float wa = k * amp[i];
    float qi = min(q / (k * max(amp[i], 1e-4) * ${N_COMP}.0), 1.0);
    float c = cos(ph);
    float s = sin(ph);
    float gm = i == 0 || i == 3 || i == 5 ? gmA : (i == 1 || i == 6 ? 1.0 - gmA : (i == 2 || i == 7 ? gmB : 1.0 - gmB));
    float gv = mix(0.35, 1.65, gm) * fade;
    n.x -= uComp[i].x * wa * c * gv;
    n.z -= uComp[i].y * wa * c * gv;
    n.y -= qi * wa * s * gv;
    jac -= qi * wa * s * ${N_COMP}.0 * 0.5 * fade;
    h += amp[i] * s;
    lostVar += 0.5 * wa * wa * (1.0 - fade);
  }
  n = normalize(n);
  // Puffs: darker, rougher water ("cat's paws"), as sailors read gusts on the surface.
  float puff = 0.0;
  for (int i = 0; i < 16; i++) {
    vec4 p = uPuffs[i];
    if (p.w <= 0.0) continue;
    vec2 d = vWorld.xz - p.xy;
    puff += p.w * exp(-dot(d, d) / (2.0 * p.z * p.z));
  }
  puff = clamp(puff * 2.5, 0.0, 1.0);
  float steep = smoothstep(0.02, 0.08, f.a);
  // Ripples grow with the wind (uRipple), in the puffs and on a steep sea; broad, slow patches of stronger and
  // weaker ripple (the wind's own streaks) keep the surface from looking uniform.
  // Gull Britannia (agent water): structure the eye can read from the air, at every distance. Gust patches, a
  // hundred metres and more across, drawn out along the wind and running down it at about half its speed: rougher and
  // darker. Slicks: long, meandering lanes drawn out along the stream (the tide lines, where the surface film
  // gathers) and drifting with it: smooth, so they mirror the sky and read bright; fewer as the wind gets up. Both are
  // the contour and the hollows of slow noise, so nothing repeats.
  vec2 wperp = vec2(-uWindTo.y, uWindTo.x);
  vec2 gq = vPlanar - uWindTo * uTime * (0.4 + 0.45 * uWindSpeed) * uDrift;
  gq = vec2(dot(gq, uWindTo) * 0.55, dot(gq, wperp));
  float gust = smoothstep(0.3, 0.8, noise(gq * 0.0072) * 0.65 + noise(gq * 0.019 + 7.1) * 0.35);
  float streamSp = length(uCurrent);
  vec2 sdir = streamSp > 0.08 ? uCurrent / streamSp : uWindTo;
  vec2 sq = vPlanar - uCurrent * uTime * uDrift;
  // Gull Britannia (agent water, round 2): a tide line wanders, widens, breaks and rejoins. The across-stream
  // coordinate is bent by slow noise of the along-stream one (about 60 m over 400 m, and 15 m over 120 m) and by the
  // place itself; each lane's width and strength vary along it, so none reads as a ruled line.
  float sa = dot(sq, vec2(-sdir.y, sdir.x));
  float sb = dot(sq, sdir);
  sa += 70.0 * (noise(vec2(sb * 0.0025, 1.7)) - 0.5) + 22.0 * (noise(vec2(sb * 0.0085, 4.2)) - 0.5) + 12.0 * (noise(sq * 0.011 + 8.8) - 0.5);
  float lane = noise(vec2(sa * 0.005, sb * 0.0019));
  float laneW = mix(0.05, 0.13, noise(vec2(sb * 0.006, sa * 0.003) + 2.2)) + fwidth(lane);
  float laneOn = smoothstep(0.3, 0.62, noise(vec2(sb * 0.0055, sa * 0.004) + 9.4));
  float slick = (1.0 - smoothstep(0.0, laneW, abs(lane - 0.5))) * (0.07 / laneW) * laneOn;
#ifdef WATER_HIGH
  float lane2 = noise(vec2(sa * 0.013 + 3.3, sb * 0.004));
  float lane2W = mix(0.04, 0.1, noise(vec2(sb * 0.011, 5.5))) + fwidth(lane2);
  float lane2On = smoothstep(0.35, 0.65, noise(vec2(sb * 0.009, sa * 0.006) + 13.1));
  slick = max(slick, 0.6 * (1.0 - smoothstep(0.0, lane2W, abs(lane2 - 0.55))) * (0.05 / lane2W) * lane2On);
#endif
  slick = min(slick, 1.0);
  float windK = clamp(uWindSpeed / 9.0, 0.0, 1.0);
  slick *= (1.0 - 0.7 * gust) * (1.0 - 0.5 * windK * windK) * smoothstep(4.0, 25.0, inWater);
  float strength = uRipple * mix(0.5, 1.5, gust) * (1.0 + 0.9 * puff + 0.6 * steep) * (1.0 - 0.85 * slick);
  // Gull Britannia: calmer close in under the quays and banks (their lee, and the chop's fetch cut short there).
  strength *= mix(0.4, 1.0, smoothstep(2.0, 30.0, inWater));
#ifdef WATER_HIGH
  // Gull Britannia (agent water): and calmer for a long way downwind of the shore (the lee of the bank, the town and
  // the hills): the mask read 50 and 160 m upwind.
  if (uMaskBox.z > 0.0) {
    vec2 up1 = (vec2(vPlanar.x, -vPlanar.y) - vec2(uWindTo.x, -uWindTo.y) * 50.0 - uMaskBox.xy) / uMaskBox.zw;
    vec2 up2 = (vec2(vPlanar.x, -vPlanar.y) - vec2(uWindTo.x, -uWindTo.y) * 160.0 - uMaskBox.xy) / uMaskBox.zw;
    float w1 = texture2D(uMask, clamp(up1, 0.0, 1.0)).r * 255.0 - 128.0;
    float w2 = texture2D(uMask, clamp(up2, 0.0, 1.0)).r * 255.0 - 128.0;
    strength *= 1.0 - 0.45 * (1.0 - smoothstep(-8.0, 8.0, w1)) - 0.25 * (1.0 - smoothstep(-8.0, 8.0, w2));
  }
#endif
  // Gull Britannia (agent water): wakes. Behind a vessel under way, the churned wash astern (white close to her, then a
  // long smooth lane, as wakes read from the air), the two arms of the Kelvin wedge at 19.5° either side, and the
  // bow wave round her hull; they fade over a distance that grows with her speed. Cheap: a few lines per vessel, for
  // the few nearest the camera (setWakes).
  float wakeFoam = 0.0;
  float wakeCalm = 0.0;
  for (int i = 0; i < ${N_WAKE}; i++) {
    if (float(i) >= uWakeCount) break;
    vec4 wa = uWakeA[i];
    vec4 wb = uWakeB[i];
    vec2 d = vPlanar - wa.xy;
    float fore = dot(d, wa.zw);
    float astern = -fore - wb.y * 0.5;
    // The old wake meanders a little (the stream and the wind work on it), so it is not a ruled line.
    float across = abs(dot(d, vec2(-wa.w, wa.z)) + ((noise(vec2(astern * 0.02, float(i) * 3.1)) - 0.5) * 0.16 + (noise(vec2(astern * 0.07, float(i) * 5.3)) - 0.5) * 0.05) * max(astern, 0.0));
    float wakeL = min(50.0 + wb.x * 30.0, 160.0);
    if (astern > wakeL || fore > wb.y * 0.5 + 6.0 || across > 0.36 * max(astern, 0.0) + wb.z + 6.0) continue;
    float spd = clamp(wb.x / 3.5, 0.0, 1.0);
    float behind = step(0.0, astern);
    float age = clamp(astern / wakeL, 0.0, 1.0);
    float armW = 0.5 + 0.12 * wb.z + 0.035 * max(astern, 0.0);
    float arm = exp(-pow((across - 0.354 * max(astern, 0.0) - 0.5 * wb.z) / armW, 2.0)) * smoothstep(-wb.y * 0.6, 0.0, astern + wb.y * 0.4);
    // Gull Britannia (lead, review S-9): the wash is narrower than she is and torn into lines along her track. As a
    // smooth fan widening to 30 m behind the Higher Ferry it read as a beam of light on the water.
    float washW = 0.38 * wb.z + 0.07 * max(astern, 0.0);
    // The streaks' own grid is bent by a slow swirl and broken by a finer mottle, so no patch has a straight side
    // (stretched eight to one along the wake, the noise's cells showed as pale oblongs on a dark river).
    vec2 swirl = 0.9 * vec2(noise(vPlanar * 0.31 + 4.0), noise(vPlanar * 0.31 + 15.0));
    // The mottle is two turns of the noise at a metre or two, one grid turned against the other: finer than that, its
    // grid points showed through as rows of pale dots on a dark river.
    float mottle = 0.55 * noise(vec2(0.8 * vPlanar.x - 0.6 * vPlanar.y, 0.6 * vPlanar.x + 0.8 * vPlanar.y) * 0.47 + float(i) * 3.0) + 0.45 * noise(vPlanar.yx * 0.83 + 7.0);
    float washLines = smoothstep(0.3, 0.75, noise(vec2(across * 0.9 + float(i) * 7.3, astern * 0.3) + swirl) * 0.55 + mottle * 0.45);
    float wash = exp(-pow(across / washW, 2.0)) * behind * (0.2 + 0.8 * washLines);
    // Round the hull: an ellipse a little larger than her, white at the bow and along her sides.
    float hullR = length(vec2((fore + 0.15 * wb.y) / (0.5 * wb.y + 1.2), across / (0.5 * wb.z + 0.9)));
    float hull = smoothstep(0.75, 1.0, hullR) * (1.0 - smoothstep(1.0, 1.45, hullR)) * smoothstep(-0.6 * wb.y, 0.3 * wb.y, fore);
    wakeFoam += spd * (wash * (1.0 - smoothstep(0.0, 0.28, age)) * 0.9 + arm * 0.4 * (1.0 - smoothstep(0.0, 0.5, age)) + hull * 0.7);
    // Round 2: the calm lane lasts about 90 m at most, so it never reads as a ruled line down the river.
    wakeCalm += spd * (1.0 - smoothstep(0.0, min(wakeL, 60.0), astern)) * (wash * 0.85 + arm * 0.35) * smoothstep(0.3, 0.75, noise(vec2(astern * 0.09, float(i) + across * 0.08)));
  }
  // The stream's mark: a little V of broken water trailing downstream from each moored boat, buoy and pile, longer and
  // whiter as the stream runs harder (at mid-tide), none at slack water.
  float tideMark = 0.0;
  vec2 sperp = vec2(-sdir.y, sdir.x);
  for (int i = 0; i < ${N_TIDE}; i++) {
    if (float(i) >= uTideCount) break;
    vec4 tm = uTide[i];
    vec2 d = vPlanar - tm.xy;
    float al = dot(d, sdir);
    float ac = abs(dot(d, sperp));
    // Gull Britannia (the lead, review 5's V-14): the mark is under a boat's length (it was up to eight times its
    // size, 25 m behind a 9 m yacht at mid-tide), because from the air a long white V astern of every boat on the trots
    // read as a fleet making way. A boat lying to her buoy leaves a patch of broken water under her stern, no more.
    float tl = tm.z * (1.0 + 1.5 * tm.w);
    if (al < -tm.z || al > tl || ac > tm.z + 0.3 * max(al, 0.0)) continue;
    float v = exp(-pow((ac - 0.2 * max(al, 0.0) - 0.3 * tm.z) / (0.2 * tm.z + 0.05 * max(al, 0.0)), 2.0));
    float c = exp(-pow(ac / (0.35 * tm.z + 0.06 * max(al, 0.0)), 2.0)) * smoothstep(-0.6 * tm.z, 0.0, al);
    tideMark += tm.w * (1.0 - smoothstep(0.0, tl, al)) * (0.7 * v + 0.6 * c);
  }
  tideMark = min(tideMark, 1.0);
  strength *= (1.0 - 0.35 * min(wakeCalm, 1.0)) * (1.0 + 0.6 * tideMark);
  float rippleLost;
  // Gull Britannia: the ripples, the foam's break-up and the white horses' cells are laid out on the undisplaced
  // surface (vPlanar): on the displaced one each triangle of the polar mesh warped them its own way, and they lined
  // up into streaks radiating from the camera.
  vec2 g = ripples(vPlanar, pdx, pdy, strength, footK, rippleLost);
  // Gull Britannia (agent water2): rings spreading from a gull's landing, paddling, take-off and swimming: a short train
  // of capillary ripples (0.2 m, longer as it ages) running out at about half a metre a second, weakening as it spreads;
  // still, or at 0.3 of the pace, under reduced motion (uDrift). Where a ring is finer than the pixel it fades.
  float ringPx = 0.35 * mix(max(length(pdx), length(pdy)), min(length(pdx), length(pdy)), footK);
  float ringFoam = 0.0;
  if (ringPx < 0.12 && distance(vPlanar, uRingBound.xy) < uRingBound.z) {
    for (int i = 0; i < ${N_RING}; i++) {
      vec4 rg = uRing[i];
      if (rg.w <= 0.0) continue;
      float age = max(uTime - rg.z, 0.0) * uDrift;
      vec2 rd = vPlanar - rg.xy;
      float rl = length(rd);
      float x = rl - (0.1 + 0.5 * age);
      float w = 0.06 + 0.06 * age;
      if (age > 5.0 || x > 2.5 * w || x < -6.0 * w) continue;
      // The front leads; a few weaker crests trail inside it.
      float env = exp(-x * x / (w * w)) + 0.55 * exp(-pow((x + 2.5 * w) / (2.0 * w), 2.0));
      float lam = 0.16 + 0.07 * age;
      float a = rg.w * env * exp(-0.75 * age) / sqrt(1.0 + 2.0 * rl);
      g += rd / max(rl, 1e-3) * (0.32 * a * cos(6.2831853 * x / lam));
      ringFoam += rg.w * exp(-x * x / (0.25 * w * w)) * exp(-2.5 * age);
    }
  }
  // The swimming gull's own contact: the water heaped a little round her body (a meniscus: a thin bright line where the
  // surface bends up to the feathers, a darker ring just outside it) and a small standing ripple from her paddling.
  float bodyLine = 0.0;
  float bodyDark = 0.0;
  if (uBodyB.z > 0.0) {
    vec2 bd = vPlanar - uBodyA.xy;
    vec2 bl = vec2(dot(bd, uBodyA.zw), dot(bd, vec2(-uBodyA.w, uBodyA.z))) / uBodyB.xy;
    float br = length(bl);
    // Distance outside the body's outline (m), roughly.
    float bx = (br - 1.0) * mix(uBodyB.y, uBodyB.x, abs(bl.x) / max(br, 1e-3));
    if (bx < 1.5 && bx > -0.3) {
      float bk = uBodyB.z * (1.0 - smoothstep(0.0, 0.03, ringPx));
      bodyLine = bk * exp(-bx * bx / 0.0009);
      bodyDark = bk * exp(-max(bx, 0.0) / 0.12) * smoothstep(-0.02, 0.03, bx);
      vec2 bdir = bd / max(length(bd), 1e-3);
      g += bdir * (0.12 * bk * exp(-max(bx, 0.0) / 0.35) * sin(40.0 * bx - uTime * 7.0 * uDrift)) * smoothstep(0.0, 0.05, bx);
    }
  }
  n = normalize(n + vec3(-g.x, 0.0, -g.y));
  lostVar += rippleLost;
  // Roughness (GGX alpha) from the slopes the pixel cannot show.
  float roughSmooth = clamp(0.035 + 1.4 * sqrt(lostVar), 0.035, 0.45);
  // Gull Britannia (the lead, for the owner, 24 Dec 2026: "too shimmery and almost mirror like"): the wind's ruffle.
  // The trains drawn above carry a twentieth of the slope a breeze puts on real water (Cox and Munk: the mean square
  // slope grows by about 0.005 for each metre a second of wind), so the river was a sheet of polished glass with a
  // few moving dents in it, and every dent flashed the whole sky. The rest of that slope is far too fine to draw and
  // is taken here as roughness: it blurs what the surface mirrors, keeps a glancing view from being a mirror at all
  // (below) and spreads the sun's glint into a sheen. In light airs only the cat's-paws are ruffled and the water
  // between them stays glass; a slick is smooth in any wind; under a bank the fetch is short.
  float ruffled = mix(smoothstep(0.25, 0.7, gust), 1.0, smoothstep(1.5, 5.0, uWindSpeed));
  float micro = min(sqrt(${glf(RUFFLE.still)} + ${glf(RUFFLE.perMs)} * uWindSpeed), ${glf(RUFFLE.most)}) * ruffled * (1.0 - 0.75 * slick) * mix(0.85, 1.2, gust) * mix(0.5, 1.0, smoothstep(2.0, 30.0, inWater));
  float rough = clamp(roughSmooth + ${glf(RUFFLE.rough)} * micro, 0.035, 0.45);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float facing = max(dot(n, viewDir), 0.0);
  // Slopes too fine for the pixel to show still tilt the facets towards the eye: far out, a rough sea is no mirror
  // at a glancing view. It reflects less of the sky, and a higher, bluer part of it, and shows more of the water's
  // own colour; without this the open sea (seen much further than the river) fades into a milky band of reflected
  // horizon (owner, 17 Nov 2026: "ensure the graphic quality for the sea matches the quality of the river").
  // The amounts are for the eye (E).
  float lostSlope = sqrt(lostVar);
  // Gull Britannia: on a small sea (the river's chop) the tilt counts for less, so the far river still mirrors the
  // pale sky at a glancing view, with a proper Fresnel rise towards the horizon; Start Bay's sea keeps its own.
  // Gull Britannia (the lead, 24 Dec 2026): and the ruffle's facets, which no pixel shows, tilt towards the eye too: at
  // a glancing view ruffled water gives back about a third of the sky, not all of it.
  float facingEff = clamp(facing + mix(0.3, 0.9, smoothstep(0.25, 0.8, f.r)) * lostSlope + ${glf(RUFFLE.tilt)} * micro, 0.0, 1.0);
  float fres = 0.02 + 0.98 * pow(1.0 - facingEff, 5.0);
  vec3 rdir = reflect(-viewDir, n);
  // Gull Britannia (agent water): the far shore in the water. The ray reflected off the ripples (before the tilt
  // above, which is for the sky) is compared with the skyline seen from the camera's place at the water: below it,
  // the water mirrors the hills, the woods and the town, softened by the roughness and wavering with the ripples,
  // hazed with their distance. At dusk and night the built shore's lit windows draw long, wavering streaks.
  vec3 rr = normalize(rdir);
  rdir.y += 1.1 * lostSlope + ${glf(RUFFLE.lift)} * micro;
  vec3 skyCol = skyLight(normalize(rdir), rough);
  vec3 shoreLights = vec3(0.0);
  if (uSkylineOn > 0.0) {
    float az = atan(rr.x, -rr.z) * 0.15915494;
    vec4 sk = texture2D(uSkyline, vec2(az + ${(0.5 / SKYLINE_N).toFixed(6)}, 0.25)); // Gull Britannia (agent water2): row 0 of two
    float tanEl = rr.y / max(length(rr.xz), 1e-3);
    float skyTan = sk.r * ${SKYLINE_TAN_MAX.toFixed(2)};
    // Ripples spread a reflection up and down: from the air the dark of a wooded bank reaches far out over the water
    // below it (slope spreads for the eye, E).
    float soft = 0.006 + 0.1 * rough;
    // (the lead, 24 Dec 2026) By the smooth water's roughness, not the ruffle's: the ruffle spread the hills' dark image
    // over the whole river at a low eye.
    float spreadUp = 0.012 + 0.7 * roughSmooth + 1.1 * lostSlope;
    // Gull Britannia (lead, review S-9): in a breeze the hill's image has no edge. It thins out towards the eye over
    // about as much again as its own height, so no line is drawn across the river where the image ends (from 20 m
    // up it read as a curved dark wall off Kingswear). In light airs the mirror keeps its crisper edge.
    spreadUp += smoothstep(1.5, 7.0, uWindSpeed) * (0.05 + 0.9 * skyTan);
    float land = (1.0 - smoothstep(skyTan - soft, skyTan + spreadUp, tanEl)) * smoothstep(0.004, 0.02, sk.r);
    float shoreD = sk.b * sk.b * ${SKYLINE_DIST_MAX.toFixed(1)};
    vec3 lc = mix(uLandWood, uLandTown, sk.g);
    // A hill is darker at its foot (the trees' shade, the wet foreshore) than at its crest against the sky.
    lc *= mix(0.7, 1.1, smoothstep(0.0, max(skyTan, 0.01), tanEl));
    lc = mix(lc, uFogColor, 1.0 - exp(-pow(uFogDensity * shoreD, 2.0) - uAirSun.z * shoreD)); // Gull Britannia (agent cinema): and the air's haze
    skyCol = mix(skyCol, lc, land);
    // Gull Britannia (agent water2): the near shore (row 1): a basin's own quay, the wall beside a swimming gull. Water
    // nearer than it mirrors it: the reflected ray, seen from the camera mirrored below the water, meets it below its top
    // when tanEl < (height + camera's height) / distance. A wet, dark foot at the waterline, the face above it lighter.
    // Gull Britannia (lead, review S-9): read as the two directions either side, each with its own distance and height,
    // and their two images cross-faded; never one image at a distance blended between them. Where one direction met a
    // wharf at 90 m and the next the far bank at 300 m, the blended distance swept a hard curved edge across the open
    // river, and the image began at a ruled line by compass ("a curved dark wall", from 20 m up off Kingswear). An
    // image also thins out for a shore over 60 m off (gone by 160 m: the far shore's row does that work), and where
    // it ends in open water it ends softly; at the wall itself it holds right up to the stone, since the distance is
    // read a step or so long and stored coarsely, and a fade short of it left the wall's foot mirroring the pale sky.
    float dp = length(vPlanar - cameraPosition.xz);
    float camHn = max(cameraPosition.y, 0.05);
    float xk = az * ${SKYLINE_N.toFixed(1)};
    float k0 = floor(xk);
    float fk = xk - k0;
    float openW = smoothstep(3.0, 15.0, inWater);
    float spreadN = 0.01 + 0.25 * rough + 0.9 * lostSlope;
    vec3 accC = vec3(0.0);
    float accW = 0.0;
    for (int q = 0; q < 2; q++) {
      vec4 sn = texture2D(uSkyline, vec2((k0 + float(q) + 0.5) * ${(1 / SKYLINE_N).toFixed(6)}, 0.75));
      if (sn.a > 0.5) {
        float nearD = max(sn.b * sn.b * ${SKYLINE_NEAR_DIST_MAX.toFixed(1)}, 1.0);
        float wq = (q == 0 ? 1.0 - fk : fk) * (1.0 - smoothstep(60.0, 160.0, nearD));
        float within = 1.0 - smoothstep(nearD - mix(-0.3, 0.15 * nearD, openW), nearD + 1.5, dp);
        float footTan = camHn / nearD;
        float topTan = (sn.r * ${SKYLINE_NEAR_H_MAX.toFixed(1)} + camHn) / nearD;
        float landN = (1.0 - smoothstep(topTan - soft, topTan + spreadN, tanEl)) * within * wq;
        vec3 ln = mix(uLandWood * 1.3, uLandTown * 1.35, sn.g);
        // A wet, dark foot at the waterline, the face above it lighter.
        ln *= mix(0.4, 1.0, smoothstep(footTan, footTan + 0.3 * (topTan - footTan) + 0.01, tanEl));
        accC += ln * landN;
        accW += landN;
      }
    }
    skyCol = mix(skyCol, accC / max(accW, 1e-4), min(accW, 1.0));
    if (uNight > 0.01 && sk.g > 0.05) {
      // The waterfront's windows and lamps, from the water's edge to about 14 m up, seen from the mirrored camera.
      float camH = max(cameraPosition.y, 0.5);
      float c0 = camH / shoreD;
      float c1 = (camH + 14.0) / shoreD;
      // One light in every few metres along the shore, some lit; each a streak drawn out towards the eye by the waves.
      // Each streak wavers sideways with the ripples and breaks into glints along its length.
      float wob = noise(vPlanar * vec2(0.35, 0.35) + vec2(uTime * 0.3, -uTime * 0.2) * uDrift) - 0.5;
      float colU = az * 6.2831853 * shoreD / 5.0 + wob * 0.9;
      float cid = floor(colU);
      float on = step(0.5, hash(vec2(cid, 3.7))) * (0.4 + 0.6 * hash(vec2(cid, 9.1)));
      float colShape = 1.0 - smoothstep(0.04, 0.16, abs(fract(colU) - 0.5));
      float spread = min(0.004 + 0.8 * roughSmooth + 1.0 * lostSlope, 0.08);
      float band = smoothstep(c0 - 0.002, c0 + 0.002, tanEl) * exp(-max(tanEl - c1, 0.0) / spread) * (1.0 - smoothstep(c1 + 2.0 * spread, c1 + 4.0 * spread, tanEl));
      float glints = smoothstep(0.3, 0.75, noise(vec2(cid * 7.3, length(vPlanar - cameraPosition.xz) * 0.9 - uTime * 0.8 * uDrift)));
      // Too fine for the pixel (far off): an even glow of the same light.
      float fine = clamp(fwidth(colU) * 0.8, 0.0, 1.0);
      // Gull Britannia: that glow is the streaks' own mean and shimmers (it was three times it and dead flat: a brown
      // slab on the water under a far quay, with a ruled edge where the near shore's streaks began).
      float glow = 0.045 * (0.55 + 0.9 * noise(vPlanar * 0.12 + vec2(uTime * 0.25, -uTime * 0.17) * uDrift));
      float streak = mix(on * colShape * (0.35 + 0.65 * glints), glow, fine);
      shoreLights = vec3(1.0, 0.7, 0.36) * (1.6 * uNight * sk.g * band * streak);
    }
  }
#ifdef PLANAR_REFLECT
  // Calm water mirrors the shore, the boats and the sky; the waves' slope shifts the picture (more for nearer
  // water) so it wobbles and breaks up, and wind ripples, a puff, a swell or roughness the pixel cannot resolve
  // fade it into the sky's light (the amounts are chosen for the eye, E).
  if (uReflectOn > 0.0) {
    vec4 rp = uReflectMatrix * vec4(vPlanar.x, 0.0, vPlanar.y, 1.0);
    vec2 ruv = rp.xy / rp.w + n.xz * (0.9 / (1.0 + dist * 0.04));
    // Gull Britannia (agent water): the mirror is blurred by the roughness (its mipmaps) instead of fading out, so a
    // breeze softens the reflection of the hills, the town and the boats as it does on a real river rather than
    // removing it; at dusk and night the blur is drawn out up and down the picture, so lights become long streaks.
    float lod = clamp(log2(1.0 + 60.0 * rough + 40.0 * lostSlope), 0.0, 5.0);
    vec2 ruvC = clamp(ruv, vec2(0.001), vec2(0.999));
    vec3 mirror = textureLod(uReflect, ruvC, lod).rgb;
    if (uNight > 0.05) {
      float sv = 0.004 + 0.12 * rough + 0.08 * lostSlope;
      mirror = mirror * 0.4 + 0.2 * (textureLod(uReflect, clamp(ruv + vec2(0.0, sv), 0.001, 0.999), lod).rgb + textureLod(uReflect, clamp(ruv - vec2(0.0, sv), 0.001, 0.999), lod).rgb + textureLod(uReflect, clamp(ruv + vec2(0.0, 2.2 * sv), 0.001, 0.999), lod).rgb);
    } else {
      // Gull Britannia (the lead, 24 Dec 2026): by day too a picture in the water is drawn out up and down it (two more readings).
      float sd = 0.003 + 0.09 * rough;
      mirror = 0.5 * mirror + 0.25 * (textureLod(uReflect, clamp(ruv + vec2(0.0, sd), 0.001, 0.999), lod).rgb + textureLod(uReflect, clamp(ruv - vec2(0.0, sd), 0.001, 0.999), lod).rgb);
    }
    #if defined(PERIOD_GRADE) && defined(TONE_MAPPING)
    mirror = ACESFilmicToneMapping(mirror);
    #elif defined(TONE_MAPPING)
    mirror = toneMapping(mirror);
    #else
    mirror = toDisplay(mirror); // Gull Britannia: into a picture toned afterwards (TONE_GLSL)
    #endif
    // Gull Britannia (the lead, 24 Dec 2026): the picture is never the whole of what the surface shows: ruffled water
    // gives the sky's light back instead, so the mirror lives in the slicks and between the cat's-paws.
    float calm = uReflectOn * (1.0 - smoothstep(0.12, 0.5, f.r)) * mix(1.0, 0.7, smoothstep(0.25, 0.6, strength));
    calm *= ${glf(RUFFLE.mirror)} * (1.0 - smoothstep(0.04, ${glf(RUFFLE.gone)}, micro));
    // Off the picture's edge (looking down past its bottom) there is nothing to show.
    calm *= smoothstep(0.0, 0.04, ruv.y) * smoothstep(1.0, 0.96, ruv.y);
    skyCol = mix(skyCol, mirror, calm);
  }
#endif
  skyCol = skyCol * (1.0 - 0.3 * uNight) + shoreLights;
  vec3 body = mix(uDeep, uShallow, pow(1.0 - facing, 2.0) * 0.5) * uLight;
  // Shallows along the banks: lighter and greener over the bed (as the photographs from above show), fading
  // out over the first 40 m (E). Where the bed is known, through the water's depth instead: the bed shows less
  // the longer the light's path through the Dart's green water (about 1.5 m hides it, E), and so less at a
  // glancing view; the shallows' greener water over it.
  if (onBed) {
    float path = max(depthHere, 0.0) * (1.0 + 2.0 * (1.0 - facing));
    // Gull Britannia (lead, review S-9): at a glancing view the surface hides the bed however shallow the water: a
    // gull swimming by a quay wall saw the bed under the wall's foot as a glowing pale band. From the air it shows
    // as before.
    float seeDown = smoothstep(0.1, 0.5, facing);
    float seeBed = exp(-path / 2.0) * seeDown;
    // Round 2: olive to khaki over the bed in the first few metres of depth and along the shore, clearing to the
    // river's own dark green further out (it was a bright turquoise there on Balanced).
    float shallowK = max(1.0 - smoothstep(0.5, 4.0, depthHere), 0.7 * (1.0 - smoothstep(3.0, 30.0, inWater)));
    body = mix(body, uShallowBank * uLight, shallowK * 0.65 * (0.35 + 0.65 * seeDown));
    // Gull Britannia (agent water): the bed is not one colour: grey-brown mud, paler sand and shell in patches and
    // bars, dark weed in the shallows (sizes and colours for the eye).
    float bn = noise(vPlanar * 0.07) * 0.6 + noise(vPlanar * 0.29 + 5.3) * 0.4;
    vec3 bedC = mix(uBedColour * vec3(0.72, 0.7, 0.66), uBedColour * vec3(1.2, 1.15, 1.02), smoothstep(0.42, 0.72, bn));
    bedC = mix(bedC, vec3(0.05, 0.075, 0.03), 0.8 * smoothstep(0.58, 0.78, noise(vPlanar * 0.045 + 11.0)) * smoothstep(0.3, 1.2, depthHere));
    body = mix(body, bedC * uLight, seeBed * 0.7);
  } else {
    body = mix(body, uShallowBank * uLight, (1.0 - smoothstep(4.0, 40.0, inWater)) * 0.55);
  }
  // Gull Britannia (agent water): the light inside the water comes from the sun and the sky above it: duller under
  // cloud, at dusk and at night than by day (it glowed teal at dusk and night).
  body *= (0.6 + 0.4 * smoothstep(0.05, 0.6, uGlint)) * (1.0 - 0.45 * uNight);
  // Gull Britannia (the lead, 24 Dec 2026): with less of the sky on it the surface is drawn by its own light as well:
  // the face of a ripple turned to the sun a little lighter, its back a little darker. Matt, and it does not flash.
  vec3 sunTo = normalize(uSunDir);
  body *= clamp(1.0 + ${glf(RUFFLE.shade)} * (dot(n, sunTo) - sunTo.y) * uGlint, 0.8, 1.25);
  // Light through the thin crest of a steep wave, most when looking towards the sun through it.
  float crestLift = smoothstep(0.2, 0.9, h / max(f.r * 0.5, 0.02)) * steep;
  float towardSun = pow(max(dot(-viewDir, normalize(uSunDir)), 0.0), 3.0);
  // Gull Britannia (agent water): weaker, and towards the sun only while it shines (it lit the dusk and night river teal).
  body += uShallow * uLight * (0.25 + 0.6 * towardSun * uGlint) * crestLift * 0.6 * (onBed ? smoothstep(1.0, 5.0, depthHere) : 1.0);
  // In a puff the surface is rougher, so it reflects less sky and reads darker; the edge of a puff is darker
  // still, as sailors see a gust line coming (strengths chosen for the eye, E).
  float edge = smoothstep(0.15, 0.45, puff) * (1.0 - smoothstep(0.55, 0.9, puff));
  vec3 col = mix(body, skyCol, fres * (1.0 - 0.6 * puff));
  // Gull Britannia (agent water): a slick is a mirror: it shows the sky (or the shore) more than the water round it.
  col = mix(col, skyCol, 0.35 * slick * (1.0 - fres));
  // A gust patch is rougher: it mirrors less and reads darker, as sailors see one coming.
  col *= 1.0 - 0.14 * gust * smoothstep(4.0, 25.0, inWater);
  col *= 1.0 - 0.3 * puff - 0.08 * edge;
  // The sun's glint: a microfacet (GGX) highlight. Fine ripples the pixel cannot show widen it into the long
  // glitter path a low sun lays across the water.
  vec3 L = normalize(uSunDir);
  vec3 H = normalize(L + viewDir);
  float NdotH = max(dot(n, H), 0.0);
  float NdotL = max(dot(n, L), 0.0);
  float a2 = rough * rough;
  float dd = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * dd * dd);
  float Fs = 0.02 + 0.98 * pow(1.0 - max(dot(H, viewDir), 0.0), 5.0);
  float spec = D * Fs * NdotL / (4.0 * max(facing, 0.05));
  // Gull Britannia (agent water): stronger, so a low sun lays a real glitter path down the river (it was a faint sheen).
  col += uSunColor * (1.0 - exp(-spec * 0.3)) * ${glf(RUFFLE.glint)} * uGlint;
  // Gull Britannia (agent water, round 2): the moon's path, the same highlight off the moon, a little rougher so it
  // breaks into a shimmering column of glints (it was a textured strip laid on the water: m6props.ts).
  if (uMoon > 0.01) {
    vec3 Lm = normalize(uMoonDir);
    vec3 Hm = normalize(Lm + viewDir);
    float NdotHm = max(dot(n, Hm), 0.0);
    float am = max(roughSmooth, 0.06); // Gull Britannia (the lead, 24 Dec 2026): the moon's column of glints is File 6's, and keeps its width
    float a2m = am * am;
    float ddm = NdotHm * NdotHm * (a2m - 1.0) + 1.0;
    float specM = a2m / (3.14159 * ddm * ddm) * Fs * max(dot(n, Lm), 0.0) / (4.0 * max(facing, 0.05));
    col += vec3(0.85, 0.9, 1.0) * (1.0 - exp(-specM * 0.25)) * 0.9 * uMoon;
  }
  // Whitecaps: foam on compressed crests, as much as the modelled cover, broken up and streaked downwind.
  // A few per cent cover already reads as a sea of white horses, so the cover is mapped for the eye: none in a
  // light air, scattered white horses at about 10 kn, frequent ones from 15 kn, many at 20 kn and more
  // (Beaufort's descriptions; owner review, 5 Nov 2026: breaking waves when the weather calls for them).
  float near = exp(-dist / 450.0);
  float cover = clamp((sqrt(f.b) - 0.02) * 5.0, 0.0, 0.9);
  float crest = smoothstep(0.85, 0.15, jac) * smoothstep(0.0, 0.5, h / max(f.r * 0.5, 0.02));
  // Gull Britannia (agent water, round 2): the foam's break-up was value noise on the world's own axes, and its square
  // cells, cut by a threshold, drew pale rectangles over a choppy river (File 6's opening). The two octaves are now
  // turned off the axes (by 37° and -61°) and bent by slow noise, so the crests' foam tears into shapes with no grid.
  vec2 bw = vPlanar + 3.0 * (vec2(noise(vPlanar * 0.07 + 5.1), noise(vPlanar * 0.07 + 9.7)) - 0.5);
  float breakup = noise(mat2(0.799, 0.602, -0.602, 0.799) * bw * 0.35 + uComp[4].xy * uTime * 0.6) * 0.6 + noise(mat2(0.485, -0.875, 0.875, 0.485) * bw * 1.7) * 0.4;
  // Gull Britannia (agent water, round 2): the wind's foam streaks were one value noise stretched 15 to 1, whose cells,
  // cut by a threshold, drew pale rectangles (File 6 opened on a field of them). Now the across-wind coordinate is bent
  // by slow noise and two octaves are summed, so the streaks are long, thin, wandering and soft, with no grid.
  vec2 stA = uComp[4].xy;
  vec2 stP = vec2(-stA.y, stA.x);
  // Each streak runs some 10 to 30 m, wanders at two scales, and they come in drifts with clear water between.
  vec2 stq = vec2(dot(vPlanar, stA) * 0.1, dot(vPlanar, stP) * 0.6 + 2.5 * noise(vPlanar * 0.04 + 1.3) + 1.2 * noise(vPlanar * 0.15 + 6.1));
  float streaks = noise(stq) * 0.6 + noise(stq * vec2(2.3, 2.9) + 4.1) * 0.4;
  streaks *= (1.0 - smoothstep(0.3, 1.2, length(fwidth(stq)))) * (0.55 + 0.45 * smoothstep(0.3, 0.7, noise(vPlanar * 0.012 + 3.7)));
  // Waves long enough to carry white horses (E: from about 6 m, all from 12 m): Start Bay's sea and the surf. The
  // river's chop (1-5 m long) breaks in flecks, so its crests only whiten, at most a third (E); at full strength
  // they read as scattered white blobs and spots (owner, 5 Nov 2026: "like a disco ball reflection").
  float longWaves = smoothstep(6.0, 12.0, f.g);
  float crestWhite = min(cover * 2.5, mix(0.35, 1.0, longWaves));
  float foam = clamp(crest * crestWhite * (1.0 - 0.6 * uNight) * smoothstep(0.35, 0.75, breakup) + cover * 0.25 * (1.0 - 0.7 * uNight) * smoothstep(0.6, 0.8, streaks) * steep, 0.0, 1.0);
  // White horses: the tops of crests that break, scattered over the sea as often as the cover says, each patch
  // a few metres across, drifting with the waves and coming and going over a few seconds (E: sizes and timing
  // for the eye). The sea folds too rarely in this wave model for the crest test above to show them alone.
  // Only where the waves are long enough to carry a patch that size (longWaves, above): drawn on the river's
  // chop as 5 m patches they were bigger than the waves themselves.
  float crestTop = smoothstep(0.2, 0.7, h / max(f.r * 0.5, 0.02));
  // Gull Britannia (agent water, round 2): no cells. The white water is the high ground of slow noise laid in the
  // waves' frame, drawn out downwind (streaks) and narrower across it, at two scales (patches of 3 to 12 m and torn
  // lace inside them), drifting with the waves and changing over a few seconds; the share above the threshold is the
  // cover. Soft-edged and broken; where a patch would be only a few pixels across it gives way to an even whitening.
  vec2 along = uComp[4].xy;
  vec2 acrossW = vec2(-along.y, along.x);
  vec2 hq = vPlanar - along * uTime * 1.1;
  vec2 hu = vec2(dot(hq, along) * 0.09, dot(hq, acrossW) * 0.2);
  float cellsPerPx = length(fwidth(hu));
  float resolved = 1.0 - smoothstep(0.08, 0.25, cellsPerPx);
  float horse = 0.0;
  if (longWaves * cover > 0.002 && resolved > 0.0) {
    float big = noise(hu + vec2(0.0, uTime * 0.05)) * 0.55 + noise(hu * 2.3 + vec2(7.1, -uTime * 0.12)) * 0.3 + noise(hu * 0.43 + 3.3) * 0.15;
    float thr = mix(0.86, 0.5, sqrt(clamp(cover * 1.1, 0.0, 1.0)));
    float patchW = smoothstep(thr, thr + 0.1, big);
    // Torn inside and at the edge: fine lace streaked downwind.
    vec2 lq = vPlanar + 1.5 * (vec2(noise(vPlanar * 0.3 + 2.7), noise(vPlanar * 0.3 + 8.1)) - 0.5);
    float lace = noise(vec2(dot(lq, along) * 0.5, dot(lq, acrossW) * 1.6) + along * uTime * 0.4);
    float fresh = 0.6 + 0.4 * smoothstep(thr + 0.05, thr + 0.2, big);
    horse = patchW * fresh * (0.4 + 0.6 * crestTop) * smoothstep(0.15, 0.75, lace * 0.65 + breakup * 0.35);
  }
  horse *= 1.0 - 0.9 * uNight; // Gull Britannia (agent water): no glaring white patches on a dark river
  // Far off: the white horses as a faint, slowly varying whitening (their mean cover), with no single patch.
  float farWhite = cover * 0.22 * (1.0 - 0.7 * uNight) * smoothstep(0.3, 0.8, noise(vWorld.xz * 0.03 + uComp[4].xy * uTime * 0.02));
  foam = max(foam, longWaves * mix(farWhite, horse * (0.55 + 0.45 * near) / max(0.3 + 0.7 * near, 1e-3), resolved));
  // The wash at the water's edge: a thin, broken line of foam where waves run up the shore (none on a calm
  // river: it grows with the wave height).
  if (onBed) {
    // Gull Britannia (agent water, round 2): a narrower, fainter wash (it read as a white fringe round the shallows).
    float wash = (1.0 - smoothstep(0.02, 0.12 + 0.6 * f.r, depthHere)) * step(-0.05, depthHere) * smoothstep(0.03, 0.25, f.r);
    float lap = noise(vPlanar * 1.4 + vec2(uTime * 0.35, -uTime * 0.2)) + 0.35 * sin(uTime * 1.2 + dot(vPlanar, vec2(0.21, 0.17)));
    foam = max(foam, wash * smoothstep(0.55, 0.95, lap) * 0.7);
  }
  // Gull Britannia (agent water): the water's edge, on its own side. A thin broken line of foam and scum where the water
  // meets a quay, a slip or a beach (at the quays the mask's outline, on a shelving shore the tide's line over the
  // bed), lapping slowly; and a darker margin, the wall's shade and the stirred-up water, for a few metres out.
  float lapT = uTime * uDrift;
  float atWall = 1.0 - smoothstep(0.2, 0.9, inWater);
  float atBeach = onBed ? (1.0 - smoothstep(0.0, 0.1, depthHere)) * smoothstep(-0.05, 0.0, depthHere) : 0.0;
  float edgeLine = max(atWall, atBeach);
  float lapN = noise(vPlanar * 0.8 + vec2(lapT * 0.25, -lapT * 0.18)) * 0.7 + 0.3 * (0.5 + 0.5 * sin(lapT * 0.8 + dot(vPlanar, vec2(0.13, 0.19))));
  // Round 2: thinner and more broken, so it reads as scum at the edge, not a white fringe.
  // Gull Britannia (lead, review S-9): and broken finer still, in flecks a foot or two long, fainter where the eye
  // is low: along a wall seen from the water the flecks stack up, and a patch some metres long read as a glowing
  // white band at the wall's foot. The wall meets the water with a thin dark line (its wet foot and its shade).
  float fleck = smoothstep(0.5, 0.85, noise(vPlanar * 3.1 + vec2(lapT * 0.2, lapT * 0.15)) * 0.6 + lapN * 0.4);
  foam = max(foam, edgeLine * smoothstep(0.45, 0.8, lapN) * fleck * (0.22 + 0.18 * near) * (0.3 + 0.7 * smoothstep(0.08, 0.4, facing)));
  col *= 1.0 - 0.22 * (1.0 - smoothstep(0.5, 5.0, inWater));
  col *= 1.0 - 0.3 * (1.0 - smoothstep(0.1, 0.7, inWater));
  // Wakes and the stream's marks: white broken by the same noise as the whitecaps.
  float churn = smoothstep(0.15, 0.65, breakup * 0.7 + lapN * 0.3);
  foam = max(foam, clamp(wakeFoam, 0.0, 1.0) * mix(0.4, 1.0, churn) * (1.0 - 0.45 * uNight));
  foam = max(foam, tideMark * 0.2 * churn); // Gull Britannia (the lead): fainter (was 0.3), with the shorter mark above
  // The calm lane a wake leaves mirrors the sky a little more.
  col = mix(col, skyCol, 0.1 * min(wakeCalm, 1.0) * fres);
  col = mix(col, vec3(0.92, 0.95, 0.96) * (0.06 + 0.94 * uLight) * (1.0 - 0.6 * uNight), foam * (0.3 + 0.7 * near));
  // Gull Britannia (agent water2): the gull's contact with the water (above): the dark meniscus ring, the bright line at
  // her feathers and a little white at a fresh ring's front.
  col *= 1.0 - 0.35 * bodyDark;
  col = mix(col, vec3(0.9, 0.93, 0.95) * (0.1 + 0.9 * uLight), clamp(0.55 * bodyLine + 0.35 * min(ringFoam, 1.0), 0.0, 1.0));
  // Gull Britannia (agent cinema): the same air as over the land (src/gull/view/air.ts), in the display's colours.
  vec3 airLeft;
  vec3 airAdds = airLight(-viewDir * dist, uFogDensity * dist, airLeft);
  gl_FragColor = vec4(mix(airAdds, col, airLeft), 1.0);
  #if defined(PERIOD_GRADE) && defined(TONE_MAPPING)
  gl_FragColor.rgb = periodGrade(gl_FragColor.rgb); // Gull Britannia: the period colour (src/gull/view/finish.ts)
  #endif
  #ifndef TONE_MAPPING
  gl_FragColor.rgb = fromDisplay(gl_FragColor.rgb); // Gull Britannia: the finishing pass tones it, and grades it (TONE_GLSL)
  #endif
  #include <colorspace_fragment>
}
`;

/** After the opaque scene and the boats' water masks (WATER_MASK_ORDER), so the stencil is set when it is drawn. */
const WATER_ORDER = WATER_MASK_ORDER + 1;

/** The sea state at a point, as the renderer needs it (dirTo: compass rad the waves travel towards). */
export interface SeaSample {
  hs: number;
  wavelength: number;
  dirTo: number;
  whitecaps: number;
  steepness: number;
}

/** Gull Britannia: the far sea's ring (m from the eye): from inside the near mesh's rim (1,800 m) to past the far plane. */
export const FAR_SEA_FROM_M = 1700;
export const FAR_SEA_TO_M = 28000;
/** Gull Britannia: the near mesh's rim (m from the eye). */
export const NEAR_SEA_RIM_M = 1800;
/** Gull Britannia: the near mesh's pieces round the eye. */
export const NEAR_SEA_SEGMENTS = 200;
/** Gull Britannia: how many straight pieces the far sea's ring has round the eye. */
export const FAR_SEA_SEGMENTS = 60;

/**
 * Gull Britannia: (review 9, Z-5) the far sea, flat and facing up, centred on the eye: a ring that begins inside the
 * near mesh's rim. No edge of it passes under the eye, and none lies on an axis or a diagonal (the quarter-segment
 * turn: with sixty pieces a half turn put an edge on every diagonal, which tests/gull/farSea.test.ts found).
 */
export function farSeaGeometry(): THREE.BufferGeometry {
  const far = new THREE.RingGeometry(FAR_SEA_FROM_M, FAR_SEA_TO_M, FAR_SEA_SEGMENTS, 3, Math.PI / (2 * FAR_SEA_SEGMENTS));
  far.rotateX(-Math.PI / 2);
  return far;
}

/** Concentric rings, dense near the centre (0.4 m) and sparse at the edge: the camera sits at the centre. */
function polarGrid(rings: number, segments: number, r0: number, r1: number): THREE.BufferGeometry {
  const pos: number[] = [0, 0, 0];
  const idx: number[] = [];
  for (let j = 0; j < rings; j++) {
    const r = r0 * Math.pow(r1 / r0, j / (rings - 1));
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pos.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
  }
  for (let i = 0; i < segments; i++) idx.push(0, 1 + ((i + 1) % segments), 1 + i);
  for (let j = 0; j < rings - 1; j++) {
    for (let i = 0; i < segments; i++) {
      const a = 1 + j * segments + i;
      const b = 1 + j * segments + ((i + 1) % segments);
      idx.push(a, b, a + segments, b, b + segments, a + segments);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // The shader works out the waves' normals itself; a flat one here is for passes that draw the scene with a
  // stock material (the ambient occlusion's normals, post.ts), where a missing normal reads as fully occluded.
  const nor = new Float32Array(pos.length);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

export class Water {
  readonly mesh: THREE.Mesh;
  /** Flat, very large plane beyond the detailed mesh (same shader), so the horizon is water, not seabed. */
  readonly farMesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;
  private readonly fieldData = new Float32Array(FIELD_N * FIELD_N * 4);
  private readonly fieldTex: THREE.DataTexture;
  private fieldOrigin = new THREE.Vector2(NaN, NaN);
  /** A field being filled over several frames (origin, data, next texel). */
  private pending?: { origin: THREE.Vector2; data: Float32Array; next: number };
  private lastRefresh = -Infinity;
  private refL = 0;
  private refDir = NaN;

  // Gull Britannia (agent water): the skyline the water reflects (setSkyline), one texel per compass direction.
  private readonly skylineData = new Uint8Array(SKYLINE_N * 4 * 2); // Gull Britannia (agent water2): two rows, far and near
  private readonly skylineTex: THREE.DataTexture;
  /** The water's own sky colour at the horizon (setSky), before the haze's colour is mixed in (setFogColour). */
  private readonly horizonBase = new THREE.Color();

  constructor(sunDir: THREE.Vector3, fogColor: THREE.Color, fogDensity: number) {
    this.skylineTex = new THREE.DataTexture(this.skylineData, SKYLINE_N, 2, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.skylineTex.magFilter = THREE.LinearFilter;
    this.skylineTex.minFilter = THREE.LinearFilter;
    this.skylineTex.wrapS = THREE.RepeatWrapping;
    this.skylineTex.wrapT = THREE.ClampToEdgeWrapping;
    this.skylineTex.needsUpdate = true;
    this.fieldTex = new THREE.DataTexture(this.fieldData, FIELD_N, FIELD_N, THREE.RGBAFormat, THREE.FloatType);
    this.fieldTex.magFilter = THREE.LinearFilter;
    this.fieldTex.minFilter = THREE.LinearFilter;
    this.fieldTex.wrapS = this.fieldTex.wrapT = THREE.ClampToEdgeWrapping;
    this.fieldTex.needsUpdate = true;
    this.material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uTime: { value: 0 },
        uComp: { value: Array.from({ length: N_COMP }, () => new THREE.Vector4(1, 0, 6, 0)) },
        uCurrent: { value: new THREE.Vector2() },
        uField: { value: this.fieldTex },
        uFieldOrigin: { value: new THREE.Vector2() },
        uFieldCell: { value: FIELD_CELL },
        uSunDir: { value: sunDir.clone().normalize() },
        uSunColor: { value: new THREE.Color(1, 0.96, 0.85) },
        uCloud: { value: 0 },
        uWindTo: { value: new THREE.Vector2(0, -1) },
        uRipA: { value: Array.from({ length: N_RIP }, () => new THREE.Vector4()) },
        uRipB: { value: Array.from({ length: N_RIP }, () => new THREE.Vector4()) },
        uRipCount: { value: N_RIP },
        envMap: { value: null },
        // The estuary's green-teal (the owner's photographs from above, and the satellite picture's water).
        // Gull Britannia (the lead, 24 Dec 2026): the river's own colour a step lighter (0x0f3a36 and 0x2b6555 before). With
        // less of the sky mirrored the body shows, and the old one was the green-black of a deep pool.
        uDeep: { value: new THREE.Color(0x1e3d41) }, // Gull Britannia: (cinema) greyer than it was (1c4d49, 3d7767): against a true sky the river was the greenest thing in the picture
        uShallow: { value: new THREE.Color(0x3d645a) },
        uShallowBank: { value: new THREE.Color(0x46502f) }, // Gull Britannia (agent water, round 2): olive to khaki over the mud, not turquoise
        uSky: { value: new THREE.Color(0x6a9ccf) },
        uHorizon: { value: new THREE.Color(0xc9dbe6) },
        uFogColor: { value: fogColor.clone() },
        uFogDensity: { value: fogDensity },
        ...AIR_DISPLAY,
        uRipple: { value: 0.35 },
        uGlint: { value: 1 },
        uLight: { value: 1 },
        uPuffs: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)) },
        uMask: { value: null },
        uMaskBox: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBed: { value: null },
        uBedBox: { value: new THREE.Vector4(0, 0, 0, 0) },
        uWaterLevel: { value: 0 },
        uReflect: { value: null },
        uReflectMatrix: { value: new THREE.Matrix4() },
        uReflectOn: { value: 0 },
        // Estuary mud and sand seen through a little water (E).
        uBedColour: { value: new THREE.Color(0x5a523c) }, // Gull Britannia (agent water, round 2): grey-brown mud and shingle
        // Gull Britannia (agent water): see the fragment shader's declarations.
        uWindSpeed: { value: 5 },
        uDrift: { value: 1 },
        uSkyline: { value: this.skylineTex },
        uSkylineOn: { value: 0 },
        uLandWood: { value: new THREE.Color(0.022, 0.05, 0.024) },
        uLandTown: { value: new THREE.Color(0.17, 0.16, 0.14) },
        uNight: { value: 0 },
        uExposure: { value: 0.9 },
        uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
        uMoon: { value: 0 },
        uWakeA: { value: Array.from({ length: N_WAKE }, () => new THREE.Vector4()) },
        uWakeB: { value: Array.from({ length: N_WAKE }, () => new THREE.Vector4()) },
        uWakeCount: { value: 0 },
        uTide: { value: Array.from({ length: N_TIDE }, () => new THREE.Vector4()) },
        uTideCount: { value: 0 },
        // Gull Britannia (agent water2): see the fragment shader's declarations.
        uRing: { value: Array.from({ length: N_RING }, () => new THREE.Vector4()) },
        uRingBound: { value: new THREE.Vector4(0, 0, -1, 0) },
        uBodyA: { value: new THREE.Vector4(0, 0, 1, 0) },
        uBodyB: { value: new THREE.Vector4(0.25, 0.13, 0, 0) },
      },
      defines: { WATER_HIGH: 1 },
      // Not drawn where a boat's deck mask marked the stencil (inside the hulls: squibModel.ts).
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.NotEqualStencilFunc,
      stencilFail: THREE.KeepStencilOp,
      stencilZFail: THREE.KeepStencilOp,
      stencilZPass: THREE.KeepStencilOp,
    });
    this.mesh = new THREE.Mesh(polarGrid(170, NEAR_SEA_SEGMENTS, 0.4, NEAR_SEA_RIM_M), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = WATER_ORDER;
    this.mesh.name = 'water';
    // Gull Britannia: (review 9, Z-5) the far sea is a ring that begins inside the near mesh's rim, not a 40 km sheet of
    // two triangles whose shared edge ran under the eye: looking exactly along that edge, a software renderer drew the
    // sheet over the whole river in one flat colour, boats and all. No edge of the ring is on an axis or a diagonal.
    const far = farSeaGeometry();
    this.farMesh = new THREE.Mesh(far, this.material);
    // Beyond the near mesh (1.8 km), below the deepest trough so it never shows through the near sea.
    this.farMesh.position.y = -4;
    this.farMesh.frustumCulled = false;
    this.farMesh.renderOrder = WATER_ORDER;
    this.farMesh.name = 'water-far';
    this.setWind(5, 0);
  }

  /**
   * The wind-ripple trains: wavelengths from 0.12 m up (finer steps with detailed water), directions within
   * about ±80° of the wind (short-crested), capillary-gravity speeds; fixed pseudo-random jitter (E).
   */
  private setRipples(): void {
    const u = this.material.uniforms;
    const high = !!(this.material.defines as Record<string, unknown>).WATER_HIGH;
    const w = u.uWindTo!.value as THREE.Vector2;
    const A = u.uRipA!.value as THREE.Vector4[];
    const B = u.uRipB!.value as THREE.Vector4[];
    const frac = (x: number) => x - Math.floor(x);
    const count = high ? N_RIP : 5;
    for (let i = 0; i < N_RIP; i++) {
      const lambda = high ? 0.12 * Math.pow(1.3, i) * (0.85 + 0.3 * frac(Math.sin(i * 78.233) * 43758.5453)) : 0.12 * Math.pow(2.2, i);
      const ang = (frac(Math.sin(i * 12.9898 + 4.1) * 43758.5453) - 0.5) * 2.8;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const k = (2 * Math.PI) / lambda;
      // Gull Britannia (the lead, 24 Dec 2026): a little flatter and slower than nature (RUFFLE): what they lose is in the roughness.
      A[i]!.set(w.x * ca - w.y * sa, w.x * sa + w.y * ca, lambda, RUFFLE.slope * 0.075 * Math.pow(lambda / 3, 0.2));
      B[i]!.set(k, RUFFLE.pace * Math.sqrt(G * k + 7.4e-5 * k * k * k), i * 1.7, 0);
    }
    u.uRipCount!.value = count;
  }

  /** The wave uniforms (the same objects), for things drawn on the surface that must move with it. */
  get seaUniforms(): Record<'uTime' | 'uComp' | 'uCurrent' | 'uField' | 'uFieldOrigin' | 'uFieldCell', THREE.IUniform> {
    const u = this.material.uniforms;
    return { uTime: u.uTime!, uComp: u.uComp!, uCurrent: u.uCurrent!, uField: u.uField!, uFieldOrigin: u.uFieldOrigin!, uFieldCell: u.uFieldCell! };
  }

  /**
   * Detail: 'high' reflects the sky's own light (the environment map, when there is one) and draws thirteen ripple
   * trains; 'low' a sky gradient and five trains.
   */
  setDetail(detail: 'low' | 'high'): void {
    const d = this.material.defines as Record<string, unknown>;
    const want = detail === 'high';
    if (!!d.WATER_HIGH === want) return;
    if (want) d.WATER_HIGH = 1;
    else delete d.WATER_HIGH;
    this.setRipples();
    this.setEnv(want ? this.env : null, true);
    this.setReflection(this.reflectTex);
    this.material.needsUpdate = true;
  }

  /**
   * Gull Britannia: the page's period colour (src/gull/view/finish.ts), which supplies periodGrade() through the tone
   * mapping chunk: the water is not tone mapped as a whole, so it applies the grade itself.
   */
  setGrade(on: boolean): void {
    const d = this.material.defines as Record<string, unknown>;
    if (!!d.PERIOD_GRADE === on) return;
    if (on) d.PERIOD_GRADE = 1;
    else delete d.PERIOD_GRADE;
    this.material.needsUpdate = true;
  }

  private env: THREE.Texture | null = null;
  private reflectTex: THREE.Texture | null = null;
  /** How calm the wind leaves the surface for reflections (0 … 1), from setWind. */
  private calm = 1;

  /**
   * The scene mirrored in the water (reflection.ts), or null for none: only with detailed water. Its matrix is
   * the same object every frame.
   */
  setReflection(tex: THREE.Texture | null, matrix?: THREE.Matrix4): void {
    this.reflectTex = tex;
    const d = this.material.defines as Record<string, unknown>;
    const want = !!tex && !!d.WATER_HIGH;
    this.material.uniforms.uReflect!.value = want ? tex : null;
    if (matrix) this.material.uniforms.uReflectMatrix!.value = matrix;
    if (!!d.PLANAR_REFLECT === want) return;
    if (want) d.PLANAR_REFLECT = 1;
    else delete d.PLANAR_REFLECT;
    this.material.needsUpdate = true;
  }

  /** Whether reflections would show at all now (calm enough, detailed water): the pass is skipped otherwise. */
  get reflectionWanted(): boolean {
    return !!(this.material.defines as Record<string, unknown>).PLANAR_REFLECT && this.calm > 0.01;
  }

  /** This frame's reflection was drawn (or not): the water shows it only when it was. */
  reflectionDrawn(drawn: boolean): void {
    this.material.uniforms.uReflectOn!.value = drawn ? this.calm : 0;
  }

  /**
   * The sky's light to reflect: a PMREM (cube UV) texture of the sky, or null for the gradient. Its size sets
   * the lookup's constants, as three.js does for its own materials.
   */
  setEnv(tex: THREE.Texture | null, keep = false): void {
    if (!keep) this.env = tex;
    const d = this.material.defines as Record<string, unknown>;
    const use = !!tex && !!d.WATER_HIGH;
    const h = (tex?.image as { height?: number } | undefined)?.height ?? 0;
    this.material.uniforms.envMap!.value = use ? tex : null;
    const maxMip = h ? Math.log2(h) - 2 : 0;
    const want = use && h ? { SKY_ENV: 1, ENVMAP_TYPE_CUBE_UV: 1, CUBEUV_TEXEL_WIDTH: 1 / (3 * Math.max(Math.pow(2, maxMip), 7 * 16)), CUBEUV_TEXEL_HEIGHT: 1 / h, CUBEUV_MAX_MIP: `${maxMip}.0` } : {};
    const same = !!d.SKY_ENV === !!want.SKY_ENV && d.CUBEUV_TEXEL_HEIGHT === (want as { CUBEUV_TEXEL_HEIGHT?: number }).CUBEUV_TEXEL_HEIGHT;
    if (same) return;
    for (const k of ['SKY_ENV', 'ENVMAP_TYPE_CUBE_UV', 'CUBEUV_TEXEL_WIDTH', 'CUBEUV_TEXEL_HEIGHT', 'CUBEUV_MAX_MIP']) delete d[k];
    Object.assign(d, want);
    this.material.needsUpdate = true;
  }

  /** Draw the water only near tidal water (the River Dart's mask), or everywhere (undefined). */
  setMask(mask: { texture: THREE.Texture; box: THREE.Vector4 } | undefined): void {
    const u = this.material.uniforms;
    u.uMask!.value = mask?.texture ?? null;
    (u.uMaskBox!.value as THREE.Vector4).copy(mask?.box ?? new THREE.Vector4(0, 0, 0, 0));
  }

  /**
   * The bed and ground elevation grid (m ODN; rows south to north, cell-centred), uploaded once as a texture:
   * the water's colour then follows its depth at every tide. Undefined removes it.
   */
  setBed(g: { e0: number; n0: number; cell: number; nx: number; ny: number; values: Float32Array } | undefined): void {
    const u = this.material.uniforms;
    (u.uBed!.value as THREE.Texture | null)?.dispose();
    if (!g) {
      u.uBed!.value = null;
      (u.uBedBox!.value as THREE.Vector4).set(0, 0, 0, 0);
      return;
    }
    // 8 bits over ±12 m ODN (9 cm steps): every depth at which the bed can show, filtered on any GPU. (A
    // half-float texture stopped the scenery drawing under a software renderer.)
    const bytes = new Uint8Array(g.values.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.round(Math.min(1, Math.max(0, (g.values[i]! - BED_MIN) / (BED_MAX - BED_MIN))) * 255);
    const tex = new THREE.DataTexture(bytes, g.nx, g.ny, THREE.RedFormat, THREE.UnsignedByteType);
    tex.unpackAlignment = 1;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    u.uBed!.value = tex;
    (u.uBedBox!.value as THREE.Vector4).set(g.e0, g.n0, g.nx * g.cell, g.ny * g.cell);
  }

  /** The tide (m ODN): the water's depth over the bed. */
  setWaterLevel(odn: number): void {
    this.material.uniforms.uWaterLevel!.value = odn;
  }

  /** The haze's colour (changes as the camera turns when the atmosphere follows the sky). */
  setFogColour(c: THREE.Color): void {
    (this.material.uniforms.uFogColor!.value as THREE.Color).copy(c);
    this.mixHorizon(c);
  }

  /**
   * Gull Britannia (agent water): the sky the water mirrors at the horizon takes the haze's colour there (the sky as
   * drawn, in the direction the camera looks): golden towards a low sun, deep blue at dusk the other way, dark at
   * night. It was a fixed pale blue, which made the river glow at dusk and night.
   */
  private mixHorizon(fog: THREE.Color): void {
    (this.material.uniforms.uHorizon!.value as THREE.Color).copy(this.horizonBase).lerp(fog, 0.6);
  }

  /** Gull Britannia (agent water): the large patterns drift slowly (reduced motion) or at their natural pace. */
  setReducedMotion(on: boolean): void {
    this.material.uniforms.uDrift!.value = on ? 0.3 : 1;
  }

  /**
   * Gull Britannia (agent water): the skyline the water mirrors, seen from the camera's place at the water (see
   * src/gull/view/waterSkyline.ts): SKYLINE_N texels from north clockwise, (elevation's tangent / SKYLINE_TAN_MAX,
   * how built up the far shore is, sqrt(its distance / SKYLINE_DIST_MAX), unused) in 0 … 255. Null: none.
   */
  setSkyline(data: Uint8Array | null): void {
    const u = this.material.uniforms;
    if (!data) {
      u.uSkylineOn!.value = 0;
      return;
    }
    this.skylineData.set(data.subarray(0, this.skylineData.length));
    this.skylineTex.needsUpdate = true;
    u.uSkylineOn!.value = 1;
  }

  /** Gull Britannia (agent water, round 2): the moon's direction (world, from the camera) and how bright its path is (0 none). */
  setMoon(dir: THREE.Vector3 | null, strength = 0): void {
    const u = this.material.uniforms;
    if (dir) (u.uMoonDir!.value as THREE.Vector3).copy(dir).normalize();
    u.uMoon!.value = dir ? strength : 0;
  }

  /** Gull Britannia (agent water): how dark it is for the shore's lit windows in the water (0 day … 1 night). */
  setNight(night: number): void {
    this.material.uniforms.uNight!.value = night;
  }

  /** Gull Britannia: the renderer's exposure, for a picture that is toned afterwards (toDisplay, fromDisplay). */
  setExposure(exposure: number): void {
    this.material.uniforms.uExposure!.value = exposure;
  }

  /**
   * Gull Britannia (agent water): vessels under way, nearest first (Three.js x, z; heading as a unit xz vector; speed
   * m/s; length and beam m). Up to N_WAKE are drawn.
   */
  setWakes(list: readonly { x: number; z: number; hx: number; hz: number; speed: number; length: number; beam: number }[]): void {
    const u = this.material.uniforms;
    const A = u.uWakeA!.value as THREE.Vector4[];
    const B = u.uWakeB!.value as THREE.Vector4[];
    const n = Math.min(N_WAKE, list.length);
    for (let i = 0; i < n; i++) {
      const w = list[i]!;
      A[i]!.set(w.x, w.z, w.hx, w.hz);
      B[i]!.set(w.speed, w.length, w.beam, 0);
    }
    u.uWakeCount!.value = n;
  }

  /**
   * Gull Britannia (agent water): moored boats, buoys and piles in the stream (Three.js x, z; size m; strength 0 … 1,
   * from the stream's speed there). Up to N_TIDE are drawn; the stream's direction is the one at the camera.
   */
  setTideMarks(list: readonly { x: number; z: number; size: number; strength: number }[]): void {
    const u = this.material.uniforms;
    const T = u.uTide!.value as THREE.Vector4[];
    const n = Math.min(N_TIDE, list.length);
    for (let i = 0; i < n; i++) {
      const t = list[i]!;
      T[i]!.set(t.x, t.z, t.size, t.strength);
    }
    u.uTideCount!.value = n;
  }

  /**
   * Gull Britannia (agent water2): rings spreading on the water (Three.js x, z; `born`, the water's time when it started;
   * strength 0 … 1). Up to N_RING; the rest are cleared.
   */
  setRings(list: readonly { x: number; z: number; born: number; strength: number }[]): void {
    const R = this.material.uniforms.uRing!.value as THREE.Vector4[];
    // A circle round every ring's reach (a ring dies at age 5, its outer edge then 3.5 m out), so the shader can skip the
    // loop everywhere else on the screen.
    const B = this.material.uniforms.uRingBound!.value as THREE.Vector4;
    B.set(0, 0, -1, 0);
    for (let i = 0; i < N_RING; i++) {
      const r = list[i];
      if (r && r.strength > 0) {
        R[i]!.set(r.x, r.z, r.born, r.strength);
        if (B.z < 0) B.set(r.x, r.z, 3.6, 0);
        else B.z = Math.max(B.z, Math.hypot(r.x - B.x, r.z - B.y) + 3.6);
      } else R[i]!.w = 0;
    }
  }

  /**
   * Gull Britannia (agent water2): the swimming gull's body in the water, for the meniscus round it (Three.js x, z; her
   * heading as a unit xz vector; half length and half width at the waterline, m; how far afloat, 0 … 1). Null: none.
   */
  setBody(b: { x: number; z: number; hx: number; hz: number; halfLength: number; halfWidth: number; afloat: number } | null): void {
    const u = this.material.uniforms;
    if (!b) {
      (u.uBodyB!.value as THREE.Vector4).z = 0;
      return;
    }
    (u.uBodyA!.value as THREE.Vector4).set(b.x, b.z, b.hx, b.hz);
    (u.uBodyB!.value as THREE.Vector4).set(b.halfLength, b.halfWidth, b.afloat, 0);
  }

  /** The water's own clock (the sea's time), for rings born now. */
  get time(): number {
    return this.material.uniforms.uTime!.value as number;
  }

  /** Gull Britannia (agent water): the stream at the camera (n, e m/s), when no sea state supplies it. */
  setCurrent(c: { n: number; e: number }): void {
    (this.material.uniforms.uCurrent!.value as THREE.Vector2).set(c.e, -c.n);
  }

  setFog(density: number): void {
    this.material.uniforms.uFogDensity!.value = density;
  }

  /**
   * The sky the water reflects and the light on it: sun direction, fog, cloud cover (greys the reflected sky),
   * daylight (0 night … 1 day) and the strength of the sun's glint (0 when the sun is hidden).
   */
  setSky(o: { sunDir: THREE.Vector3; fogColor: THREE.Color; fogDensity: number; cloud: number; day: number; glint: number; sunColor?: THREE.Color; zenith?: THREE.Color; horizon?: THREE.Color }): void {
    const u = this.material.uniforms;
    if (o.sunColor) (u.uSunColor!.value as THREE.Color).copy(o.sunColor);
    u.uCloud!.value = o.cloud;
    (u.uSunDir!.value as THREE.Vector3).copy(o.sunDir).normalize();
    (u.uFogColor!.value as THREE.Color).copy(o.fogColor);
    u.uFogDensity!.value = o.fogDensity;
    // Colours are linear here; the output's sRGB encoding lifts dark values, so night needs a low floor.
    const light = 0.012 + 0.988 * o.day * o.day;
    (u.uSky!.value as THREE.Color).setHex(0x75a0c4).lerp(new THREE.Color(0x6f777c), o.cloud).multiplyScalar(light);
    this.horizonBase.setHex(0xc9dbe6).lerp(new THREE.Color(0x8e979c), o.cloud).multiplyScalar(light);
    // Gull Britannia (agent cinema): the sky as it is drawn (display colours), its clouds in the light map with it.
    if (o.zenith) (u.uSky!.value as THREE.Color).copy(o.zenith);
    if (o.horizon) {
      this.horizonBase.copy(o.horizon);
      u.uCloud!.value = 0;
    }
    this.mixHorizon(o.fogColor);
    u.uGlint!.value = o.glint;
    u.uLight!.value = light * (1 - 0.3 * o.cloud);
    // Gull Britannia (agent water): the shore the water mirrors, wooded and built, in this light (display colours, E).
    const shoreLight = light * (1 - 0.35 * o.cloud);
    (u.uLandWood!.value as THREE.Color).setRGB(0.022, 0.05, 0.024).multiplyScalar(shoreLight);
    (u.uLandTown!.value as THREE.Color).setRGB(0.17, 0.16, 0.14).multiplyScalar(shoreLight);
  }

  /** The light on the water (0 at night … 1 in full daylight): foam and spray are lit alike. */
  get light(): number {
    return this.material.uniforms.uLight!.value as number;
  }

  /**
   * Up to 16 puffs from the cue state (north, east in metres; strength as the wind model adds it), without allocating:
   * Three.js x = east, z = −north (src/render/frames.ts nedToThree).
   */
  setPuffsNE(puffs: readonly { n: number; e: number; radius: number; strength: number }[]): void {
    const u = this.material.uniforms.uPuffs!.value as THREE.Vector4[];
    for (let i = 0; i < u.length; i++) {
      const p = puffs[i];
      if (p) u[i]!.set(p.e, -p.n, p.radius, p.strength);
      else u[i]!.w = 0;
    }
  }

  /** The puffs the shader draws now, back in north/east (tests: they must match the wind model's). */
  drawnPuffs(): { n: number; e: number; radius: number; strength: number }[] {
    return (this.material.uniforms.uPuffs!.value as THREE.Vector4[]).filter((v) => v.w > 0).map((v) => ({ n: -v.y, e: v.x, radius: v.z, strength: v.w }));
  }

  /** Up to 16 puffs as (x, z, radius, strength) in Three.js world coordinates. */
  setPuffs(puffs: { x: number; z: number; radius: number; strength: number }[]): void {
    const u = this.material.uniforms.uPuffs!.value as THREE.Vector4[];
    for (let i = 0; i < u.length; i++) {
      const p = puffs[i];
      if (p) u[i]!.set(p.x, p.z, p.radius, p.strength);
      else u[i]!.w = 0;
    }
  }

  /**
   * Fine ripples follow the wind; without a sea state (no sampler) this also sets a plausible uniform sea
   * from the wind alone (TWS m/s, FROM direction twd, compass radians).
   */
  setWind(twsMs: number, twdFrom: number): void {
    const s = Math.min(1, twsMs / 10);
    this.material.uniforms.uRipple!.value = 0.15 + 0.5 * s;
    this.material.uniforms.uWindSpeed!.value = twsMs; // Gull Britannia (agent water): its gust patches
    // Reflections: clear in a light air, broken by a sailing breeze, gone by about 14 kn (E, for the eye).
    const r = 0.15 + 0.5 * s;
    const t = Math.min(1, Math.max(0, (r - 0.33) / (0.5 - 0.33)));
    this.calm = 1 - t * t * (3 - 2 * t);
    // The ripples run downwind (Three.js xz of the compass direction the wind blows to).
    (this.material.uniforms.uWindTo!.value as THREE.Vector2).set(Math.sin(twdFrom + Math.PI), -Math.cos(twdFrom + Math.PI));
    this.setRipples();
    if (Number.isNaN(this.fieldOrigin.x)) {
      const hs = 0.04 + 0.3 * s * s;
      const l = 3 + 10 * s;
      this.fieldData.fill(0);
      for (let i = 0; i < FIELD_N * FIELD_N; i++) this.fieldData.set([hs, l, 0.01 * s, hs / l], i * 4);
      this.fieldTex.needsUpdate = true;
      this.setComponents(l, twdFrom + Math.PI);
    }
  }

  /** The wave trains: directions spread about the mean, wavelengths about the reference. */
  private setComponents(refL: number, dirTo: number): void {
    this.refL = refL;
    this.refDir = dirTo;
    const comps = this.material.uniforms.uComp!.value as THREE.Vector4[];
    comps.forEach((c, i) => {
      const a = dirTo + SPREAD[i]!;
      c.set(Math.sin(a), -Math.cos(a), Math.max(0.5, refL * FACTORS[i]!), (i * 2.399) % (2 * Math.PI));
    });
  }

  /**
   * Keep the sea-state field round the camera up to date from `sample` (n, e → sea state at the current sim
   * time). The first fill is immediate; after that, when the camera has moved or every few seconds, a new
   * field is filled a few texels per frame and swapped in whole. `boat` sets the reference wavelength and
   * direction from the sea where the user is sailing; `current` advects the waves (m/s, n/e).
   */
  updateField(sample: (n: number, e: number) => SeaSample, camX: number, camZ: number, now: number, boat: SeaSample, current: { n: number; e: number }): void {
    const ox = Math.round(camX / FIELD_CELL) * FIELD_CELL - (FIELD_N / 2) * FIELD_CELL;
    const oz = Math.round(camZ / FIELD_CELL) * FIELD_CELL - (FIELD_N / 2) * FIELD_CELL;
    (this.material.uniforms.uCurrent!.value as THREE.Vector2).set(current.e, -current.n);
    const lRef = Math.max(0.6, boat.wavelength || 1);
    const dd = Math.abs(Math.atan2(Math.sin(boat.dirTo - this.refDir), Math.cos(boat.dirTo - this.refDir)));
    if (!(Math.abs(lRef / this.refL - 1) < 0.2) || !(dd < 0.2)) this.setComponents(lRef, boat.dirTo);
    const fill = (origin: THREE.Vector2, data: Float32Array, from: number, to: number) => {
      for (let k = from; k < to; k++) {
        const i = k % FIELD_N;
        const j = Math.floor(k / FIELD_N);
        const x = origin.x + i * FIELD_CELL;
        const z = origin.y + j * FIELD_CELL;
        const s = sample(-z, x);
        data[k * 4] = s.hs;
        data[k * 4 + 1] = s.wavelength;
        data[k * 4 + 2] = s.whitecaps;
        data[k * 4 + 3] = s.steepness;
      }
    };
    const total = FIELD_N * FIELD_N;
    if (Number.isNaN(this.fieldOrigin.x)) {
      this.fieldOrigin.set(ox, oz);
      fill(this.fieldOrigin, this.fieldData, 0, total);
      this.swapIn();
      this.lastRefresh = now;
      return;
    }
    const moved = Math.abs(ox - this.fieldOrigin.x) > 6 * FIELD_CELL || Math.abs(oz - this.fieldOrigin.y) > 6 * FIELD_CELL;
    if (!this.pending && (moved || now - this.lastRefresh > 4)) {
      this.pending = { origin: new THREE.Vector2(ox, oz), data: new Float32Array(total * 4), next: 0 };
    }
    const p = this.pending;
    if (p) {
      const to = Math.min(total, p.next + 96);
      fill(p.origin, p.data, p.next, to);
      p.next = to;
      if (to >= total) {
        this.fieldData.set(p.data);
        this.fieldOrigin.copy(p.origin);
        this.pending = undefined;
        this.lastRefresh = now;
        this.swapIn();
      }
    }
  }

  /** New conditions (a restart): the next frame fills the whole field at once from the new sea. */
  resetField(): void {
    this.fieldOrigin.set(NaN, NaN);
    this.pending = undefined;
  }

  private swapIn(): void {
    (this.material.uniforms.uFieldOrigin!.value as THREE.Vector2).copy(this.fieldOrigin);
    this.fieldTex.needsUpdate = true;
  }

  update(time: number, camera: THREE.Camera): void {
    this.material.uniforms.uTime!.value = time;
    this.mesh.position.set(camera.position.x, 0, camera.position.z);
    this.farMesh.position.x = camera.position.x;
    this.farMesh.position.z = camera.position.z;
  }

  /** The field (bilinear, as the GPU samples it) at a world point. */
  private fieldAt(x: number, z: number): [number, number, number, number] {
    const o = Number.isNaN(this.fieldOrigin.x) ? new THREE.Vector2() : this.fieldOrigin;
    const fx = Math.min(FIELD_N - 1, Math.max(0, (x - o.x) / FIELD_CELL));
    const fz = Math.min(FIELD_N - 1, Math.max(0, (z - o.y) / FIELD_CELL));
    const i = Math.min(FIELD_N - 2, Math.floor(fx));
    const j = Math.min(FIELD_N - 2, Math.floor(fz));
    const tx = fx - i;
    const tz = fz - j;
    const d = this.fieldData;
    const out: [number, number, number, number] = [0, 0, 0, 0];
    for (let c = 0; c < 4; c++) {
      const a = d[(j * FIELD_N + i) * 4 + c]!;
      const b = d[(j * FIELD_N + i + 1) * 4 + c]!;
      const e = d[((j + 1) * FIELD_N + i) * 4 + c]!;
      const f = d[((j + 1) * FIELD_N + i + 1) * 4 + c]!;
      out[c] = (a * (1 - tx) + b * tx) * (1 - tz) + (e * (1 - tx) + f * tx) * tz;
    }
    return out;
  }

  /** CPU copy of the shader's surface height at a world point (for floating objects and the boats' motion). */
  heightAt(x: number, z: number, time: number): number {
    const [hs, lp] = this.fieldAt(x, z);
    const comps = this.material.uniforms.uComp!.value as THREE.Vector4[];
    const cur = this.material.uniforms.uCurrent!.value as THREE.Vector2;
    const w = comps.map((c) => {
      const r = Math.log(c.z / Math.max(lp, 0.3));
      return Math.exp(-(r * r) / (2 * SPECTRUM_WIDTH * SPECTRUM_WIDTH));
    });
    const wsum = w.reduce((a, b) => a + b, 0);
    let h = 0;
    comps.forEach((c, i) => {
      const amp = hs * 0.25 * Math.sqrt((2 * w[i]!) / Math.max(wsum, 1e-4));
      const k = (2 * Math.PI) / c.z;
      const omega = Math.sqrt(G * k) + k * (c.x * cur.x + c.y * cur.y);
      h += amp * Math.sin(k * (c.x * x + c.y * z) - omega * time + c.w);
    });
    return h;
  }
}
