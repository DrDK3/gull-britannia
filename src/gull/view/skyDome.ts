import * as THREE from 'three';
import { noiseTile } from '../../render/noiseTile';
import { DRAW_ORDER } from '../../render/tiles';
import { AIR_SHARE } from './air';
import { cloudFormTile } from './cloudForm';
import { CLOUD_PER_M, CLOUD_TURN } from './cloudShade';
import { GLOW_FALL, SKY_FALL, type Rgb, type SkyLight } from './skylight';

/**
 * The sky (agent cinema): one box round the camera, one program, one draw. It took the place of two: three.js's sky model,
 * whose horizon was a band of white by day and black at dusk, and a dome of flat smears over it. The colours are the light
 * table's (skylight.ts), so the haze, the shade and the sky agree with no reading back from the card.
 *
 * The clouds (agent skies) are fair-weather cumulus, in two parts that share one light:
 *   near   heaps on flat bases a kilometre up, out to some 4 km: four steps through the layer, each reading how high a heap
 *          stands there (the noise tile's red, at the place their shadows and the river's mirror read it) and the puffs on it
 *          (cloudForm.ts), so an edge is a cloud's own edge and not a slice's.
 *   far    four rows seen from the side, each cloud a heap on a flat base at its own bearing, on drums round the middle of the
 *          river. A layer looked along so low has only streaks to show; and these keep their places as the gull flies.
 * Over them, mares' tails. A closed sky is a high sheet with rags of scud under it. By night the light is the moon's.
 */
const vertex = /* glsl */ `
varying vec3 vRay;
void main() {
	vRay = ( modelMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
	gl_Position.z = gl_Position.w;
}
`;

