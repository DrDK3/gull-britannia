import * as THREE from 'three';
import { WATER_MASK_ORDER } from './squibModel';
import { TONE } from '../gull/view/finish'; // Gull Britannia: the display's curve (toDisplay, fromDisplay below)
import { AIR, AIR_GLSL, AIR_SHARE } from '../gull/view/air'; // Gull Britannia (agent cinema): the haze over the river
import { CLOUD_PARS_GLSL, CLOUD_TURN, CLOUDS } from '../gull/view/cloudShade'; // Gull Britannia: (trifles) a cloud's shadow on the river
import { GLOW_FALL, SKY_FALL, type Rgb, type SkyLight } from '../gull/view/skylight'; // Gull Britannia (agent tide): the light of the day
import { noiseTile } from './noiseTile'; // Gull Britannia (agent tide): the clouds' own noise
import { rippleTexture, SLOPE_UNIT } from './rippleTile'; // Gull Britannia (agent tide)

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
const G = 9.81;
// Gull Britannia: how many vessels' wakes and moored things' stream marks the shader draws (nearest the camera).
export const N_WAKE = 6;
export const N_TIDE = 16;
/** Gull Britannia (agent water2): rings spreading on the water (a gull landing, paddling, taking off, swimming). */
export const N_RING = 10;
/**
 * Gull Britannia (the lead, for the owner, 24 Dec 2026: "too shimmery and almost mirror like"; worked again by agent tide):
 * the wind's ruffle, the slope of the water that is too fine to draw. `still` and `perMs`: its mean square slope in no
 * wind and for each metre a second of it, after Cox and Munk's measurements of the sun's glitter (0.003 + 0.0051 U; the
 * calm figure is smaller here, because a sheltered river in no wind is glass); `most`: its limit, so a gale is not
 * chalk. `lift`: how much higher in the sky a ruffled surface looks at a glance (the facets that show are those that
 * lean to the eye). `mirror`: the most of the planar reflection the surface ever shows, and `gone`: the ruffle at which
 * none of it is left. `pace` and `slope`: the drawn ripples' speed and steepness against their natural ones: the
 * shortest of them beat at 3.6 Hz, which is the shimmer. The figures and the pictures: docs/screenshots/water/README.md
 * and docs/screenshots/tide/.
 */
export const RUFFLE = { still: 0.0006, perMs: 0.0046, most: 0.22, lift: 1.2, mirror: 0.85, gone: 0.3, pace: 0.65, slope: 0.38 } as const;

/** A number as GLSL writes a float (`3` is an int there, and `3 * x` does not compile). */
const glf = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/**
 * Gull Britannia: the renderer's curve (src/gull/view/finish.ts) worked here for what is set by the display's colour: the
 * boats' contact with the water, the foam's sheets. The water itself is in the scene's own light, as everything else is
 * (agent tide), and is toned where the rest is: straight to the screen in its own program, on Ultra by the finishing pass.
 * three.js's ACES matrices (tonemapping_pars_fragment), by columns as GLSL writes them.
 */
type M3 = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
const ACES_IN: M3 = [[0.59719, 0.076, 0.0284], [0.35458, 0.90834, 0.13383], [0.04823, 0.01566, 0.83777]];
const ACES_OUT: M3 = [[1.60475, -0.10208, -0.00327], [-0.53108, 1.10813, -0.07276], [-0.07367, -0.00605, 1.07602]];
const mul3 = (m: M3, v: readonly number[]): [number, number, number] => [0, 1, 2].map((r) => m[0][r]! * v[0]! + m[1][r]! * v[1]! + m[2][r]! * v[2]!) as [number, number, number];
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** Linear light to the display, as the renderer's curve does it (no grade). The shader's `toDisplay` is this. */
export function toDisplay(c: readonly number[], exposure: number): [number, number, number] {
  const v = mul3(ACES_IN, c.map((x) => (x * exposure) / 0.6)).map((x) => Math.max(x, 0));
  return mul3(ACES_OUT, v.map((x) => (x * (TONE.A * x + TONE.B)) / (x * (x + TONE.D) + TONE.E))).map(clamp01) as [number, number, number];
}

/**
 * Gull Britannia (agent tide): the share of the daylight that comes back out of the water itself, off what is carried in it
 * (E, from the usual measured figures: four to seven per cent for an estuary full of silt, one to three for a clear shelf
 * sea): grey-green in the channel, brown-green over the mud by the banks, bluer past the castles.
 */
export const GIVES: Record<'channel' | 'bank' | 'sea', Rgb> = { channel: [0.034, 0.055, 0.046], bank: [0.066, 0.067, 0.038], sea: [0.013, 0.031, 0.038] };
const glv = (c: Rgb): string => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;

/** The share of the light that open water mirrors at a look whose cosine off the upright is `c`, its slopes' mean square `s2`: the shader's rule, for tests. */
export function mirrorShare(c: number, s2: number): number {
  const s = Math.sqrt(0.5 * s2);
  return 0.02 + (0.98 * Math.pow(1 - c, 5 * Math.exp(-2.69 * s))) / (1 + 22.7 * Math.pow(s, 1.5));
}
/** The light on level water over pi, for the body's colour (setLight). */
export function downLight(s: SkyLight, up: number): Rgb {
  return [0, 1, 2].map((k) => (s.sun * s.sunCol[k]! * Math.max(0, up) + s.skyE[k]!) / Math.PI) as Rgb;
}

/** Gull Britannia (agent tide): how far a lamp's streak is looked for (m), and how far off its bearing (radians). */
const LAMP_FAR = 1500;
const LAMP_WIDE = 0.055;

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
uniform vec2 uWindTo;
uniform vec4 uPuffs[16];     // (x, z, radius, strength) in world metres; strength 0 = unused
uniform sampler2D uMask;     // signed distance to tidal water (m) = (v·255 - 128) / 2, > 0 in the water
uniform vec4 uMaskBox;       // e0, n0, width, height (m); width 0 = no mask
uniform sampler2D uBed;      // bed and ground elevation, 8 m grid (0 … 1 over ±12 m ODN)
uniform vec4 uBedBox;
varying vec3 vWorld;
varying vec2 vPlanar;
varying vec4 vField;         // the sea state here (Hs, peak wavelength, whitecaps, steepness)
varying vec4 vAmpA;          // the eight trains' heights here
varying vec4 vAmpB;
varying vec2 vAir;           // the gusts the game blows (0 … 1), and the lee of the land upwind (0 none … 1)

// How far the ground stands in the wind's way, this far upwind (0 open water … 1 a bank or a hill).
float upwind(vec2 xz, float d) {
  vec2 p = vec2(xz.x, -xz.y) - vec2(uWindTo.x, -uWindTo.y) * d;
  vec2 m = (p - uMaskBox.xy) / uMaskBox.zw;
  vec2 b = (p - uBedBox.xy) / uBedBox.zw;
  if (m.x < 0.0 || m.y < 0.0 || m.x > 1.0 || m.y > 1.0) return 0.0;
  float land = 1.0 - smoothstep(-10.0, 6.0, textureLod(uMask, m, 0.0).r * 127.5 - 64.0);
  float high = b.x < 0.0 || b.y < 0.0 || b.x > 1.0 || b.y > 1.0 ? 0.5 : smoothstep(0.55, 0.95, textureLod(uBed, b, 0.0).r);
  return land * (0.45 + 0.55 * high);
}

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  // The far plane (its corners 20 km out) stays flat: displaced only there, it would tilt and cut up through
  // the near sea's troughs, flattening them and hiding the wake that lies in them.
  vec3 p = dot(position.xz, position.xz) > 2.5e7 ? world.xyz : seaDisplace(world.xyz);
  vWorld = p;
  vPlanar = world.xz;
  // Gull Britannia (agent tide): what changes over tens of metres is worked here and not at every pixel (it was: eight
  // logarithms, eight exponentials, sixteen gusts and three readings a pixel).
  vField = seaField(world.xz);
  float amp[${N_COMP}];
  amplitudes(vField, amp);
  vAmpA = vec4(amp[0], amp[1], amp[2], amp[3]);
  vAmpB = vec4(amp[4], amp[5], amp[6], amp[7]);
  float puff = 0.0;
  for (int i = 0; i < 16; i++) {
    vec4 u = uPuffs[i];
    if (u.w <= 0.0) continue;
    vec2 d = world.xz - u.xy;
    puff += u.w * exp(-dot(d, d) / (2.0 * u.z * u.z));
  }
  float lee = 0.0;
  if (uMaskBox.z > 0.0) lee = max(max(upwind(world.xz, 25.0) * 0.6, upwind(world.xz, 70.0)), max(upwind(world.xz, 150.0) * 0.75, upwind(world.xz, 280.0) * 0.4));
  vAir = vec2(clamp(puff * 2.5, 0.0, 1.0), lee);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
