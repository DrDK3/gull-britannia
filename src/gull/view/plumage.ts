/**
 * The player's gull close to (agent portrait, O-118): feathers, light through them, a living eye. One material in the place
 * of the outlined one (D456: the hairline is gone), so it is no program more and, with no shell of a second skin round the bird, a third
 * fewer triangles. Everything is drawn on the model gullRig.ts builds, by what each vertex is (`PLUME`) and where it is on
 * the bird at rest. Drawing only.
 *
 * - **Feathers.** A flight feather is its own blade: a shaft, a vane lighter and darker by its number, a fine dark edge where
 *   the next one lies on it. The coverts, the back and the breast are coats of overlapping feathers worked in the shader
 *   (`plShingle`), each with its tip's edge, its own shade and the slope of its vane. All of it fades out before it is finer
 *   than a pixel, to the same mean colour.
 * - **Light through the wing.** The sun on the far side of a vane shows on this one: warm, most at the tips, less where two
 *   feathers lie double, none through the bones along the leading edge. It is `skyLight()`'s sun (materialFx.ts SUN_THROUGH), and none when a roof
 *   stands between (`GULL_LIGHT.sunlit`: the wing would always read as in its own shadow, so the shadow map cannot say).
 * - **Held apart from what is behind it** by light and shade: a grey back's edge takes a rim of the sky, a white side's edge
 *   turns to shade, and the underside takes the bounce of what is under the bird: the street's warm, the river's cool.
 */
import * as THREE from 'three';
import { tiltGLSL } from '../../render/closeDetail';
import { SUN_THROUGH, VIEWPORT } from '../../render/materialFx';
import { shared } from '../../render/dispose';
import { RIG_ALONG, RIG_LAMP, RIG_WRAP } from './rig';

/** What a vertex of the hero is (`aPlume.w`), and what its other three numbers are for each. */
export const PLUME = {
  /** Nothing drawn on it. */
  plain: 0,
  /** A flight feather of the wing, and of the tail: how far along, how far across (−1 … 1, outward positive), its number. */
  flight: 1,
  tail: 2,
  /** The wing's coverts: how far back from the leading edge (0 … 1 of the panel), how far out (m). */
  coverts: 3,
  /** Body: how far its surface looks up (−1 … 1): the mantle is where it does. */
  body: 4,
  /** The folded wing. */
  folded: 5,
  /** Head and neck: short, soft, white. */
  head: 6,
  bill: 7,
  leg: 8,
  /** Webs: thin enough for the sun. */
  web: 9,
  /** An eye: along the head and up from its middle, in its radii. */
  eye: 10,
} as const;

/**
 * (plumage) The wing's flight feathers by number (`aPlume.z` mod 60; the right wing's are 60 on): ten primaries from the wrist out,
 * then the secondaries from the body out.
 */
export const FEATHER = { primary: 20, secondary: 30, wing: 60, /** (flock) Added for the underside of a feather of the flock's. */ below: 120 } as const;

/**
 * (plumage) The pattern on them, as the bird has it: the secondaries' white ends are the wing's white trailing edge, which runs on over the
 * inner primaries; the outer six end in black, tipped white, and the two longest have a white mirror in the black.
 * They are marks of a centimetre or two, and from the chase camera a pixel is a centimetre: cut hard, a triangle a colour, they were a
 * row of white dashes down the wing. So each is drawn by the pixels it has: an edge is as wide as a pixel and a half, and a mark by
 * itself (a tip, a mirror) goes down to `least` of its white before it is one pixel (`MARK`), as it does to an eye at that distance. The
 * trailing edge is one band, not a row of marks, and keeps more.
 */
export const WING_PATTERN = {
  /** Where the trailing edge's white begins on a secondary (0 the root … 1 the tip). */
  secondary: 0.82,
  /** Innermost first: where the grey ends, where a mirror begins and ends (0, 0: none), where the white tip begins. */
  primaries: [
    [0.84, 0, 0, 0.84],
    [0.84, 0, 0, 0.84],
    [0.85, 0, 0, 0.85],
    [0.86, 0, 0, 0.86],
    [0.7, 0, 0, 0.9],
    [0.54, 0, 0, 0.91],
    [0.42, 0, 0, 0.92],
    [0.32, 0, 0, 0.93],
    [0.22, 0.7, 0.81, 0.94],
    [0, 0.64, 0.83, 0.95],
  ],
} as const;

/** A white mark by itself: whole at `whole` pixels long, at `gone` and under only `least` of it left. */
export const MARK = { gone: 1.5, whole: 6, tip: 0.1, mirror: 0.3, edge: 0.55 } as const;
/**
 * (flock) A wing seen edge on is a line a pixel or two deep: its white front, its grey, its white hind edge and its pale underside fell on those
 * pixels by turns, and she was a broken white line. So a wing this many pixels deep to the lens (`gone`) is one tone across, the arm's or the
 * hand's, lit by one face; from `whole` on she has her pattern.
 */
