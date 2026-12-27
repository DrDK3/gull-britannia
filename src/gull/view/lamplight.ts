import * as THREE from 'three';

/**
 * What a lamp lights (agent cinema). A lamp column was a bright bowl over dark ground: nothing under it was lit, because a
 * hundred lamps are a hundred lights to every surface of the town. Here each lit surface asks one small map which lamp is
 * the nearest to it (a picture of the town from above, a texel to `CELL` metres, each holding the way to its lamp and that
 * lamp's strength) and is lit by that one as by any other light: a pool on the tar with a soft edge, the wall behind it,
 * the side of a man walking under it, a hull at the quay. Between two lamps the nearer has it, and where they meet both are
 * faint. One reading of one texture, and none by day (`level` 0 skips it). No shadow of its own. Drawing only.
 */
export interface Lamp {
  e: number;
  n: number;
  /** The light's own height (m above datum). */
  h: number;
  /** Its strength: the light on a card a metre off (skylight.ts's units). */
  power: number;
}

export const LAMP_MAP = { size: 512, cell: 4, e: -100, n: 274 } as const;
/** How far a lamp of this strength reaches (m). */
export const lampReach = (power: number): number => 2.7 * Math.sqrt(power);
/** A lamp's light at a distance, square on (the shader's rule, for tests). */
export function lampAt(power: number, d: number): number {
  const w = Math.max(0, 1 - (d / lampReach(power)) ** 4);
  return (power / Math.max(d * d, 0.35)) * w * w;
}

const half = THREE.DataUtils.toHalfFloat;
const data = new Uint16Array(LAMP_MAP.size * LAMP_MAP.size * 4);
const map = new THREE.DataTexture(data, LAMP_MAP.size, LAMP_MAP.size, THREE.RGBAFormat, THREE.HalfFloatType);
map.minFilter = map.magFilter = THREE.NearestFilter;
map.needsUpdate = true;
// three.js clones what says it is a texture when a material is made, and keeps anything else by reference: this one must
// be the same map in every material (air.ts has the same trick with its colours).
(map as unknown as { isTexture: boolean }).isTexture = false;

export const LAMPS = {
  uLampMap: { value: map },
  /** The map's middle in the scene (x, z), how far the lamps are up (0 by day), and the river's level (m above datum). */
  uLamp: { value: { x: LAMP_MAP.e, y: -LAMP_MAP.n, z: 0, w: 0 } },
};

const sets = new Map<string, readonly Lamp[]>();
/** (tide) Every lamp there is now: the river lays each one's streak on the water (render/water.ts). A new list when any change. */
export let lampsNow: readonly Lamp[] = [];
/** One owner's lamps (the town's, a file's own), in the place of those it gave before. They stand still: laid out only when they change. */
export function placeLamps(owner: string, lamps: readonly Lamp[]): void {
  const was = sets.get(owner) ?? [];
  if (was.length === lamps.length && lamps.every((l, i) => l.e === was[i]!.e && l.n === was[i]!.n && l.h === was[i]!.h && l.power === was[i]!.power)) return;
  sets.set(owner, lamps);
  lampsNow = [...sets.values()].flat();
  layLamps(lampsNow);
}

/** Lay out the map. */
export function layLamps(lamps: readonly Lamp[]): void {
  const { size, cell, e: ce, n: cn } = LAMP_MAP;
  data.fill(0);
  const best = new Float32Array(size * size);
  for (const l of lamps) {
    const reach = lampReach(l.power) + cell;
    // (Rows run with the scene's z: south.)
    const cx = (l.e - ce) / cell + size / 2;
    const cy = (cn - l.n) / cell + size / 2;
    const r = Math.ceil(reach / cell);
    for (let j = Math.max(0, Math.floor(cy) - r); j <= Math.min(size - 1, Math.floor(cy) + r); j++) {
      for (let i = Math.max(0, Math.floor(cx) - r); i <= Math.min(size - 1, Math.floor(cx) + r); i++) {
        const dx = (cx - i - 0.5) * cell;
        const dz = (cy - j - 0.5) * cell;
        const d2 = dx * dx + dz * dz;
        if (d2 > reach * reach) continue;
        const k = j * size + i;
        const v = l.power / (d2 + 9);
        if (v <= best[k]!) continue;
        best[k] = v;
        data[k * 4] = half(dx);
        data[k * 4 + 1] = half(l.h);
        data[k * 4 + 2] = half(dz);
        data[k * 4 + 3] = half(l.power);
      }
    }
  }
  map.needsUpdate = true;
}

/** The lamps' level (0 by day … 1 when it is dark) and the river's, each frame. */
export function setLamps(level: number, waterLevel: number): void {
  LAMPS.uLamp.value.z = level < 0.01 ? 0 : level;
  LAMPS.uLamp.value.w = waterLevel;
}

const SPAN = LAMP_MAP.size * LAMP_MAP.cell;
export const LAMP_PARS_GLSL = /* glsl */ `
uniform highp sampler2D uLampMap;
uniform vec4 uLamp;
`;
/** GLSL: before three.js's indirect light in `lights_fragment_end`, for every lit material. */
export const LAMP_GLSL = /* glsl */ `
#if defined( RE_Direct )
if ( uLamp.z > 0.0 ) {
	// Gull Britannia (lamplight.ts): the nearest lamp lights what is under it and beside it.
	vec3 lampP = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz;
	vec2 lampUv = ( lampP.xz - uLamp.xy ) / ${SPAN.toFixed(1)} + 0.5;
	vec4 lampT = texture2D( uLampMap, lampUv );
	if ( lampT.w > 0.0 ) {
		vec2 lampC = ( floor( lampUv * ${LAMP_MAP.size.toFixed(1)} ) + 0.5 - ${(LAMP_MAP.size / 2).toFixed(1)} ) * ${LAMP_MAP.cell.toFixed(1)} + uLamp.xy;
		vec3 lampV = vec3( lampC.x + lampT.x, lampT.y - uLamp.w, lampC.y + lampT.z ) - lampP;
		float lampD2 = dot( lampV, lampV );
		float lampW = lampD2 / ( ${(2.7 * 2.7).toFixed(3)} * lampT.w );
		lampW = max( 1.0 - lampW * lampW, 0.0 );
		if ( lampW > 0.0 ) {
			IncidentLight lampLight;
			lampLight.direction = normalize( ( viewMatrix * vec4( lampV, 0.0 ) ).xyz );
			lampLight.color = vec3( 1.0, 0.72, 0.42 ) * ( uLamp.z * lampT.w * lampW * lampW / max( lampD2, 0.35 ) );
			lampLight.visible = true;
			RE_Direct( lampLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
	}
}
#endif
`;

/** The chunk each kind of lit material has of its own. */
const LIT = ['lights_physical_pars_fragment', 'lights_lambert_pars_fragment', 'lights_phong_pars_fragment', 'lights_toon_pars_fragment'] as const;
let installed = false;
/** Into three.js's lit materials (once, before anything is compiled: finish.ts). */
export function installLamps(): void {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  // (Not in `lights_pars_begin`: the cascades put their own copy of that in its place, and every lit shader of Balanced and
  // Ultra failed to compile.)
  for (const k of LIT) C[k] = `${LAMP_PARS_GLSL}\n${C[k]}`;
  C.lights_fragment_end = `${LAMP_GLSL}\n${C.lights_fragment_end}`;
  Object.assign(THREE.UniformsLib.lights, LAMPS);
  for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms && 'directionalLights' in s.uniforms) Object.assign(s.uniforms, LAMPS);
}
