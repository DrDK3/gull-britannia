/**
 * The other gulls' skin (agent flock, O-118): the rig's own light, and their pattern laid on by the pixels it has, by the rule of the
 * player's gull (plumage.ts WING_GLSL, `plEdge`, `plMark`). Cut by triangles, a white trailing edge of a centimetre, two mirrors and the
 * tips were a row of white dashes down every wing within 40 m. There may be dozens of them, so this is the pattern and little else: no
 * coats of feathers, no light through the vane, and nothing round the bird. Drawing only.
 *
 * What a vertex is comes from gullRig.ts as the hero's does (`aPlume`: three numbers and PLUME's kind), with the bird's coat (COATS, by
 * species and age) added to the kind, sixteen to a coat (gullModel.ts `GullFlock.wear`).
 */
import * as THREE from 'three';
import { VIEWPORT } from '../../../render/materialFx';
import { shared } from '../../../render/dispose';
import { PAL } from '../palette';
import { FEATHER, FEATHER_PX, LIP, PLUME, THIN_PX, TIP_UNDER, WING_DEPTH, WING_GLSL } from '../plumage';
import { rigMaterial } from '../rig';

/** What the shader lays on for itself of each coat (sRGB hex); the rest is the vertices' (flockPlumage.ts). `mottle`: a young bird's broken brown, as a share of its tone. */
export interface Coat { back: number; white: number; tip: number; under: number; mottle: number }
const ADULT: Coat = { back: PAL.mantle, white: PAL.gullWhite, tip: PAL.primary, under: PAL.wingUnder, mottle: 0 };
export const COATS: Readonly<Record<string, Coat>> = {
  'herring-gull:adult': ADULT,
  'herring-gull:first': { back: 0xa08d78, white: 0xb7a793, tip: 0x2b2521, under: 0x9c8a76, mottle: 0.33 },
  'herring-gull:second': { back: 0x95918c, white: 0xdcd3c4, tip: 0x2b2521, under: 0xb9ab99, mottle: 0.17 },
  'great-black-backed-gull:adult': { ...ADULT, back: 0x22242a, tip: 0x141518 },
  'lesser-black-backed-gull:adult': { ...ADULT, back: 0x474d57, tip: 0x141518 },
  'black-headed-gull:adult': { ...ADULT, back: 0xa9b3bf },
  'baltic-gull:adult': { ...ADULT, back: 0x24272c },
};
const NAMES = Object.keys(COATS);
/** A coat's number, which `aPlume.w` carries sixteen times over, beside the kind. */
export const coatNumber = (key: string): number => Math.max(0, NAMES.indexOf(key));
export const COAT_STEP = 16;

/** How wide a flight feather of the flock shows between its neighbours (m): what its own shade and camber go by. */
const SHOWS_M = 0.033;

const f = (x: number) => x.toFixed(4);
const list = (k: 'back' | 'white' | 'tip' | 'under') => `const vec3 ${k.toUpperCase()}[ ${NAMES.length} ] = vec3[ ${NAMES.length} ]( ${NAMES.map((n) => {
  const c = new THREE.Color().setHex(COATS[n]![k], THREE.SRGBColorSpace);
  return `vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} )`;
}).join(', ')} );`;
const TIPU = new THREE.Color().setHex(TIP_UNDER, THREE.SRGBColorSpace);

