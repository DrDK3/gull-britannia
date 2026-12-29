import * as THREE from 'three';
import { noiseTile } from '../../render/noiseTile';

/**
 * The shadows of the clouds (agent trifles). The sky's own clouds (skyDome.ts) as they stand between a place and the sun:
 * the same picture of noise, the same cover and the same drift, read once where that place's ray to the sun meets the
 * layer. So slow patches of shade cross the hills, the town and the river with the wind, and a shadow lies under its cloud.
 *
 * It takes a share of the sun's own light and nothing of the sky's, so what is in it can still be read. There is none
 * under a lid of cloud (the shade is everywhere), with the sun low, or at night. One reading of one texture in every lit
 * material: walls, roofs and stone hold that texture already (patina.ts, `uTile`), and share it. Drawing only.
 */

/** Turns of the noise to a cloud's height, which is a kilometre: the sky (skyDome.ts), its shadows and the river's mirror (render/water.ts) all read it so. */
export const CLOUD_TURN = 0.19;
/** And to a metre of the layer. */
export const CLOUD_PER_M = CLOUD_TURN / 1000;
/** What a cloud's shadow takes of the sun's light, at most. */
export const CLOUD_SHADE = 0.82;
/** How far into a cloud (in the noise's own height) the shade is whole: its edge, some 40 m of ground. */
const EDGE = 0.2;

const tile = Object.create(null) as { value?: THREE.Texture };
/** three.js clones what says it is a texture when it makes a material; the tile is one upload, so it is handed over as a thing. */
function sharedTile(): THREE.Texture {
  return (tile.value ??= Object.create(noiseTile(), { isTexture: { value: false } }) as THREE.Texture);
}

export const CLOUDS = {
  uTile: { get value() { return sharedTile(); } },
  /** Where the cloud between the scene's middle and the sun is read (x, y), how much its shadow takes (0: none), the cover. */
  uCloudShade: { value: { x: 0, y: 0, z: 0, w: 0 } },
};
/** The way to the layer along the sun's ray, in the noise's turns. */
const lean = { x: 0, y: 0 };

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How much a cloud's shadow takes of the sun: for its height (degrees), the cover and how closed the cloud is. */
export function shadeTaken(elevationDeg: number, cover: number, lid: number): number {
  return CLOUD_SHADE * smooth(5, 16, elevationDeg) * (1 - lid) ** 2 * smooth(0, 0.08, cover);
}

/**
 * (the lead, D531) The cover the shade is worked from: none where the scenery is low, which is the Smooth setting. With no
 * cover nothing is taken of the sun and the shader reads no cloud. On a software renderer a Smooth frame then costs 0.95
 * times what it did over ten frames (four readings each, the two builds turn about), and 0.89 where hills fill the view;
 * what goes is the soft patch that drifts over the far hills.
 */
export function shadeCover(scenery: 'low' | 'high', cover: number): number {
  return scenery === 'low' ? 0 : cover;
}

/** The day's clouds (GullScene.applyWeather). */
export function setCloudShade(elevationDeg: number, cover: number, lid: number, sunDir: { x: number; y: number; z: number }): void {
  const u = CLOUDS.uCloudShade.value;
  u.z = shadeTaken(elevationDeg, cover, lid);
  u.w = Math.min(cover, 0.75);
  // (As the sky itself has it, so that whoever stands in the shade sees the cloud before the sun.)
  const inv = CLOUD_TURN / (Math.max(sunDir.y, 0) + 0.055);
  lean.x = sunDir.x * inv;
  lean.y = sunDir.z * inv;
}
/** Where the clouds have drifted to over the ground (SkyDome.over), each frame. */
export function moveCloudShade(over: { x: number; y: number }): void {
  const u = CLOUDS.uCloudShade.value;
  u.x = (over.x + lean.x) % 1;
  u.y = (over.y + lean.y) % 1;
}

/** What is left of the sun's light where the noise stands at `n` (0 … 1): the shader's rule, for tests. */
export function sunLeft(n: number, taken: number, cover: number): number {
  return 1 - taken * smooth(0, EDGE, (n - (1 - cover)) / (0.35 + 0.65 * cover));
}

/** GLSL: declarations and `cloudLeft( p, far )`: what is left of the sun's light at a place (scene x, z), `far` m from the eye. */
export const CLOUD_PARS_GLSL = /* glsl */ `
#ifndef TILE_DECLARED
#define TILE_DECLARED
uniform sampler2D uTile;
#endif
uniform vec4 uCloudShade;
float cloudLeft( vec2 p, float far ) {
	// (As softly as the sky reads its heaps: a shadow has its cloud's own broad edge, not the noise's rags.)
	float n = textureLod( uTile, p * ${CLOUD_PER_M.toFixed(7)} + uCloudShade.xy, min( 2.2 + far * 0.0004, 3.6 ) ).r;
	return 1.0 - uCloudShade.z * smoothstep( 0.0, ${EDGE.toFixed(2)}, ( n - 1.0 + uCloudShade.w ) / ( 0.35 + 0.65 * uCloudShade.w ) );
}
`;
/** GLSL: at the head of `lights_fragment_end`, when only the sun has lit the surface yet (lamplight.ts comes after). */
const CLOUD_GLSL = /* glsl */ `
#if defined( RE_Direct )
// (proof) Where the sun has lit nothing (a wall turned from it, whatever is in shadow) there is nothing for a cloud to take.
if ( uCloudShade.z > 0.0 && max( reflectedLight.directDiffuse.g, reflectedLight.directSpecular.g ) > 0.0 ) {
	float cloudK = cloudLeft( ( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ).xz, length( vViewPosition ) );
	reflectedLight.directDiffuse *= cloudK;
	reflectedLight.directSpecular *= cloudK;
}
#endif
`;

/** The chunk each kind of lit material has of its own (as lamplight.ts). */
const LIT = ['lights_physical_pars_fragment', 'lights_lambert_pars_fragment', 'lights_phong_pars_fragment', 'lights_toon_pars_fragment'] as const;
let installed = false;
/** Into three.js's lit materials (once, after the lamps and before anything is compiled: finish.ts). */
export function installCloudShade(): void {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  for (const k of LIT) C[k] = `${CLOUD_PARS_GLSL}\n${C[k]}`;
  C.lights_fragment_end = `${CLOUD_GLSL}\n${C.lights_fragment_end}`;
  Object.assign(THREE.UniformsLib.lights, CLOUDS);
  for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms && 'directionalLights' in s.uniforms) Object.assign(s.uniforms, CLOUDS);
}
