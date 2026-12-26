import * as THREE from 'three';

/**
 * How the picture is finished (agent light): the tone curve, the period colour, the wet line at the water's edge, and
 * (the lead) no mirror of the sky on a matt surface. All are folded into the shaders every lit material already runs,
 * so they cost a few instructions a pixel and no pass of their own (nothing here draws the screen a second time).
 * Visual only.
 *
 * The tone curve. three.js's ACES filmic curve (the Hill fit of the RRT and ODT) has a deep toe: a surface at 1% of
 * white comes out at 3 of 255, so a slate roof in shade at dusk read as black under a bright sky (backlog F-11). Our
 * fit keeps ACES from about a quarter of white upwards (within a level or two of 255, so a day looks as it did) and
 * lifts the toe to a gentler slope, as a colour negative's long toe holds detail in shadow: 1% of white is now 15 of
 * 255, 2% is 25. It replaces three.js's RRTAndODTFit, so ACESFilmicToneMapping means "ACES with a softer toe" in this
 * page; the matrices round it (ACES's handling of saturated colour) are kept.
 *
 * The period colour (CustomToneMapping: the curve, then the grade). The reference, in words: a colour postcard or a
 * slide of an English harbour town in the nineteen-sixties. Colours a little richer than life, painted fronts and
 * boats especially; blue skies and water a deeper, purer blue; warm, slightly creamy highlights where the sun falls;
 * shade a touch cooler; blacks that are dense but not crushed, as a print's are. No grain, no vignette, no flicker:
 * nothing in it moves. It is applied in display space after the curve, the same on every preset. The setting
 * "Period colour" (settings.ts) turns it off, leaving the curve alone.
 */

/** The curve's constants: f(x) = x (A x + B) / (x (x + D) + E), on ACES's input (after its matrix and exposure / 0.6). */
export const TONE = { A: 1.00151, B: 0.20191, D: 0.49911, E: 0.45221 } as const;

/** The curve, in JavaScript (tests): ACES-like above a quarter of white, toe slope B / E ≈ 0.45 at black. */
export function toneCurve(x: number): number {
  return (x * (TONE.A * x + TONE.B)) / (x * (x + TONE.D) + TONE.E);
}

/** three.js's own RRTAndODTFit, for comparison (tests). */
export function acesFit(x: number): number {
  return (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081);
}

const f = (x: number) => x.toFixed(5);

/** GLSL: the curve, under three.js's name for the one it replaces. */
export const TONE_CURVE_GLSL = /* glsl */ `
vec3 RRTAndODTFit( vec3 v ) {
	// Gull Britannia (finish.ts): ACES's shoulder, a softer toe.
	v = max( v, 0.0 );
	return v * ( ${f(TONE.A)} * v + ${f(TONE.B)} ) / ( v * ( v + ${f(TONE.D)} ) + ${f(TONE.E)} );
}`;

/**
 * The grade's strengths (display-linear values in, out). Kept small: each is a few per cent, and the sum of them is
 * what reads as "1967 colour film" rather than any one.
 */
export const GRADE = {
  /** Saturation: 1 leaves colour as it is. */
  saturation: 1.2,
  /** Blue's share pulled deeper and purer (skies, water, painted doors), 0 … 1. */
  blue: 0.35,
  /** Warmth of the highlights and coolness of the shade (multipliers on R and B at the extremes). */
  warm: 0.05,
  cool: 0.035,
  /** Mid-tone contrast about the middle grey of the display (0 = none). */
  contrast: 0.16,
} as const;

