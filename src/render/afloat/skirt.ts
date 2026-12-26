import * as THREE from 'three';
import { SEA_COMMON, SEA_DISPLACE } from '../water';

/**
 * Gull Britannia (agent water2): where a hull meets the water. One soft quad per boat, lying on the waves at her
 * waterline, drawn in one instanced call per fleet after the water (transparent, depth-tested, not written to depth):
 *
 * - a thin bright line at the waterline, broken and lapping, and a little foam on her weather side;
 * - a soft dark meniscus just outside it (the hull's shade and the water heaped against her);
 * - her own reflection: the hull's outline shifted towards the camera by her freeboard over the camera's elevation, dark
 *   for a dark hull and pale for a white one, wavering with the ripples. From 20 to 60 m up this is what makes a moored
 *   boat sit in the water; from a swimming gull's eye the quad is drawn out towards the camera so the reflection has room.
 *
 * The water's own planar mirror (Balanced, calm air only) and skyline mirror cannot show a boat; this does, on every
 * preset, with no second pass. The waves' uniforms are the water's (bindSkirtSea): until bound the quad lies flat.
 * Model frame as the boats': x starboard, bow towards -z, y up; the instance matrix carries position and heading only.
 */

const vertex = /* glsl */ `
${SEA_COMMON}
${SEA_DISPLACE}
attribute vec4 aHull;   // half length and half beam at the waterline (m), margin (m), tone (0 dark hull … 1 white)
uniform float uFreeboard;
varying vec2 vLocal;
varying vec4 vHull;
varying vec2 vCamL;
varying float vOff;
varying vec3 vWorldP;
varying vec2 vUV;
varying float vFar;
void main() {
  mat4 inst = modelMatrix * instanceMatrix;
  vec3 centre = (inst * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  // The camera in the boat's own frame (on the water plane), and how far her reflection lies towards it: her freeboard
  // over the tangent of the camera's elevation, at most 22 m.
  vec3 camRel = cameraPosition - centre;
  vec2 camXZ = vec2(dot(camRel, normalize(inst[0].xyz)), dot(camRel, normalize(inst[2].xyz)));
  float camD = max(length(camXZ), 0.5);
  vec2 camDir = camXZ / camD;
  float tanEl = max(camRel.y, 0.2) / camD;
  float fb = uFreeboard * (0.6 + 0.08 * aHull.x);
  vOff = min(fb / tanEl, 22.0);
  // Right beside her (a gull swimming at her side) the shifted outline would reach under the camera itself: no mirror.
  float extent = length(vec2(camDir.x * aHull.y, camDir.y * aHull.x));
  vFar = smoothstep(0.0, 2.5, camD - extent - min(vOff, 6.0));
  vec2 half_ = aHull.xy + aHull.z;
  vec2 l = position.xz * half_;
  // The side towards the camera is drawn out so the reflection has room on the water.
  l += camDir * max(dot(position.xz, camDir), 0.0) * max(vOff - aHull.z * 0.6, 0.0);
  vec4 world = inst * vec4(l.x, 0.0, l.y, 1.0);
  vec3 p = seaDisplace(world.xyz);
  p.y += 0.02 + 0.15 * seaField(world.xz).r;
  vLocal = l;
  vUV = position.xz;
  vHull = aHull;
  vCamL = camDir;
  vWorldP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
uniform float uTime;
uniform float uLight;
uniform float uDrift;
uniform vec2 uWeather;    // xz direction the weather comes from (wind or stream), unit, scene frame
uniform vec3 fogColor;
uniform float fogDensity;
uniform vec4 uAirSun;     // (agent cinema) the air's haze: z is its strength per metre (src/gull/view/air.ts)
varying vec2 vLocal;
varying vec4 vHull;
varying vec2 vCamL;
varying float vOff;
varying vec3 vWorldP;
varying vec2 vUV;
varying float vFar;

float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Outward distance (m) from her waterline: a superellipse, finer at the bow (-z) than at the stern.
float hullD(vec2 l) {
  float L = vHull.x;
  float B = vHull.y;
  float pz = l.y < 0.0 ? 1.7 : 3.0;
  float r = pow(pow(abs(l.x) / B, 2.2) + pow(abs(l.y) / L, pz), 1.0 / 2.4);
  return (r - 1.0) * length(l) / max(r, 1e-3);
}

void main() {
  float d = hullD(vLocal);
  if (d < -0.15) discard;
  float t = uTime * uDrift;
  // Her reflection: everything from her waterline (shift 0) to her sheer (shift vOff) mirrored towards the camera, so the
  // union of her outline shifted along the camera's line by up to vOff, wavering sideways with the ripples.
  float wob = (sNoise(vWorldP.xz * 1.3 + vec2(t * 0.6, 0.0)) - 0.5) * (0.25 + 0.04 * vOff);
  vec2 rl = vLocal + vec2(wob * vCamL.y, -wob * vCamL.x);
  float off = max(vOff, 0.4 + 0.1 * vHull.x);
  float dr = min(min(hullD(rl - vCamL * off * 0.34), hullD(rl - vCamL * off * 0.67)), hullD(rl - vCamL * off));
  dr = min(dr, d);
  float refl = (1.0 - smoothstep(-0.05, 0.25 + 0.03 * vOff, dr)) * smoothstep(-0.12, 0.0, d);
  // Broken into the ripples' streaks across the line of sight.
  float streak = sNoise(vec2(dot(vWorldP.xz, vec2(-vCamL.y, vCamL.x)) * 0.6, dot(vWorldP.xz, vCamL) * 4.0 - t * 1.2));
  refl *= 0.65 + 0.35 * streak;
  // At a grazing look (a swimming gull's) the mirrored hull reaches far over the water and the ripples break it into
  // bands of hull and sky: fainter, and more broken, the further it reaches.
  float graze = smoothstep(2.5, 14.0, vOff);
  float bands = smoothstep(0.35, 0.75, sNoise(vec2(dot(vWorldP.xz, vec2(-vCamL.y, vCamL.x)) * 0.9, dot(vWorldP.xz, vCamL) * 2.2 + t * 0.8)));
  refl *= mix(1.0, 0.45 * bands, graze) * vFar;
  // The meniscus and the hull's shade: a soft dark band just outside her waterline.
  // Wider further off, so it still reads from 20 to 60 m up (a few pixels, not a hairline).
  float camDist = length(cameraPosition - vWorldP);
  float shade = smoothstep(-0.1, 0.02, d) * exp(-max(d, 0.0) / (0.7 + 0.012 * camDist));
  // The waterline: a thin bright line, broken and lapping; foam on her weather side.
  vec2 outN = normalize(vLocal / max(vHull.xy, vec2(0.1)));
  float weather = smoothstep(-0.2, 0.7, dot(outN, uWeather));
  float lap = sNoise(vWorldP.xz * 3.0 + vec2(t * 0.5, -t * 0.4));
  float line = exp(-pow((d - 0.05) / 0.08, 2.0)) * (0.45 + 0.55 * smoothstep(0.35, 0.7, lap));
  float foam = weather * exp(-max(d, 0.0) / 0.22) * smoothstep(0.5, 0.85, sNoise(vWorldP.xz * 2.2 + vec2(t * 0.3, t * 0.45)) + 0.25 * weather) * smoothstep(-0.05, 0.03, d);
  vec3 dark = vec3(0.012, 0.022, 0.02) * uLight;
  vec3 pale = vec3(0.7, 0.72, 0.7) * uLight;
  vec3 white = vec3(0.86, 0.9, 0.9) * (0.1 + 0.9 * uLight);
  // Darkening (shade, a dark hull's reflection) and lightening (a white hull's reflection, the line, foam) as one layer.
  float aRefl = refl * mix(0.7, 0.55, vHull.w);
  vec3 col = mix(dark, pale, vHull.w);
  float a = aRefl;
  a = a + (1.0 - a) * 0.5 * shade;
  col = mix(dark, col, aRefl / max(a, 1e-3));
  float bright = clamp(0.7 * line + 0.6 * foam, 0.0, 1.0);
  col = mix(col, white, bright);
  a = a + (1.0 - a) * bright;
  // Fade with the edge of the quad and with the haze.
  float edge = (1.0 - smoothstep(0.8, 1.0, abs(vUV.x))) * (1.0 - smoothstep(0.85, 1.0, abs(vUV.y)));
  a *= edge;
  float fog = 1.0 - exp(-pow(fogDensity * camDist, 2.0) - uAirSun.z * camDist);
  a *= (1.0 - fog);
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, clamp(a, 0.0, 0.85));
  #include <colorspace_fragment>
}
`;