/** The nearest row of the far clouds: the drum they stand on, round the middle of the river (km). The eye is always well inside it. */
export const NEAREST_ROW_KM = 5.2;
const TURN = CLOUD_TURN.toFixed(4);
const fragment = /* glsl */ `
uniform vec3 uZen;
uniform vec3 uAway;
uniform vec3 uToward;
uniform vec3 uGlow;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform vec3 uBy;         // where the clouds' light comes from: the sun, or by night the moon
uniform vec3 uMoon;      // the moon's light
uniform vec3 uSunCol;    // the sun's light, its colour by its strength
uniform float uDisc;     // 1: the sun's face is drawn; 0 in the picture the town is lit by
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec4 uCloud;     // cover, lid, how far mist hides the sky, mares' tails
uniform vec2 uDrift;
uniform vec2 uFrom;      // the way the weather comes from
uniform vec3 uEye;       // where the eye is over the river (km)
uniform sampler2D uNoise;
uniform sampler2D uForm;    // the puffs (cloudForm.ts)
varying vec3 vRay;

const float TAU = 6.2831853;
const float NEAR_END = 4.6;
const int STEPS = 4;
const float HIGH = 0.6;
const int ROWS = 4;
float gPx; // a pixel's width (radians)
// Where the heaps stand: the noise's broad shape alone, or a flank is torn along the look.
float heapsAt( vec2 p, float far ) { return textureLod( uNoise, p * ${TURN}, max( 2.2, log2( max( gPx * far * ${(256 * CLOUD_TURN).toFixed(1)}, 1.0 ) ) ) ).r; }
// The puffs, 'reps' tiles to a cloud's height, at the level that suits a pixel 'far' cloud heights off: height, slope, wisps.
vec4 puffs( vec2 p, float reps, float far ) {
	vec4 t = textureLod( uForm, p * reps, log2( max( gPx * far * 256.0 * reps, 1.0 ) ) );
	t.yz = ( t.yz - 0.502 ) * 2.0;
	return t;
}
vec4 hash4( vec2 p ) {
	vec4 q = fract( p.xyxy * vec4( 0.1031, 0.1030, 0.0973, 0.1099 ) );
	q += dot( q, q.wzxy + 33.33 );
	return fract( ( q.xxyz + q.yzzw ) * q.zywx );
}
// How high a heap stands over a place (in cloud heights over its base; under nought there is none).
float heap( float n ) {
	float s = ( n - 1.0 + uCloud.x ) / ( 0.3 + 0.7 * uCloud.x );
	return s > 0.0 ? 0.5 * s * ( 1.8 - 0.8 * s ) : 0.9 * s;
}
// The light on a cloud: 'lit' of the sun, 'high' its height in the heap, 'thin' how much shines through.
vec3 cloudColour( float lit, float high, float deep, float thin, vec3 glare ) {
	vec3 shade = uShade * mix( 1.0, 0.55, deep * ( 1.0 - high ) );
	return mix( shade, uLit, lit ) + glare * ( 1.4 * thin );
}

// The clouds overhead: a layer of heaps on flat bases a cloud height up, marched through.
vec4 nearClouds( vec3 d, float inv, vec3 glare, float against ) {
	if ( inv > NEAR_END ) return vec4( 0.0 );
	const vec2 lean = vec2( 1.0, 0.7 ); // the height goes in, so that the puffs do not run down a flank
	float left = 1.0;
	vec4 q = vec4( 0.0 );    // where the look meets cloud: place, height, depth
	vec4 big = vec4( 0.0 );  // and the puffs there
	for ( int i = 0; i < STEPS; i ++ ) {
		float h = HIGH * ( float( i ) + 0.3 ) / float( STEPS );
		float r = inv * ( 1.0 + h );
		vec2 p = d.xz * r + uDrift * ${(1 / CLOUD_TURN).toFixed(4)};
		float in_ = heap( heapsAt( p, inv ) ) - h;
		if ( in_ < - 0.28 ) continue; // (no puff reaches so far out of its heap)
		vec4 t = puffs( p + h * lean, 0.4, inv );
		in_ += 0.55 * ( t.x - 0.58 );
		float a = smoothstep( - 0.09, 0.24, in_ ) * ( 1.0 - smoothstep( NEAR_END * 0.72, NEAR_END, r ) );
		q += vec4( p, h, in_ ) * ( a * left );
		big += t * ( a * left );
		left *= 1.0 - a;
		if ( left < 0.02 ) break;
	}
	float a = 1.0 - left;
	if ( a < 0.004 ) return vec4( 0.0 );
	q /= a;
	big /= a;
	vec4 small = puffs( ( q.xy + q.z * 0.4 * lean ).yx + 0.37, 1.3, inv );
	float puff = 0.7 * big.x + 0.3 * small.x;
	float high = clamp( q.z * 2.5, 0.0, 1.0 );
	// Hard and heaped up in the sun's light, torn and drying at the sides and under the base.
	float rag = mix( small.w, small.x, high );
	float solid = smoothstep( 0.0, mix( 1.0, 0.6, high ), a * 1.6 - ( 1.0 - rag ) * 0.8 );
	float facing = - dot( big.yz + small.zy * 0.4, uBy.xz + uBy.y * lean );
	float there = heap( heapsAt( q.xy + uBy.xz * 0.35, inv ) ) - q.z;
	float over = 0.5 * ( max( q.w, 0.0 ) + max( there, 0.0 ) );
	float lit = exp( - 13.0 * max( over - 0.03, 0.0 ) ) * clamp( 0.6 + 0.35 * high + 1.3 * facing + 0.8 * ( puff - 0.6 ), 0.0, 1.0 ) * mix( against, 1.0, 0.6 * ( 1.0 - solid ) );
	vec3 c = cloudColour( lit, high, smoothstep( 0.0, 0.5, q.w ), 1.0 - solid, glare );
	return vec4( c, solid );
}

// The clouds far off: rows of them seen from the side, each standing on its flat base at its own bearing.
vec4 farClouds( vec3 d, float up, vec3 low, vec3 glare, float against ) {
	vec4 sum = vec4( 0.0 );
	float flat_ = max( length( d.xz ), 1e-3 );
	float el = up / flat_;
	vec2 u = d.xz / flat_;
	for ( int i = 0; i < ROWS; i ++ ) {
		float k = float( i );
		float R = ${NEAREST_ROW_KM.toFixed(1)} * exp2( 0.6 * k ); // km
		float base = 1.0 / R - 0.018 - 0.003 * k;
		float cells = floor( 11.0 * exp2( 0.5 * k ) );
		if ( el < base * 0.6 || el > base * 3.2 + 0.03 || sum.a > 0.98 ) continue;
		// The look meets a drum of radius R round the middle of the river: a cloud on it keeps its bearing as the gull goes.
		float b = dot( uEye.xz, u );
		float s = sqrt( max( b * b + R * R - dot( uEye.xz, uEye.xz ), 0.01 ) ) - b;
		vec2 at = uEye.xz + u * s;
		float y0 = ( uEye.y + el * s ) / R;
		float x0 = ( atan( at.y, at.x ) / TAU + 0.5 ) * cells + 0.37 * k;
		float cell = floor( x0 );
		vec4 seed = hash4( vec2( mod( cell, cells ) + 1.7, k * 7.3 + 2.1 ) );
		if ( seed.x > 2.6 * uCloud.x - 0.1 ) continue;
		float half_ = mix( 0.22, 0.48, seed.y );
		float mid = 0.5 + ( seed.z - 0.5 ) * ( 1.0 - 2.0 * half_ );
		float x = ( x0 - cell - mid ) / half_;       // -1 to 1 across the cloud
		float size = half_ * TAU / cells;            // its half width (radians)
		float y = ( y0 - base * mix( 0.85, 1.12, seed.w ) ) / size;  // over its base, in half widths
		float over = 1.0 - x * x;
		if ( over <= 0.0 || y < - 0.25 || y > 1.4 ) continue;
		vec2 p = vec2( x, y ) * size * R;
		vec2 off = seed.zw * 7.0;
		vec4 big = puffs( p + off, 0.42, R );
		vec4 small = puffs( p + off.yx, 1.5, R );
		float lump = textureLod( uForm, vec2( x * 0.15, 0.0 ) + off, 3.0 ).x;
		float top = sqrt( over ) * mix( 0.1, 1.2, lump ) * mix( 0.6, 1.0, seed.w );
		float puff = 0.72 * big.x + 0.28 * small.x;
		float in_ = top - y - ( 1.0 - puff ) * 0.5;
		float a = smoothstep( 0.0, 0.1, in_ ) * smoothstep( - 0.1, 0.1, y - 0.12 * ( 1.0 - small.w ) );
		vec2 sun = vec2( dot( uBy.xz, vec2( - u.y, u.x ) ), uBy.y );
		float facing = - dot( big.yz + small.yz * 0.4, sun );
		float lit = clamp( smoothstep( 0.0, 0.75, y / max( top, 0.3 ) ) * 0.95 - 0.05 + 0.35 * sun.x * x + 1.3 * facing + 0.7 * ( puff - 0.6 ), 0.0, 1.0 ) * against;
		vec3 c = cloudColour( lit, clamp( y * 1.5, 0.0, 1.0 ), 1.0, 1.0 - a, glare );
		c = mix( low, c, exp( - R * 0.045 ) );
		sum.rgb += c * ( a * ( 1.0 - sum.a ) );
		sum.a += a * ( 1.0 - sum.a );
	}
	return vec4( sum.rgb / max( sum.a, 1e-4 ), sum.a );
}

void main() {
	vec3 d = normalize( vRay );
	float up = max( d.y, 0.0 );
	float t = 0.5 + 0.5 * dot( d.xz, normalize( uSunDir.xz + 1e-5 ) ) / max( length( d.xz ), 1e-3 );
	float t2 = t * t;
	vec3 low = mix( uAway, uToward, t2 );
	vec3 sky = mix( uZen, low, exp( - up * ${SKY_FALL.toFixed(2)} ) ) + uGlow * ( t2 * t2 * exp( - up * ${GLOW_FALL.toFixed(2)} ) );
	// The sun: its face, a tight glare and the wide brightening of the air round it.
	float a = max( dot( d, uSunDir ), 0.0 );
	float a8 = a * a; a8 *= a8; a8 *= a8;
	float open = 1.0 - uCloud.y;
	vec3 glare = uSunCol * ( 0.05 * a8 + 0.16 * pow( a, 90.0 ) + uDisc * ( 0.9 * pow( a, 2200.0 ) + 14.0 * smoothstep( 0.99995, 0.99998, a ) ) ) * open;
	if ( uMoon.b > 0.0 ) {
		float m = max( dot( d, uBy ), 0.0 );
		glare += uMoon * ( 0.06 * pow( m, 24.0 ) + 0.3 * pow( m, 900.0 ) ) * open; // (its face is File 6's own: m6props.ts)
	}
	sky += glare;

	if ( up > 0.002 ) {
		gPx = max( length( fwidth( d ) ) * 0.7, 1e-5 );
		float inv = 1.0 / ( up + 0.055 );
		// From the front: what is behind a whole cloud is not worked.
		vec4 near = vec4( 0.0 );
		vec4 far = vec4( 0.0 );
		if ( uCloud.y < 0.99 && uCloud.x > 0.0 ) {
			// Seen against the light a cloud shows its dark side, but for its edge.
			float against = 1.0 - 0.6 * a * a * a * a;
			near = nearClouds( d, inv, glare, against );
			if ( near.a < 0.98 ) far = farClouds( d, up, low, glare, against * ( 1.0 - min( 3.0 * uMoon.b, 0.7 ) ) ); // (by night the far ones are shapes before the afterglow)
		}
		float shows = ( 1.0 - near.a ) * ( 1.0 - far.a );
		if ( uCloud.w > 0.0 && shows > 0.02 ) {
			// Mares' tails, eight kilometres up: they hardly go by. Short locks, each combed its own way, and
			// none low down: (proof3) long straight ones all ran together at the horizon and read as rays from a hidden sun.
			vec2 v = d.xz / ( up + 0.3 ) + uDrift * 0.6;
			float lock = textureLod( uNoise, v * 0.16 + 0.3, 3.0 ).r;
			if ( lock > 0.42 ) {
				vec2 way = textureLod( uNoise, v.yx * 0.075 + 0.4, 3.5 ).rg - 0.5;
				v = vec2( 0.79 * v.x + 0.61 * v.y, 0.79 * v.y - 0.61 * v.x ) + way * vec2( 1.1, 1.5 );
				float w = textureLod( uForm, v * vec2( 0.17, 0.85 ), 0.0 ).w;
				sky = mix( sky, uLit, uCloud.w * smoothstep( 0.42, 0.86, w ) * smoothstep( 0.42, 0.74, lock ) * smoothstep( 0.12, 0.36, up ) );
			}
		}
		sky = mix( sky, far.rgb, far.a * open );
		sky = mix( sky, near.rgb, near.a * open );
		if ( uCloud.y > 0.01 ) {
			// A closed sky: a high sheet that thins to a paler gap here and there, and rags of scud under it, lower and
			// faster, all of it darker the way the weather comes from.
			vec2 q = d.xz / ( up + 0.12 );
			float sheet = textureLod( uNoise, q * vec2( 0.06, 0.09 ) + uDrift * 0.6, 1.5 ).r;
			float gap = smoothstep( 0.7, 0.97, textureLod( uNoise, q * 0.03 + uDrift * 0.3 + 0.21, 3.0 ).r );
			vec2 s = q * 0.24 + uDrift * 2.1;
			vec4 rag = textureLod( uForm, s, log2( max( gPx * 61.0 * inv, 1.0 ) ) );
			float bank = textureLod( uNoise, s * 0.31, 2.0 ).r;
			float scud = smoothstep( 0.42, 0.78, 0.55 * bank + 0.7 * rag.w - 0.2 * gap );
			float roll = ( 0.84 + 0.42 * sheet + 0.4 * gap ) * mix( 1.0, 0.5 + 0.36 * rag.x, scud );
			roll *= 1.0 - 0.24 * dot( d.xz, uFrom );
			sky *= mix( 1.0, mix( 1.0, roll, smoothstep( 0.0, 0.2, up ) ), uCloud.y );
		}
	}
	sky = mix( sky, ( low + uGlow * ( t2 * t2 ) ) * ${AIR_SHARE.toFixed(2)}, uCloud.z ); // what a hill is lost in (air.ts)
	// Under the horizon, the ground and the river as they light a wall's underside and as a hull mirrors them.
	sky = mix( uGround, sky, smoothstep( - 0.04, 0.0, d.y ) );
	gl_FragColor = vec4( sky, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#ifdef TONE_MAPPING
	// Half a step of the screen's own scale, still, so that a dusk's slow fall of blue has no rings in it.
	gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0;
	#endif
}
`;

