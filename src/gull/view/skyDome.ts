import * as THREE from 'three';
import { AIR_SHARE } from './air';
import { GLOW_FALL, SKY_FALL, type Rgb, type SkyLight } from './skylight';
import { SLOPE_UNIT } from '../../render/water';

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

const NOISE_N = 256;
/**
 * (agent tide) The river's ripples in the same tile, in the two bytes the clouds leave (blue and alpha): the slopes of a patch
 * of short-crested waves running mostly along u, along u and along v, each a share of `unit` times their root mean
 * square. Every wave goes a whole number of times into the tile, so it has no seam.
 */
export function rippleSlopes(out: Uint8Array, size: number, unit: number): void {
  let seed = 412;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 8) / 16777216;
  const su = new Float32Array(size * size);
  const sv = new Float32Array(size * size);
  const WAVES = 46;
  for (let w = 0; w < WAVES; w++) {
    const k = 4.5 * Math.pow(26 / 4.5, (w + rnd()) / WAVES);
    // Most run with the wind, a few well across it.
    const s = 2 * rnd() - 1;
    const a = 1.25 * s * Math.abs(s) + 0.35 * (rnd() - 0.5);
    const kx = Math.round(k * Math.cos(a));
    const ky = Math.round(k * Math.sin(a));
    const kl = Math.hypot(kx, ky) || 1;
    const amp = 0.7 + 0.6 * rnd();
    const ph = 2 * Math.PI * rnd();
    const step = (2 * Math.PI) / size;
    const cx = Math.cos(kx * step);
    const sx = Math.sin(kx * step);
    for (let y = 0; y < size; y++) {
      let c = Math.cos(ky * step * y + ph);
      let q = Math.sin(ky * step * y + ph);
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        // (Crests a little sharper than troughs: the slope leans on its own second harmonic.)
        const sl = amp * (c + 0.22 * (2 * c * q));
        su[i]! += (sl * kx) / kl;
        sv[i]! += (sl * ky) / kl;
        const c2 = c * cx - q * sx;
        q = q * cx + c * sx;
        c = c2;
      }
    }
  }
  let v = 0;
  for (let i = 0; i < su.length; i++) v += su[i]! ** 2 + sv[i]! ** 2;
  const f = 1 / (unit * Math.sqrt(v / su.length));
  const byte = (x: number) => Math.round(255 * Math.min(1, Math.max(0, 0.5 + 0.5 * x * f)));
  for (let i = 0; i < su.length; i++) {
    out[i * 4 + 2] = byte(su[i]!);
    out[i * 4 + 3] = byte(sv[i]!);
  }
}
/** One small tile of cloud: red the heaps (evenly spread, 0 … 1: a threshold of 1 − c leaves c of the sky in cloud), green the fine rags. */
export function cloudNoise(size = NOISE_N): Uint8Array {
  let seed = 1967;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 8) / 16777216;
  const lattice = (n: number) => Float32Array.from({ length: n * n }, rnd);
  const octave = (out: Float32Array, n: number, amp: number, billow: boolean) => {
    const L = lattice(n);
    const step = size / n;
    for (let y = 0; y < size; y++) {
      const fy = y / step;
      const j = Math.floor(fy);
      const v = fy - j;
      const sv = v * v * (3 - 2 * v);
      const r0 = (j % n) * n;
      const r1 = ((j + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const fx = x / step;
        const i = Math.floor(fx);
        const u = fx - i;
        const su = u * u * (3 - 2 * u);
        const i0 = i % n;
        const i1 = (i + 1) % n;
        const a = L[r0 + i0]! + (L[r0 + i1]! - L[r0 + i0]!) * su;
        const b = L[r1 + i0]! + (L[r1 + i1]! - L[r1 + i0]!) * su;
        const k = a + (b - a) * sv;
        out[y * size + x]! += amp * (billow ? 1 - Math.abs(2 * k - 1) : k);
      }
    }
  };
  const heaps = new Float32Array(size * size);
  octave(heaps, 4, 0.8, false);
  octave(heaps, 9, 1, false);
  octave(heaps, 19, 0.42, true);
  octave(heaps, 41, 0.2, true);
  octave(heaps, 85, 0.1, true);
  const rags = new Float32Array(size * size);
  octave(rags, 16, 1, true);
  octave(rags, 37, 0.6, true);
  octave(rags, 80, 0.35, true);
  const out = new Uint8Array(size * size * 4);
  const spread = (f: Float32Array, c: number) => {
    // Even out the histogram: rank by a fine count, not a sort.
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of f) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    const B = 4096;
    const k = (B - 1) / (hi - lo);
    const count = new Uint32Array(B + 1);
    for (const v of f) count[Math.floor((v - lo) * k) + 1]!++;
    for (let i = 1; i <= B; i++) count[i]! += count[i - 1]!;
    for (let i = 0; i < f.length; i++) out[i * 4 + c] = Math.round((255 * count[Math.floor((f[i]! - lo) * k)]!) / f.length);
  };
  spread(heaps, 0);
  spread(rags, 1);
  for (let i = 0; i < size * size; i++) out[i * 4 + 3] = 255;
  return out;
}

export class SkyDome {
  readonly mesh: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
  /** (agent tide) Where the clouds have drifted to, and the noise they are made of: the water mirrors them (render/water.ts). */
  readonly drift = new THREE.Vector2();
  readonly tile: THREE.DataTexture;
  private readonly u;

  constructor() {
    const bytes = cloudNoise();
    rippleSlopes(bytes, NOISE_N, SLOPE_UNIT);
    const noise = (this.tile = new THREE.DataTexture(bytes, NOISE_N, NOISE_N, THREE.RGBAFormat, THREE.UnsignedByteType));
    noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
    noise.magFilter = THREE.LinearFilter;
    noise.minFilter = THREE.LinearMipmapLinearFilter;
    noise.generateMipmaps = true;
    noise.needsUpdate = true;
    const c = () => ({ value: new THREE.Vector3() });
    this.u = { uZen: c(), uAway: c(), uToward: c(), uGlow: c(), uGround: c(), uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: c(), uDisc: { value: 1 }, uLit: c(), uShade: c(), uCloud: c(), uDrift: { value: this.drift }, uNoise: { value: noise } };
    const material = new THREE.ShaderMaterial({ name: 'sky', vertexShader: vertex, fragmentShader: fragment, uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    this.mesh.scale.setScalar(20000);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'sky';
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
    this.drift.x -= (windToX * 2 * dt * 0.125) / 1000;
    this.drift.y -= (windToZ * 2 * dt * 0.125) / 1000;
  }
}