/** The waves' uniforms, until the water binds its own (bindSkirtSea). */
const SEA_DEFAULT = {
  uTime: { value: 0 },
  uComp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 0, 6, 0)) },
  uCurrent: { value: new THREE.Vector2() },
  uField: { value: null as THREE.Texture | null },
  uFieldOrigin: { value: new THREE.Vector2() },
  uFieldCell: { value: 50 },
};

/** What the skirts share: the light, the weather's side, the drift (reduced motion), each frame from the water's owner. */
export const SKIRT_LIGHT = {
  uLight: { value: 1 },
  uDrift: { value: 1 },
  uWeather: { value: new THREE.Vector2(0, 1) },
};

let MATERIAL: THREE.ShaderMaterial | undefined;
function skirtMaterial(): THREE.ShaderMaterial {
  if (MATERIAL) return MATERIAL;
  MATERIAL = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...SEA_DEFAULT, ...SKIRT_LIGHT, uFreeboard: { value: 0.8 } },
    transparent: true,
    depthWrite: false,
    fog: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
    // Not inside a hull whose deck mask marked the stencil (as the water: squibModel.ts).
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.KeepStencilOp,
    stencilZFail: THREE.KeepStencilOp,
    stencilZPass: THREE.KeepStencilOp,
  });
  MATERIAL.name = 'contact-skirt';
  return MATERIAL;
}