export const THIN_PX = { gone: 2.4, whole: 8 } as const;
/** The wing's depth front to back (m), and its thickness: what it shows of itself edge on. */
export const WING_DEPTH = { chord: 0.15, thick: 0.02 } as const;
/** How much of the wing's pattern is drawn when it is `facing` (|n.v|) to the lens and a pixel is `mpp` metres (the shader's rule, for tests). */
export const wingShown = (facing: number, mpp: number): number => step01(THIN_PX.gone, THIN_PX.whole, (WING_DEPTH.chord * facing + WING_DEPTH.thick) / mpp);
/** A feather's own shade, edge and shaft: whole while it is this many pixels wide, gone at this many. */
export const FEATHER_PX = { whole: 6, gone: 2.6 } as const;
const step01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of a mark's white is drawn when it is `px` pixels long (the shader's rule, for tests). */
export const markShown = (px: number, least: number): number => least + (1 - least) * step01(MARK.gone, MARK.whole, px);
/** How much of a feather's own detail is drawn when it is `px` pixels wide (the shader's rule, for tests). */
export const featherShown = (px: number): number => 1 - step01(2 / FEATHER_PX.whole, 2 / FEATHER_PX.gone, 2 / px);

/** What the game tells the bird's skin each frame. */
export const GULL_LIGHT = {
  /** 1 with the sun on the bird, 0 with something between. */
  sunlit: { value: 1 },
  /** What lies under it: 0 a street or a roof, 1 the river. */
  overWater: { value: 0 },
  /** The lid: 0 open … 1 shut. */
  blink: { value: 0 },
  /** Where the eye is turned in the head: forward, up (each −1 … 1). */
  gaze: { value: new THREE.Vector2() },
  /** (nearlens) How much of what is behind her, from the lens, is a bright sky (0 … 1): `againstSky`, eased. */
  sky: { value: 0 },
};

/**
 * (nearlens) Against a bright sky she is seen as any bird is, from the side the light is not on: this share of her light is
 * left, a little cool. Over the town and the river she is 14 to 50 L* lighter than what is behind her and wants nothing;
 * against cloud she was the cloud's own white (reports/agents/nearlens.md has the figures, and why a darker back is no mend).
 */
export const AGAINST_SKY = [0.36, 0.39, 0.45] as const;

/**
 * How much of what lies behind the gull is sky, seen from the lens (0 … 1): three lines past her (at her, over her and
 * under her by a wing's half length), followed out over the ground's tops. e, n and h as in the game (m).
 */
export function againstSky(lens: { e: number; n: number; h: number }, gull: { e: number; n: number; h: number }, top: (e: number, n: number) => number): number {
  let open = 0;
  const flat = Math.max(0.3, Math.hypot(gull.e - lens.e, gull.n - lens.n));
  for (const up of [-0.3, 0, 0.3]) {
    const [de, dn, dh] = [(gull.e - lens.e) / flat, (gull.n - lens.n) / flat, (gull.h + up - lens.h) / flat];
    let hit = false;
    for (let d = flat + 3, step = 3; d < 2500 && !hit; d += step, step = Math.max(3, d * 0.06)) {
      const h = lens.h + dh * d;
      if (h > 260) break; // (over every hill there is)
      hit = h < top(lens.e + de * d, lens.n + dn * d);
    }
    if (!hit) open++;
  }
  return open / 3;
}

/** How the bird's own edges are lit, in place of a line: from this much turned away (1 − |n·v|) to edge on. */
export const GULL_EDGE = {
  from: 0.34,
  /** A white edge turned from the sky goes to shade: by this much, towards this tint. */
  shade: 0.6,
  tint: [0.5, 0.58, 0.7] as const,
  /** A grey back's edge takes this much of the sky's light as a rim. */
  rim: 0.45,
} as const;

/** How much of the sun a vane lets through at its tip, before the feather's own colour (E: a white primary passes about a third). */
export const THROUGH = { flight: 0.62, tail: 0.72, coverts: 0.2, web: 0.3 } as const;

/**
 * (plumage) She flies as near a street lamp as her wingtip: there its light has no limit, and by night she was a white paper bird with no
 * feather on her (L* 94 on the Embankment). Nearer than this (m) it lights her no more than here (lamplight.ts has every other thing's rule).
 */
export const LAMP_NEAREST = 5;

const f = (x: number) => x.toFixed(4);

/** (flock) Where the coverts' hind lip begins (0 the leading edge … 1). */
export const LIP = 0.8;

