// Gull Britannia: (agent trifles) one rule for everything that hangs in the air: smoke, steam, dust, spray, chalk.
import * as THREE from 'three';
import type { SkyLight } from '../gull/view/skylight';
import { CLOUD_PARS_GLSL, CLOUDS } from '../gull/view/cloudShade';
import { LAMP_MAP, LAMP_PARS_GLSL, LAMPS } from '../gull/view/lamplight';
import { shared } from './dispose';

/**
 * A puff is a soft round body, torn at its edge by the one tile of noise, and lit as the town is: by the sun on the side
 * that faces it, by the sky from above and the ground from below, by the nearest lamp at night, and through its thin edge
 * when the sun stands behind it (which is what says "smoke" and not "stone"). It takes the haze as everything does. Every
 * plume in the game is drawn by this one material: a funnel's, a mug's, the gun's, File 9's.
 *
 * A puff may be drawn out along a line (`Puffs.put`'s axis), so that a plume is one thing and not beads on a string: a
 * dozen long ones overlap where thirty round ones did not.
 *
 * It costs one reading of one texture a pixel, and one a corner for the lamps after dark. Drawing only.
 */

/** Plain objects, as air.ts has them: one write reaches the material wherever it was made. The units are skylight.ts's. */
export const PUFF_LIGHT = {
  /** The way to the sun (or the moon) in the scene, and its light on a card square to it. */
  uPuffSunDir: { value: { x: 0, y: 1, z: 0 } },
  uPuffSun: { value: { x: 3, y: 2.9, z: 2.6 } },
  /** The sky's light from above and the ground's from below. */
  uPuffSky: { value: { x: 0.8, y: 0.9, z: 1 } },
  uPuffGround: { value: { x: 0.5, y: 0.5, z: 0.4 } },
  /** How much of that light comes on through a thin edge towards the eye: all of the sun's, little of the moon's (set). */
  uPuffThrough: { value: 1 },
};
/**
 * (the lead, D662) What is left of the light through a thin smoke when its lamp is the moon. The game's moon is far brighter
 * than the sky's, so that roofs have an edge, and through a plume that is a light nobody would see. Measured at Mrs
 * Wimbush's chimney under File 6's dusk it is the smaller part of a plume's pallor (5 to 7 levels in 255): the rest is the
 * dusk sky's own light on the smoke (uPuffSky), seen against the dark side of the sky, and that is left as it is.
 */
export const MOON_THROUGH = 0.2;
type V = { x: number; y: number; z: number };
const put = (o: V, x: number, y: number, z: number) => {
  o.x = x;
  o.y = y;
  o.z = z;
};

/** The day's light on what hangs in the air (GullScene.applyWeather). `moon`: its light, when the sun gives none. */
export function setPuffLight(L: Pick<SkyLight, 'sun' | 'sunCol' | 'skyE' | 'groundE'>, sunDir: V, moon?: { dir: V; light: number; colour: { r: number; g: number; b: number } }): void {
  const night = moon && moon.light > 0;
  const d = night ? moon.dir : sunDir;
  put(PUFF_LIGHT.uPuffSunDir.value, d.x, d.y, d.z);
  if (night) put(PUFF_LIGHT.uPuffSun.value, moon.colour.r * moon.light, moon.colour.g * moon.light, moon.colour.b * moon.light);
  else put(PUFF_LIGHT.uPuffSun.value, L.sun * L.sunCol[0], L.sun * L.sunCol[1], L.sun * L.sunCol[2]);
  put(PUFF_LIGHT.uPuffSky.value, ...L.skyE);
  put(PUFF_LIGHT.uPuffGround.value, ...L.groundE);
  PUFF_LIGHT.uPuffThrough.value = night ? MOON_THROUGH : 1;
}

/** Where the eye was at the last frame (the scene): what is in the air is laid from the far side. */
const EYE = new THREE.Vector3();
export function setPuffEye(eye: THREE.Vector3): void {
  EYE.copy(eye);
}

/** How many puffs a plume is laid with: 1, or fewer (and longer) on the preset for a telephone. The rule is the same. */
export const PUFF_DETAIL = { share: 1 };

