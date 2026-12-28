/**
 * File 9's props (src/gull/game/m9.ts), drawn: her periscope, the garrison's records lighter off Warfleet, the
 * watchman's dinghy, the guard boats, and the searchlights on the water. What happens on the water and in the air (the
 * feather, the torpedo's track, the burst, the paper, the forty gulls) is m9effects.ts.
 *
 * Every prop's frame: −z ahead, +x to starboard, y up from its `pos`. The lighter is File 7's store lighter
 * (m7craft.ts) with the Finance Section's records for her cargo, and the guard boat the harbour's own picket boat
 * (lying1967.ts), so the sizes are theirs and the mission's solids follow them.
 */
import * as THREE from 'three';
import { CRATE_H, DINGHY, LIGHTER9 } from '../game/m9';
import { SUB } from '../game/m9sub';
import type { Prop } from '../game/mission';
import { picket1967 } from '../../render/afloat/lying1967';
import { Pile, mix, speck, sweep, type P3 } from '../../render/period/smallShapes';
import { lighter } from './m7craft';

export const M9_PROPS = new Set(['periscope', 'records_lighter', 'dinghy', 'guard_launch', 'water_light', 'torpedo_track', 'paper_burst', 'dan_buoys']);

const MATT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
/** Wet painted steel, just out of the sea: it glints and keeps a little of the sky (finish.ts: under 0.55). */
const WET_STEEL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.35 });
const LENS = new THREE.MeshStandardMaterial({ color: 0x0c1a22, roughness: 0.06, metalness: 0.7 });
const VARNISH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });

function mesh(p: Pile, m: THREE.Material): THREE.Mesh {
  const o = new THREE.Mesh(p.build(), m);
  o.castShadow = o.receiveShadow = true;
  return o;
}

/** Paint worn to primer and brass, salt down it in streaks, weed at the waterline: a tube of her periscopes'. */
const worn = (paint: number, k: number) => (x: number, y: number, z: number): number => {
  const a = Math.atan2(z, x);
  const streak = speck(Math.round(a * 7 + 30), k);
  const wet = Math.max(0, Math.min(1, (0.34 - y) / 0.3));
  let c = mix(paint, 0xc9cfcc, streak > 0.62 ? (streak - 0.62) * 0.9 * (1 - wet) : 0);
  if (speck(Math.round(a * 5 + 9), Math.round(y * 16) + k) > 0.9) c = mix(c, 0x7a6a3c, 0.55);
  c = mix(c, 0x23302b, wet * 0.72);
  return y < 0.1 && streak > 0.35 ? mix(c, 0x3f5a2a, 0.55) : c;
};

/**
 * Her search periscope and, abaft it and a foot lower, the thin attack one. The top of the first is the post a gull
 * stands on: SUB.scope over the water, with the window and its hood a hand below the crown.
 */