// handoff: (patina) the tile is made in src/render/noiseTile.ts now, where the walls and the roofs read it too.
export { cloudNoise } from '../../render/noiseTile';

/** What a cloud gives back of the moon's light, beside the sun's 0.82 / pi in the table: held down, or by night the clouds are the brightest thing there is. */
const MOON_ON_CLOUD = 0.16;
/** How much of the mares' tails is taken away under a full share of the moon's light (set). */
const TAILS_GONE_BY_NIGHT = 0.85;

export class SkyDome {
  readonly mesh: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
  /** (trifles) Where the clouds have drifted to over the ground: their shadows go with it (cloudShade.ts). */
  readonly over = new THREE.Vector2();
  /** (agent tide) The same as this eye sees them (they stay over the ground as it goes): the water mirrors them (render/water.ts). */
  readonly drift = new THREE.Vector2();
  private readonly at = new THREE.Vector2();
  private readonly u;

  constructor() {
    const c = () => ({ value: new THREE.Vector3() });
    this.u = { uZen: c(), uAway: c(), uToward: c(), uGlow: c(), uGround: c(), uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uBy: { value: new THREE.Vector3(0, 1, 0) }, uMoon: c(), uSunCol: c(), uDisc: { value: 1 }, uLit: c(), uShade: c(), uCloud: { value: new THREE.Vector4() }, uDrift: { value: this.drift }, uEye: c(), uFrom: { value: new THREE.Vector2(-0.7, 0.7) }, uNoise: { value: noiseTile() }, uForm: { value: cloudFormTile() } };
    const material = new THREE.ShaderMaterial({ name: 'sky', vertexShader: vertex, fragmentShader: fragment, uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    this.mesh.scale.setScalar(20000);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'sky';
    this.mesh.renderOrder = DRAW_ORDER.sky; // (proof) only where nothing hides it
    this.mesh.userData.noAO = true;
  }

  /** The light, the cloud (0 … 1), and how far mist hides the sky (0 … 1). */
  set(s: SkyLight, cover: number, mist: number, sunDir: THREE.Vector3, moon?: { dir: THREE.Vector3; light: number; colour: THREE.Color }): void {
    const u = this.u;
    const put = (v: THREE.Vector3, k: Rgb, f = 1) => v.set(k[0] * f, k[1] * f, k[2] * f);
    put(u.uZen.value, s.zen);
    put(u.uAway.value, s.away);
    put(u.uToward.value, s.toward);
    put(u.uGlow.value, s.glow);
    put(u.uGround.value, s.ground);
    put(u.uSunCol.value, s.sunCol, s.sun);
    const night = Math.min(1, (moon?.light ?? 0) / 0.2);
    u.uMoon.value.set(0, 0, 0);
    u.uBy.value.copy(sunDir).normalize();
    put(u.uLit.value, s.cloudLit);
    if (moon && night > 0) {
      u.uMoon.value.set(moon.colour.r, moon.colour.g, moon.colour.b).multiplyScalar(moon.light);
      u.uLit.value.addScaledVector(u.uMoon.value, MOON_ON_CLOUD);
      u.uBy.value.lerp(moon.dir, night);
      u.uBy.value.y += 1e-3; // (never nought, were the two ever opposite)
      u.uBy.value.normalize();
    }
    put(u.uShade.value, s.cloudShade);
    u.uSunDir.value.copy(sunDir).normalize();
    // (the lead, D662) By night the mares' tails all but go: lit by the moon on a dark sky they stood over the river's
    // mouth as a fan of pale rays, which the eye took for searchlights.
    u.uCloud.value.set(Math.min(cover, 0.75), s.lid, mist, 0.26 * (1 - s.lid) * (1 - TAILS_GONE_BY_NIGHT * night));
  }

  /** The sun's own face: off while the sky is drawn as the light of the town (its light is the sun's lamp). */
  set disc(on: boolean) {
    this.u.uDisc.value = on ? 1 : 0;
  }

  /** Clouds move with the wind aloft, about twice the wind below, on a layer a kilometre up (scene x and z, m/s). */
  update(camera: THREE.Camera, dt: number, windToX: number, windToZ: number): void {
    this.mesh.position.copy(camera.position);
    this.u.uEye.value.copy(camera.position).multiplyScalar(0.001).clampLength(0, 0.7 * NEAREST_ROW_KM);
    const wind = Math.hypot(windToX, windToZ);
    if (wind > 0.5) this.u.uFrom.value.set(-windToX / wind, -windToZ / wind);
    this.over.x -= windToX * 2 * dt * CLOUD_PER_M;
    this.over.y -= windToZ * 2 * dt * CLOUD_PER_M;
    this.drift.copy(this.over).addScaledVector(this.at.set(camera.position.x, camera.position.z), CLOUD_PER_M);
  }
}