/** The rule's numbers, shared by the shader and by `puffLit` (tests). */
export const PUFF = {
  /** How far the sun's light goes round a body it shines into (0: a stone's edge, 1: all round). */
  wrap: 0.42,
  /** How much of the sun comes on through a thin edge towards an eye that looks into it, and how tight it is about the sun. */
  through: 0.5,
  tight: 5,
  /** What is seen of a dark smoke's own colour in the light that comes through: soot scatters less than steam. */
  soot: 0.1,
  /** How deep the noise bites into the edge. */
  torn: 0.78,
} as const;

/**
 * The light of a puff at a point (its share of the sun's light on a card, in brightness for an albedo of 1): `facing` the
 * cosine between the way it faces there and the sun, `thin` 0 in the thick of it … 1 at the edge, `into` the cosine
 * between the way the eye looks and the sun. The shader's rule, for tests.
 */
export function puffLit(facing: number, thin: number, into: number): number {
  const w = Math.max(0, (facing + PUFF.wrap) / (1 + PUFF.wrap));
  return (w * w * (3 - 2 * w)) / Math.PI + PUFF.through * thin * Math.max(0, into) ** PUFF.tight;
}

const f = (x: number) => x.toFixed(4);
const VERT_PARS = /* glsl */ `
attribute vec4 aPuff; // how thick (0 … 1), its own number, how it glows (a fire in it), how much light of its own
uniform vec3 uPuffSunDir;
uniform vec3 uPuffSun;
${LAMP_PARS_GLSL}
${CLOUD_PARS_GLSL}
varying float vPuffSunK;
varying vec4 vPuff;
varying vec2 vPuffC;
varying vec2 vPuffN;
varying vec3 vPuffSun;
varying vec3 vPuffUp;
varying vec3 vPuffLamp;
varying vec3 vPuffLampDir;
varying float vPuffInto;
`;
const VERT = /* glsl */ `
	vPuff = aPuff;
	vPuffC = position.xy;
	vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec3 puffAt = mvPosition.xyz;
	float puffR = length( instanceMatrix[ 0 ].xyz );
	// Drawn out along its line as the eye sees it, never shorter than it is wide.
	vec2 puffAx = ( modelViewMatrix * vec4( instanceMatrix[ 1 ].xyz, 0.0 ) ).xy;
	float puffL = length( puffAx );
	puffAx = puffL > 1e-4 ? puffAx / puffL : vec2( 0.0, 1.0 );
	vPuffN = position.y * puffAx + position.x * vec2( puffAx.y, - puffAx.x );
	mvPosition.xy += position.y * puffAx * ( puffR + puffL ) + position.x * vec2( puffAx.y, - puffAx.x ) * puffR;
	gl_Position = projectionMatrix * mvPosition;
	vPuffSun = ( viewMatrix * vec4( uPuffSunDir, 0.0 ) ).xyz;
	vPuffUp = viewMatrix[ 1 ].xyz;
	vPuffInto = dot( normalize( puffAt ), vPuffSun );
	// Nothing is a wall before the eye: a puff thins as the eye goes into it.
	vPuff.x *= smoothstep( 0.35, 1.5, length( puffAt ) / max( puffR, 0.05 ) );
	// The nearest lamp (lamplight.ts), asked once for the whole of it.
	vPuffLamp = vec3( 0.0 );
	vec3 lampP = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
	// A cloud's shadow, asked once for the whole of it too.
	vPuffSunK = uCloudShade.z > 0.0 ? cloudLeft( lampP.xz, length( puffAt ) ) : 1.0;
	vPuffLampDir = vec3( 0.0, 1.0, 0.0 );
	if ( uLamp.z > 0.0 ) {
		vec2 lampUv = ( lampP.xz - uLamp.xy ) / ${f(LAMP_MAP.size * LAMP_MAP.cell)} + 0.5;
		vec4 lampT = texture2D( uLampMap, lampUv );
		if ( lampT.w > 0.0 ) {
			vec2 lampC = ( floor( lampUv * ${f(LAMP_MAP.size)} ) + 0.5 - ${f(LAMP_MAP.size / 2)} ) * ${f(LAMP_MAP.cell)} + uLamp.xy;
			vec3 lampV = vec3( lampC.x + lampT.x, lampT.y - uLamp.w, lampC.y + lampT.z ) - lampP;
			float lampD2 = dot( lampV, lampV );
			float lampW = lampD2 / ( ${f(2.7 * 2.7)} * lampT.w );
			lampW = max( 1.0 - lampW * lampW, 0.0 );
			vPuffLampDir = ( viewMatrix * vec4( normalize( lampV ), 0.0 ) ).xyz;
			vPuffLamp = vec3( 1.0, 0.72, 0.42 ) * ( uLamp.z * lampT.w * lampW * lampW / max( lampD2, puffR * puffR + 0.35 ) );
		}
	}
`;
const FRAG_PARS = /* glsl */ `
uniform sampler2D uTile;
varying float vPuffSunK;
uniform vec3 uPuffSun;
uniform vec3 uPuffSky;
uniform vec3 uPuffGround;
uniform float uPuffThrough;
varying vec4 vPuff;
varying vec2 vPuffC;
varying vec2 vPuffN;
varying vec3 vPuffSun;
varying vec3 vPuffUp;
varying vec3 vPuffLamp;
varying vec3 vPuffLampDir;
varying float vPuffInto;
float puffRound( float facing ) {
	float w = max( ( facing + ${f(PUFF.wrap)} ) / ${f(1 + PUFF.wrap)}, 0.0 );
	return w * w * ( 3.0 - 2.0 * w );
}
`;
const FRAG = /* glsl */ `
	float puffRR = dot( vPuffC, vPuffC );
	vec4 puffT = texture2D( uTile, vPuffC * 0.105 + vPuff.y * vec2( 7.31, 3.17 ) );
	float puffFold = puffT.r * 0.62 + puffT.g * 0.38;
	float puffDeep = 1.0 - puffRR - ( 1.0 - puffFold ) * ${f(PUFF.torn)};
	float puffBody = smoothstep( 0.0, 0.55, puffDeep );
	float puffA = puffBody * vPuff.x;
	if ( puffA < 0.004 ) discard;
	vec3 puffN = normalize( vec3( vPuffN + ( puffT.rg - 0.5 ) * 0.75, sqrt( max( 0.06, 1.0 - puffRR ) ) ) );
	float puffThin = 1.0 - puffBody * min( vPuff.x * 1.25, 1.0 );
	vec3 puffAlb = diffuseColor.rgb * ( 0.7 + 0.5 * puffFold );
	vec3 puffSun = uPuffSun * vPuffSunK;
	vec3 puffE = puffSun * puffRound( dot( puffN, vPuffSun ) )
		+ mix( uPuffGround, uPuffSky, 0.5 + 0.5 * dot( puffN, vPuffUp ) )
		+ vPuffLamp * ( 0.35 + 0.65 * puffRound( dot( puffN, vPuffLampDir ) ) );
	vec3 puffC = puffAlb * puffE * RECIPROCAL_PI;
	// Through the thin of it, from a sun behind: the sun's own colour, and it is warm when the sun is low.
	puffC += puffSun * ( puffAlb + ${f(PUFF.soot)} ) * ( uPuffThrough * ${f(PUFF.through)} * puffThin * pow( max( vPuffInto, 0.0 ), ${f(PUFF.tight)} ) );
	// Fire seen through the folds of its own soot: white where it is hottest, then yellow, then a dull red.
	float puffHot = vPuff.z * clamp( ( puffFold - 0.36 ) * 2.6, 0.0, 1.2 ) * ( 1.0 - 0.7 * puffRR );
	puffC += vec3( 1.0, 0.16, 0.015 ) * puffHot + vec3( 0.9, 0.62, 0.12 ) * puffHot * puffHot * 0.6 + vec3( 0.5, 0.5, 0.4 ) * puffHot * puffHot * puffHot * 0.2;
	diffuseColor = vec4( mix( puffC, diffuseColor.rgb, vPuff.w ), puffA );
`;