/** GLSL: the period grade, display-linear RGB in and out (before the sRGB encoding). */
export const GRADE_GLSL = /* glsl */ `
vec3 periodGrade( vec3 c ) {
	c = clamp( c, 0.0, 1.0 );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	// Richer colour, least in the deepest shade and the brightest highlights (no neon whites, no muddy blacks).
	float sat = 1.0 + ${f(GRADE.saturation - 1)} * smoothstep( 0.0, 0.06, l ) * ( 1.0 - smoothstep( 0.75, 1.0, l ) );
	c = max( vec3( l ) + ( c - l ) * sat, 0.0 );
	// Blues deeper and purer: where blue leads, a little of the green and red goes out of it.
	float blueLead = clamp( ( c.b - max( c.r, c.g ) ) * 5.0, 0.0, 1.0 ) * ${f(GRADE.blue)};
	c *= mix( vec3( 1.0 ), vec3( 0.9, 0.95, 1.03 ), blueLead );
	// In the display's perceptual terms (about the square root of linear): a gentle S about the middle, warm light and
	// cool shade.
	vec3 p = sqrt( c );
	float pl = sqrt( max( l, 0.0 ) );
	p += ${f(GRADE.contrast)} * p * ( 1.0 - p ) * ( p - 0.5 ) * 4.0;
	float hi = smoothstep( 0.45, 0.95, pl );
	float lo = 1.0 - smoothstep( 0.1, 0.5, pl );
	p *= vec3( 1.0 + ${f(GRADE.warm)} * hi - ${f(GRADE.cool)} * 0.6 * lo, 1.0, 1.0 - ${f(GRADE.warm)} * 1.4 * hi + ${f(GRADE.cool)} * lo );
	return clamp( p * p, 0.0, 1.0 );
}`;

const CUSTOM_STUB = 'vec3 CustomToneMapping( vec3 color ) { return color; }';

/** The roughness a level surface's wet line is taken to on the preset without cascades (O-110). */
export const WET_LEVEL_LOW = 0.72;

/**
 * The wet line: everything at the water's edge (quay walls, slips, hulls, piles, the mud at File 3's low water) is
 * darker and glossier in a band from just below the surface to about 0.4 m above it, so the town sits in the water
 * and not on it. The scene always draws the water's surface at y = 0 (gullScene.ts), so no uniform is needed: the
 * fragment's world height comes from the view position and the camera's. In three.js's standard material only.
 */
export const WETLINE_GLSL = /* glsl */ `
#ifndef NO_WETLINE
{
	// Gull Britannia (finish.ts): the wet line at the water's edge (y = 0 is the surface).
	// World = transpose(view rotation) × view position + camera: the second column of the view matrix gives height.
	float wetY = cameraPosition.y - dot( viewMatrix[ 1 ].xyz, vViewPosition );
	// Walls and hulls wet higher (the lap of the water) than a level surface (a slip, the mud, a road just above a
	// spring tide), which is wet only at the very edge.
	float wetTop = 0.42;
	float wetGloss = 0.35;
	#ifndef FLAT_SHADED
	float wetLevel = smoothstep( 0.6, 0.9, abs( dot( viewMatrix[ 1 ].xyz, normalize( vNormal ) ) ) );
	wetTop = mix( 0.42, 0.12, wetLevel );
	// (the lead, O-110) Without the cascades (Smooth) a level surface's mirror is the whole sky and all its blue
	// (GROUND_MIRROR and PAINT_MIRROR are the cascades' alone), and a slip's foot or a road's end at the tide was a
	// stripe of bright blue. There a level surface's band is darker and only a little glossier; a wall's is as it was.
	#ifndef USE_CSM
	wetGloss = mix( 0.35, ${f(WET_LEVEL_LOW)}, wetLevel );
	#endif
	#endif
	float wet = smoothstep( wetTop, 0.04, wetY ) * smoothstep( -0.6, -0.05, wetY );
	diffuseColor.rgb *= 1.0 - 0.32 * wet;
	roughnessFactor = mix( roughnessFactor, min( roughnessFactor, wetGloss ), wet );
}
#endif`;