/** (flock) The flight feathers' pattern by the pixels it has: hers, and every other gull's (fauna/flockSkin.ts). */
export const WING_GLSL = /* glsl */ `
// (plumage) An edge in a feather's colour at u = at, never sharper than the pixels it falls on.
float plEdge( float at, float u, float px ) { float w = max( 0.006, 0.8 * px ); return smoothstep( at - w, at + w, u ); }
// A mark "px" pixels long, standing alone: down to "least" of its white before it is a pixel (MARK).
float plMark( float px, float least ) { return mix( least, 1.0, smoothstep( ${f(MARK.gone)}, ${f(MARK.whole)}, px ) ); }
const vec4 PRIMARY[ 10 ] = vec4[ 10 ]( ${WING_PATTERN.primaries.map((p) => `vec4( ${p.map(f).join(', ')} )`).join(', ')} );
// The pattern of a wing's flight feather, by its number, in three colours: those of its upper side, or the paler ones underneath.
vec3 plWing( float u, float number, float px, vec3 grey, vec3 white, vec3 black ) {
	float n = floor( mod( number, ${f(FEATHER.wing)} ) + 0.5 );
	if ( n > ${f(FEATHER.secondary - 0.5)} ) return mix( grey, white, plEdge( ${f(WING_PATTERN.secondary)}, u, px ) * plMark( ${f(1 - WING_PATTERN.secondary)} / max( px, 1e-4 ), ${f(MARK.edge)} ) );
	int j = int( n - ${f(FEATHER.primary)} );
	vec4 b = PRIMARY[ clamp( j, 0, 9 ) ];
	if ( j < 4 ) return mix( grey, white, plEdge( b.w, u, px ) * plMark( ( 1.0 - b.w ) / max( px, 1e-4 ), ${f(MARK.edge)} ) );
	vec3 c = mix( grey, black, b.x > 0.0 ? plEdge( b.x, u, px ) : 1.0 );
	float mirror = b.z > 0.0 ? plEdge( b.y, u, px ) * ( 1.0 - plEdge( b.z, u, px ) ) * plMark( ( b.z - b.y ) / max( px, 1e-4 ), ${f(MARK.mirror)} ) : 0.0;
	float tip = plEdge( b.w, u, px ) * plMark( ( 1.0 - b.w ) / max( px, 1e-4 ), ${f(MARK.tip)} );
	return mix( c, white, max( mirror, tip ) );
}
// The folded wing at z (m along the bird), looking up by ny: the grey, a white crescent, and the black with the primaries' white tips along its upper
// edge. Painted a face at a time they were teeth, and from a few metres a row of dots. (w: the white's share, for what lies on it.)
vec4 plFolded( vec3 grey, vec3 white, vec3 black, float z, float ny, float pz, float pn ) {
	pz = max( pz, 1e-5 );
	vec3 c = mix( grey, black, smoothstep( 0.127 - 0.8 * pz, 0.127 + 0.8 * pz, z ) );
	float w = max( 0.0015, 0.8 * pz );
	float pale = smoothstep( 0.118 - w, 0.118 + w, z ) * ( 1.0 - smoothstep( 0.136 - w, 0.136 + w, z ) ) * plMark( 0.018 / pz, ${f(MARK.mirror)} );
	vec4 at = abs( vec4( 0.186, 0.224, 0.26, 0.294 ) - z );
	// (each a crescent: widest at the top of the wing)
	float wide = 0.0085 * sqrt( clamp( ( ny - 0.2 ) * 1.6, 0.0, 1.0 ) );
	float tip = ( 1.0 - smoothstep( wide - w, wide + w, min( min( at.x, at.y ), min( at.z, at.w ) ) ) ) * smoothstep( 0.2 - pn, 0.3 + pn, ny ) * plMark( 0.015 / pz, ${f(MARK.tip)} );
	pale = max( pale, tip );
	return vec4( mix( c, white, pale ), pale );
}
`;