${common}
#include <common>
uniform vec3 uSunDir;
uniform vec3 uSunLight;      // the sun's light on a card square to it (skylight.ts), nothing under a lid of cloud
uniform vec3 uDown;          // the light on level water, over pi: a matt white thing's brightness lying there
uniform vec3 uSide;          // the same for a wall or a wood that stands beside it
uniform vec3 uZen;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uCloud;         // cover, lid, how far mist hides the sky (skyDome.ts)
uniform vec2 uCloudAt;       // where the clouds have drifted to
#define TILE_DECLARED
uniform sampler2D uTile;     // the sky's noise (noiseTile.ts): heaps, rags
${CLOUD_PARS_GLSL}
uniform sampler2D uRipple;   // ripples, as slopes along and across the wind (rippleTile.ts)
uniform float uFogDensity;
${AIR_GLSL}
uniform vec2 uWindTo;        // unit xz direction the wind blows towards (the ripples run with it)
uniform sampler2D uMask;     // signed distance to tidal water (m), as the vertices read it
uniform vec4 uMaskBox;
uniform sampler2D uBed;
uniform vec4 uBedBox;
uniform float uWaterLevel;   // the tide (m ODN)
#ifdef PLANAR_REFLECT
uniform sampler2D uReflect;  // the scene mirrored in the water (reflection.ts), linear light
uniform mat4 uReflectMatrix; // world → its projective texture coordinates
uniform float uReflectOn;    // 0 … 1: how calm the wind leaves the water (setWind); 0 = not drawn this frame
#endif
uniform float uWindSpeed;
uniform float uDrift;        // the pace of the large patterns (1, or less under reduced motion)
uniform float uRain;         // mm an hour
// The far shore's skyline and the near shore's, seen in the water from the camera's place (setSkyline).
uniform sampler2D uSkyline;
uniform float uSkylineOn;
uniform float uNight;
uniform sampler2D uLamps;    // the lamps round the eye by compass bearing (setLamps): the way to the bearing's lamp, its strength, height
uniform vec2 uLampsAt;       // where the map was made (x, z)
uniform float uLampsOn;
uniform vec3 uMoonDir;
uniform float uMoon;
// Wakes of moving vessels: (x, z, heading x, heading z), (speed m/s, length, beam, her track's bend 1/m), (how far she
// has come (m), kind, 0, 0); count in uWakeCount.
uniform vec4 uWakeA[${N_WAKE}];
uniform vec4 uWakeB[${N_WAKE}];
uniform vec4 uWakeC[${N_WAKE}];
uniform float uWakeCount;
uniform vec4 uTide[${N_TIDE}]; // the stream's mark: (x, z, size m, strength 0 … 1); count in uTideCount
uniform float uTideCount;
uniform vec4 uRing[${N_RING}]; // rings: (x, z, uTime at birth, strength)
uniform vec4 uRingBound;
uniform vec4 uBodyA;           // the swimming gull: (x, z, heading), (half length, half width, how afloat)
uniform vec4 uBodyB;
varying vec3 vWorld;
varying vec2 vPlanar;
varying vec4 vField;
varying vec4 vAmpA;
varying vec4 vAmpB;
varying vec2 vAir;

float gPx;                     // the pixel's reach on the water (m)
const float TAU = 6.2831853;