/**
 * No mirror of the sky on a matt surface (the lead, after the fifth review's K-2: "the village's roofs are dark").
 * three.js gives every standard material a reflection of the environment, and its fit leaves even the roughest surface
 * a good share of the sky's brightness at a glancing angle. A gull sees every roof, quay and deck at a glance, so dark
 * slate, tarred timber, cinders and tarmac all came out the pale lilac of the sky, and a hillside of slate roofs over
 * rendered walls read as one mass of white boxes. Measured on the default preset with the mirror off: the wharf's
 * jetty turns from lilac grey to timber brown and the town's roofs to slate, with nothing else changed.
 *
 * The mirror now fades with roughness: whole at MATT.gloss and under (glass, the wet line, paint, varnish, chrome),
 * none at MATT.matt and over (slate, render, rubble, timber, the ground). The sky still lights the surface (the diffuse
 * term), and the sun's own glint is direct light and stays. A material's own `envMapIntensity` does nothing here: with
 * `scene.environment` three.js reads `scene.environmentIntensity` for every material.
 */
export const MATT = { gloss: 0.55, matt: 0.85 } as const;

/** How much of the sky's mirror a surface of this roughness keeps (1 = all, 0 = none): the shader's rule, for tests. */
export function skyMirror(roughness: number): number {
  const t = Math.min(1, Math.max(0, (roughness - MATT.gloss) / (MATT.matt - MATT.gloss)));
  return 1 - t * t * (3 - 2 * t);
}

/** GLSL: appended to three.js's `lights_fragment_end` (standard materials only: the others have no roughness). */
export const MATT_GLSL = /* glsl */ `
#ifdef STANDARD
	// Gull Britannia (finish.ts): no mirror of the sky on a matt surface.
	reflectedLight.indirectSpecular *= 1.0 - smoothstep( ${f(MATT.gloss)}, ${f(MATT.matt)}, material.roughness );
#endif`;

/**
 * Shade is lit twice by the sky (agent look4, after the fifth review: "a pavement in shade is sky blue"). The
 * hemisphere light (gullScene.ts) is the sky's light and the ground's bounce, a pale blue above and a warm grey below;
 * the environment's diffuse light (three.js's irradiance from `scene.environment`, the PMREM of the sky) is the sky's
 * light again, the whole sphere of it, as saturated as the sky is drawn. Together the shaded side of a street came out
 * the blue of the sky. The environment keeps its brightness on a surface but only SHADE.skyTint of its colour, so shade
 * takes its tint from the hemisphere light alone: a cool grey under a blue sky, warmer where the sunlit ground bounces.
 * Its mirror (the specular part) keeps the sky's own colour: glass and water still show a blue sky.
 */
export const SHADE = { skyTint: 0.3 } as const;

/** What the environment's diffuse light becomes for a sky colour (linear RGB): the shader's rule, for tests. */
export function shadeIrradiance(rgb: readonly [number, number, number]): [number, number, number] {
  const y = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return rgb.map((c) => y + (c - y) * SHADE.skyTint) as [number, number, number];
}

/** GLSL: put before three.js's indirect specular in `lights_fragment_end` (standard materials only). */
export const SHADE_GLSL = /* glsl */ `
#ifdef STANDARD
	// Gull Britannia (finish.ts): the sky lights shade once in colour (the hemisphere light), here only in brightness.
	iblIrradiance = mix( vec3( dot( iblIrradiance, vec3( 0.2126, 0.7152, 0.0722 ) ) ), iblIrradiance, ${f(SHADE.skyTint)} );
#endif
`;

/**
 * There is no sky under the horizon (agent shine). The sky's light map is the sky alone, and three.js's sky below the
 * horizon is the horizon's own colour, the brightest there is, all the way down: so the side of a hull or a car, which
 * mirrors the water or the street, mirrored a white sky instead, and as soon as the cascades' presets shone at all
 * (sunlight.ts, shineLines) every black hull there was slate blue, every red car pink and every varnished hatch mauve.
 * What a surface mirrors from below the horizon is now the ground's: GROUND_MIRROR.share of the brightness of the sky it
 * would have had, and none of its colour. The rougher the surface, the wider the turn from one to the other, as its
 * mirror is the more blurred. Under the cascades only (Balanced, Ultra): Smooth's picture is as it was (D227).
 */
export const GROUND_MIRROR = { share: 0.2, edge: 0.06, blur: 0.5 } as const;

