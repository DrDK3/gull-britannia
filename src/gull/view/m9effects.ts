/**
 * What happens on the water and in the air in File 9 (src/gull/game/m9.ts): the feather at her periscope and the white
 * line it leaves; the torpedo's track; the lighter going up (a flash, a column of water, a fireball that turns to
 * smoke, planks, a ring running out over the river); the garrison's paperwork coming down on the harbour for the rest
 * of the evening; and forty gulls on forty dan buoys.
 *
 * All of it is lit by the scene (Lambert, with the fog and the day's light), so that it goes down with the dusk; only
 * the flash and the fire are light of their own. Nothing here is solid, nothing decides anything, and nothing is read
 * back from the graphics card. The numbers are a function of the mission's clock and of fixed draws (`part`), so a frame
 * is the same whenever it is drawn.
 *
 * Under reduced motion there is no flash and no fireball; the smoke stands where it came to and thins, and the paper
 * lies on the water and hangs in the air without moving.
 */
import * as THREE from 'three';
import type { Mission9 } from '../game/m9';
import { DANS, LIGHTER9 } from '../game/m9';
import { SUB } from '../game/m9sub';
import type { Prop } from '../game/mission';
import { Pile } from '../../render/period/smallShapes';
import { GullFlock } from './gullModel';

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

