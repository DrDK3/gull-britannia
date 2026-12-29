import * as THREE from 'three';
import { noiseTile } from '../../render/noiseTile';
import { DRAW_ORDER } from '../../render/tiles';
import { AIR_SHARE } from './air';
import { CLOUD_PER_M } from './cloudShade';
import { GLOW_FALL, SKY_FALL, type Rgb, type SkyLight } from './skylight';

/**
 * The sky (agent cinema): one box round the camera, one program, one draw. It took the place of two: three.js's sky model,
 * whose horizon was a band of white by day and black at dusk, and a dome of flat smears over it. The colours are the light
 * table's (skylight.ts), so the haze, the shade and the sky agree with no reading back from the card.
 *
 * The clouds are fair-weather cumulus: flat bases at one height, heaped tops, worked as six levels of a layer seen from
 * below, each a look-up in one small picture of noise made here (no download). A level is inside a cloud where the noise
 * there stands higher than the level; the side turned from the sun is shaded by how much more cloud stands that way. Far
 * ones shrink, crowd and are lost in the haze. A closed sky is the same noise as a lid of rolls and rags.
 */
const vertex = /* glsl */ `
varying vec3 vRay;
void main() {
	vRay = ( modelMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
	gl_Position.z = gl_Position.w;
}
`;

const LEVELS = 6;
const fragment = /* glsl */ `
uniform vec3 uZen;
uniform vec3 uAway;
uniform vec3 uToward;
uniform vec3 uGlow;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform vec3 uSunCol;    // the sun's light, its colour by its strength
uniform float uDisc;     // 1: the sun's face is drawn; 0 in the picture the town is lit by
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uCloud;     // cover, lid, how far mist hides the sky
uniform vec2 uDrift;
uniform sampler2D uNoise;
varying vec3 vRay;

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
	sky += glare;

	if ( up > 0.012 ) {
		// (The layer goes down to the horizon with the curve of the earth, so the farthest clouds are small, not lines.)
		float inv = 1.0 / ( up + 0.055 );
		vec2 sunXZ = uSunDir.xz * 0.11;
		if ( uCloud.y < 0.99 ) {
			float left = 1.0;
			vec3 sum = vec3( 0.0 );
			float thr = 1.0 - uCloud.x;
			float fine = texture2D( uNoise, d.xz * inv * 0.61 + uDrift * 4.7 ).g - 0.5;
			float soft = 0.05 + 0.02 * min( inv, 12.0 );
			for ( int i = 0; i < ${LEVELS}; i ++ ) {
				float lev = ( float( i ) + 0.5 ) / ${LEVELS.toFixed(1)};
				vec2 p = d.xz * ( inv * ( 1.0 + 0.42 * lev ) ) * 0.125 + uDrift;
				float n = texture2D( uNoise, p ).r + fine * ( 0.09 + 0.1 * lev );
				float tall = ( n - thr ) / ( 0.35 + 0.65 * uCloud.x );
				float in_ = smoothstep( 0.0, soft + 0.12, tall - lev * 0.62 );
				if ( in_ > 0.001 ) {
					float there = texture2D( uNoise, p + sunXZ * 0.125 * 4.0 ).r;
					// Lit by how high in the cloud it is, and by how much less cloud stands between it and the sun.
					float lit = clamp( 0.12 + 0.95 * lev + 1.7 * ( n - there ), 0.0, 1.0 );
					// Grey under its base, where it is deep.
					vec3 c = mix( uShade, uLit, lit ) * ( 1.0 - 0.34 * smoothstep( 0.05, 0.55, tall ) * ( 1.0 - lev ) );
					// Thin edges towards the sun are lit through.
					c += glare * 0.8 * ( 1.0 - in_ );
					sum += c * ( in_ * left );
					left *= 1.0 - in_;
				}
			}
			float far = exp( - inv * 0.05 ) * smoothstep( 0.012, 0.06, up );
			sum = mix( sky * ( 1.0 - left ), sum, far );
			sky = mix( sky, sky * left + sum, open );
		}
		if ( uCloud.y > 0.01 ) {
			// A lid: long rolls, paler where it thins.
			vec2 q = d.xz / ( up + 0.12 );
			float n = texture2D( uNoise, q * vec2( 0.06, 0.09 ) + uDrift * 0.7 ).r * 0.65 + texture2D( uNoise, q.yx * 0.21 + uDrift ).g * 0.35;
			float roll = mix( 1.0, 0.68 + 0.64 * n, smoothstep( 0.0, 0.25, up ) );
			sky *= mix( 1.0, roll, uCloud.y );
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
    this.u = { uZen: c(), uAway: c(), uToward: c(), uGlow: c(), uGround: c(), uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: c(), uDisc: { value: 1 }, uLit: c(), uShade: c(), uCloud: c(), uDrift: { value: this.drift }, uNoise: { value: noiseTile() } };
    const material = new THREE.ShaderMaterial({ name: 'sky', vertexShader: vertex, fragmentShader: fragment, uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    this.mesh.scale.setScalar(20000);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'sky';
    this.mesh.renderOrder = DRAW_ORDER.sky; // (proof) only where nothing hides it
    this.mesh.userData.noAO = true;
  }

  /** The light, the cloud (0 … 1), and how far mist hides the sky (0 … 1). */
  set(s: SkyLight, cover: number, mist: number, sunDir: THREE.Vector3): void {
    const u = this.u;
    const put = (v: THREE.Vector3, k: Rgb, f = 1) => v.set(k[0] * f, k[1] * f, k[2] * f);
    put(u.uZen.value, s.zen);
    put(u.uAway.value, s.away);
    put(u.uToward.value, s.toward);
    put(u.uGlow.value, s.glow);
    put(u.uGround.value, s.ground);
    put(u.uSunCol.value, s.sunCol, s.sun);
    put(u.uLit.value, s.cloudLit);
    put(u.uShade.value, s.cloudShade);
    u.uSunDir.value.copy(sunDir).normalize();
    u.uCloud.value.set(Math.min(cover, 0.75), s.lid, mist);
  }

  /** The sun's own face: off while the sky is drawn as the light of the town (its light is the sun's lamp). */
  set disc(on: boolean) {
    this.u.uDisc.value = on ? 1 : 0;
  }

  /** Clouds move with the wind aloft, about twice the wind below, on a layer a kilometre up (scene x and z, m/s). */
  update(camera: THREE.Camera, dt: number, windToX: number, windToZ: number): void {
    this.mesh.position.copy(camera.position);
    this.over.x -= windToX * 2 * dt * CLOUD_PER_M;
    this.over.y -= windToZ * 2 * dt * CLOUD_PER_M;
    this.drift.copy(this.over).addScaledVector(this.at.set(camera.position.x, camera.position.z), CLOUD_PER_M);
  }
}
