import * as THREE from 'three';
import type { Rgb, SkyLight } from './skylight';

/**
 * The air (agent cinema): what distance does to a colour. Along the line to the eye the air takes some of what is there
 * and adds the sky's own light to it, blue first; so the far bank is paler than the near one and the hill behind it paler
 * still, more so towards the sun and in the sun's own colour, and least of all looking down from a height, since the haze
 * lies low. It is worked in the scene's light before the tone curve, the same on every preset, in the fog's place in
 * three.js's own shaders: no pass, no texture and no program of its own.
 *
 * `fogDensity` (FogExp2) stays what a mist is: File 5's, with its square law, exactly as it plays. Above 6 km of sight there
 * is none of it, and this is all the haze there is.
 */
const v3 = () => ({ x: 0, y: 0, z: 0 });
/**
 * The uniforms every fogged material shares. Plain objects on purpose: three.js copies a material's uniforms when it is
 * made, but keeps a plain object by reference, so one write a frame reaches them all.
 */
export const AIR = {
  /** The haze's light away from the sun, towards it, and the glow on its own bearing (the sky at the horizon). */
  uAirAway: { value: v3() },
  uAirToward: { value: v3() },
  uAirGlow: { value: v3() },
  /** The sun's bearing in the scene (x, z), the air's strength per metre at the water, and one over its depth (1/m). */
  uAirSun: { value: { x: 0, y: 1, z: 0, w: 1 / 700 } },
};
/** The same light as the display shows it, for the water, whose colours are the display's. */
export const AIR_DISPLAY = {
  uAirAway: { value: v3() },
  uAirToward: { value: v3() },
  uAirGlow: { value: v3() },
  uAirSun: AIR.uAirSun,
};
/** How much more of the blue the air takes, and less of the red. */
export const AIR_TINT: Rgb = [0.78, 1, 1.32];
/** How far one sees (m), at most, by the harbour's own haze (a clear June day; E). */
export const AIR_CLEAREST = 17000;
/** The depth of the haze (m): a height at which it is a third of what it is on the water. */
export const AIR_DEPTH = 620;
/** The haze is a little darker than the sky behind it, so the land's edge and the sea's still show. */
export const AIR_SHARE = 0.9;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The air's strength per metre for a sight of `vis` metres (none in a mist, which the fog itself draws). */
export function airBeta(vis: number): number {
  return (3.9 / Math.min(vis, AIR_CLEAREST)) * smooth(2500, 6000, vis);
}
/** The mist's density (FogExp2) for a sight of `vis` metres: as it was in a mist, and none in clear air. */
export function mistDensity(vis: number): number {
  return (1.978 / Math.max(vis, 50)) * (1 - smooth(4500, 6500, vis));
}
/** What is left of a colour `d` metres off, the eye and the thing at a mean height of `h` (green): the shader's rule, for tests. */
export function airLeft(d: number, h: number, vis: number): number {
  const m = mistDensity(vis) * d;
  return Math.exp(-airBeta(vis) * d * Math.exp(-Math.max(0, h) / AIR_DEPTH) - m * m);
}

const glv = (c: Rgb) => `vec3( ${c.map((x) => x.toFixed(4)).join(', ')} )`;
/** GLSL: declarations and `airLight( ray, mist, left )`: the light the air adds in full along a ray (world, unnormalised), and what it leaves. */
export const AIR_GLSL = /* glsl */ `
uniform vec3 uAirAway;
uniform vec3 uAirToward;
uniform vec3 uAirGlow;
uniform vec4 uAirSun;
vec3 airLight( vec3 ray, float mist, out vec3 left ) {
	float airD = length( ray );
	float airH = max( cameraPosition.y + 0.5 * ray.y, 0.0 );
	left = exp( - ${glv(AIR_TINT)} * ( airD * uAirSun.z * exp( - airH * uAirSun.w ) ) - mist * mist );
	float airT = 0.5 + 0.5 * dot( ray.xz, uAirSun.xy ) / max( length( ray.xz ), 1e-3 );
	airT *= airT;
	return mix( uAirAway, uAirToward, airT ) + uAirGlow * ( airT * airT );
}
`;