/** A number from 0 to 1 for a thing, the same every frame (k: which; j: which of its numbers). */
function part(k: number, j: number): number {
  const x = Math.sin(k * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ------------------------------------------------------------------ textures, worked once on the CPU

/** Tiling value noise, `cells` to the tile. */
function tileNoise(x: number, y: number, cells: number, seed: number): number {
  const xi = Math.floor(x * cells);
  const yi = Math.floor(y * cells);
  const fx = x * cells - xi;
  const fy = y * cells - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const at = (a: number, b: number) => part((((a % cells) + cells) % cells) * 31 + (((b % cells) + cells) % cells) * 57 + seed * 7, 3);
  const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * s(fx);
  const low = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * s(fx);
  return top + (low - top) * s(fy);
}

/** Foam: a lace of bubbles round holes of clear water (the distance to the second nearest of scattered points less that to the nearest). */
function foamTexture(): THREE.DataTexture {
  const N = 256;
  const C = 22;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * C;
    const v = (y / N) * C;
    let d1 = 9;
    let d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = Math.floor(u) + i;
      const cy = Math.floor(v) + j;
      const k = (((cx % C) + C) % C) * 13 + (((cy % C) + C) % C) * 37;
      const d = Math.hypot(cx + part(k, 1) - u, cy + part(k, 2) - v);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) d2 = d;
    }
    // The lace is torn: thick in the drifts, a thread or nothing between them, and a dust of small bubbles over all.
    const drift = tileNoise(x / N, y / N, 4, 1) * 0.55 + tileNoise(x / N, y / N, 11, 2) * 0.45;
    const lace = 1 - smooth(0.02, 0.12 + drift * 0.42, d2 - d1);
    const dust = tileNoise(x / N, y / N, 73, 4);
    const a = clamp01(lace * smooth(0.3, 0.62, drift) * 0.8 + smooth(0.55, 0.78, drift) * (0.45 + dust * 0.6) + smooth(0.7, 0.95, dust) * 0.35);
    const o = (y * N + x) * 4;
    data[o] = data[o + 1] = data[o + 2] = 255;
    data[o + 3] = Math.round(a * 255);
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Cloud: three octaves of noise in the alpha, for the smoke's and the spray's edges. */
function cloudTexture(): THREE.DataTexture {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = tileNoise(x / N, y / N, 4, 5) * 0.5 + tileNoise(x / N, y / N, 9, 6) * 0.3 + tileNoise(x / N, y / N, 21, 7) * 0.2;
    data.fill(Math.round(n * 255), (y * N + x) * 4, (y * N + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** A form: typed lines, a ruled box, a red stamp. A summons for the parking of a boat, in fourteen thousand copies. */
function formTexture(): THREE.Texture {
  if (typeof document === 'undefined') return new THREE.Texture();
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 180;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f3eedc';
  x.fillRect(0, 0, 128, 180);
  x.fillStyle = '#2c2b30';
  x.textAlign = 'center';
  x.font = 'bold 24px Georgia, serif';
  x.fillText('ШТРАФ', 64, 28);
  for (let i = 0; i < 11; i++) x.fillRect(14, 42 + i * 9, 40 + part(i, 3) * 58, 2.4);
  x.strokeStyle = '#2c2b30';
  x.lineWidth = 1.5;
  x.strokeRect(12, 146, 48, 22);
  x.strokeStyle = '#a5281e';
  x.lineWidth = 4;
  x.beginPath();
  x.arc(90, 146, 20, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = '#a5281e';
  x.font = 'bold 13px Georgia, serif';
  x.fillText('412', 90, 151);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------ foam laid along a line on the water

/** A strip of foam on the water, rewritten as the thing that makes it moves: rows of five across. */
class FoamStrip {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly pos: THREE.BufferAttribute;
  private readonly uv: THREE.BufferAttribute;
  private readonly col: THREE.BufferAttribute;
  private static readonly ACROSS = [-1, -0.55, 0, 0.55, 1];

  constructor(readonly rows: number, map: THREE.Texture, name: string) {
    const A = FoamStrip.ACROSS.length;
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(rows * A * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.uv = new THREE.BufferAttribute(new Float32Array(rows * A * 2), 2).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(rows * A * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const nor = new Float32Array(rows * A * 3);
    for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    const idx: number[] = [];
    for (let i = 0; i + 1 < rows; i++) for (let j = 0; j + 1 < A; j++) {
      const k = i * A + j;
      idx.push(k, k + 1, k + A, k + 1, k + A + 1, k + A);
    }
    geo.setAttribute('position', this.pos);
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', this.uv);
    geo.setAttribute('color', this.col);
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, color: new THREE.Color(1.7, 1.75, 1.75), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    // Close to, the foam goes as foam does: not paler all over, but torn into threads with the water between them.
    // Beyond a few pixels to the bubble it is the plain, averaged white line that is seen from high up.
    this.mesh.material.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', /* glsl */ `
        float foamA = texture2D(map, vMapUv).a;
        float foamB = texture2D(map, vMapUv.yx * 0.37 + 0.21).a;
        float foamT = foamA * 0.62 + foamB * 0.5;
        float gone = (1.0 - clamp(vColor.a, 0.0, 1.0)) * 0.55;
        float fine = texture2D(map, vMapUv * 3.3 + 0.4).a;
        float torn = smoothstep(gone, gone + 0.62, foamT) * (0.55 + 0.6 * fine);
        vec2 foamPx = fwidth(vMapUv) * 256.0;
        diffuseColor.a *= mix(torn, foamA, smoothstep(2.0, 7.0, max(foamPx.x, foamPx.y)));
      `);
    };
    this.mesh.material.customProgramCacheKey = () => 'm9-foam';
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.receiveShadow = false;
    this.mesh.visible = false;
  }

  /** Row `i`: its middle on the water, the way along it, half its width, its strength. */
  row(i: number, x: number, z: number, dx: number, dz: number, half: number, alpha: number, y = 0.07): void {
    const A = FoamStrip.ACROSS;
    for (let j = 0; j < A.length; j++) {
      const w = A[j]! * half;
      const k = i * A.length + j;
      const px = x - dz * w;
      const pz = z + dx * w;
      this.pos.setXYZ(k, px, y, pz);
      // Laid on the water where it is, so the lace stays put as the strip grows past it.
      this.uv.setXY(k, px * 0.13, pz * 0.13);
      this.col.setXYZW(k, 1, 1, 1, alpha * (1 - A[j]! * A[j]!) ** 0.7);
    }
  }

  commit(on: boolean): void {
    this.mesh.visible = on;
    if (!on) return;
    this.pos.needsUpdate = this.uv.needsUpdate = this.col.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

// ------------------------------------------------------------------ billows: smoke, spray, fire

/** Soft lit balls of smoke or spray: one draw, sorted from the far side, each a hemisphere to the light with a torn edge. */
class Billows {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>;
  private readonly extra: THREE.InstancedBufferAttribute;
  private readonly list: { x: number; y: number; z: number; r: number; a: number; seed: number; glow: number; c: number; d: number }[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly tone = new THREE.Color();

  constructor(readonly max: number, map: THREE.Texture, name: string) {
    const geo = new THREE.PlaneGeometry(2, 2);
    this.extra = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aPuff', this.extra);
    const mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
    mat.onBeforeCompile = (s) => {
      s.uniforms['uCloud'] = { value: map };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aPuff; varying vec3 vPuff; varying vec2 vC;')
        .replace(
          '#include <project_vertex>',
          `vPuff = aPuff;
          vC = position.xy;
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvPosition.xy += position.xy * length(instanceMatrix[0].xyz);
          gl_Position = projectionMatrix * mvPosition;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uCloud; varying vec3 vPuff; varying vec2 vC;')
        .replace(
          '#include <map_fragment>',
          `float rr = dot(vC, vC);
          vec2 cu = vC * 0.33 + vec2(vPuff.y * 7.31, vPuff.y * 3.17);
          float cl = texture2D(uCloud, cu).a * 0.65 + texture2D(uCloud, cu * 2.7 + 0.37).a * 0.35;
          float body = smoothstep(0.0, 0.42, 1.0 - rr - (1.0 - cl) * 0.72);
          diffuseColor.a *= body * vPuff.x;
          if (diffuseColor.a < 0.004) discard;
          diffuseColor.rgb *= 0.66 + 0.62 * cl;`,
        )
        .replace('#include <normal_fragment_maps>', 'normal = normalize(vec3(vC + (cl - 0.5) * 0.9, sqrt(max(0.08, 1.0 - rr))));')
        .replace('#include <emissivemap_fragment>', `// Fire is seen through the folds of its own soot: white where it is hottest, then yellow, then a dull red.
          float hot = vPuff.z * clamp((cl - 0.36) * 2.6, 0.0, 1.2) * (1.0 - 0.7 * rr);
          totalEmissiveRadiance += vec3(1.0, 0.16, 0.015) * hot + vec3(0.9, 0.62, 0.12) * hot * hot * 0.6 + vec3(0.5, 0.5, 0.4) * hot * hot * hot * 0.2;`);
    };
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.setColorAt(0, this.tone.set(0xffffff));
  }

  begin(): void {
    this.list.length = 0;
  }
  /** A billow: its middle, radius, how thick (0 to 1), its own number, how much it glows, its colour. */
  put(x: number, y: number, z: number, r: number, a: number, seed: number, c: number, glow = 0): void {
    if (this.list.length < this.max && r > 0.02 && a > 0.004) this.list.push({ x, y, z, r, a, seed, c, glow, d: 0 });
  }
  end(eye: THREE.Vector3): void {
    for (const p of this.list) p.d = (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2;
    this.list.sort((a, b) => b.d - a.d);
    this.list.forEach((p, i) => {
      this.mesh.setMatrixAt(i, this.m.makeScale(p.r, p.r, p.r).setPosition(p.x, p.y, p.z));
      this.mesh.setColorAt(i, this.tone.set(p.c));
      this.extra.setXYZ(i, p.a, p.seed, p.glow);
    });
    this.mesh.count = this.list.length;
    this.mesh.visible = this.list.length > 0;
    if (!this.mesh.visible) return;
    this.mesh.instanceMatrix.needsUpdate = this.extra.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

// ------------------------------------------------------------------ the paper

/** Sheets thrown up with the lighter, and sheets always about the eye while it rains them. */
const THROWN = 2600;
const ABOUT = 520;
/** The box of air about the eye the second lot fall through (m), and when it is raining (s after the burst: from, whole, thinning, done). */
const AIR = [70, 42, 70] as const;
const RAIN = [9, 26, 190, 330] as const;

/** The paper's flight, in the vertex shader: up with the burst, out, then down like a leaf, and flat on the water. */
const PAPER_VERT = /* glsl */ `
attribute vec4 aSeed; attribute vec3 aWay;
uniform float uT, uStill, uAbout, uRain; uniform vec2 uWind; uniform vec3 uFrom, uEye, uAir;
varying float vShade;
mat3 turn(vec3 a) {
  vec3 s = sin(a), c = cos(a);
  return mat3(c.y * c.z, c.y * s.z, -s.y, s.x * s.y * c.z - c.x * s.z, s.x * s.y * s.z + c.x * c.z, s.x * c.y, c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z - s.x * c.z, c.x * c.y);
}
void flight(out vec3 at, out mat3 way, out float size) {
  float t = uT;
  float w = 0.9 + aSeed.x * 0.9;
  float ph = aSeed.y * 6.2832;
  vec3 a = vec3(ph + t * (1.6 + aSeed.z * 2.6), ph * 2.0 + t * (0.5 + aSeed.w), ph * 3.0 + t * (1.1 + aSeed.x * 1.7));
  vec3 slide = vec3(sin(t * 1.3 + ph), 0.0, cos(t * 1.1 + ph * 1.7)) * (0.7 + aSeed.w * 0.9);
  size = 1.0;
  if (uAbout > 0.5) {
    vec3 p = aWay * uAir + slide + vec3(uWind.x * 0.7 * t, -w * t, uWind.y * 0.7 * t);
    at = uEye + (fract((p - uEye) / uAir) - 0.5) * uAir;
    size = step(aSeed.w, uRain) * step(0.05, at.y);
  } else {
    float up = 1.0 - exp(-t * (0.9 + aSeed.z * 0.7));
    float fall = max(0.0, t - 1.6 - aSeed.z * 2.0);
    at = uFrom + vec3(aWay.x * up, aWay.y * up - w * fall, aWay.z * up) + slide * min(1.0, fall) + vec3(uWind.x, 0.0, uWind.y) * 0.7 * fall;
    float down = (uFrom.y + aWay.y - 0.07) / w;
    if (at.y < 0.07) {
      // On the water: flat, where it came down, going with the stream.
      at = uFrom + vec3(aWay.x, 0.0, aWay.z) + vec3(uWind.x, 0.0, uWind.y) * 0.7 * down + vec3(-0.12, 0.0, 0.1) * (fall - down);
      at.y = 0.07 + 0.02 * sin(t * 1.4 + ph) * (1.0 - uStill);
      a = vec3(0.05 * sin(t + ph), ph * 4.0, 0.05 * cos(t * 0.9 + ph));
    }
  }
  way = turn(a);
}`;

class Paper {
  readonly group = new THREE.Group();
  private readonly mats: THREE.MeshLambertMaterial[] = [];
  private readonly U = [0, 1].map((about) => ({
    uT: { value: 0 }, uStill: { value: 0 }, uAbout: { value: about }, uRain: { value: 0 }, uWind: { value: new THREE.Vector2() },
    uFrom: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uAir: { value: new THREE.Vector3(...AIR) },
  }));
  private readonly map = formTexture();

  constructor() {
    this.group.name = 'paper';
    for (const about of [0, 1]) {
      const n = about ? ABOUT : THROWN;
      // One sheet of foolscap, bowed as paper falls: two halves.
      const sheet = new THREE.PlaneGeometry(0.21, 0.32, 1, 2).rotateX(-Math.PI / 2);
      const p = sheet.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < 0.01) p.setY(i, 0.028);
      const geo = new THREE.InstancedBufferGeometry();
      geo.setAttribute('position', p);
      geo.setAttribute('normal', sheet.getAttribute('normal'));
      geo.setAttribute('uv', sheet.getAttribute('uv'));
      geo.setIndex(sheet.index);
      geo.instanceCount = n;
      const seed = new Float32Array(n * 4);
      const way = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 4; j++) seed[i * 4 + j] = part(i + about * 9001, j + 1);
        if (about) for (let j = 0; j < 3; j++) way[i * 3 + j] = part(i, j + 21);
        else {
          // Most of it near, some of it a very long way; the highest nearest the middle.
          const a = part(i, 11) * Math.PI * 2;
          const r = 6 + 190 * part(i, 12) ** 1.7;
          way.set([Math.cos(a) * r, (14 + 118 * part(i, 13)) * (1 - 0.45 * (r / 196)), Math.sin(a) * r], i * 3);
        }
      }
      geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
      geo.setAttribute('aWay', new THREE.InstancedBufferAttribute(way, 3));
      const mat = new THREE.MeshLambertMaterial({ map: this.map, side: THREE.DoubleSide });
      const U = this.U[about]!;
      mat.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader
          .replace('#include <common>', `#include <common>\n${PAPER_VERT}`)
          .replace('#include <beginnormal_vertex>', 'vec3 pAt; mat3 pWay; float pSize; flight(pAt, pWay, pSize); vec3 objectNormal = pWay * normal;')
          .replace('#include <begin_vertex>', 'vec3 transformed = pAt + pWay * position * pSize;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade;');
      };
      this.mats.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = about ? 'paper-about' : 'paper-thrown';
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.group.visible = false;
  }

  sync(age: number, from: THREE.Vector3, eye: THREE.Vector3, wind: { x: number; z: number }, still: boolean): void {
    this.group.visible = age >= 0;
    if (age < 0) return;
    const far = Math.hypot(eye.x - from.x, eye.z - from.z);
    const rain = smooth(RAIN[0], RAIN[1], age) * (1 - smooth(RAIN[2], RAIN[3], age)) * (1 - smooth(500, 950, far));
    for (const U of this.U) {
      U.uT.value = still ? 42 : age;
      U.uStill.value = still ? 1 : 0;
      U.uRain.value = rain;
      U.uWind.value.set(wind.x, wind.z);
      U.uFrom.value.copy(from).setY(3);
      U.uEye.value.copy(eye);
    }
    this.group.children[1]!.visible = rain > 0.002;
  }

  dispose(): void {
    for (const c of this.group.children) (c as THREE.Mesh).geometry.dispose();
    for (const m of this.mats) m.dispose();
    this.map.dispose();
  }
}

// ------------------------------------------------------------------ all of it

/** Her trail: a mark every so often of where she was, for the white line she leaves. */
interface Mark {
  x: number;
  z: number;
  t: number;
  v: number;
}
const TRAIL = 40;
const TRAIL_EVERY = 0.42;
const TRAIL_S = TRAIL * TRAIL_EVERY;
/** (firstweek) Half the width of her white line at the tube while she is being looked for (m). */
const SOUGHT_HALF = 1.5;
/** And how far over the still water it is laid then (m): flat on it, the bay's swell covered all but the first ten metres. */
const SOUGHT_UP = 0.45;
const PLANKS = 70;
const DAN_TOP = 1.5;
const GRAVITY = 9.8;

export class M9Effects {
  readonly group = new THREE.Group();
  private readonly foam = foamTexture();
  private readonly cloud = cloudTexture();
  private readonly wake = new FoamStrip(TRAIL + 1, this.foam, 'feather-wake');
  private readonly arms = [new FoamStrip(TRAIL + 1, this.foam, 'feather-port'), new FoamStrip(TRAIL + 1, this.foam, 'feather-starboard')];
  private readonly track = new FoamStrip(40, this.foam, 'torpedo-track');
  private readonly ring = new FoamStrip(65, this.foam, 'burst-ring');
  private readonly patch = new FoamStrip(24, this.foam, 'burst-foam');
  private readonly spray = new Billows(130, this.cloud, 'm9-spray');
  private readonly smoke = new Billows(110, this.cloud, 'm9-smoke');
  private readonly paper = new Paper();
  private readonly planks: THREE.InstancedMesh;
  private readonly flash: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** The fire's light on the river round it. */
  private readonly glow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly dans: THREE.InstancedMesh;
  private readonly gulls = new GullFlock(DANS.length);
  private readonly trail: Mark[] = [];
  private clock = 0;
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly s = new THREE.Vector3();
  private dansSet = false;
  private readonly p: { scope: Prop; torpedo: Prop; burst: Prop; dans: Prop };

  constructor(private readonly mission: Mission9, private readonly toScene: ToScene) {
    this.group.name = 'm9-effects';
    const find = (id: string) => mission.props.find((x) => x.id === id)!;
    this.p = { scope: find('scope'), torpedo: find('torpedo'), burst: find('burst'), dans: find('dans') };
    // Planks off her decks.
    this.planks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x57432c }), PLANKS);
    this.planks.name = 'burst-planks';
    this.planks.frustumCulled = false;
    this.planks.visible = false;
    // The flash: light of its own, a disc facing us, once.
    this.flash = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { uK: { value: 0 } },
        vertexShader: 'varying vec2 vC; void main() { vC = position.xy; vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * m; }',
        fragmentShader: 'uniform float uK; varying vec2 vC; void main() { float r = length(vC); float k = exp(-r * r * 9.0) * 1.4 + exp(-r * 3.2) * 0.35; gl_FragColor = vec4(mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.93, 0.76), exp(-r * 5.0)) * k * uK * smoothstep(1.0, 0.5, r), 1.0); }',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
      }),
    );
    this.flash.name = 'burst-flash';
    this.flash.frustumCulled = false;
    this.flash.renderOrder = 7;
    this.flash.visible = false;
    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { uK: { value: 0 }, uTime: { value: 0 }, uCloud: { value: this.cloud } },
        vertexShader: 'varying vec2 vC; varying vec3 vW; void main() { vC = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform float uK, uTime; uniform sampler2D uCloud; varying vec2 vC; varying vec3 vW;
          void main() {
            float r = length(vC);
            float w = texture2D(uCloud, vW.xz * 0.06 + uTime * vec2(0.02, 0.031)).a * texture2D(uCloud, vW.xz * 0.21 - uTime * vec2(0.05, 0.02)).a;
            float k = (exp(-r * 5.0) + 0.25 * exp(-r * 2.2)) * smoothstep(1.0, 0.55, r) * (0.25 + 3.2 * w);
            gl_FragColor = vec4(vec3(1.0, 0.42, 0.1) * k * uK, 1.0);
          }`,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
      }),
    );
    this.glow.name = 'burst-glow';
    this.glow.frustumCulled = false;
    this.glow.renderOrder = 4;
    this.glow.visible = false;
    this.glow.scale.setScalar(120);
    this.dans = this.buildDans();
    this.group.add(this.wake.mesh, ...this.arms.map((x) => x.mesh), this.track.mesh, this.ring.mesh, this.patch.mesh, this.spray.mesh, this.smoke.mesh, this.paper.group, this.planks, this.flash, this.glow, this.dans, this.gulls.mesh);
  }

  /** A dan buoy: a tarred cane through three cork floats, a rag of black flag below its head, a turn of rope. */
  private buildDans(): THREE.InstancedMesh {
    const q = new Pile();
    q.cyl(0.022, 0.028, DAN_TOP + 0.9, 7, 0, DAN_TOP / 2 - 0.45, 0, 0x6a4d2e);
    for (const [y, r, c] of [[-0.06, 0.17, 0x8a5a34], [0.06, 0.2, 0xb0522c], [0.18, 0.16, 0x8a5a34]] as const) q.cyl(r * 0.94, r, 0.11, 14, 0, y, 0, c);
    q.add(new THREE.TorusGeometry(0.035, 0.012, 5, 10).rotateX(Math.PI / 2).translate(0, 0.27, 0), 0xb9a57c);
    q.cyl(0.05, 0.05, 0.02, 10, 0, DAN_TOP - 0.01, 0, 0x4a3823);
    // The flag, hung a little under the head so that there is somewhere to stand.
    const flag = new THREE.PlaneGeometry(0.42, 0.28, 6, 2);
    const p = flag.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.21) * 11) * 0.03 * ((p.getX(i) + 0.21) / 0.42));
    flag.translate(0.235, DAN_TOP - 0.24, 0).computeVertexNormals();
    q.add(flag, 0x24262a);
    const mesh = new THREE.InstancedMesh(q.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), DANS.length);
    mesh.name = 'dan-buoys';
    mesh.castShadow = false;
    return mesh;
  }

  sync(dt: number, camera: Pick<THREE.Camera, 'position'>, still: boolean, wind: { speed: number; fromDeg: number }, scope?: THREE.Object3D): void {
    // The mission's own clock, so that a pause stops the spray as it stops her.
    if (!still) this.clock = this.mission.elapsed;
    const blow = (wind.fromDeg * Math.PI) / 180 + Math.PI;
    const w = { x: Math.sin(blow) * wind.speed * 0.5, z: -Math.cos(blow) * wind.speed * 0.5 };
    this.spray.begin();
    this.smoke.begin();
    this.feather(scope);
    this.torpedo();
    this.goUp(w, camera, still);
    this.wingOn(dt, still);
    this.spray.end(camera.position);
    this.smoke.end(camera.position);
  }

  /** The white line: a feather thrown up at the tube, two arms spreading from it, and the lace that closes behind. */
  private feather(scope?: THREE.Object3D): void {
    const d = this.p.scope.data!;
    const v = d['v'] as number;
    const down = d['down'] as number;
    // Where she is drawn (between two steps of the game), so that the line starts at the tube and not a hand beside it.
    const at = this.toScene(this.mission.sub.e, this.mission.sub.n, this.mission.world.waterLevel, this.a);
    if (scope) at.set(scope.position.x, at.y, scope.position.z);
    const showing = down < SUB.scope;
    const last = this.trail[0];
    // Set down somewhere else (a file begun again): the old line is not hers.
    if (last && Math.hypot(last.x - at.x, last.z - at.z) > 25) this.trail.length = 0;
    const now = this.mission.elapsed;
    if (!this.trail.length || now - last!.t >= TRAIL_EVERY) {
      this.trail.unshift({ x: at.x, z: at.z, t: now, v: showing ? v : 0 });
      if (this.trail.length > TRAIL) this.trail.length = TRAIL;
    }
    const yaw = this.mission.sub.yaw;
    const [fx, fz] = [Math.sin(yaw), -Math.cos(yaw)];
    let any = false;
    // (firstweek) The search asks for "a white line on the water, best seen from high up", and at her patrol's pace her wake was
    // a fifth of its strength and a hand wide: nothing at 200 m. Until she is found it is laid broad and whole.
    const sought = this.mission.objectiveState('find') === 'active';
    for (let i = 0; i <= TRAIL; i++) {
      const p = i === 0 ? { x: at.x, z: at.z, t: now, v: showing ? v : 0 } : this.trail[Math.min(i - 1, this.trail.length - 1)]!;
      const q = i === 0 ? undefined : i === 1 ? { x: at.x, z: at.z } : this.trail[Math.min(i - 2, this.trail.length - 1)]!;
      let [dx, dz] = q ? [q.x - p.x, q.z - p.z] : [fx, fz];
      const l = Math.hypot(dx, dz);
      if (l > 0.02) [dx, dz] = [dx / l, dz / l];
      else [dx, dz] = [fx, fz];
      const age = i > this.trail.length ? TRAIL_S : now - p.t;
      const life = clamp01(1 - age / TRAIL_S);
      const strong = sought ? smooth(0.8, 2.4, p.v) : smooth(0.8, 5.5, p.v);
      if (strong * life > 0.01) any = true;
      this.wake.row(i, p.x, p.z, dx, dz, sought ? SOUGHT_HALF + age * 0.13 : 0.26 + age * 0.13, strong * life ** (sought ? 0.6 : 1.1) * (sought ? 5.5 : 1.7), sought ? SOUGHT_UP : 0.07);
      // The arms run out from the tube at a third of her speed and fade sooner.
      const near = clamp01(1 - age / 6.5);
      const out = 0.12 + age * 0.62;
      for (const s of [0, 1]) this.arms[s]!.row(i, p.x - dz * out * (s ? 1 : -1), p.z + dx * out * (s ? 1 : -1), dx, dz, 0.12 + age * 0.12, strong * near ** 1.3 * 1.3);
    }
    this.wake.commit(any);
    for (const x of this.arms) x.commit(any);
    // The plume at the tube itself.
    const k = showing ? smooth(1, 7, v) : 0;
    if (k > 0.02) {
      for (let i = 0; i < 16; i++) {
        const u = (this.clock * (1.5 + part(i, 1) * 0.8) + part(i, 2)) % 1;
        const side = i % 2 ? 1 : -1;
        const back = -0.12 + u * (0.5 + 1.5 * k);
        const out = side * (0.07 + u * (0.16 + 0.34 * k) * (0.6 + part(i, 3) * 0.7));
        const up = (0.1 + 0.62 * k * (0.55 + part(i, 4) * 0.6)) * 4 * u * (1 - u);
        this.spray.put(at.x - fx * back - fz * out, 0.04 + up, at.z - fz * back + fx * out, 0.08 + u * 0.2 * (0.6 + k), (1 - u) * 0.75 * k, part(i, 5), 0xf4f8f8);
      }
    }
  }

  /** The track: the burner's bubbles coming up in a line, a little behind the thing that makes them. */
  private torpedo(): void {
    const p = this.p.torpedo;
    const len = (p.data!['len'] as number) ?? 0;
    const m = this.mission;
    const since = m.times.fired < 0 ? -1 : m.elapsed - m.times.fired;
    const on = since >= 0 && since < 70 && len > 1;
    if (on) {
      const at = this.toScene(p.pos.e, p.pos.n, m.world.waterLevel, this.a);
      const [dx, dz] = [Math.sin(p.yaw), -Math.cos(p.yaw)];
      for (let i = 0; i < 40; i++) {
        const l = (i / 39) * len;
        const age = Math.max(0, since - l / 23);
        // A faint snake in it: she hunts a little about her course.
        const hunt = Math.sin(l * 0.11) * 0.35;
        const head = i === 39 && m.times.struck < 0 ? 0.35 : 1;
        this.track.row(i, at.x + dx * l - dz * hunt, at.z + dz * l + dx * hunt, dx, dz, (0.22 + age * 0.085) * head, clamp01(1.15 - age / 42) * smooth(0, 6, l) * 0.95);
      }
    }
    this.track.commit(on);
  }

  /** Up she goes. */
  private goUp(w: { x: number; z: number }, camera: Pick<THREE.Camera, 'position'>, still: boolean): void {
    const t = this.p.burst.data!['since'] as number;
    const from = this.toScene(LIGHTER9.e, LIGHTER9.n, this.mission.world.waterLevel, this.b);
    from.y = 0;
    this.paper.sync(t, from, camera.position, w, still);
    const on = t >= 0;
    this.flash.visible = on && !still && t < 0.9;
    this.planks.visible = on && !still && t < 40;
    this.glow.visible = on && !still && t < 8;
    if (this.glow.visible) {
      this.glow.position.set(from.x, 0.1, from.z);
      const u = this.glow.material.uniforms;
      u['uTime']!.value = t;
      u['uK']!.value = clamp01(t * 15) * (Math.exp(-t * 1.1) * 1.5 + 0.12 * (1 - smooth(4, 8, t)));
    }
    if (!on) {
      this.ring.commit(false);
      this.patch.commit(false);
      return;
    }
    if (this.flash.visible) {
      this.flash.position.set(from.x, 6 + t * 9, from.z);
      this.flash.scale.setScalar(34 + t * 70);
      this.flash.material.uniforms['uK']!.value = (t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) * 5.5)) * 1.5;
    }
    if (!still) {
      // The water: a column straight up, its head breaking and falling back as a curtain, and a skirt running out.
      if (t < 8) {
        for (let i = 0; i < 40; i++) {
          const f = i / 39;
          const v0 = 11 + 20 * f;
          const y = v0 * t - 0.5 * GRAVITY * t * t;
          const r = (1.6 + f * 3.4) * (0.5 + 1.1 * Math.sqrt(Math.min(1.8, t)));
          const a = part(i, 1) * 6.28;
          const off = part(i, 2) * (0.6 + t * (0.8 + f * 1.2));
          if (y > -r) this.spray.put(from.x + Math.cos(a) * off * 1.6, Math.max(0.6, y), from.z + Math.sin(a) * off * 1.6, r, clamp01(t * 9) * (1 - smooth(2.4, 6.5, t)) * 0.92, part(i, 3), 0xe9f0f0, Math.max(0, 0.8 - t * 2.2) * (1 - f));
        }
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * 6.28 + part(i, 6);
          const out = 5 + 20 * (1 - Math.exp(-t * 1.3)) * (0.7 + part(i, 7) * 0.6);
          this.spray.put(from.x + Math.cos(a) * out, 1 + part(i, 8) * 1.8, from.z + Math.sin(a) * out, 2.2 + t * 1.1, clamp01(t * 5) * (1 - smooth(2, 7.5, t)) * 0.6, part(i, 9), 0xe4ecec);
        }
      }
      // The fire: gone in two seconds, into the smoke.
      if (t < 3.2) {
        for (let i = 0; i < 14; i++) {
          const a = part(i, 21) * 6.28;
          const out = (2 + part(i, 22) * 7) * (1 - Math.exp(-t * 3.4));
          const y = 2 + (4 + part(i, 23) * 9) * (1 - Math.exp(-t * 1.9));
          this.smoke.put(from.x + Math.cos(a) * out, y, from.z + Math.sin(a) * out, 2.2 + 4.4 * (1 - Math.exp(-t * 3)), clamp01(t * 12) * (1 - smooth(1.6, 3.2, t)) * 0.95, part(i, 24), 0x2c2420, 3.4 * Math.exp(-t * 1.5));
        }
      }
      this.throwPlanks(t, from);
    }
    // The smoke: a dark head that climbs and leans with the wind, fed for a while from where she was; it thins for two minutes.
    const ts = still ? 24 : t;
    const thin = 1 - smooth(55, 135, t);
    if (thin > 0.004) {
      const N = 56;
      for (let i = 0; i < N; i++) {
        const born = (i / N) ** 1.6 * 34 - 0.4;
        const age = ts - born;
        if (age < 0.15) continue;
        const rise = (9 + 34 * (1 - i / N) + part(i, 31) * 9) * (1 - Math.exp(-age * 0.16)) + age * 0.32;
        const a = part(i, 32) * 6.28;
        const out = (1.2 + part(i, 33) * 4.5) * (1 + age * 0.09);
        const r = (2 + part(i, 34) * 1.6) * (1 + 1.9 * (1 - Math.exp(-age * 0.13))) + age * 0.055;
        const lean = age * (0.35 + 0.5 * clamp01(rise / 45));
        const dark = clamp01(1 - age / 38);
        const c = dark > 0.6 ? 0x35312e : dark > 0.3 ? 0x4b4743 : 0x625f5b;
        const heat = still ? 0 : Math.max(0, 0.55 - age * 0.4) * (born < 9 ? 1 : 0.35);
        this.smoke.put(from.x + Math.cos(a) * out + w.x * lean, 1.5 + rise, from.z + Math.sin(a) * out + w.z * lean, r, clamp01(age * 1.6) * (1 - smooth(20, 74, age)) * thin * 0.62, part(i, 35), c, heat);
      }
    }
    // On the river: a ring running out, and the boil where she was.
    const ringR = 8 + 95 * (1 - Math.exp(-t * 0.42));
    const ringA = still ? 0 : (1 - smooth(1.5, 8, t)) * clamp01(t * 4);
    if (ringA > 0.01) for (let i = 0; i < 65; i++) {
      const a = (i / 64) * Math.PI * 2;
      this.ring.row(i, from.x + Math.cos(a) * ringR, from.z + Math.sin(a) * ringR, -Math.sin(a), Math.cos(a), 1.2 + t * 0.7, ringA * 0.9, 0.09);
    }
    this.ring.commit(ringA > 0.01);
    const boil = clamp01((still ? 3 : t) * 1.5) * (1 - smooth(25, 95, t));
    if (boil > 0.01) {
      const R = 19 + Math.min(16, (still ? 30 : t) * 0.5);
      const L = this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -LIGHTER9.yaw);
      const ahead = this.s.set(0, 0, -1).applyQuaternion(L);
      const [dx, dz] = [ahead.x, ahead.z];
      for (let i = 0; i < 24; i++) {
        const u = -1 + (2 * i) / 23;
        this.patch.row(i, from.x + dx * u * R, from.z + dz * u * R, dx, dz, Math.sqrt(Math.max(0, 1 - u * u)) * R * 0.62, boil * (1 - u * u) ** 0.6 * 1.1, 0.06);
      }
    }
    this.patch.commit(boil > 0.01);
  }

  private throwPlanks(t: number, from: THREE.Vector3): void {
    for (let i = 0; i < PLANKS; i++) {
      const a = part(i, 41) * 6.28;
      const vh = 3 + part(i, 42) * 13;
      const v0 = 11 + part(i, 43) * 17;
      const land = (2 * v0) / GRAVITY;
      const f = Math.min(t, land);
      const y = Math.max(0.03, 1 + v0 * f - 0.5 * GRAVITY * f * f);
      const spin = f * (3 + part(i, 44) * 6);
      const size = 0.7 + part(i, 45) * 2.1;
      this.e.set(t < land ? spin : 0.05, a * 3, t < land ? spin * 0.7 : 0.04);
      const gone = 1 - smooth(28, 40, t);
      this.planks.setMatrixAt(i, this.m.compose(this.s.set(from.x + Math.cos(a) * vh * f, y, from.z + Math.sin(a) * vh * f), this.q.setFromEuler(this.e), this.a.set(0.16 + part(i, 46) * 0.12, 0.04, size).multiplyScalar(Math.max(0.001, gone))));
      if (t > land && t < land + 0.5) this.spray.put(this.s.x, 0.4, this.s.z, 0.5 + (t - land) * 2, (1 - (t - land) * 2) * 0.7, part(i, 47), 0xe9f0f0);
    }
    this.planks.instanceMatrix.needsUpdate = true;
  }

  /** The buoys; and from the castles on, a gull on each, down in the space of a few seconds. */
  private wingOn(dt: number, still: boolean): void {
    const wl = this.mission.world.waterLevel;
    if (!this.dansSet) {
      this.dansSet = true;
      DANS.forEach((d, i) => {
        this.toScene(d.e, d.n, wl, this.a);
        this.e.set(0.02 * (part(i, 51) - 0.5), part(i, 52) * 6.28, 0.02 * (part(i, 53) - 0.5));
        this.dans.setMatrixAt(i, this.m.compose(this.a, this.q.setFromEuler(this.e), this.s.set(1, 1, 1)));
      });
      this.dans.instanceMatrix.needsUpdate = true;
      this.dans.computeBoundingSphere();
    }
    const since = this.p.dans.data!['since'] as number;
    this.gulls.mesh.visible = since >= 0;
    if (since < 0) return;
    DANS.forEach((d, i) => {
      const yaw = part(i, 54) * 6.28;
      const land = 1.5 + part(i, 55) * 5;
      const left = still ? 0 : Math.max(0, land - since);
      const u = Math.min(1, left / 4);
      // In from behind it, down and slowing.
      this.toScene(d.e - Math.sin(yaw) * 38 * u, d.n - Math.cos(yaw) * 38 * u, wl + DAN_TOP + 0.17 + 14 * u * u, this.a);
      const air = left > 0.02;
      this.gulls.place(i, this.a, yaw, air ? -0.2 : 0, { time: still ? i : this.clock + i, airborne: air, flapPhase: this.clock * 3 + i, flapping: air, braking: left > 0 && left < 0.8, diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: false, yawRate: 0, speed: air ? 9 : 0 }, dt);
    });
    this.gulls.commit();
  }

  /** Her way through the water, as the water's shader draws a small vessel's wake (GullScene.alsoUnderWay). */
  underWay(): { x: number; z: number; hx: number; hz: number; speed: number; length: number; beam: number; kind: number } | undefined {
    const s = this.mission.sub;
    if (!(s.v > 0.5) || s.down > SUB.scope) return undefined;
    return { x: this.p.scope.pos.e, z: -this.p.scope.pos.n, hx: Math.sin(s.yaw), hz: -Math.cos(s.yaw), speed: s.v, length: 4.5, beam: 0.5, kind: 3 };
  }

  dispose(): void {
    for (const s of [this.wake, ...this.arms, this.track, this.ring, this.patch, this.spray, this.smoke, this.paper]) s.dispose();
    for (const t of [this.foam, this.cloud]) t.dispose();
    for (const m of [this.planks, this.dans]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      m.dispose();
    }
    for (const f of [this.flash, this.glow]) {
      f.geometry.dispose();
      f.material.dispose();
    }
    this.gulls.dispose();
  }
}