const SKIN = /* glsl */ `
varying vec4 vPlume;
varying float vOver; // how far the lens is over its wing (-1 under it ... 1)
${(['back', 'white', 'tip', 'under'] as const).map(list).join('\n')}
const float MOTTLE[ ${NAMES.length} ] = float[ ${NAMES.length} ]( ${NAMES.map((n) => f(COATS[n]!.mottle)).join(', ')} );
const vec3 TIPUNDER = vec3( ${f(TIPU.r)}, ${f(TIPU.g)}, ${f(TIPU.b)} );
${WING_GLSL}
// A young bird's broken brown at p (m), plain before it is finer than a pixel.
float flMottle( vec2 p, float much ) {
	float fw = max( length( fwidth( p ) ) * 0.7, 1e-5 );
	return 1.0 + much * ( 1.0 - smoothstep( 0.005, 0.013, fw ) ) * clamp( 4.0 * sin( p.x * 95.0 + p.y * 66.0 ) * sin( p.y * 123.0 - p.x * 40.0 ), -1.0, 1.0 );
}
// The arm of a wing that is a line: of the face the lens is on.
vec3 flArm( int coat ) { return mix( UNDER[ coat ], BACK[ coat ], 0.5 + 0.5 * vOver ); }
vec3 flockSkin( vec3 col ) {
	float what = floor( vPlume.w + 0.02 );
	float thin = saturate( ( vPlume.w - what - 0.1 ) * 2.0 ); // how far its wing is a line (plumage.ts THIN_PX)
	int coat = int( what / ${f(COAT_STEP)} );
	float kind = mod( what, ${f(COAT_STEP)} );
	vec3 q = vPlume.xyz;
	vec3 fp = max( fwidth( q ), vec3( 1e-5 ) );
	float mottle = MOTTLE[ coat ];
	if ( kind < 0.5 ) return col;
	if ( kind < ${f(PLUME.tail + 0.5)} ) {
		// ---- a flight feather: u along it, v across, its number
		float number = floor( q.z + 0.5 );
		bool below = number > ${f(FEATHER.below - 0.5)};
		number = mod( number, ${f(FEATHER.wing)} );
		float seen = 1.0 - smoothstep( ${f(2 / FEATHER_PX.whole)}, ${f(2 / FEATHER_PX.gone)}, fp.y );
		if ( kind < 1.5 ) {
			if ( mottle > 0.0 ) number = number > ${f(FEATHER.primary + 7.5)} && number < ${f(FEATHER.secondary - 0.5)} ? ${f(FEATHER.primary + 7)} : number; // (no mirrors yet)
			col = plWing( q.x, number, fp.x, col, WHITE[ coat ], below ? TIPUNDER : TIP[ coat ] );
		}
		col *= 1.0 + ( fract( sin( number * 78.2 ) * 437.5 ) - 0.5 ) * ( 0.12 + mottle ) * seen;
		col *= 1.0 - 0.34 * seen * smoothstep( 0.86 - fp.y, 1.0, abs( q.y ) );
		return mix( col, number > ${f(FEATHER.primary + 3.5)} && number < ${f(FEATHER.secondary - 0.5)} ? 1.6 * TIP[ coat ] : flArm( coat ), thin );
	}
	if ( kind < ${f(PLUME.coverts + 0.5)} ) {
		// ---- the wing's coverts: how far back, how far out (m), how far it looks up
		float hand = 0.004 + fp.y;
		vec3 top = mix( col, WHITE[ coat ], ( 1.0 - plEdge( 0.1, q.x, fp.x ) ) * ( 1.0 - smoothstep( 0.44, 0.48, q.y ) ) * plMark( 0.1 / fp.x, 0.3 ) );
		top = mix( top, TIP[ coat ], smoothstep( 0.53 - hand, 0.53 + hand, q.y ) );
		vec3 down = mix( UNDER[ coat ], TIPUNDER, smoothstep( 0.5 - hand, 0.5 + hand, q.y ) );
		col = mix( down, top, smoothstep( -0.3 - fp.z, -0.2 + fp.z, q.z ) ) * flMottle( vec2( q.y, q.x * 0.09 ), mottle );
		float end = 0.03 + fp.y;
		return mix( col, mix( flArm( coat ), 1.6 * TIP[ coat ], smoothstep( 0.54 - end, 0.54 + end, q.y ) ), thin );
	}
	if ( kind < ${f(PLUME.body + 0.5)} ) {
		// ---- the body, and the back's grey over what of it looks up
		float soft = 0.03 + fp.x;
		float back = smoothstep( 0.42 - soft, 0.42 + soft, q.x ) * smoothstep( -0.095 - fp.y, -0.089 + fp.y, q.y ) * ( 1.0 - smoothstep( 0.125 - fp.y, 0.131 + fp.y, q.y ) );
		return mix( col, BACK[ coat ], back ) * flMottle( vec2( q.x * 0.07, q.y ), mottle );
	}
	// ---- the folded wing
	vec4 laid = plFolded( col, WHITE[ coat ], TIP[ coat ], q.x, q.y, fp.x, fp.y );
	return laid.rgb * flMottle( q.yx * vec2( 0.03, 1.0 ), mottle * ( 1.0 - laid.w ) );
}`;

let FLOCK: THREE.MeshStandardMaterial | undefined;
/** One for the page; never disposed with a flock. */
export function flockMaterial(): THREE.MeshStandardMaterial {
  if (FLOCK) return FLOCK;
  const base = rigMaterial();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer);
    shader.uniforms.uViewportH = VIEWPORT.uViewportH;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPlume;\nvarying vec4 vPlume;\nvarying float vOver;\nuniform float uViewportH;')
      // By how many pixels the wing has: a feather a few pixels wide is lit by the wing's own face, not by whichever side of its ridge a pixel fell on;
      // the long coverts' hind lip is of the face the lens is on; and a wing edge on, a pixel or two deep, is one tone with one light on it.
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
	vPlume = aPlume;
	vOver = 1.0;
	vPlume.w = floor( aPlume.w + 0.5 ) + 0.1;
	float flKind = mod( floor( aPlume.w + 0.5 ), ${f(COAT_STEP)} );
	if ( flKind > 0.5 && flKind < 3.5 ) {
		float flMpp = max( - mvPosition.z, 0.1 ) * 2.0 / ( projectionMatrix[ 1 ][ 1 ] * uViewportH );
		vec3 flFace = normalMatrix * ( skinMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
		flFace *= inversesqrt( max( dot( flFace, flFace ), 1e-20 ) );
		vec3 flTo = - normalize( mvPosition.xyz );
		float flAt = dot( flFace, flTo );
		vOver = clamp( 7.0 * flAt, -1.0, 1.0 );
		float flSide = flAt < 0.0 ? -1.0 : 1.0;
		float flCoarse = 1.0 - smoothstep( ${f(FEATHER_PX.gone)}, ${f(FEATHER_PX.whole)}, ${f(SHOWS_M)} / flMpp );
		if ( flKind < 2.5 ) vNormal = mix( vNormal, aPlume.z > ${f(FEATHER.below - 0.5)} ? - flFace : flFace, flCoarse );
		else if ( aPlume.x > ${f(LIP)} ) {
			vNormal = flFace * flSide;
			vPlume.z = mix( aPlume.z, flSide, flCoarse );
		}
		if ( flKind != 2.0 ) {
			float flThin = 1.0 - smoothstep( ${f(THIN_PX.gone)}, ${f(THIN_PX.whole)}, ( ${f(WING_DEPTH.chord)} * abs( flAt ) + ${f(WING_DEPTH.thick)} ) / flMpp );
			vNormal = mix( vNormal, normalize( flFace * clamp( flAt * 12.0, -1.0, 1.0 ) + flTo * 0.35 ), flThin );
			vPlume.w += 0.5 * flThin;
		}
	}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SKIN}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb = flockSkin( diffuseColor.rgb );');
  };
  m.customProgramCacheKey = () => 'rig-wrap-5-flock-1';
  FLOCK = shared(m);
  return m;
}