/** The water's wave uniforms (Water.seaUniforms): the skirts then lie on its waves. */
export function bindSkirtSea(sea: Record<string, THREE.IUniform>): void {
  Object.assign(skirtMaterial().uniforms, sea);
}

/** A grid quad over -1 … 1 in x and z, finer along the length (it is drawn out towards the camera). */
function skirtGeometry(): THREE.InstancedBufferGeometry {
  const nx = 4;
  const nz = 6;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) pos.push((i / nx) * 2 - 1, 0, (j / nz) * 2 - 1);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** Up to `capacity` boats' contact with the water, in one draw call. */
export class ContactSkirts {
  readonly mesh: THREE.InstancedMesh;
  private readonly hull: THREE.InstancedBufferAttribute;
  private n = 0;

  constructor(capacity: number, name = 'contact-skirts') {
    const geo = skirtGeometry();
    this.hull = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, capacity) * 4), 4);
    this.hull.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aHull', this.hull);
    this.mesh = new THREE.InstancedMesh(geo, skirtMaterial(), Math.max(1, capacity));
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    // After the water (transparent list), before other see-through things on the surface.
    this.mesh.renderOrder = 2;
    this.mesh.name = name;
  }

  /** Start a new frame's list. */
  begin(): void {
    this.n = 0;
  }

  /**
   * One boat: `m` her position (scene, on the water) and heading, without scale; her length and beam at the waterline
   * (m); `tone` how pale her topsides are (0 black … 1 white).
   */
  add(m: THREE.Matrix4, length: number, beam: number, tone: number): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    this.mesh.setMatrixAt(this.n, m);
    this.hull.setXYZW(this.n, length / 2, beam / 2, 1.0 + 0.08 * length, tone);
    this.n++;
  }

  finish(): void {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.hull.needsUpdate = true;
  }
}