const PARS = /* glsl */ `
uniform float uRigWrap;
uniform mat4 uRigLampBox;
uniform vec3 uRigLamp;
uniform vec3 uRigAlong[ 16 ];
uniform vec3 uSunDirView;
uniform vec3 uSunLight;
uniform float uGullSunlit;
uniform float uGullWater;
uniform float uGullBlink;
uniform vec2 uGullGaze;
uniform float uGullSky;
varying vec3 vRigWorld;
varying vec3 vRest;
varying vec4 vPlume;
varying vec3 vPlain;
varying float vMpp;    // (flock) metres a pixel, square to the lens
varying float vOver;   // and how far the lens is over the wing (-1 under it ... 1)
float plThin = 0.0;    // (flock) how far the wing is a line (THIN_PX)
float plThrough = 0.0; // how much of the sun comes through here
vec2 plRise = vec2( 0.0 ); // how much higher the feather stands a pixel across and a pixel up (m), for its slope
float plLit = 0.0;     // and how much of it is coming through here now
float plRough = 0.82;
float plForm = 1.0;    // (plumage) how much of a vane's own camber is left: none when the feather is a few pixels wide
float plHash( vec2 q ) { return fract( sin( dot( q, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float plNoise( vec2 q ) {
	vec2 i = floor( q );
	vec2 w = fract( q );
	w = w * w * ( 3.0 - 2.0 * w );
	return mix( mix( plHash( i ), plHash( i + vec2( 1.0, 0.0 ) ), w.x ), mix( plHash( i + vec2( 0.0, 1.0 ) ), plHash( i + vec2( 1.0, 1.0 ) ), w.x ), w.y );
}
// (flock) Of one length, and never a division by none: between two faces that look apart the way to look runs through nothing.
vec3 plUnit( vec3 v ) { return v * inversesqrt( max( dot( v, v ), 1e-12 ) ); }
// 1 on a line of half-width w; thinner than a pixel it is drawn a pixel wide and as much fainter.
float plLine( float d, float w, float px ) { float W = max( w, 0.6 * px ); return ( w / W ) * ( 1.0 - smoothstep( W, W + 1.4 * px, abs( d ) ) ); }

${WING_GLSL}
// A coat of overlapping feathers. p counts feathers: x across, y towards their tips. Gives how far inside its own tip's edge
// the point is, how far across the feather (-0.5 to 0.5), how far past the edge of the feather lying on it (1 when clear of it), and its number.
vec4 plShingle( vec2 p ) {
	float r = floor( p.y ) - 1.0;
	float s = p.x + 0.5 * mod( r, 2.0 );
	float x = fract( s ) - 0.5;
	float tip = 1.2 + 0.66 * sqrt( max( 0.0, 1.0 - 4.0 * x * x ) );
	float y = p.y - r;
	float past = 1.0;
	if ( y > tip ) {
		past = y - tip;
		r += 1.0;
		s = p.x + 0.5 * mod( r, 2.0 );
		x = fract( s ) - 0.5;
		y -= 1.0;
		tip = 1.2 + 0.66 * sqrt( max( 0.0, 1.0 - 4.0 * x * x ) );
	}
	return vec4( tip - y, x, past, plHash( vec2( floor( s ), r ) ) );
}
// The coat's shade at p, for feathers of size (m) seen at fw m a pixel; "deep" is how plain the edges are.
float plCoat( vec2 p, float size, float fw, float deep, float shaft ) {
	float seen = 1.0 - smoothstep( 0.22, 0.6, fw / size );
	vec4 c = plShingle( p / size );
	float px = fw / size;
	float k = 1.0 + ( c.w - 0.5 ) * 0.22 * deep;
	k *= 1.0 - deep * 0.62 * exp( -c.z * 8.0 ) * step( c.z, 0.99 );   // the shade under the one that lies on it
	k *= 1.0 + deep * 0.24 * ( 1.0 - smoothstep( 0.05, 0.2, c.x ) );  // its own tip, worn pale
	k *= 1.0 - deep * shaft * 0.3 * plLine( c.y, 0.035, px ) * smoothstep( 0.1, 0.4, c.x );
	float form = ( 1.0 - smoothstep( 0.08, 0.2, px ) ) * deep;
	plRise += form * ( vec2( dFdx( p.x ), dFdy( p.x ) ) * ( -0.42 * c.y ) + vec2( dFdx( p.y ), dFdy( p.y ) ) * 0.07 );
	return mix( 1.0 - 0.07 * deep, k, seen );
}

vec3 plumage( vec3 col ) {
	float fw = max( length( fwidth( vRest ) ) * 0.7, 1e-5 ); // metres a pixel
	vec2 fp = fwidth( vPlume.xy );
	float kind = floor( vPlume.w + 0.5 );
	vec3 p = vRest;
	float k = 1.0;
	if ( kind < 0.5 ) return col;
	if ( kind < 3.5 && kind != 2.0 ) plThin = 1.0 - smoothstep( ${f(THIN_PX.gone)}, ${f(THIN_PX.whole)}, ( ${f(WING_DEPTH.chord)} * abs( dot( normalize( vViewPosition ), plUnit( vPlain ) ) ) + ${f(WING_DEPTH.thick)} ) / max( vMpp, 1e-5 ) );
	if ( kind < 2.5 ) {
		// ---- a flight feather: u along it, v across, its number
		float u = vPlume.x;
		float v = vPlume.y;
		float n = plHash( vec2( vPlume.z, 7.0 ) );
		if ( kind < 1.5 ) { bool below = col.g > 0.5; col = plWing( u, vPlume.z, fp.x, below ? UNDER : MANTLE, WHITE, below ? TIPUNDER : TIP ); }
		float dark = 1.0 - smoothstep( 0.02, 0.2, col.g );
		float seen = 1.0 - smoothstep( ${f(2 / FEATHER_PX.whole)}, ${f(2 / FEATHER_PX.gone)}, fp.y );
		float quiet = kind > 1.5 ? 0.6 : 1.0;
		k *= 1.0 + ( n - 0.5 ) * 0.2 * quiet * seen;
		float rim = smoothstep( 0.86 - fp.y, 1.0, abs( v ) );
		k *= 1.0 - 0.42 * quiet * seen * rim * ( 1.0 - 0.5 * dark );
		float shaft = plLine( v - 0.12, 0.045 * ( 1.2 - u ), fp.y );
		col = mix( col, dark > 0.5 ? col * 2.4 + 0.012 : col * 0.7, 0.8 * quiet * seen * shaft );
		// The barbs run out from the shaft: streaks at a slant, a few to a feather, where a pixel is under a millimetre or two.
		float barb = plNoise( vec2( ( u * 5.0 + abs( v - 0.12 ) * 0.9 ) * 13.0, vPlume.z * 3.7 + step( 0.12, v ) * 9.0 ) );
		k *= 1.0 + ( barb - 0.5 ) * 0.2 * ( 1.0 - smoothstep( 0.0012, 0.004, fw ) );
		// Its root lies under the coverts.
		k *= mix( 0.76, 1.0, max( smoothstep( 0.02, 0.4, u ), smoothstep( 0.06, 0.15, fp.x ) ) );
		plThrough = ( kind > 1.5 ? ${f(THROUGH.tail)} : ${f(THROUGH.flight)} ) * smoothstep( 0.08, 0.9, u ) * ( 1.0 - 0.5 * smoothstep( 0.45, 0.95, abs( v ) ) ) * ( 1.0 - 0.7 * seen * shaft );
		plRise = vec2( dFdx( v ), dFdy( v ) ) * ( -0.007 * v * seen );
		plRough = mix( 0.8, 0.58, dark );
		plForm = seen;
	} else if ( kind < 3.5 ) {
		// ---- the wing's coverts: small on the arm, then a row of long ones over the flight feathers' roots
		float t = vPlume.x;
		float x = vPlume.y;
		// (plumage) The hand's black, and the arm's narrow white leading edge, each as soft as its pixels are large.
		bool below = col.g > 0.5;
		float hand = 0.004 + fw;
		float tpx = fwidth( t );
		vec3 top = mix( MANTLE, WHITE, ( 1.0 - plEdge( 0.1, t, tpx ) ) * ( 1.0 - smoothstep( 0.44, 0.48, x ) ) * plMark( 0.1 / max( tpx, 1e-4 ), 0.3 ) );
		top = mix( top, TIP, smoothstep( 0.53 - hand, 0.53 + hand, x ) );
		vec3 down = mix( UNDER, TIPUNDER, smoothstep( 0.5 - hand, 0.5 + hand, x ) );
		// (plumage, flock) The coat's hind lip is a few millimetres of both faces: seen from behind it was a row of white specks along the grey, and from
		// below a dark dotted line on the white. Where it is finer than its pixels it is of the face the lens is on.
		float lip = smoothstep( ${f(LIP)}, 0.94, t ) * smoothstep( 0.03, 0.09, tpx );
		float over = smoothstep( -0.3, 0.3, vOver );
		col = mix( down, top, below ? lip * over : 1.0 - lip * ( 1.0 - over ) );
		float pale = 1.0 - 0.45 * smoothstep( 0.55, 0.8, col.g );
		float greater = smoothstep( 0.56, 0.6, t );
		if ( greater < 0.5 ) k *= plCoat( vec2( x * 0.95, t * 0.085 ), 0.0125, fw, 0.7 * pale, 0.2 );
		else {
			float s = x / 0.0185;
			float a = fract( s ) - 0.5;
			float px = fw / 0.0185;
			float seen = 1.0 - smoothstep( ${f(1 / FEATHER_PX.whole)}, ${f(1 / FEATHER_PX.gone)}, px );
			k *= 1.0 + ( plHash( vec2( floor( s ), 3.0 ) ) - 0.5 ) * 0.16 * seen;
			k *= 1.0 - 0.42 * seen * pale * plLine( 0.5 - abs( a ), 0.06, px );
			k *= 1.0 - 0.25 * seen * pale * plLine( a, 0.03, px );
			// (plumage) The shade at their roots and the pale of their ends are a centimetre: a pixel's width, they were a dotted line.
			float rows = 1.0 - smoothstep( 0.03, 0.09, fwidth( t ) );
			k *= 1.0 - 0.3 * pale * rows * ( 1.0 - smoothstep( 0.6, 0.68, t ) );
			k *= 1.0 + 0.22 * rows * smoothstep( 0.86, 0.96, t );
			plRise = vec2( dFdx( x ), dFdy( x ) ) * ( -0.6 * a * seen );
				// (flock) Their hind lip turns over in a few millimetres: from behind it was a dark line a pixel wide along the wing. It is lit as the wing is.
				plForm = mix( 1.0, rows, smoothstep( 0.62, 0.8, t ) );
		}
		// The bones and the muscle along the leading edge are dark to the sun; behind them it begins to show.
		plThrough = ${f(THROUGH.coverts)} * smoothstep( 0.42, 0.95, t );
	} else if ( kind < 4.5 ) {
		// ---- the body: white, and the grey mantle and its long scapulars over the back, whose edge is the feathers' own
		vec2 q = vec2( atan( p.x, p.y ) * 0.078, p.z );
		vec4 c = plShingle( q / 0.021 );
		float edge = 0.4 + 0.09 * ( c.w - 0.5 ) + 0.26 * c.y * c.y;
		float ends = 0.008 * ( c.w - 0.5 ) + 0.03 * c.y * c.y;
		float soft = 0.02 + 3.0 * fw;
		float mantle = smoothstep( edge - soft, edge + soft, vPlume.x ) * smoothstep( -0.094 - fw, -0.09 + fw, p.z - ends ) * ( 1.0 - smoothstep( 0.125 - fw, 0.13 + fw, p.z + ends ) );
		col = mix( col, MANTLE, mantle );
		if ( mantle > 0.5 ) k *= plCoat( q, 0.021, fw, 0.95, 0.9 );
		else {
			k *= plCoat( q, 0.0145, fw, 0.2, 0.0 );
			k *= 1.0 + ( plNoise( vec2( q.x * 420.0, q.y * 130.0 ) ) - 0.5 ) * 0.09 * ( 1.0 - smoothstep( 0.002, 0.006, fw ) );
			plRough = 0.92;
		}
	} else if ( kind < 5.5 ) {
		// ---- the wing folded: coverts, the tertials long and grey, and the black primaries laid one on another
		vec4 laid = plFolded( col, WHITE, TIP, p.z, vPlume.y, fwidth( p.z ), fp.y );
		col = laid.rgb;
		if ( p.z < 0.136 ) {
			float size = mix( 0.012, 0.03, smoothstep( -0.04, 0.09, p.z ) );
			float far = smoothstep( 0.0, 0.03, p.z );
			k *= mix( plCoat( vec2( p.y * 1.1, p.z ), 0.014, fw, 0.85, 0.5 ), plCoat( vec2( p.y * 1.5 + p.z * 0.25, p.z * 0.62 ), 0.023, fw, 0.85, 0.9 ), step( 0.5, far ) );
		} else {
			float s = ( p.y - 0.03 + ( p.z - 0.136 ) * 0.04 ) * 105.0;
			float seen = 1.0 - smoothstep( 0.0025, 0.006, fw );
			float a = fract( s ) - 0.5;
			col += 0.03 * seen * ( 1.0 - laid.w ) * plLine( a, 0.09, fw * 105.0 );
			k *= 1.0 + 0.25 * seen * ( plHash( vec2( floor( s ), 5.0 ) ) - 0.5 );
			plRough = 0.58;
		}
	} else if ( kind < 6.5 ) {
		// ---- the head and the neck: too fine for feathers, a nap that lies back
		vec2 q = vec2( atan( p.x, p.y - 0.035 ) * 0.04, p.z );
		float nap = plNoise( vec2( q.x * 900.0, q.y * 260.0 ) ) * 0.6 + plNoise( vec2( q.x * 300.0, q.y * 110.0 ) ) * 0.4;
		k *= 1.0 + ( nap - 0.5 ) * 0.12 * ( 1.0 - smoothstep( 0.0015, 0.005, fw ) );
		// The hollow about the eye, and the feathers' dark edge where the bill begins.
		vec2 e = vec2( p.z + 0.2275, p.y - 0.0475 ) / 0.0165;
		k *= 1.0 - 0.3 * exp( -dot( e, e ) * 1.1 ) * step( 0.02, abs( p.x ) );
		k *= 1.0 - 0.25 * smoothstep( -0.252, -0.262, p.z );
		plRough = 0.92;
	} else if ( kind < 7.5 ) {
		// ---- the bill: horn. Paler at the hook, a little darker at the base, and the line between the mandibles.
		k *= 0.86 + 0.14 * smoothstep( -0.252, -0.275, p.z );
		k *= 1.0 - 0.35 * plLine( p.y - 0.0203, 0.0006, fw ) * step( p.z, -0.262 );
		k *= 1.0 + ( plNoise( vec2( p.z * 900.0, p.y * 260.0 ) ) - 0.5 ) * 0.1 * ( 1.0 - smoothstep( 0.0008, 0.003, fw ) );
		if ( col.g > 0.3 ) {
			// The hook, the red spot at the angle of the lower mandible and the slit of the nostril: painted a face at a time they were diamonds.
			col = mix( col, HOOK, smoothstep( -0.318, -0.327, p.z ) );
			vec2 g = vec2( ( p.z + 0.302 ) / 0.0125, ( p.y - 0.0125 ) / 0.0062 );
			float e = fw / 0.007;
			col = mix( col, SPOT, ( 1.0 - smoothstep( 1.0 - e, 1.0 + e, length( g ) ) ) * step( p.y, 0.0203 ) );
			vec2 h = vec2( ( p.z + 0.279 ) / 0.0085, ( p.y - 0.0262 + ( p.z + 0.279 ) * 0.12 ) / 0.0015 );
			float nose = 1.0 - smoothstep( 0.6, 1.0 + fw / 0.002, length( h ) );
			k *= 1.0 - 0.75 * nose * step( 0.004, abs( p.x ) ) * min( 1.0, 0.003 / fw );
		}
		plRough = 0.4;
		plThrough = 0.08;
	} else if ( kind < 8.5 ) {
		// ---- the leg: scutes down the front of the shank
		float ring = fract( p.y * 260.0 ) - 0.5;
		k *= 1.0 - 0.3 * plLine( ring, 0.08, fw * 260.0 ) * ( 1.0 - smoothstep( 0.0012, 0.003, fw ) );
		plRough = 0.55;
	} else if ( kind < 9.5 ) {
		// ---- the web between the toes: thin, wrinkled, darker by the toes
		float w = plNoise( vec2( p.x * 420.0, p.z * 160.0 ) );
		k *= 1.0 + ( w - 0.5 ) * 0.28 * ( 1.0 - smoothstep( 0.0012, 0.004, fw ) );
		plRough = 0.5;
		plThrough = ${f(THROUGH.web)};
	} else {
		// ---- the eye: a pale iris in its yellow ring, the pupil turned to where the bird looks, and the lid that comes up from below
		vec2 e = vPlume.xy;
		float px = max( fp.x, fp.y );
		float r = length( e );
		vec2 g = e - uGullGaze * vec2( 0.2, 0.17 );
		float iris = 1.0 - smoothstep( 0.76 - px, 0.76 + px, r );
		float pupil = 1.0 - smoothstep( 0.37 - px, 0.37 + px, length( g ) );
		vec3 eye = mix( ORBITAL, IRIS * ( 0.72 + 0.28 * smoothstep( 0.35, 0.7, r ) ) * ( 1.0 - 0.45 * smoothstep( 0.62, 0.76, r ) ), iris );
		eye = mix( eye, vec3( 0.004 ), pupil );
		// A brow over it: the top of the eye is in the head's own shade.
		eye *= 1.0 - 0.4 * smoothstep( 0.25, 0.85, e.y );
		float lid = 1.0 - smoothstep( -px, px, e.y - mix( -1.3, 1.2, uGullBlink ) );
		col = mix( eye, vec3( 0.52, 0.5, 0.46 ), lid );
		plRough = mix( 0.12, 0.8, lid );
		return col;
	}
	if ( kind < 3.5 && kind != 2.0 && plThin > 0.0 ) {
		// (flock) The wing as a line: the arm's tone, the hand's black.
		vec3 arm = mix( UNDER, MANTLE, 0.5 + 0.5 * vOver );
		float end = 0.03 + 2.0 * vMpp;
		col = mix( col, mix( arm, TIP * 1.6, smoothstep( 0.54 - end, 0.54 + end, abs( p.x ) ) ), plThin );
		k = mix( k, 1.0, plThin );
		plRise *= 1.0 - plThin;
		plThrough = mix( plThrough, 0.2, plThin );
		plRough = mix( plRough, 0.9, plThin );
	}
	// The grey is a dry one: under a blue sky the bird is grey yet.
	col *= mix( vec3( 1.0 ), vec3( 1.05, 1.0, 0.9 ), smoothstep( 1.1, 1.3, col.b / max( col.r, 1e-4 ) ) );
	return col * k;
}

${tiltGLSL('plTilt', 0.004)}`;