let installed = false;
/** Put the air in the place of three.js's fog (once, before anything is compiled: finish.ts). */
export function installAir(): void {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  const swap = (chunk: string, from: string, to: string) => {
    if (!C[chunk]!.includes(from)) throw new Error(`air.ts: three.js ${chunk} chunk changed`);
    C[chunk] = C[chunk]!.replace(from, to);
  };
  swap('fog_pars_vertex', 'varying float vFogDepth;', 'varying vec3 vAirView;');
  swap('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vAirView = mvPosition.xyz;');
  swap('fog_pars_fragment', 'varying float vFogDepth;', `varying vec3 vAirView;${AIR_GLSL}`);
  // Before the curve, in the scene's own light. (A vector times the view matrix is turned back into the world.)
  C.tonemapping_fragment = /* glsl */ `
#ifdef USE_FOG
	{
		vec3 airLeft;
		vec3 airAdds = airLight( ( vec4( vAirView, 0.0 ) * viewMatrix ).xyz, fogDensity * vAirView.z, airLeft );
		gl_FragColor.rgb = gl_FragColor.rgb * airLeft + airAdds * ( 1.0 - airLeft );
	}
	#define AIR_DONE
#endif
${C.tonemapping_fragment}`;
  // What is not toned (foam, spray, a vapour trail) is the display's colour already, and takes the haze as the display shows it.
  C.fog_fragment = /* glsl */ `
#if defined( USE_FOG ) && ! defined( AIR_DONE )
	{
		vec3 airLeft;
		airLight( ( vec4( vAirView, 0.0 ) * viewMatrix ).xyz, fogDensity * vAirView.z, airLeft );
		gl_FragColor.rgb = mix( fogColor, gl_FragColor.rgb, airLeft );
	}
#endif
`;
  Object.assign(THREE.UniformsLib.fog, AIR);
  for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms && 'fogColor' in s.uniforms) Object.assign(s.uniforms, AIR);
}

const set = (o: { x: number; y: number; z: number }, c: Rgb) => {
  o.x = c[0];
  o.y = c[1];
  o.z = c[2];
};

/** The air of this light: the haze's colours from the sky at the horizon, `toDisplay` as the display shows them. `on` false: none (Settings). */
export function setAir(s: SkyLight, sunDir: { x: number; z: number }, vis: number, on: boolean, toDisplay: (c: Rgb) => Rgb): void {
  const k = (c: Rgb): Rgb => [c[0] * AIR_SHARE, c[1] * AIR_SHARE, c[2] * AIR_SHARE];
  set(AIR.uAirAway.value, k(s.away));
  set(AIR.uAirToward.value, k(s.toward));
  set(AIR.uAirGlow.value, k(s.glow));
  const away = toDisplay(k(s.away));
  const toward = toDisplay(k(s.toward));
  const full = toDisplay(k([s.toward[0] + s.glow[0], s.toward[1] + s.glow[1], s.toward[2] + s.glow[2]]));
  set(AIR_DISPLAY.uAirAway.value, away);
  set(AIR_DISPLAY.uAirToward.value, toward);
  set(AIR_DISPLAY.uAirGlow.value, [full[0] - toward[0], full[1] - toward[1], full[2] - toward[2]]);
  const l = Math.hypot(sunDir.x, sunDir.z) || 1;
  const a = AIR.uAirSun.value;
  a.x = sunDir.x / l;
  a.y = sunDir.z / l;
  a.z = on ? airBeta(vis) : 0;
  a.w = 1 / AIR_DEPTH;
}

/** The haze towards a bearing (`t`: 0 away from the sun … 1 on its bearing), as the display shows it. */
export function hazeDisplay(t: number): Rgb {
  const { uAirAway: a, uAirToward: b, uAirGlow: g } = AIR_DISPLAY;
  const t2 = t * t;
  const f = (k: 'x' | 'y' | 'z') => a.value[k] + (b.value[k] - a.value[k]) * t2 + g.value[k] * t2 * t2;
  return [f('x'), f('y'), f('z')];
}