function periscope(): THREE.Group {
  const g = new THREE.Group();
  const q = new Pile();
  const T = SUB.scope;
  const tube = (r: [number, number][], x: number, z: number, k: number, seg = 26) =>
    q.add(new THREE.LatheGeometry(r.map(([a, b]) => new THREE.Vector2(a, b)), seg).translate(0, 0, 0), worn(0x59646a, k)).geos.at(-1)!.translate(x, 0, z);
  // Rings of the tube at every hand's breadth, so that its wear is drawn and not only its ends.
  const shaft = (r0: number, r1: number, y0: number, y1: number): [number, number][] => Array.from({ length: 22 }, (_, i) => [r0 + ((r1 - r0) * i) / 21, y0 + ((y1 - y0) * i) / 21]);
  tube([...shaft(0.125, 0.118, -3.2, T - 0.52), [0.142, T - 0.51], [0.142, T - 0.46], [0.122, T - 0.45], [0.112, T - 0.4], [0.112, T - 0.12], [0.128, T - 0.1], [0.128, T - 0.03], [0.112, T - 0.004], [0.05, T], [0, T]], 0, 0, 3);
  // The window: a hooded opening ahead, its brass frame, the glass set back in it.
  for (const s of [-1, 1]) q.box(0.018, 0.2, 0.055, s * 0.066, T - 0.26, -0.112, 0x8c7a3e);
  q.box(0.15, 0.022, 0.075, 0, T - 0.152, -0.118, 0x59646a).box(0.15, 0.018, 0.06, 0, T - 0.366, -0.112, 0x8c7a3e);
  // Bolts round the collar, the drain, the lifting eye folded flat on her crown (the gull stands beside it).
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    q.add(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 6).translate(Math.cos(a) * 0.133, T - 0.455, Math.sin(a) * 0.133), 0xa8a294);
  }
  // The attack periscope: as thin at the head as a broom handle.
  tube([...shaft(0.085, 0.075, -3.2, T - 0.95), [0.06, T - 0.85], [0.033, T - 0.72], [0.031, T - 0.42], [0.04, T - 0.4], [0.04, T - 0.36], [0, T - 0.35]], 0, 0.62, 8, 18);
  // Weed that has been to Brittany and back, streaming from the collar.
  for (let i = 0; i < 7; i++) {
    const a = 0.6 + i * 0.43;
    const path: P3[] = [[Math.cos(a) * 0.14, T - 0.5, Math.sin(a) * 0.14], [Math.cos(a) * 0.155, T - 0.58 - speck(i, 1) * 0.05, Math.sin(a) * 0.16], [Math.cos(a) * 0.13, T - 0.68 - speck(i, 2) * 0.16, Math.sin(a) * 0.15]];
    q.add(sweep(path, (u) => 0.008 * (1 - u * 0.7), 4), i % 2 ? 0x4c5f2a : 0x6d7a35);
  }
  g.add(mesh(q, WET_STEEL));
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.19).rotateY(Math.PI).translate(0, T - 0.26, -0.121), LENS);
  g.add(lens);
  return g;
}