let material: THREE.MeshBasicMaterial | undefined;
/** The one material (one program, and it is every puff's). */
export function puffMaterial(): THREE.MeshBasicMaterial {
  if (material) return material;
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: true });
  m.name = 'puff';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, PUFF_LIGHT, LAMPS, CLOUDS);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <project_vertex>', VERT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_PARS}`).replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG}`);
  };
  m.customProgramCacheKey = () => 'puff';
  return (material = shared(m));
}

const QUAD = shared(new THREE.PlaneGeometry(2, 2));
const WHITE = new THREE.Color(0xffffff);

/** How a puff is put in the air. */
export interface PuffLook {
  /** How far it is drawn out each way along its line, in the scene (m); nothing: it is round. */
  axis?: { x: number; y: number; z: number };
  /** A fire in it (File 9's), 0 for none. */
  hot?: number;
  /** Its colour as light of its own, 0 … 1 (a flame; a mark the player must see in the dark). */
  own?: number;
}

/** A set of puffs drawn as one instanced mesh, laid afresh each frame: `begin`, `put` each, `end`. */
export class Puffs {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly look: THREE.InstancedBufferAttribute;
  /** x, y, z, r, axis x, y, z, thick, number, hot, own, red, green, blue. */
  private readonly at: Float32Array;
  private readonly far: Float32Array;
  private readonly order: number[] = [];
  private n = 0;