// The noise tile laid over 'size' metres; read at the level that suits the pixel, so that it may be read in any branch.
vec4 tile(vec2 m, float size) { return textureLod(uTile, m / size, log2(max(gPx * 256.0 / size, 1.0))); }
// The ripples in the tile, at the level this pixel can show without shimmer.
vec4 rippleTile(vec2 uv, float size, float foot) { return textureLod(uRipple, uv, log2(max(foot * 256.0 / size, 1.0))); }
float reach(vec2 dir, vec2 dx, vec2 dy) { return max(abs(dot(dir, dx)) + abs(dot(dir, dy)), 1e-4); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// The sky as it is drawn (skyDome.ts), seen in a surface this rough (the slopes' spread): its colour, the glare round the sun, its clouds.
vec3 skyIn(vec3 r, float rough) {
  float up = max(r.y, 0.0);
  float t = 0.5 + 0.5 * dot(r.xz, uAirSun.xy) / max(length(r.xz), 1e-3);
  float t2 = t * t;
  vec3 low = mix(uAirAway, uAirToward, t2) * ${glf(1 / AIR_SHARE)};
  vec3 glow = uAirGlow * (${glf(1 / AIR_SHARE)} * t2 * t2);
  vec3 sky = mix(uZen, low, exp(-up * ${glf(SKY_FALL)})) + glow * exp(-up * ${glf(GLOW_FALL)});
  if (uCloud.y < 0.99 && uCloud.x > 0.0) {
    float inv = 1.0 / (up + 0.055);
    float n = textureLod(uTile, r.xz * (inv * ${glf(CLOUD_TURN)}) + uCloudAt, 3.5 + 9.0 * rough).r; // handoff: (skies) at the sky's own place
    float in_ = smoothstep(-0.12 - rough, 0.22 + rough, n - (1.0 - uCloud.x));
    // handoff: (skies) the layer ends there in the sky too: far water has the clouds' mean, not streaks of them. (the lead, O-94) Sooner than the sky's
    // own end, 1.8 to 5 for 3 to 9: looked along, a breezy sea drew each small cloud as a hard pale streak, and read as a mirror again.
    in_ = mix(in_, 0.8 * uCloud.x, smoothstep(1.8, 5.0, inv));
    sky = mix(sky, mix(uShade, uLit, 0.35 + 0.3 * in_), in_ * exp(-inv * 0.05) * (1.0 - uCloud.y));
  }
  if (uCloud.y > 0.01) {
    float n = textureLod(uTile, r.xz / (up + 0.12) * 0.075 + uCloudAt * 0.6, 3.2 + 6.0 * rough).r;
    sky *= mix(1.0, mix(1.0, 0.72 + 0.56 * n, smoothstep(0.0, 0.25, up)), uCloud.y);
  }
  return mix(sky, low * ${glf(AIR_SHARE)}, uCloud.z);
}

// How much the surface mirrors at this look (c: the cosine of the look off the drawn normal), its undrawn slopes spread by
// s: Schlick's law averaged over the slopes (Bruneton and others, 2010).
float mirrorShare(float c, float s) {
  return 0.02 + 0.98 * pow(1.0 - c, 5.0 * exp(-2.69 * s)) / (1.0 + 22.7 * pow(s, 1.5));
}

// The light of a lamp in the sky, or on a quay, off the slopes no pixel shows (Cox and Munk's glitter): how many of the
// facets here are tilted to throw it at the eye. n: the drawn normal; s2: the slopes' variance; the light's strength is on
// a card square to it.
float glitter(vec3 n, vec3 v, vec3 l, float s2) {
  vec3 h = normalize(l + v);
  float hn = max(dot(h, n), 1e-3);
  float v2 = 0.5 * s2;          // along one axis, half of it
  float tan2 = (1.0 - hn * hn) / (hn * hn);
  float f = 0.02 + 0.98 * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  return f * exp(-tan2 / (2.0 * v2)) / (TAU * v2 * 4.0 * max(dot(n, v), 0.06) * hn * hn * hn * hn);
}

void main() {
  // Only tidal water and its banks: low ground inland (below the tide but not connected) stays dry.
  // Distance into the water from its edge (m); far out at sea, off the mask.
  // Gull Britannia: (proof3) dry ground is let through whole at the end, and is not a discard: with one anywhere in the
  // program a renderer may not ask whether a pixel is hidden before it works it out, and the river that lies under the town
  // was worked out in full in every street, a fifth of a frame and more.
  bool dry = false;
  float inWater = 60.0;
  if (uMaskBox.z > 0.0) {
    vec2 muv = (vec2(vWorld.x, -vWorld.z) - uMaskBox.xy) / uMaskBox.zw;
    if (muv.x > 0.0 && muv.y > 0.0 && muv.x < 1.0 && muv.y < 1.0) {
      inWater = textureLod(uMask, muv, 0.0).r * 127.5 - 64.0;
      dry = inWater < -${MASK_MARGIN_M.toFixed(1)};
    }
  }
  // Depth here (m) from the bed grid and the tide; far out of the grid, deep.
  float depthHere = 1e4;
  bool onBed = false;
  if (uBedBox.z > 0.0) {
    vec2 buv = (vec2(vPlanar.x, -vPlanar.y) - uBedBox.xy) / uBedBox.zw;
    if (buv.x > 0.0 && buv.y > 0.0 && buv.x < 1.0 && buv.y < 1.0) {
      depthHere = uWaterLevel - (${BED_MIN.toFixed(1)} + textureLod(uBed, buv, 0.0).r * ${(BED_MAX - BED_MIN).toFixed(1)});
      onBed = true;
    }
  }
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 viewDir = toEye / dist;
  // The pixel's steps across the water (m): the finest detail it can show, in each direction.
  vec2 pdx = dFdx(vPlanar);
  vec2 pdy = dFdy(vPlanar);
  float pLong = max(length(pdx), length(pdy));
  float pShort = min(length(pdx), length(pdy));
  // Close to a low eye the footprint is the pixel's short side: at a swimming gull's grazing view the long side runs
  // metres out along the line of sight and would fade every ripple within a few metres of the bill.
  float footK = (1.0 - smoothstep(4.0, 14.0, cameraPosition.y)) * (1.0 - smoothstep(8.0, 45.0, dist));
  float foot = mix(max(pShort, 0.35 * pLong), max(pShort, 0.3 * pLong), footK);
  gPx = max(pShort, 0.25 * pLong);
  // How far out to sea (0 in the river, 1 in the Range): clearer, bluer water, and the swell.
  float sea = smoothstep(560.0, 1050.0, vPlanar.y);

  // ---------------------------------------------------------------- the wind on it
  // Gust patches, a hundred metres and more across, drawn out along the wind and running down it at half its speed, with a
  // torn edge; the game's own gusts (vAir.x); the lee of the land.
  vec2 wperp = vec2(-uWindTo.y, uWindTo.x);
  vec2 gq = vPlanar - uWindTo * uTime * (0.4 + 0.45 * uWindSpeed) * uDrift;
  gq = vec2(dot(gq, uWindTo) * 0.5, dot(gq, wperp));
  float gust = smoothstep(0.26, 0.8, tile(gq, 930.0).r * 0.62 + tile(gq + 70.0, 610.0).g * 0.38);
  float puff = vAir.x;
  // Slicks: long, meandering lanes drawn out along the stream (the tide lines, where the surface film gathers) and drifting with it:
  // smooth, so they mirror the shore; fewer as the wind gets up.
  float streamSp = length(uCurrent);
  vec2 sdir = streamSp > 0.08 ? uCurrent / streamSp : uWindTo;
  vec2 sperp = vec2(-sdir.y, sdir.x);
  vec2 sq = vPlanar - uCurrent * uTime * uDrift;
  float sa = dot(sq, sperp);
  float sb = dot(sq, sdir);
  vec4 wander = tile(vec2(sb, sa * 0.35 + 311.0), 1700.0);
  sa += 85.0 * (wander.r - 0.5) + 16.0 * (tile(sq, 480.0).g - 0.5);
  vec4 laneT = tile(vec2(sb * 0.2, sa), 1250.0);
  float laneW = mix(0.035, 0.1, wander.g) + min(gPx * 0.0012, 0.1);
  float slick = (1.0 - smoothstep(0.35 * laneW, laneW, abs(laneT.r - 0.5))) * smoothstep(0.34, 0.62, tile(vec2(sb * 0.45, sa) + 97.0, 1400.0).r) * min(0.05 / laneW, 1.0);
  float windK = clamp(uWindSpeed / 9.0, 0.0, 1.0);
  slick *= (1.0 - 0.75 * gust) * (1.0 - 0.55 * windK * windK) * smoothstep(3.0, 22.0, inWater) * (1.0 - 0.8 * sea);
  float lee = max(vAir.y, 0.75 * (1.0 - smoothstep(1.0, 22.0, inWater)));
  float airHere = uWindSpeed * mix(0.3, 1.45, gust) * (1.0 + 0.7 * puff) * (1.0 - 0.72 * lee);

  // ---------------------------------------------------------------- wakes and the stream's marks
  vec2 g = vec2(0.0);          // slopes added to the drawn surface
  float white = 0.0;           // churned water
  float calmed = 0.0;          // the lane a wake leaves
  float signal = 0.0;          // File 9's feather: seen from 60 m up at dusk, whatever the sky in the water
  for (int i = 0; i < ${N_WAKE}; i++) {
    if (float(i) >= uWakeCount) break;
    vec4 wa = uWakeA[i];
    vec4 wb = uWakeB[i];
    vec4 wc = uWakeC[i];
    vec2 d = vPlanar - wa.xy;
    vec2 side = vec2(-wa.w, wa.z);
    float fore = dot(d, wa.zw);
    float x = 0.5 * wb.y - fore;                  // aft of her stem
    float gone = min(wc.x + wb.y, 60.0 + 65.0 * wb.x); // how far back her track goes
    if (x < -4.0 || x > gone) {
      // A chain ferry's chains rise out of the water ahead of her and go down astern: two lines of broken water.
      if (wc.y > 1.5 && x < 0.0 && x > -16.0) {
        float cl = abs(abs(dot(d, side)) - 0.42 * wb.z);
        white += 0.5 * (1.0 - smoothstep(0.1, 0.45, cl)) * (1.0 + x / 16.0) * smoothstep(0.35, 0.7, tile(vPlanar + uTime * 0.3 * wa.zw, 9.0).g);
      }
      continue;
    }
    float lat = dot(d, side) - 0.5 * wb.w * x * x;
    float ac = abs(lat);
    float half_ = 0.5 * wb.z;
    if (ac > 0.42 * max(x, 0.0) + half_ + 3.0) continue;
    float spd = clamp(wb.x / 3.0, 0.0, 1.3);
    float astern = x - wb.y;
    float back = max(x, 0.0);
    float tail = 1.0 - smoothstep(0.55 * gone, gone, x);
    // Kelvin's pattern: the waves that stand still to her, inside 19.5 degrees either side whatever her speed. Two families cross
    // there, the transverse ones square to her track and the diverging ones that make the arms; where they meet, at the
    // edge, they are highest. Each has its own angle (its tangent, t), and its length goes with the square of her speed.
    float ko = 9.81 / max(wb.x * wb.x, 0.35);
    float y = max(ac - 0.35 * half_ * smoothstep(0.0, wb.y, x), 0.02);
    float dq = back * back - 8.0 * y * y;
    float edge = smoothstep(-0.16, 0.05, dq / max(back * back, 0.5));
    if (edge > 0.0 && back > 0.4) {
      float root = sqrt(max(dq, 0.0));
      float tT = (back - root) / (4.0 * y);
      float tD = min((back + root) / (4.0 * y), 2.6);
      float hT = 1.0 + tT * tT;
      float hD = 1.0 + tD * tD;
      float fall = tail / sqrt(1.0 + 0.14 * back / max(wb.x, 0.5));
      float cusp = exp(-max(dq, 0.0) / (0.3 * back * back + 1.0));
      float aT = 0.085 * fall * (0.35 + 0.65 * cusp) * edge * (1.0 - smoothstep(0.1, 0.32, foot * ko * hT / TAU)) * smoothstep(0.0, 0.6 * wb.y, back);
      float aD = 0.21 * fall * (0.25 + 0.75 * cusp) * edge * (1.0 - smoothstep(0.1, 0.32, foot * ko * hD / TAU)) * exp(-0.16 * tD * tD * tD);
      float cT = cos(ko * sqrt(hT) * (back - y * tT));
      float cD = cos(ko * sqrt(hD) * (back - y * tD));
      float sg = lat < 0.0 ? 1.0 : -1.0;
      vec2 aft = -wa.zw;
      g += min(spd, 1.0) * (aT * cT * (aft + side * sg * tT) / sqrt(hT) + aD * cD * (aft + side * sg * tD) / sqrt(hD));
      // The first of the arms break: white on their crests, close to her.
      white += spd * cusp * edge * smoothstep(0.1, 0.9, cD) * 0.75 * exp(-back / (1.1 * wb.y + 2.0 * wb.x)) * smoothstep(0.25, 0.6, tile(vPlanar, 14.0).g);
      calmed += 0.25 * edge * tail * spd * (1.0 - smoothstep(0.0, 90.0, x));
    }
    // What her screw or her paddles churn: white close to, lace after, and long after that a lane of flattened water.
    float aftS = max(astern, 0.0);
    float mid = wc.y > 0.5 && wc.y < 1.5 ? min(ac, abs(ac - 0.9 * half_)) : ac;
    float coreW = 0.34 * wb.z + 0.045 * aftS + 0.25;
    float core = exp(-pow(mid / coreW, 2.0)) * smoothstep(-0.6, 0.8, astern);
    vec4 torn = tile(vPlanar + vec2(3.0 * float(i), 0.0), 23.0);
    // Torn into lines along her track, and those into rags.
    float lace = smoothstep(0.3, 0.85, tile(vec2(back * 0.3, lat) + 5.0 * float(i), 17.0).r * 0.55 + tile(vPlanar.yx, 9.0).r * 0.45);
    float age = astern / (8.0 + 11.0 * wb.x);
    white += spd * core * tail * (exp(-age * 2.6) * (0.5 + 0.6 * lace) + 0.35 * exp(-age * 0.8) * lace * lace);
    g += (rippleTile(vPlanar / 9.0, 9.0, foot).rg - 0.5) * (0.5 * spd * core * exp(-age));
    float laneHalf = 0.5 * wb.z + 0.05 * aftS;
    float inLane = (1.0 - smoothstep(0.7, 1.15, ac / laneHalf)) * smoothstep(0.0, 6.0, astern) * tail;
    calmed += inLane * min(spd * 1.4, 1.0);
    // The lane's two edges are drawn by what gathers there.
    white += 0.16 * spd * tail * exp(-pow((ac / laneHalf - 1.0) / 0.16, 2.0)) * smoothstep(4.0, 20.0, astern) * exp(-aftS / 90.0) * smoothstep(0.55, 0.9, torn.g);
    if (wc.y > 2.5) {
      float tube = astern + 0.6 * wb.y;       // (from the periscope itself)
      float run = max(tube, 0.0);
      float arms = exp(-pow((ac - 0.354 * run - 0.2) / (0.55 + 0.035 * run), 2.0)) * (1.0 - smoothstep(0.0, 60.0, run));
      signal += smoothstep(-1.0, 0.4, tube) * (0.55 * arms + 0.6 * exp(-pow(ac / (0.45 + 0.03 * run), 2.0) - run / 14.0)) * (0.55 + 0.6 * lace);
      continue;
    }
    // Against her sides, and thrown off her stem.
    float hullR = length(vec2((fore + 0.1 * wb.y) / (0.5 * wb.y + 0.9), ac / (half_ + 0.7)));
    white += 0.7 * spd * smoothstep(0.75, 1.0, hullR) * (1.0 - smoothstep(1.0, 1.35, hullR)) * smoothstep(-0.7 * wb.y, 0.35 * wb.y, fore) * (0.4 + 0.6 * lace);
  }
  calmed = min(calmed, 1.0);
  // The stream's mark: broken water under the down-stream side of each moored boat, buoy and pile, and a smooth tail after
  // it, longer as the stream runs harder, none at slack water.
  float tideMark = 0.0;
  for (int i = 0; i < ${N_TIDE}; i++) {
    if (float(i) >= uTideCount) break;
    vec4 tm = uTide[i];
    vec2 d = vPlanar - tm.xy;
    float al = dot(d, sdir);
    float ac = abs(dot(d, sperp));
    float tl = tm.z * (1.0 + 1.5 * tm.w);
    if (al < -tm.z || al > 2.0 * tl || ac > tm.z + 0.3 * max(al, 0.0)) continue;
    float w = 0.2 * tm.z + 0.05 * max(al, 0.0);
    float v = exp(-pow((ac - 0.2 * max(al, 0.0) - 0.3 * tm.z) / w, 2.0));
    float dead = 1.0 - smoothstep(0.0, tl, al);
    tideMark += tm.w * dead * v * 0.8;
    // The V's two lines are small standing ripples.
    g += tm.w * dead * v * 0.12 * cos(TAU * (ac - 0.25 * al) / 0.55) * (1.0 - smoothstep(0.1, 0.25, foot)) * sperp;
    calmed = max(calmed, 0.7 * tm.w * exp(-pow(ac / (0.4 * tm.z), 2.0)) * smoothstep(-0.5 * tm.z, 0.2 * tm.z, al) * (1.0 - smoothstep(tl, 2.0 * tl, al)));
  }
  tideMark = min(tideMark, 1.0);

  // ---------------------------------------------------------------- the surface
  // The slopes the wind puts on the water (mean square, Cox and Munk's law for a clean sea, less on a sheltered river),
  // most of it too fine to draw. What a pixel cannot show goes into the spread of what it mirrors: no shimmer, no rows.
  float s2 = min(${glf(RUFFLE.still)} + ${glf(RUFFLE.perMs)} * airHere, ${glf(RUFFLE.most)});
  s2 *= (1.0 - 0.85 * slick) * (1.0 - 0.8 * calmed);
  s2 += 0.02 * tideMark + 0.0012 * min(uRain, 8.0);
  // The chop: the eight trains the sea's own mesh rides on.
  vec3 n = vec3(0.0, 1.0, 0.0);
  float q = crestQ(vField);
  float jac = 1.0;
  float h = 0.0;
  float lost = 0.0;
  // Each train's slope waxes and wanes from place to place, so the chop does not lie in long, even rows across the river.
  vec4 gm = tile(vPlanar, 640.0);
  // And their fronts are bent, by less than half their length over a few of them: eight straight trains drew a lattice.
  vec2 bentAt = vPlanar + min(0.4 * vField.y, 3.0) * (tile(vPlanar, 26.0 * clamp(vField.y, 2.0, 16.0)).rg - 0.5) * 2.0;
  for (int i = 0; i < ${N_COMP}; i++) {
    float lambda = uComp[i].z;
    float a = i < 4 ? vAmpA[i] : vAmpB[i - 4];
    float k = TAU / lambda;
    float slope = k * a;
    float fade = 1.0 - smoothstep(lambda * 0.05, lambda * 0.28, max(reach(uComp[i].xy, pdx, pdy), foot));
    lost += 0.5 * slope * slope * (1.0 - 0.64 * fade);
    if (fade <= 0.0) continue;
    float ph = phaseOf(i, bentAt);
    float qi = min(q / (k * max(a, 1e-4) * ${N_COMP}.0), 1.0);
    float c = cos(ph);
    float s = sin(ph);
    float m = i == 0 || i == 3 || i == 5 ? gm.r : (i == 1 || i == 6 ? 1.0 - gm.r : (i == 2 || i == 7 ? gm.g : 1.0 - gm.g));
    float gv = 0.8 * mix(0.35, 1.65, m) * fade;
    n.xz -= uComp[i].xy * (slope * c * gv);
    n.y -= qi * slope * s * gv;
    jac -= qi * slope * s * ${N_COMP}.0 * 0.5 * fade;
    h += a * s;
  }
  // Out past the castles a long low swell comes in from the sea (drawn by its slopes alone: nothing afloat moves on it).
  if (sea > 0.0) {
    vec2 sd1 = vec2(-0.42, -0.9075);
    vec2 sd2 = vec2(-0.22, -0.9755);
    float sets = 0.35 + 1.3 * tile(vPlanar - sd1 * uTime * 5.0 * uDrift, 2600.0).r;
    float w1 = TAU / 74.0;
    float w2 = TAU / 47.0;
    float seen = sea * sets * (1.0 - smoothstep(8.0, 26.0, gPx));
    n.xz -= sd1 * (seen * 0.034 * cos(w1 * dot(sd1, vPlanar) - sqrt(9.81 * w1) * uTime * uDrift + 2.2 * gm.r));
    n.xz -= sd2 * (seen * 0.022 * cos(w2 * dot(sd2, vPlanar) - sqrt(9.81 * w2) * uTime * uDrift + 1.7 * gm.g));
  }
  // The ripples: one tile of short-crested waves laid down at two sizes (three with detailed water), each turned a little from the
  // wind and running at its own waves' pace. Its smaller copies are flat, so far off it fades of itself.
  vec2 wq = vec2(dot(vPlanar - uCurrent * uTime, uWindTo), dot(vPlanar - uCurrent * uTime, wperp));
  vec2 bend = 1.1 * (gm.gr - 0.5);
  vec2 r1 = rippleTile(turn(0.33) * (wq + bend) / 6.3 - vec2(uTime * ${glf(0.5 * RUFFLE.pace / 6.3)}, 0.0), 6.3, foot).rg * 2.0 - 1.0;
  vec2 r2 = rippleTile(turn(-0.41) * (wq - bend) / 23.0 - vec2(uTime * ${glf(1.0 * RUFFLE.pace / 23)}, 0.0), 23.0, foot).rg * 2.0 - 1.0;
  vec2 rip = ${glf(RUFFLE.slope)} * (r1 * turn(0.33) * 0.42 + r2 * turn(-0.41) * 0.36);
  float shown = 0.18 * (1.0 - smoothstep(0.1, 0.6, foot)) + 0.13 * (1.0 - smoothstep(0.35, 2.2, foot));
#ifdef WATER_HIGH
  vec2 r3 = rippleTile(turn(0.9) * wq / 2.3 - vec2(uTime * ${glf(0.22 * RUFFLE.pace / 2.3)}, 0.0), 2.3, foot).rg * 2.0 - 1.0;
  rip += ${glf(RUFFLE.slope)} * 0.24 * (r3 * turn(0.9));
  shown += 0.058 * (1.0 - smoothstep(0.04, 0.24, foot));
#endif
  float amp = sqrt(s2) * ${glf(SLOPE_UNIT)};
  rip *= amp;
  g += uWindTo * rip.x + wperp * rip.y;
  float left2 = s2 * (1.0 - ${glf(RUFFLE.slope * RUFFLE.slope)} * shown) + lost;
  // Rings spreading from a gull's landing, paddling, take-off and swimming: a short train of ripples running out at half a
  // metre a second, weakening as it spreads; at 0.3 of the pace under reduced motion.
  float ringPx = mix(0.35 * pLong, 0.35 * pShort, footK);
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
      float a = rg.w * env * exp(-0.75 * age) / sqrt(1.0 + 2.0 * rl);
      g -= rd / max(rl, 1e-3) * (0.32 * a * cos(TAU * x / (0.16 + 0.07 * age)));
      ringFoam += rg.w * exp(-x * x / (0.25 * w * w)) * exp(-2.5 * age);
    }
  }
  // Rain: a ring for every drop, close to.
  if (uRain > 0.05 && foot < 0.1) {
    float seen = (1.0 - smoothstep(0.03, 0.1, foot)) * min(uRain, 6.0) / 6.0;
    for (int k = 0; k < 2; k++) {
      vec2 rp = (vPlanar + float(k) * 0.37) / 0.55;
      vec2 cell = floor(rp);
      float hs = fract(sin(dot(cell, vec2(127.1, 311.7)) + float(k) * 9.1) * 43758.5453);
      float t = fract(uTime * uDrift * (0.9 + 0.5 * hs) + hs * 7.0);
      vec2 rd = fract(rp) - 0.5 - 0.3 * (vec2(fract(hs * 57.0), fract(hs * 113.0)) - 0.5);
      float rl = length(rd);
      float x = rl - 0.33 * t;
      g -= rd / max(rl, 1e-3) * (0.5 * seen * (1.0 - t) * exp(-x * x / 0.0016) * cos(x * 95.0));
    }
  }
  // The swimming gull's own contact: a thin bright line where the surface bends up to her feathers, a darker ring outside
  // it and a small standing ripple from her paddling.
  float bodyLine = 0.0;
  float bodyDark = 0.0;
  if (uBodyB.z > 0.0) {
    vec2 bd = vPlanar - uBodyA.xy;
    vec2 bl = vec2(dot(bd, uBodyA.zw), dot(bd, vec2(-uBodyA.w, uBodyA.z))) / uBodyB.xy;
    float br = length(bl);
    float bx = (br - 1.0) * mix(uBodyB.y, uBodyB.x, abs(bl.x) / max(br, 1e-3));
    if (bx < 1.5 && bx > -0.3) {
      float bk = uBodyB.z * (1.0 - smoothstep(0.0, 0.03, ringPx));
      bodyLine = bk * exp(-bx * bx / 0.0009);
      bodyDark = bk * exp(-max(bx, 0.0) / 0.12) * smoothstep(-0.02, 0.03, bx);
      g -= bd / max(length(bd), 1e-3) * (0.12 * bk * exp(-max(bx, 0.0) / 0.35) * sin(40.0 * bx - uTime * 7.0 * uDrift)) * smoothstep(0.0, 0.05, bx);
    }
  }
  n = normalize(n + vec3(g.x, 0.0, g.y));
  float spread = sqrt(left2);

  // ---------------------------------------------------------------- what it mirrors
  float look = clamp(dot(n, viewDir), 0.0, 1.0);
  float fres = mirrorShare(max(look, 0.012), 0.707 * spread);
  vec3 rr = reflect(-viewDir, n);
  rr.y = abs(rr.y); // a ray thrown down off a steep facet meets another wave and then the sky
  // The facets that show at a glance are those that lean towards the eye: they mirror the sky higher up than the horizon.
  vec3 skyRay = normalize(rr + vec3(0.0, ${glf(RUFFLE.lift)} * spread * (1.0 - rr.y), 0.0));
  vec3 mirrored = skyIn(skyRay, spread);
  if (uSkylineOn > 0.0) {
    float az = atan(rr.x, -rr.z) * 0.15915494;
    vec4 sk = textureLod(uSkyline, vec2(az + ${(0.5 / SKYLINE_N).toFixed(6)}, 0.25), 0.0);
    float tanEl = rr.y / max(length(rr.xz), 1e-3);
    float skyTan = sk.r * ${SKYLINE_TAN_MAX.toFixed(2)};
    // The hills' image: long and soft towards the eye, longer and thinner as the water roughens; never an edge across the river.
    float land = (1.0 - smoothstep(0.7 * skyTan - 0.004, skyTan + 0.02 + (0.5 + 2.4 * skyTan) * spread, tanEl)) * smoothstep(0.004, 0.02, sk.r);
    land *= 1.0 - 0.62 * smoothstep(0.05, 0.24, spread);
    float shoreD = sk.b * sk.b * ${SKYLINE_DIST_MAX.toFixed(1)};
    vec3 lc = mix(vec3(0.034, 0.05, 0.02), vec3(0.3, 0.275, 0.235), sk.g) * uSide;
    // A hill is darker at its foot (the trees' shade, the wet foreshore) than at its crest against the sky.
    lc *= mix(0.6, 1.15, smoothstep(0.0, max(skyTan, 0.01), tanEl));
    vec3 leftL;
    vec3 addsL = airLight(rr * shoreD, uFogDensity * shoreD, leftL);
    mirrored = mix(mirrored, lc * leftL + addsL * (1.0 - leftL), land);
    // The near shore (row 1): a basin's own quay, the wall beside a swimming gull. Read as the two directions either side,
    // each with its own distance and height, and their two images cross-faded (one image at a blended distance swept a hard
    // curved edge over open river). It thins out for a shore over 60 m off: the far shore's row does that work.
    float dp = length(vPlanar - cameraPosition.xz);
    float camHn = max(cameraPosition.y, 0.05);
    float xk = az * ${SKYLINE_N.toFixed(1)};
    float k0 = floor(xk);
    float fk = xk - k0;
    float openW = smoothstep(3.0, 15.0, inWater);
    float soft = 0.006 + 0.1 * spread;
    vec3 accC = vec3(0.0);
    float accW = 0.0;
    for (int j = 0; j < 2; j++) {
      vec4 sn = textureLod(uSkyline, vec2((k0 + float(j) + 0.5) * ${(1 / SKYLINE_N).toFixed(6)}, 0.75), 0.0);
      if (sn.a > 0.5) {
        float nearD = max(sn.b * sn.b * ${SKYLINE_NEAR_DIST_MAX.toFixed(1)}, 1.0);
        float wq2 = (j == 0 ? 1.0 - fk : fk) * (1.0 - smoothstep(60.0, 160.0, nearD));
        float within = 1.0 - smoothstep(nearD - mix(-0.3, 0.15 * nearD, openW), nearD + 1.5, dp);
        float footTan = camHn / nearD;
        float topTan = (sn.r * ${SKYLINE_NEAR_H_MAX.toFixed(1)} + camHn) / nearD;
        float landN = (1.0 - smoothstep(topTan - soft, topTan + 0.01 + 0.7 * spread, tanEl)) * within * wq2;
        vec3 ln = mix(vec3(0.04, 0.055, 0.025), vec3(0.32, 0.3, 0.26), sn.g) * uSide;
        // A wet, dark foot at the waterline, the face above it lighter.
        ln *= mix(0.3, 1.0, smoothstep(footTan, footTan + 0.3 * (topTan - footTan) + 0.01, tanEl));
        accC += ln * landN;
        accW += landN;
      }
    }
    mirrored = mix(mirrored, accC / max(accW, 1e-4), min(accW, 1.0) * (1.0 - 0.5 * smoothstep(0.08, 0.26, spread)));
    // The waterfront's windows, after dark: a faint warm glow in the foot of the built shore's image (each lamp of the
    // quays has its own streak, below).
    if (uNight > 0.01) mirrored += vec3(1.0, 0.66, 0.33) * (0.05 * uNight * sk.g * land * (0.4 + 1.2 * tile(vPlanar + vec2(uTime, -uTime) * 0.2 * uDrift, 90.0).g) * (1.0 - smoothstep(0.3 * skyTan, skyTan, tanEl)));
  }