/** The watchman's dinghy: clinker, varnished, a transom, two thwarts, bottom boards, one pair of oars, a painter. */
function dinghy(): THREE.Group {
  const g = new THREE.Group();
  const q = new Pile();
  const { half: L, beam: B, sheer: H } = DINGHY;
  const N = 14;
  // t −1 at the transom, 1 at the stem.
  const half = (t: number) => (t > 0.1 ? B * Math.pow(Math.max(0, 1 - Math.pow((t - 0.1) / 0.9, 2.3)), 0.75) : B * (0.86 + 0.14 * Math.cos((t - 0.1) * 1.4)));
  const top = (t: number) => H - 0.09 + 0.17 * Math.max(0, t) ** 2 + 0.05 * Math.min(0, t) ** 2;
  const keel = (t: number) => -0.24 + 0.34 * Math.max(0, t) ** 5;
  const skin = (t: number, v: number, s: number, inn = 0): P3 => {
    const a = (v * Math.PI) / 2;
    return [s * Math.max(0.012, half(t) * Math.pow(Math.sin(a), 0.6) - inn), keel(t) + (top(t) - keel(t)) * (1 - Math.cos(a)) + inn * 0.6, -t * (L - inn * 0.5)];
  };
  const sheets = (list: [P3, P3, P3, P3][], hex: number) => {
    const pos: number[] = [];
    for (const [a, b, c, d] of list) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    q.add(geo, hex);
  };
  const K = 7;
  for (let k = 0; k < K; k++) {
    const [v0, v1] = [k / K, (k + 1) / K];
    const out: [P3, P3, P3, P3][] = [];
    const inn: [P3, P3, P3, P3][] = [];
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
      const [t0, t1] = [-1 + (2 * i) / N, -1 + (2 * (i + 1)) / N];
      const [a, b, c, d] = [skin(t0, v0, s, -0.014), skin(t1, v0, s, -0.014), skin(t1, v1, s), skin(t0, v1, s)];
      out.push(s > 0 ? [a, b, c, d] : [d, c, b, a]);
      const [e, f, h, j] = [skin(t0, v0, s, 0.02), skin(t1, v0, s, 0.02), skin(t1, v1, s, 0.02), skin(t0, v1, s, 0.02)];
      inn.push(s > 0 ? [j, h, f, e] : [e, f, h, j]);
    }
    sheets(out, k < 2 ? 0x5a2a22 : k === K - 1 ? 0x31486a : mix(0x9a6b38, 0x7d5227, speck(k, 4)));
    sheets(inn, mix(0x8a6238, 0x5f4426, 0.3 + speck(k, 6) * 0.3));
  }
  // The transom, its knees, the gunwales, ribs, thwarts, boards.
  const tr: [P3, P3, P3, P3][] = [];
  for (let k = 0; k < K; k++) {
    const [a, b] = [skin(-1, k / K, 1), skin(-1, (k + 1) / K, 1)];
    tr.push([[-a[0], a[1], a[2]], a, b, [-b[0], b[1], b[2]]], [[-b[0], b[1], b[2] - 0.03], [b[0], b[1], b[2] - 0.03], [a[0], a[1], a[2] - 0.03], [-a[0], a[1], a[2] - 0.03]]);
  }
  sheets(tr, 0x7a4f28);
  for (const s of [-1, 1]) q.add(sweep(Array.from({ length: N + 1 }, (_, i) => skin(-1 + (2 * i) / N, 1, s, 0.004)), () => 0.022, 6), 0xb98a52);
  for (let i = 1; i < 11; i++) for (const s of [-1, 1]) q.add(sweep([0.3, 0.5, 0.7, 0.9, 1].map((v): P3 => skin(-0.92 + i * 0.165, v, s, 0.026)), () => 0.01, 4), 0xa87b45);
  for (const [t, w] of [[-0.12, 0.24], [0.48, 0.2]] as const) q.box(half(t) * 2 - 0.06, 0.028, w, 0, DINGHY.thwart - 0.014, -t * L, 0xb5864e);
  q.box(half(-0.85) * 2 - 0.08, 0.028, 0.46, 0, DINGHY.thwart - 0.014, 0.8 * L, 0xb5864e);
  for (let i = -2; i <= 2; i++) q.box(0.13, 0.02, 2.1, i * 0.145, 0.075, 0.12, mix(0x8d6a42, 0x6a5034, speck(i + 2, 8)));
  // Her bottom, dry, a hand over the river: the skin below is under the river's own surface, which is drawn through it.
  const dry: [P3, P3, P3, P3][] = [];
  const at = (t: number): number => {
    let v = 0;
    while (v < 1 && skin(t, v, 1, 0.02)[1] < 0.055) v += 0.02;
    return skin(t, v, 1, 0.012)[0];
  };
  for (let i = 0; i < N; i++) {
    const [t0, t1] = [-1 + (2 * i) / N, -1 + (2 * (i + 1)) / N];
    dry.push([[at(t0), 0.055, -t0 * L], [at(t1), 0.055, -t1 * L], [-at(t1), 0.055, -t1 * L], [-at(t0), 0.055, -t0 * L]]);
  }
  sheets(dry, 0x4a3826);
  // The oars, laid along the thwarts; rowlocks; a bailer; the painter, coiled forward.
  for (const s of [-1, 1]) {
    q.add(sweep([[s * 0.3, DINGHY.thwart + 0.03, 1.25], [s * 0.36, DINGHY.thwart + 0.05, -1.05]], () => 0.022, 6), 0xc6a36a);
    q.box(0.11, 0.016, 0.5, s * 0.37, DINGHY.thwart + 0.055, -1.2, 0xc6a36a);
    q.cyl(0.018, 0.018, 0.12, 8, s * (half(0) - 0.01), top(0) + 0.04, 0.02, 0x9a8a50);
  }
  q.cyl(0.075, 0.06, 0.13, 12, 0.3, 0.06, 0.55, 0x8c9494);
  for (let i = 0; i < 4; i++) q.add(new THREE.TorusGeometry(0.15 - i * 0.012, 0.012, 5, 16).rotateX(Math.PI / 2).translate(-0.05, 0.02 + i * 0.022, -1.1), 0xb9a57c);
  g.add(mesh(q, VARNISH));
  // Made fast: the painter, from her stem to the lighter's after bitts (gone when it is let go).
  const rope = new Pile();
  const len = 1.9;
  rope.add(sweep([[0, top(0.98), -L + 0.05], [-0.1, 0.32, -L - len * 0.45], [-0.3, 0.75, -L - len * 0.8], [-0.6, 1.5 + 0.12, -L - len]], () => 0.014, 5), 0xb9a57c);
  const line = mesh(rope, MATT);
  line.name = 'painter';
  g.add(line);
  return g;
}