  constructor(readonly max: number, name: string) {
    const geo = new THREE.PlaneGeometry();
    geo.copy(QUAD);
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aPuff', this.look);
    this.mesh = new THREE.InstancedMesh(geo, puffMaterial(), max);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    this.mesh.renderOrder = 5;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.setColorAt(0, WHITE); // the colours' attribute is there from the first frame
    this.at = new Float32Array(max * 14);
    this.far = new Float32Array(max);
  }

  begin(): void {
    this.n = 0;
  }

  /** How many are laid. */
  get count(): number {
    return this.n;
  }

  /** A puff: its middle (the scene), its radius (m), how thick (0 … 1), its own number, its colour. */
  put(x: number, y: number, z: number, r: number, thick: number, own: number, colour: THREE.Color, look?: PuffLook): void {
    if (this.n >= this.max || !(r > 0.004) || !(thick > 0.004)) return;
    const a = look?.axis;
    this.at.set([x, y, z, r, a?.x ?? 0, a?.y ?? 0, a?.z ?? 0, thick, own, look?.hot ?? 0, look?.own ?? 0, colour.r, colour.g, colour.b], this.n * 14);
    this.n++;
  }

  end(eye: THREE.Vector3 = EYE): void {
    const { at, far, order, mesh } = this;
    order.length = this.n;
    for (let i = 0; i < this.n; i++) {
      const o = i * 14;
      far[i] = (at[o]! - eye.x) ** 2 + (at[o + 1]! - eye.y) ** 2 + (at[o + 2]! - eye.z) ** 2;
      order[i] = i;
    }
    // The far ones first.
    order.sort((a, b) => far[b]! - far[a]!);
    const m = mesh.instanceMatrix.array as Float32Array;
    const c = mesh.instanceColor!.array as Float32Array;
    const l = this.look.array as Float32Array;
    for (let k = 0; k < order.length; k++) {
      const o = order[k]! * 14;
      const j = k * 16;
      m.fill(0, j, j + 16);
      m[j] = at[o + 3]!;
      m[j + 4] = at[o + 4]!;
      m[j + 5] = at[o + 5]!;
      m[j + 6] = at[o + 6]!;
      m[j + 10] = at[o + 3]!;
      m[j + 12] = at[o]!;
      m[j + 13] = at[o + 1]!;
      m[j + 14] = at[o + 2]!;
      m[j + 15] = 1;
      for (let i = 0; i < 4; i++) l[k * 4 + i] = at[o + 7 + i]!;
      for (let i = 0; i < 3; i++) c[k * 3 + i] = at[o + 11 + i]!;
    }
    mesh.count = this.n;
    mesh.visible = this.n > 0;
    if (!this.n) return;
    mesh.instanceMatrix.needsUpdate = this.look.needsUpdate = mesh.instanceColor!.needsUpdate = true;
  }

  /** Nothing in the air. */
  clear(): void {
    this.n = 0;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