#ifdef PLANAR_REFLECT
  // Calm water mirrors the shore, the boats and the sky. Each facet throws the eye a different way, and far more up and down
  // the picture than across it: so the image is drawn out in long upright smears, five readings down it, and shaken
  // sideways only by the ripples that are drawn. It goes as the wind ruffles the surface.
  if (uReflectOn > 0.0) {
    vec4 rp = uReflectMatrix * vec4(vPlanar.x, 0.0, vPlanar.y, 1.0);
    vec2 ruv = rp.xy / rp.w + n.xz * vec2(0.45, 0.9) * (1.0 / (1.0 + dist * 0.03));
    float lod = clamp(log2(1.0 + 46.0 * spread), 0.0, 4.0);
    float sv = 0.004 + 0.42 * spread;
    vec3 m = vec3(0.0);
    for (int j = 0; j < 5; j++) {
      float o = float(j) - 1.5;
      m += textureLod(uReflect, clamp(ruv + vec2(0.0, o * sv * 0.5), vec2(0.001), vec2(0.999)), lod).rgb * (j == 1 || j == 2 ? 0.26 : 0.16);
    }
    float share = uReflectOn * (1.0 - smoothstep(0.12, 0.5, vField.x)) * ${glf(RUFFLE.mirror)} * (1.0 - smoothstep(0.05, ${glf(RUFFLE.gone)}, spread));
    share *= smoothstep(0.0, 0.04, ruv.y) * smoothstep(1.0, 0.96, ruv.y);
    mirrored = mix(mirrored, m, share);
  }