// ------------------------------------------------------------------ the searchlight on the water

const LIGHT_VERT = /* glsl */ `
uniform float uHalf, uNear, uFar, uDrop;
attribute vec2 aAt; // along 0..1, across -1..1; the shaft's vertices have z = 0 at the lamp and 1 on the water
attribute float aFoot;
varying vec2 vAt;
varying float vR;
varying float vFoot;
varying vec3 vW;
void main() {
  float r = mix(uNear, uFar, pow(aAt.x, 1.5));
  vec3 p = vec3(aAt.y * tan(uHalf) * r * 1.12, -uDrop + 0.1, -r) * mix(1.0, aFoot, step(aFoot, 0.999));
  vAt = aAt;
  vR = r;
  vFoot = aFoot;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const LIGHT_NOISE = /* glsl */ `
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`;

/** The lit strip: bright where the beam lands, breaking up on the waves, with the crests that face the lamp flashing. */
const POOL_FRAG = /* glsl */ `
uniform float uTime, uHeld, uK, uFar, uNear;
uniform vec3 uColour;
varying vec2 vAt; varying float vR; varying vec3 vW;
${LIGHT_NOISE}
void main() {
  float a = abs(vAt.y);
  float edge = 1.0 - smoothstep(0.55, 1.0, a);
  float ends = smoothstep(0.0, mix(0.1, 0.45, uHeld), vAt.x) * (1.0 - smoothstep(mix(0.72, 0.5, uHeld), 1.0, vAt.x));
  float fall = 1.0 / (1.0 + vR * vR / 26000.0);
  vec2 q = vW.xz;
  float w = n2(q * vec2(0.55, 0.9) + uTime * vec2(0.5, 0.35)) * 0.6 + n2(q * 1.9 - uTime * vec2(0.4, 0.8)) * 0.4;
  float glint = pow(n2(q * 3.1 + uTime * vec2(1.3, -0.9)), 7.0) * 3.2;
  float k = edge * edge * ends * fall * (0.2 + 0.5 * w * w + glint) * mix(1.0, 1.5, uHeld);
  gl_FragColor = vec4(uColour * k * uK, 1.0);
}`;

/** The shaft in the damp air over the river: brightest at the lamp and along its upper edge, where the beam is. */
const SHAFT_FRAG = /* glsl */ `
uniform float uTime, uHeld, uK, uFar, uNear;
uniform vec3 uColour;
varying vec2 vAt; varying float vR; varying float vFoot; varying vec3 vW;
${LIGHT_NOISE}
void main() {
  float d = max(vFoot, 0.02);
  float up = mix(0.12 + pow(vAt.x, 3.0), 0.55 + 0.45 * sin(vAt.x * 3.14159), uHeld);
  float haze = 0.75 + 0.5 * n2(vW.xz * 0.05 + vec2(uTime * 0.05, vW.y * 0.09));
  float k = up * haze * (0.055 / (0.12 + d)) * (1.0 - d * 0.75);
  gl_FragColor = vec4(uColour * k * uK * (1.0 - vAt.y * vAt.y) * 0.15, 1.0);
}`;

const GLOW_FRAG = /* glsl */ `
uniform float uK; uniform vec3 uColour; varying vec2 vUv;
void main() {
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  float star = exp(-abs(c.x * c.y) * 90.0) * exp(-r * 4.5) * 0.35;
  float k = exp(-r * r * 26.0) * 1.6 + exp(-r * 5.0) * 0.4 + star;
  gl_FragColor = vec4(uColour * k * uK * smoothstep(1.0, 0.6, r), 1.0);
}`;

interface LightParts {
  pool: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  shaft: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  glow: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  drum: THREE.Object3D;
  near: number;
  far: number;
}

const added = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });

function waterLight(p: Prop): THREE.Group {
  const g = new THREE.Group();
  const U = {
    uHalf: { value: 0.044 }, uNear: { value: 20 }, uFar: { value: 200 }, uDrop: { value: 10 }, uTime: { value: 0 }, uHeld: { value: 0 }, uK: { value: 1 },
    uColour: { value: new THREE.Color(0xfff1d2) },
  };
  // The strip on the water: along by across.
  const [NA, NC] = [36, 6];
  const at: number[] = [];
  const foot: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= NA; i++) for (let j = 0; j <= NC; j++) {
    at.push(i / NA, -1 + (2 * j) / NC);
    foot.push(1);
    if (i < NA && j < NC) {
      const k = i * (NC + 1) + j;
      idx.push(k, k + 1, k + NC + 1, k + 1, k + NC + 2, k + NC + 1);
    }
  }
  const made = (a: number[], f: number[], ix: number[]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((a.length / 2) * 3), 3));
    geo.setAttribute('aAt', new THREE.Float32BufferAttribute(a, 2));
    geo.setAttribute('aFoot', new THREE.Float32BufferAttribute(f, 1));
    geo.setIndex(ix);
    return geo;
  };
  const pool = new THREE.Mesh(made(at, foot, idx), added(LIGHT_VERT, POOL_FRAG, U));
  pool.name = 'pool';
  // The shaft: curtains across the beam's width, each from the lamp down to the strip, thinner to the sides; enough of
  // them that a beam seen from under it has no stripes.
  const sa: number[] = [];
  const sf: number[] = [];
  const si: number[] = [];
  const [SA, SD] = [10, 8];
  for (let c = -8; c <= 8; c++) {
    const v = c * 0.12;
    const base = sf.length;
    for (let i = 0; i <= SA; i++) for (let d = 0; d <= SD; d++) {
      sa.push(i / SA, v);
      sf.push(Math.min(0.9985, Math.pow(d / SD, 1.6) + 0.002));
      if (i < SA && d < SD) {
        const k = base + i * (SD + 1) + d;
        si.push(k, k + 1, k + SD + 1, k + 1, k + SD + 2, k + SD + 1);
      }
    }
  }
  const shaft = new THREE.Mesh(made(sa, sf, si), added(LIGHT_VERT, SHAFT_FRAG, U));
  shaft.name = 'shaft';
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), added('varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', GLOW_FRAG, { uK: { value: 1 }, uColour: U.uColour }));
  glow.name = 'glow';
  for (const m of [pool, shaft, glow]) {
    m.frustumCulled = false;
    m.renderOrder = 6;
  }
  // The lamp itself: a drum on a yoke. The boats have their own on the wheelhouse, and the helicopter its own.
  const drum = new THREE.Group();
  if (p.data?.['eye'] === 'castle' || p.data?.['eye'] === 'cruiser') {
    const q = new Pile();
    q.add(new THREE.CylinderGeometry(0.42, 0.38, 0.7, 20, 1, true).rotateX(Math.PI / 2), 0x4a5257);
    q.add(new THREE.CircleGeometry(0.38, 20).translate(0, 0, 0.35), 0x3a4044);
    for (let i = 0; i < 6; i++) q.add(new THREE.TorusGeometry(0.415, 0.018, 5, 20).translate(0, 0, 0.3 - i * 0.1), 0x343a3e);
    q.add(new THREE.TorusGeometry(0.42, 0.045, 6, 22).translate(0, 0, -0.34), 0x9aa0a0);
    for (const s of [-1, 1]) q.box(0.07, 0.9, 0.16, s * 0.52, -0.35, 0, 0x343a3e);
    q.box(1.1, 0.08, 0.3, 0, -0.8, 0, 0x343a3e).cyl(0.16, 0.24, 0.9, 14, 0, -1.25, 0, 0x4a5257);
    drum.add(mesh(q, MATT));
  }
  g.add(drum, pool, shaft, glow);
  g.userData['light'] = { pool, shaft, glow, drum, near: 20, far: 200 } satisfies LightParts;
  return g;
}

const Q = new THREE.Quaternion();
const DIRV = new THREE.Vector3();
const TOCAM = new THREE.Vector3();

function syncLight(o: THREE.Object3D, p: Prop, dt: number, still: boolean, camera: THREE.Camera): void {
  const L = o.userData['light'] as LightParts;
  const d = p.data!;
  const on = !!d['on'];
  L.pool.visible = L.shaft.visible = L.glow.visible = on;
  if (!on) return;
  const u = L.pool.material.uniforms;
  const held = !!d['held'];
  const reach = d['reach'] as number;
  const at = (d['at'] as number) || 0;
  const drop = Math.max(1, o.position.y);
  // Sweeping, it reads the water from near its own feet out to its reach; stopped on something, it is a spot on it.
  const k = Math.min(1, dt * 5);
  L.near += ((held ? Math.max(4, at - 12) : Math.max(8, drop * 1.2)) - L.near) * k;
  L.far += ((held ? at + 14 : reach) - L.far) * k;
  u['uHalf']!.value = d['half'];
  u['uNear']!.value = L.near;
  u['uFar']!.value = L.far;
  u['uDrop']!.value = drop;
  u['uHeld']!.value += ((held ? 1 : 0) - u['uHeld']!.value) * k;
  if (!still) u['uTime']!.value += dt;
  L.drum.rotation.x = -Math.atan2(drop, (L.near + L.far) * 0.5);
  // The glass: a spark from the side, a star when it looks at you.
  o.getWorldQuaternion(Q);
  DIRV.set(0, -drop, -(L.near + L.far) * 0.5).normalize().applyQuaternion(Q);
  TOCAM.copy(camera.position).sub(o.position);
  const far = TOCAM.length();
  const facing = Math.max(0, DIRV.dot(TOCAM.multiplyScalar(1 / Math.max(1, far))));
  L.glow.quaternion.copy(Q.invert()).multiply(camera.quaternion);
  L.glow.scale.setScalar(Math.max(1.6, far * 0.022) * (1 + 3.2 * Math.pow(facing, 14)));
  L.glow.material.uniforms['uK']!.value = 0.45 + 1.1 * Math.pow(facing, 10);
}

// ------------------------------------------------------------------ all of them

export function buildM9Prop(p: Prop): THREE.Object3D {
  switch (p.kind) {
    case 'periscope':
      return periscope();
    case 'records_lighter': {
      const g = lighter({ ...p, data: { n: 3, length: LIGHTER9.half * 2 } });
      const out = new THREE.Group();
      const q = new Pile();
      // The crate his mug stands on, at the after end of her deck, and his stool.
      const F = LIGHTER9.freeboard;
      const [cx, cz] = [0.6, LIGHTER9.half - 0.8];
      q.box(0.76, CRATE_H - 0.05, 0.74, cx, F + CRATE_H / 2 - 0.01, cz, 0x6e5838);
      for (let i = 0; i < 3; i++) q.box(0.8, 0.115, 0.8, cx, F + 0.067 + i * 0.137, cz, mix(0xa08050, 0x7c6038, speck(i, 5)));
      for (const a of [-1, 1]) for (const b of [-1, 1]) q.box(0.07, CRATE_H, 0.07, cx + a * 0.38, F + CRATE_H / 2, cz + b * 0.38, 0x8a6a40);
      g.add(mesh(q, MATT));
      out.add(g);
      return out;
    }
    case 'dinghy':
      return dinghy();
    case 'guard_launch':
      return picket1967(11, 3.2);
    case 'water_light':
      return waterLight(p);
  }
  return new THREE.Group();
}

/** (encore) The lighter afloat again and level, after a photograph of her going down. */
export function levelLighter(o: THREE.Object3D): void {
  const hull = o.children[0]!;
  hull.rotation.set(0, 0, 0);
  hull.position.y = 0;
}

/** What changes: her painter, the lighter going down, the lights. */
export function syncM9Prop(o: THREE.Object3D, p: Prop, dt: number, still: boolean, camera: THREE.Camera, burstAge: number): void {
  if (p.kind === 'water_light') syncLight(o, p, dt, still, camera);
  else if (p.kind === 'dinghy') {
    const line = o.getObjectByName('painter');
    if (line) line.visible = !p.data?.['adrift'];
  } else if (p.kind === 'records_lighter' && p.data?.['gone']) {
    // She goes down by the stern, her bow up and over: gone in a quarter of a minute. Under reduced motion, gone.
    const t = Math.max(0, burstAge);
    o.visible = !still && t < 16 && p.visible !== false;
    const hull = o.children[0]!;
    const u = Math.min(1, t / 14);
    hull.rotation.x = 0.62 * u * u * (3 - 2 * u);
    hull.rotation.z = 0.22 * u;
    hull.position.y = -0.4 * Math.min(1, t) - 15 * Math.max(0, u - 0.22) ** 1.6;
  }
}