/** How much of the sky a mirror looking `up` (the world's up in its direction, -1 to 1) keeps: the shader's rule, for tests. */
export function skyAbove(up: number, roughness: number): number {
  const w = GROUND_MIRROR.edge + GROUND_MIRROR.blur * roughness;
  const t = Math.min(1, Math.max(0, (up + w) / (2 * w)));
  return t * t * (3 - 2 * t);
}

/**
 * Paint is not a sheet of sky (agent shine). A mirrored sky here is near two thirds as bright as sunlit white paint, some
 * three times what it is out of doors, so a satin coat took it as a wash of pale blue: black cars were navy, maroon ones
 * purple, a varnished hatch mauve. What is neither metal nor clear (no metalness, rougher than `clear`) keeps `share` of
 * the sky's brightness in its mirror and `tint` of its colour, whole by `satin`. Chrome, bare metal and glass keep it all,
 * and the sun's own glint is untouched. Under the cascades only, as the rule above (D227).
 */
export const PAINT_MIRROR = { clear: 0.2, satin: 0.45, share: 0.5, tint: 0.35 } as const;

/** GLSL: put before three.js's indirect specular in `lights_fragment_end`, after it has read the sky (`radiance`). */
export const GROUND_MIRROR_GLSL = /* glsl */ `
#if defined( STANDARD ) && defined( USE_ENVMAP ) && defined( USE_CSM )
{
	// Gull Britannia (finish.ts): what is mirrored from under the horizon is the ground, not the sky.
	float mirrorUp = dot( viewMatrix[ 1 ].xyz, reflect( - geometryViewDir, geometryNormal ) );
	float mirrorW = ${f(GROUND_MIRROR.edge)} + ${f(GROUND_MIRROR.blur)} * material.roughness;
	vec3 mirrorGround = vec3( ${f(GROUND_MIRROR.share)} * dot( radiance, vec3( 0.2126, 0.7152, 0.0722 ) ) );
	radiance = mix( mirrorGround, radiance, smoothstep( - mirrorW, mirrorW, mirrorUp ) );
	// And paint takes less of the sky, and less of its blue, than chrome and glass do.
	float mirrorPaint = ( 1.0 - material.metalness ) * smoothstep( ${f(PAINT_MIRROR.clear)}, ${f(PAINT_MIRROR.satin)}, material.roughness );
	vec3 mirrorSatin = ${f(PAINT_MIRROR.share)} * mix( vec3( dot( radiance, vec3( 0.2126, 0.7152, 0.0722 ) ) ), radiance, ${f(PAINT_MIRROR.tint)} );
	radiance = mix( radiance, mirrorSatin, mirrorPaint );
	#ifdef USE_CLEARCOAT
		float coatUp = dot( viewMatrix[ 1 ].xyz, reflect( - geometryViewDir, geometryClearcoatNormal ) );
		float coatW = ${f(GROUND_MIRROR.edge)} + ${f(GROUND_MIRROR.blur)} * material.clearcoatRoughness;
		vec3 coatGround = vec3( ${f(GROUND_MIRROR.share)} * dot( clearcoatRadiance, vec3( 0.2126, 0.7152, 0.0722 ) ) );
		clearcoatRadiance = mix( coatGround, clearcoatRadiance, smoothstep( - coatW, coatW, coatUp ) );
	#endif
}
#endif
`;

/** three.js's line for a flat-shaded face's normal (`normal_fragment_begin`), which the rule below takes the place of. */
export const FLAT_NORMAL_THREE = 'vec3 normal = normalize( cross( fdx, fdy ) );';
/**
 * GLSL: a flat-shaded face's normal. It is the cross of its position's two slopes across the screen, and a face seen
 * edge on, or one smaller than a pixel, has slopes along one line: the cross is nothing, three.js's `normalize` of
 * nothing is not a number, and nor is any light on the face. E-29: the coast's rocks on the far shore gave one such
 * pixel to the water's mirror in 8 frames of 129, and it went through the mirror's smaller copies as a black block
 * on the far water. Such a face is given the normal that looks at the eye.
 */