#endif
  // Close under a bank or a wall the sky's lower part is behind it.
  mirrored *= 1.0 - 0.3 * (1.0 - smoothstep(0.3, 7.0, inWater)) * (1.0 - sea);

  // ---------------------------------------------------------------- what is seen in it
  // The river's own colour: the share of the daylight that the water gives back (measured remote-sensing figures for
  // turbid estuaries, clear shelf seas; E): grey-green in the channel, brown-green over the mud by the banks, clearer and
  // bluer past the castles; with the clouds of silt that a tide lifts.
  float silt = tile(sq, 760.0).r - 0.5;
  float bank = clamp((1.0 - smoothstep(5.0, 75.0, inWater + 40.0 * silt)) + 0.35 * silt, 0.0, 1.0);
  vec3 give = mix(${glv(GIVES.channel)}, ${glv(GIVES.bank)}, bank * 0.85);
  give = mix(give, ${glv(GIVES.sea)}, sea);
  // Gull Britannia: (trifles) a cloud's shadow on it: the sun's share of the light in the water, and its glitter.
  float cloudK = uCloudShade.z > 0.0 ? cloudLeft(vPlanar, dist) : 1.0;
  vec3 body = give * (1.0 + 0.3 * silt) * uDown * mix(1.0, cloudK, 0.75);
  // The face of a ripple turned to the sun lets more light in than its back.
  vec3 sunTo = normalize(uSunDir);
  body *= clamp(1.0 + 0.9 * (dot(n, sunTo) - sunTo.y), 0.75, 1.3);
  // Light through the thin crest of a steep wave, looking towards the sun through it.
  float steep = smoothstep(0.02, 0.08, vField.w);
  float crestTop = smoothstep(0.2, 0.9, h / max(vField.x * 0.5, 0.02));
  float towardSun = pow(max(dot(-viewDir, sunTo), 0.0), 3.0);
  body += vec3(0.02, 0.05, 0.04) * (uDown * (0.25 + 1.2 * towardSun) * crestTop * steep);
  // The bed through it: the light goes down and comes back, and loses blue and red before green. What is drawn under the
  // water (the mud, a slip, a wall's foot) is let through by that much ('through': the blending does it).
  vec3 pass = vec3(0.0);
  if (onBed && depthHere < 5.0) {
    float down = max(depthHere, 0.0) * (1.1 + 1.0 / sqrt(max(1.0 - 0.565 * (1.0 - look * look), 0.1)));
    pass = exp(-down * mix(vec3(1.25, 0.85, 1.3), vec3(0.6, 0.3, 0.3), sea)) * (1.0 - smoothstep(3.0, 5.0, depthHere));
  }
  body *= 1.0 - pass;
  float keep = 1.0 - fres;
  vec3 col = mirrored * fres + body * keep;

  // ---------------------------------------------------------------- the sun, the moon and the lamps on it
  float glintS2 = max(left2, 0.0016);
  float sunG = glitter(n, viewDir, sunTo, glintS2);
  // The glitter is made of the ripples: far off, broken into them by the tile, so that it is a path of lights and not a sheen.
  float broken = mix(1.0, 0.45 + 1.5 * tile(vPlanar.yx - uWindTo * uTime * 0.6, 34.0 + 0.1 * dist).g * tile(vPlanar, 120.0).g * 2.0, 0.65);
  col += uSunLight * (min(sunG * broken, 2.4) * cloudK);
  if (uMoon > 0.01) {
    // (File 6's moon: its column of glints keeps its width, whatever the ruffle.)
    float mg = glitter(n, viewDir, normalize(uMoonDir), clamp(left2, 0.003, 0.03));
    col += vec3(0.62, 0.74, 1.0) * (uMoon * 0.05 * min(mg * broken, 5.0));
  }
  if (uLampsOn > 0.0) {
    // Each lamp of the quays lays a streak towards the eye, by the same law as the sun: the map says which is the brightest
    // on this bearing.
    vec2 away = vPlanar - cameraPosition.xz;
    vec2 flat_ = away / max(length(away), 1e-3);
    float bearing = atan(away.x, -away.y) * 0.15915494;
    for (int j = 0; j < 2; j++) {
      vec4 lt = textureLod(uLamps, vec2(bearing, j == 0 ? 0.25 : 0.75), 0.0);
      if (lt.w <= 0.0) continue;
      vec3 to = vec3(uLampsAt.x + lt.x - vPlanar.x, lt.y - uWaterLevel, uLampsAt.y + lt.z - vPlanar.y);
      float d2 = dot(to, to);
      // (Only water this side of the lamp.)
      float before = smoothstep(0.0, 4.0, dot(to.xz, flat_));
      vec2 toLamp = normalize(uLampsAt + lt.xz - cameraPosition.xz);
      float off = 1.0 - smoothstep(0.0, ${glf(LAMP_WIDE)}, abs(toLamp.x * flat_.y - toLamp.y * flat_.x));
      before *= off * off * step(0.0, dot(toLamp, flat_));
      float lg = glitter(n, viewDir, to * inversesqrt(d2), clamp(left2, 0.003, 0.014));
      col += vec3(1.0, 0.7, 0.38) * (uLampsOn * lt.w / max(d2, 30.0) * before * min(lg * broken * broken, 30.0));
    }
  }

  // ---------------------------------------------------------------- foam
  // Whitecaps: foam on compressed crests, as much as the modelled cover, broken up and streaked downwind. None in a light
  // air, scattered white horses at about 10 kn, frequent from 15 kn, many at 20 kn and more.
  float near = exp(-dist / 450.0);
  float cover = clamp((sqrt(vField.z) - 0.02) * 5.0, 0.0, 0.9);
  float gale = smoothstep(9.0, 15.0, uWindSpeed); // (m/s)
  float crest = smoothstep(0.85, 0.15, jac) * smoothstep(0.0, 0.5, h / max(vField.x * 0.5, 0.02));
  vec2 along = uComp[4].xy;
  vec2 acrossW = vec2(-along.y, along.x);
  vec4 bk1 = tile(turn(0.65) * vPlanar + along * uTime * 1.1, 47.0);
  float breakup = bk1.g * 0.6 + tile(turn(-1.06) * vPlanar, 11.0).g * 0.4;
  // White horses only on waves long enough to carry them; the river's chop breaks in flecks.
  float longWaves = smoothstep(6.0, 12.0, vField.y);
  // They come in drifts, where the gusts are, not evenly over the water.
  float drift = smoothstep(0.62, 0.95, tile(vPlanar - along * uTime * 1.1 * uDrift, 150.0).r * 0.75 + 0.25 * gust + 0.3 * cover);
  float foam = crest * drift * min(cover * 2.5, mix(0.5, 1.0, longWaves)) * smoothstep(mix(0.55, 0.3, gale), 0.9, breakup);
  // Close to, a small wave's crest does not turn white whole: it breaks into flecks and threads.
  if (foam > 0.0) {
    float torn = tile(vPlanar - along * uTime * 0.6, 3.1).g * 0.55 + tile(turn(0.8) * vPlanar - along * uTime * 0.6, 0.9).g * 0.45;
    foam *= smoothstep(0.42, 0.92, torn) * mix(0.55, 1.0, max(longWaves, gale));
  }
  if (cover > 0.01) {
    // The wind's streaks: long, thin and wandering, in drifts with clear water between.
    vec2 stq = vec2(dot(vPlanar, along) * 0.16, dot(vPlanar, acrossW) + 9.0 * gm.r + 3.0 * bk1.r);
    float streaks = tile(stq, 38.0).g * (0.55 + 0.6 * gm.g);
    foam = max(foam, cover * mix(0.05, 0.36, gale) * drift * smoothstep(0.62, 1.0, streaks) * steep * (1.0 - smoothstep(0.3, 1.2, gPx)));
  }
  if (longWaves * cover > 0.002) {
    vec2 hq = vPlanar - along * uTime * 1.1;
    vec2 hu = vec2(dot(hq, along) * 0.45, dot(hq, acrossW));
    float resolved = 1.0 - smoothstep(0.7, 2.5, gPx);
    float big = tile(hu, 95.0).r * 0.7 + tile(hu + 31.0 - uTime * 0.2, 61.0).g * 0.3;
    float thr = mix(0.9, 0.5, sqrt(clamp(cover * 1.1, 0.0, 1.0)));
    float horse = smoothstep(thr, thr + 0.1, big) * (0.4 + 0.6 * crestTop) * smoothstep(0.15, 0.8, breakup);
    // Far off, their mean cover: a faint whitening with no single patch.
    float farWhite = cover * 0.2 * smoothstep(0.3, 0.8, gm.r);
    foam = max(foam, longWaves * mix(farWhite, horse, resolved));
  }
  // Where the water meets a wall or shelves up a beach: a thin broken line of foam and scum, lapping slowly, and a line of
  // light where the surface climbs the wall. The wash of waves on the shore grows with their height.
  float lapT = uTime * uDrift;
  float atWall = 1.0 - smoothstep(0.2, 0.9, inWater);
  float atBeach = onBed ? (1.0 - smoothstep(0.0, 0.12 + 0.5 * vField.x, depthHere)) * smoothstep(-0.06, 0.0, depthHere) : 0.0;
  if (max(atWall, atBeach) > 0.0) {
    float lapN = tile(vPlanar + vec2(lapT * 0.3, -lapT * 0.22), 21.0).g * 0.7 + 0.3 * (0.5 + 0.5 * sin(lapT * 0.8 + dot(vPlanar, vec2(0.13, 0.19))));
    float fleck = smoothstep(0.45, 0.9, tile(vPlanar + vec2(lapT * 0.07, lapT * 0.05), 6.5).g);
    foam = max(foam, atBeach * smoothstep(0.03, 0.25, vField.x) * smoothstep(0.5, 0.95, lapN) * 0.7);
    foam = max(foam, max(atWall, 0.8 * atBeach) * smoothstep(0.4, 0.85, lapN) * fleck * 0.45 * (0.3 + 0.7 * smoothstep(0.08, 0.4, look)));
  }
  foam = max(foam, clamp(white, 0.0, 1.0));
  foam = max(foam, tideMark * 0.3 * smoothstep(0.3, 0.9, breakup));
  foam = max(foam, 0.6 * bodyLine);
  foam = max(foam, 0.35 * min(ringFoam, 1.0));
  // Off a wall, its shade and the stirred-up water.
  col *= 1.0 - 0.25 * (1.0 - smoothstep(0.3, 4.0, inWater)) * (1.0 - sea);
  col *= 1.0 - 0.35 * bodyDark;
  foam = clamp(foam, 0.0, 1.0) * (0.35 + 0.65 * near);
  col = mix(col, uDown * vec3(0.8, 0.83, 0.82), foam);
  col = mix(col, max(uDown * 0.95, 2.4 * col), min(signal, 0.85));
  float through = dot(pass, vec3(0.25, 0.55, 0.2)) * keep * (1.0 - foam);
  // The bed's own light as the water tints it (greener than it is), against what the one figure of the blending lets by.
  vec3 bedLit = vec3(0.115, 0.1, 0.07) * uDown;
  col = max(col + bedLit * (pass * keep * (1.0 - foam) - through), 0.0);
  // The same air as over the land (src/gull/view/air.ts); what is let through has its own already.
  vec3 airLeft;
  vec3 airAdds = airLight(-toEye, uFogDensity * dist, airLeft);
  col = col * airLeft + airAdds * ((1.0 - airLeft) * (1.0 - through));