/** The black of the primaries from underneath: thinner, and paler. */
export const TIP_UNDER = 0x3a3d45;

const colour = (hex: number) => {
  const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
  return `vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} )`;
};

/** The colours the shader lays on for itself (sRGB hex): the rest are the vertices'. */
export interface PlumageColours {
  gullWhite: number;
  primary: number;
  wingUnder: number;
  mantle: number;
  iris: number;
  orbital: number;
  billPale: number;
  gonys: number;
}

let GULL: THREE.MeshStandardMaterial | undefined;
/** The hero's material: rigMaterial()'s light, and all of the above. One for the page; never disposed with a gull. */
export function gullMaterial(c: PlumageColours): THREE.MeshStandardMaterial {
  if (GULL) return GULL;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uRigWrap: RIG_WRAP, uRigLampBox: RIG_LAMP.box, uRigLamp: RIG_LAMP.colour, uRigAlong: RIG_LAMP.along,
      uSunDirView: SUN_THROUGH.uSunDirView, uSunLight: SUN_THROUGH.uSunLight,
      uGullSunlit: GULL_LIGHT.sunlit, uGullWater: GULL_LIGHT.overWater, uGullBlink: GULL_LIGHT.blink, uGullGaze: GULL_LIGHT.gaze, uGullSky: GULL_LIGHT.sky, uViewportH: VIEWPORT.uViewportH,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPlume;\nvarying vec3 vRigWorld;\nvarying vec3 vRest;\nvarying vec4 vPlume;\nvarying vec3 vPlain;\nvarying float vMpp;\nvarying float vOver;\nuniform float uViewportH;\nvec3 plUnit( vec3 v ) { return v * inversesqrt( max( dot( v, v ), 1e-12 ) ); }')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n\tvRigWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n\tvRest = position;\n\tvPlume = aPlume;')
      // (plumage) The wing's and the tail's own face, without the camber of each vane (gullRig.ts feather()): what a feather of a few pixels is lit by.
      // (flock) And of the long coverts' hind lip, which turns over in a few millimetres: whichever face of the wing the lens is on (vOver).
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
	vMpp = max( - mvPosition.z, 0.1 ) * 2.0 / ( projectionMatrix[ 1 ][ 1 ] * uViewportH );
	vPlain = transformedNormal;
	vOver = 1.0;
	if ( aPlume.w > 0.5 && aPlume.w < 3.5 ) {
		vPlain = normalMatrix * ( skinMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
		vOver = clamp( - 7.0 * dot( plUnit( vPlain ), plUnit( mvPosition.xyz ) ), -1.0, 1.0 );
		float side = vOver < 0.0 ? -1.0 : 1.0;
		vPlain *= aPlume.w > 2.5 && aPlume.x > ${f(LIP)} ? side : normal.y < ( aPlume.w > 2.5 ? -0.25 : 0.0 ) ? -1.0 : 1.0;
	}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n#define MANTLE ${colour(c.mantle)}\n#define WHITE ${colour(c.gullWhite)}\n#define TIP ${colour(c.primary)}\n#define UNDER ${colour(c.wingUnder)}\n#define TIPUNDER ${colour(TIP_UNDER)}\n#define IRIS ${colour(c.iris)}\n#define ORBITAL ${colour(c.orbital)}\n#define HOOK ${colour(c.billPale)}\n#define SPOT ${colour(c.gonys)}\n${PARS}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb = plumage( diffuseColor.rgb );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = plRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tif ( plForm < 1.0 ) normal = normalize( mix( plUnit( vPlain ), normal, plForm ) );\n\tif ( plThin > 0.0 ) {\n\t\t// (flock) A wing that is a line has one light on it: of the face that is towards the lens, and of its front.\n\t\tvec3 to = normalize( vViewPosition ), up = plUnit( vPlain );\n\t\tfloat s = dot( to, up );\n\t\tnormal = normalize( mix( normal, normalize( up * clamp( s * 12.0, -1.0, 1.0 ) + to * 0.35 ), plThin ) );\n\t}\n\tnormal = plTilt( normal, plRise );')
      .replace(
        '#include <lights_fragment_end>',
        /* glsl */ `${THREE.ShaderChunk.lights_fragment_end.replace('max( lampD2, 0.35 )', `max( lampD2, ${f(LAMP_NEAREST ** 2)} )`)}
#if ( NUM_HEMI_LIGHTS > 0 )
	{
		// Feathers pass and scatter light: every face has some of the sky's; what looks down has what comes back up, off the
		// street its warm share, off the river the sky's own light given back cool.
		float down = 0.5 - 0.5 * dot( normal, hemisphereLights[ 0 ].direction );
		vec3 street = hemisphereLights[ 0 ].groundColor * 0.75 + hemisphereLights[ 0 ].skyColor * 0.42;
		vec3 river = hemisphereLights[ 0 ].skyColor * vec3( 0.74, 0.95, 1.02 ) + uSunLight * 0.006;
		vec3 back = mix( street, river, uGullWater ) * uRigWrap - hemisphereLights[ 0 ].groundColor * ( 0.5 * uGullWater );
		reflectedLight.indirectDiffuse += max( vec3( 0.0 ), mix( hemisphereLights[ 0 ].skyColor * uRigWrap * 0.3, back, down ) ) * BRDF_Lambert( material.diffuseColor );
	}
#endif
	if ( plThrough > 0.0 ) {
		// The sun on the vane's far face, seen through it: warm, and brighter as the eye looks to the sun.
		float far = saturate( - dot( normal, uSunDirView ) );
		float into = saturate( - dot( normalize( vViewPosition ), uSunDirView ) );
		into *= into;
		plLit = saturate( 3.0 * uGullSunlit * far * plThrough * saturate( uSunLight.g ) );
		vec3 vane = pow( max( material.diffuseColor, vec3( 0.0 ) ), vec3( 0.62 ) ) * vec3( 1.0, 0.86, 0.62 );
		reflectedLight.directDiffuse += uSunLight * uGullSunlit * RECIPROCAL_PI * far * plThrough * ( 1.0 + 0.8 * into * into ) * vane;
	}
	if ( uRigLamp.x + uRigLamp.y + uRigLamp.z > 0.0 ) {
		vec3 rigBox = ( uRigLampBox * vec4( vRigWorld, 1.0 ) ).xyz;
		float rigIn = step( max( abs( rigBox.x ), max( abs( rigBox.y ), abs( rigBox.z ) ) ), 1.0 );
		${RIG_ALONG}
		reflectedLight.indirectDiffuse += rigLight * rigIn * ( 0.55 + 0.45 * normal.y ) * material.diffuseColor;
		reflectedLight.directDiffuse *= 1.0 - 0.9 * rigIn;
		reflectedLight.directSpecular *= 1.0 - 0.9 * rigIn;
	}`,
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `{
		// The bird's own edges, in place of a line round it (GULL_EDGE).
		float turned = smoothstep( ${f(GULL_EDGE.from)}, 1.0, 1.0 - abs( dot( normalize( vViewPosition ), plUnit( mix( vPlain, vNormal, plForm ) ) ) ) );
		// Where the head turns on the neck the two skins cross: no edge there, or a thrown-back head wears a collar.
		if ( vPlume.w > 5.5 && vPlume.w < 6.5 ) turned *= mix( 0.1, 1.0, smoothstep( 0.012, 0.026, abs( vRest.z + 0.2 ) ) );
		float white = smoothstep( 0.2, 0.6, diffuseColor.g );
#if ( NUM_HEMI_LIGHTS > 0 )
		float lift = saturate( dot( normal, hemisphereLights[ 0 ].direction ) + 0.25 ) * ( 1.0 - white );
		outgoingLight += hemisphereLights[ 0 ].skyColor * ( ${f(GULL_EDGE.rim)} * RECIPROCAL_PI * turned * lift );
#else
		float lift = 0.0;
#endif
		turned *= 1.0 - plThin;
		outgoingLight *= mix( vec3( 1.0 ), vec3( ${GULL_EDGE.tint.map(f).join(', ')} ), ${f(GULL_EDGE.shade)} * turned * ( 1.0 - lift ) * ( 1.0 - plLit ) );
		// (nearlens) Before a bright sky, contre-jour (AGAINST_SKY); a vane with the sun coming through it glows yet.
		outgoingLight *= mix( vec3( 1.0 ), vec3( ${AGAINST_SKY.map(f).join(', ')} ), uGullSky * ( 1.0 - 0.6 * plLit ) );
	}
	#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'gull-plumage-5';
  GULL = shared(m);
  return m;
}