export const FLAT_NORMAL_GLSL = /* glsl */ `
	// Gull Britannia (finish.ts): a face seen edge on has no normal by its slopes: it looks at the eye.
	vec3 flatN = cross( fdx, fdy );
	float flatL = dot( flatN, flatN );
	vec3 normal = flatL > 0.0 ? flatN * inversesqrt( flatL ) : vec3( 0.0, 0.0, 1.0 );
`;

/** The shader's rule for a flat face's normal from its two slopes (view space), for tests. */
export function flatNormal(fdx: readonly [number, number, number], fdy: readonly [number, number, number]): [number, number, number] {
  const n = [fdx[1] * fdy[2] - fdx[2] * fdy[1], fdx[2] * fdy[0] - fdx[0] * fdy[2], fdx[0] * fdy[1] - fdx[1] * fdy[0]] as const;
  const l = n[0] * n[0] + n[1] * n[1] + n[2] * n[2];
  if (!(l > 0)) return [0, 0, 1];
  const k = 1 / Math.sqrt(l);
  return [n[0] * k, n[1] * k, n[2] * k];
}

let installed = false;

/** Patch three.js's shader chunks (once, before anything is compiled). */
export function installFinish(): void {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  const tm = C.tonemapping_pars_fragment!;
  const fit = /vec3 RRTAndODTFit\( vec3 v \) \{[\s\S]*?\n\}/;
  if (!fit.test(tm) || !tm.includes(CUSTOM_STUB)) throw new Error('finish.ts: three.js tone mapping chunk changed');
  C.tonemapping_pars_fragment = tm
    .replace(fit, TONE_CURVE_GLSL.trim())
    .replace(CUSTOM_STUB, `${GRADE_GLSL}\nvec3 CustomToneMapping( vec3 color ) { return periodGrade( ACESFilmicToneMapping( color ) ); }`);
  C.roughnessmap_fragment = `${C.roughnessmap_fragment}\n${WETLINE_GLSL}`;
  const end = C.lights_fragment_end!;
  if (!end.includes('RE_IndirectSpecular(')) throw new Error('finish.ts: three.js lights_fragment_end chunk changed');
  const spec = '#if defined( RE_IndirectSpecular )';
  if (!end.includes(spec)) throw new Error('finish.ts: three.js lights_fragment_end chunk changed');
  C.lights_fragment_end = `${end.replace(spec, `${SHADE_GLSL}\n${GROUND_MIRROR_GLSL}\n${spec}`)}\n${MATT_GLSL}`;
  const flat = C.normal_fragment_begin!;
  if (!flat.includes(FLAT_NORMAL_THREE)) throw new Error('finish.ts: three.js normal_fragment_begin chunk changed');
  C.normal_fragment_begin = flat.replace(FLAT_NORMAL_THREE, FLAT_NORMAL_GLSL.trim());
}

/** The renderer's tone mapping for the period-colour setting: the graded curve, or the curve alone. */
export function toneMappingFor(periodColour: boolean): THREE.ToneMapping {
  return periodColour ? THREE.CustomToneMapping : THREE.ACESFilmicToneMapping;
}

/**
 * GLSL for scene.ts's horizon reader (the haze's colour is read from the sky as it is shown): `displayMap(c, exposure)`
 * maps linear light to display-linear exactly as the renderer will.
 */
export function displayMapGlsl(periodColour: boolean): string {
  return /* glsl */ `
${TONE_CURVE_GLSL}
${GRADE_GLSL}
vec3 displayMap( vec3 color, float exposure ) {
	const mat3 ACESInputMat = mat3( vec3( 0.59719, 0.07600, 0.02840 ), vec3( 0.35458, 0.90834, 0.13383 ), vec3( 0.04823, 0.01566, 0.83777 ) );
	const mat3 ACESOutputMat = mat3( vec3( 1.60475, -0.10208, -0.00327 ), vec3( -0.53108, 1.10813, -0.07276 ), vec3( -0.07367, -0.00605, 1.07602 ) );
	color *= exposure / 0.6;
	color = ACESOutputMat * RRTAndODTFit( ACESInputMat * color );
	color = clamp( color, 0.0, 1.0 );
	${periodColour ? 'color = periodGrade( color );' : ''}
	return color;
}`;
}