#ifdef TONE_MAPPING
  // Straight to the screen: the picture under it is toned already, so the share let through is worked for the display, for
  // a bed of that brightness.
  vec3 shown0 = pow(toneMapping(col), vec3(0.4545));
  float let_ = 0.0;
  if (through > 0.002) {
    vec3 bedShown = pow(toneMapping(bedLit), vec3(0.4545));
    vec3 both = pow(toneMapping(col + bedLit * through), vec3(0.4545));
    let_ = clamp((both.g - shown0.g) / max(bedShown.g, 1e-3), 0.0, 1.0);
  }
  gl_FragColor = vec4(toneMapping(col), let_);
#else
  gl_FragColor = vec4(col, through);
#endif
  if (dry) gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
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

/** Gull Britannia (agent tide): a vessel under way, for her wake (Three.js x, z; see Water.setWakes). */
export interface WakeOf {
  x: number;
  z: number;
  hx: number;
  hz: number;
  speed: number;
  length: number;
  beam: number;
  bend?: number;
  run?: number;
  kind?: number;
}

/** Gull Britannia (agent tide): compass bearings in the picture of the lamps round the eye. */
export const LAMPS_N = 720;
/**
 * For each bearing from (x, z), north round by east, the two lamps that light it most: the way to each (x, height above datum,
 * z) and its strength (0: none). `out` is two rows of LAMPS_N texels.
 */
export function lampCompass(lamps: readonly { e: number; n: number; h: number; power: number }[], x: number, z: number, out: Float32Array): void {
  out.fill(0);
  const most = new Float32Array(LAMPS_N * 2);
  const step = (2 * Math.PI) / LAMPS_N;
  for (const l of lamps) {
    const dx = l.e - x;
    const dz = -l.n - z;
    const d2 = dx * dx + dz * dz;
    if (d2 > LAMP_FAR * LAMP_FAR || d2 < 1) continue;
    const a = Math.atan2(dx, -dz);
    const mid = a / step - 0.5;
    const r = Math.ceil(LAMP_WIDE / step);
    for (let i = Math.floor(mid) - r; i <= mid + r + 1; i++) {
      const off = Math.max(0, 1 - ((Math.abs(i - mid) * step) / LAMP_WIDE) ** 2);
      const w = ((l.power / (d2 + 30)) * off) * off;
      if (!(w > 0)) continue;
      const k = ((i % LAMPS_N) + LAMPS_N) % LAMPS_N;
      const put = (row: number, from?: number) => {
        const o = (row * LAMPS_N + k) * 4;
        if (from !== undefined) {
          out.copyWithin(o, from, from + 4);
          most[LAMPS_N + k] = most[k]!;
          return;
        }
        out[o] = dx;
        out[o + 1] = l.h;
        out[o + 2] = dz;
        out[o + 3] = l.power;
        most[row * LAMPS_N + k] = w;
      };
      if (w > most[k]!) {
        put(1, k * 4);
        put(0);
      } else if (w > most[LAMPS_N + k]!) put(1);
    }
  }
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
  // Gull Britannia (agent tide): the lamps round the eye by compass bearing (setLamps): two rows, the nearest lamp and the next.
  private readonly lampData = new Float32Array(LAMPS_N * 2 * 4);
  private readonly lampTex: THREE.DataTexture;
  private lightNow = 1;

  constructor(sunDir: THREE.Vector3, _fogColor: THREE.Color, fogDensity: number) {
    this.lampTex = new THREE.DataTexture(this.lampData, LAMPS_N, 2, THREE.RGBAFormat, THREE.FloatType);
    this.lampTex.wrapS = THREE.RepeatWrapping;
    this.lampTex.needsUpdate = true;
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
        uSunLight: { value: new THREE.Vector3(3.5, 3.3, 2.9) },
        uDown: { value: new THREE.Vector3(1, 1, 1) },
        uSide: { value: new THREE.Vector3(0.4, 0.4, 0.4) },
        uZen: { value: new THREE.Vector3(0.045, 0.115, 0.3) },
        uLit: { value: new THREE.Vector3(1, 1, 1) },
        uShade: { value: new THREE.Vector3(0.4, 0.45, 0.5) },
        uCloud: { value: new THREE.Vector3() },
        uCloudAt: { value: new THREE.Vector2() },
        uTile: { value: noiseTile() },
        uCloudShade: CLOUDS.uCloudShade,
        uRipple: { value: rippleTexture() },
        uRain: { value: 0 },
        uLamps: { value: this.lampTex },
        uLampsOn: { value: 0 },
        uLampsAt: { value: new THREE.Vector2() },
        uWindTo: { value: new THREE.Vector2(0, -1) },
        uFogDensity: { value: fogDensity },
        ...AIR,
        uPuffs: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)) },
        uMask: { value: null },
        uMaskBox: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBed: { value: null },
        uBedBox: { value: new THREE.Vector4(0, 0, 0, 0) },
        uWaterLevel: { value: 0 },
        uReflect: { value: null },
        uReflectMatrix: { value: new THREE.Matrix4() },
        uReflectOn: { value: 0 },
        // Gull Britannia (agent water): see the fragment shader's declarations.
        uWindSpeed: { value: 5 },
        uDrift: { value: 1 },
        uSkyline: { value: this.skylineTex },
        uSkylineOn: { value: 0 },
        uNight: { value: 0 },
        uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
        uMoon: { value: 0 },
        uWakeA: { value: Array.from({ length: N_WAKE }, () => new THREE.Vector4()) },
        uWakeB: { value: Array.from({ length: N_WAKE }, () => new THREE.Vector4()) },
        uWakeC: { value: Array.from({ length: N_WAKE }, () => new THREE.Vector4()) },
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
      // Gull Britannia (agent tide): what lies under shallow water is let through by the share the shader leaves in alpha. It
      // stays in the opaque list (with the transparent things after it, as before), so `transparent` is not set.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.SrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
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

  /** The wave uniforms (the same objects), for things drawn on the surface that must move with it. */
  get seaUniforms(): Record<'uTime' | 'uComp' | 'uCurrent' | 'uField' | 'uFieldOrigin' | 'uFieldCell', THREE.IUniform> {
    const u = this.material.uniforms;
    return { uTime: u.uTime!, uComp: u.uComp!, uCurrent: u.uCurrent!, uField: u.uField!, uFieldOrigin: u.uFieldOrigin!, uFieldCell: u.uFieldCell! };
  }

  /**
   * Detail: 'high' mirrors the scene (when there is a picture of it: setReflection) and draws the finest ripples; 'low' the
   * sky, the shore's skyline and the larger ripples.
   */
  setDetail(detail: 'low' | 'high'): void {
    const d = this.material.defines as Record<string, unknown>;
    const want = detail === 'high';
    if (!!d.WATER_HIGH === want) return;
    if (want) d.WATER_HIGH = 1;
    else delete d.WATER_HIGH;
    this.setReflection(this.reflectTex);
    this.material.needsUpdate = true;
  }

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

  /** Gull Britannia (agent tide): where the sky's clouds have drifted to (skyDome.ts): the water mirrors them. */
  shareSky(cloudAt: THREE.Vector2): void {
    this.material.uniforms.uCloudAt!.value = cloudAt;
  }

  /** Gull Britannia (agent tide): rain on it (mm an hour). */
  setRain(mmH: number): void {
    this.material.uniforms.uRain!.value = mmH;
  }

  /** Gull Britannia (agent tide): how far the lamps are up, with nothing else of them changed. */
  lampsLevel(on: number): void {
    this.material.uniforms.uLampsOn!.value = on;
  }

  /**
   * Gull Britannia (agent tide): the lamps the water mirrors as seen from (x, z), each a streak towards the eye: worked here into
   * a picture of the compass (LAMPS_N bearings), which holds for each bearing the two lamps nearest to it. `on`: how far they are up.
   */
  setLamps(lamps: readonly { e: number; n: number; h: number; power: number }[], x: number, z: number, on: number): void {
    const u = this.material.uniforms;
    u.uLampsOn!.value = lamps.length ? on : 0;
    if (!(on > 0) || !lamps.length) return;
    lampCompass(lamps, x, z, this.lampData);
    (u.uLampsAt!.value as THREE.Vector2).set(x, z);
    this.lampTex.needsUpdate = true;
  }

  /**
   * Gull Britannia (agent water): vessels under way, nearest first (Three.js x, z; heading as a unit xz vector; speed
   * m/s; length and beam m; `bend` her track's, 1/m, to her starboard; `run` how far she has come, m; `kind` 0 a screw, 1
   * paddles, 2 a chain ferry, 3 File 9's feather). Up to N_WAKE are drawn.
   */
  setWakes(list: readonly WakeOf[]): void {
    const u = this.material.uniforms;
    const A = u.uWakeA!.value as THREE.Vector4[];
    const B = u.uWakeB!.value as THREE.Vector4[];
    const C = u.uWakeC!.value as THREE.Vector4[];
    const n = Math.min(N_WAKE, list.length);
    for (let i = 0; i < n; i++) {
      const w = list[i]!;
      A[i]!.set(w.x, w.z, w.hx, w.hz);
      B[i]!.set(w.speed, w.length, w.beam, w.bend ?? 0);
      C[i]!.set(w.run ?? 1e4, w.kind ?? 0, 0, 0);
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
   * Gull Britannia (agent tide): the light of the day on the water and the sky in it, from the one table that lights everything
   * else (skylight.ts), in the scene's own light. `cover`, `mist` as the sky is given them (skyDome.ts). `day`: the light as
   * the display shows it (0 at night … 1), for what is set by the display's colour (`light`).
   */
  setLight(s: SkyLight, cover: number, mist: number, sunDir: THREE.Vector3, day: number): void {
    const u = this.material.uniforms;
    const put = (k: string, c: Rgb) => (u[k]!.value as THREE.Vector3).set(c[0], c[1], c[2]);
    const up = Math.max(0, sunDir.y / (sunDir.length() || 1));
    const side = Math.sqrt(1 - up * up);
    const of = (f: (k: 0 | 1 | 2) => number): Rgb => [f(0), f(1), f(2)];
    (u.uSunDir!.value as THREE.Vector3).copy(sunDir).normalize();
    put('uSunLight', of((k) => s.sun * s.sunCol[k]));
    put('uDown', downLight(s, up));
    // A bank or a wood beside the water: half the sky, the ground's bounce, and the sun on a third of it.
    put('uSide', of((k) => (0.35 * s.sun * s.sunCol[k] * side + 0.25 * s.sun * s.sunCol[k] * up + 0.5 * (s.skyE[k] + s.groundE[k])) / Math.PI));
    put('uZen', s.zen);
    put('uLit', s.cloudLit);
    put('uShade', s.cloudShade);
    (u.uCloud!.value as THREE.Vector3).set(Math.min(cover, 0.75), s.lid, mist);
    this.lightNow = (0.012 + 0.988 * day * day) * (1 - 0.3 * s.lid);
  }

  /** The light on the water as the display shows it (0 at night … 1 in full daylight): the boats' contact with it is lit by this. */
  get light(): number {
    return this.lightNow;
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
    this.material.uniforms.uWindSpeed!.value = twsMs; // Gull Britannia (agent water): its gust patches
    // Reflections: clear in a light air, broken by a sailing breeze, gone by about 14 kn (E, for the eye).
    const r = 0.15 + 0.5 * s;
    const t = Math.min(1, Math.max(0, (r - 0.33) / (0.5 - 0.33)));
    this.calm = 1 - t * t * (3 - 2 * t);
    // The ripples run downwind (Three.js xz of the compass direction the wind blows to).
    (this.material.uniforms.uWindTo!.value as THREE.Vector2).set(Math.sin(twdFrom + Math.PI), -Math.cos(twdFrom + Math.PI));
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
