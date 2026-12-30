/**
 * Gull Britannia: (nearlens) Who stands beside the lens, or between it and the gull, is drawn thin.
 *
 * The chase camera goes round people where there is room (src/gull/view/nearLens.ts); in a crowd, in a submarine or on
 * a ferry's deck there often is none. What cannot be gone round dissolves through a screen door (some of its pixels are
 * left out, in a pattern fixed to the screen, so nothing is sorted and nothing moves), by one rule for the street's
 * people, a file's own, what they hold, and a soft thing that hangs (a curtain, a flag on a line):
 *
 * - **by its distance from the lens**: whole at `uFadeNear.y` and further, gone at `uFadeNear.x`. Both come in with the
 *   gull (`nearFade`): a man beside a gull a metre from the lens in a submarine is as near as she is, and is whole;
 * - **by its distance from the line between the lens and the gull**, on the plan, wider the nearer the gull it stands
 *   (`LINE`, as shares of the way there): the strip of a person that is in front of her goes down to a ghost (`LINE.ghost`), and only
 *   what stands before her, not beside or behind.
 *
 * Each has a width, so nobody pops in or out. The figures are the drawing's and, through `keepAt`, the tests'.
 */
import * as THREE from 'three';
import { shared } from './dispose';
import { drawNormalsWith } from './occlusion';

/** Beside a lens that follows nobody (the title, a photograph): whole here and further, gone there (m). */
export const FADE_WHOLE_M = 2.2;
export const FADE_GONE_M = 1.2;

export const LINE = {
  /** A ghost within this of the line (m): so much at the gull, in proportion on the way there, and never less than so much. */
  ghostR: 0.34,
  least: 0.12,
  /** Whole this much further out (m): the same way. Never so narrow that somebody pops. */
  soft: 0.3,
  softLeast: 0.19,
  /** Nearer her than this along the line: beside her, and whole; the ghost's whole share by the second (m). */
  besideM: 0.22,
  beforeM: 0.5,
  /** Lower than this under the line it hides nothing of her (m); all of the rule by the second. */
  underM: 0.95,
  under1M: 0.5,
  /** What is left of whoever is squarely before her. */
  ghost: 0.12,
} as const;

/** The lens (xyz, scene), and 1 while the chase camera's rule is on; the gull; and the near fade's two distances (m). */
export const FADE = {
  uFadeLens: { value: new THREE.Vector4(0, 0, 0, 0) },
  uFadeGull: { value: new THREE.Vector3() },
  uFadeNear: { value: new THREE.Vector2(FADE_GONE_M, FADE_WHOLE_M) },
};

/** How near the lens somebody is gone and whole, with the gull `d` m from it (m). */
export function nearFade(d: number): { gone: number; whole: number } {
  return { gone: Math.min(FADE_GONE_M, 0.42 * d), whole: Math.min(FADE_WHOLE_M, 0.8 * d) };
}

/** The rule for the frame about to be drawn: the lens and the gull, in the scene. */
export function setCloseFade(lens: THREE.Vector3, gull: THREE.Vector3): void {
  FADE.uFadeLens.value.set(lens.x, lens.y, lens.z, 1);
  FADE.uFadeGull.value.copy(gull);
  const n = nearFade(lens.distanceTo(gull));
  FADE.uFadeNear.value.set(n.gone, n.whole);
}

/** From the gull's own eyes nobody is before her: only who is against the lens goes. `FADE_WHOLE_M` for any other view. */
export function plainCloseFade(first = false): void {
  FADE.uFadeLens.value.w = 0;
  if (first) FADE.uFadeNear.value.set(0.4, 0.8);
  else FADE.uFadeNear.value.set(FADE_GONE_M, FADE_WHOLE_M);
}

const f = (v: number) => v.toFixed(3);

/** Before `void main`: the rule. `v` is from a point to the lens that draws it, in view space (three.js's vViewPosition). */
export const FADE_GLSL = /* glsl */ `
uniform vec4 uFadeLens;
uniform vec3 uFadeGull;
uniform vec2 uFadeNear;
float closeKeep(vec3 v) {
  if (uFadeLens.w < 0.5) return smoothstep(uFadeNear.x, uFadeNear.y, length(v));
  vec3 p = cameraPosition - v * mat3(viewMatrix) - uFadeLens.xyz;
  float keep = smoothstep(uFadeNear.x, uFadeNear.y, length(p));
  vec3 g = uFadeGull - uFadeLens.xyz;
  float l = max(length(g.xz), 0.05);
  vec2 way = g.xz / l;
  float along = dot(p.xz, way);
  if (along <= 0.0 || along >= l) return keep;
  float t = along / l;
  float off = abs(p.x * way.y - p.z * way.x);
  float r = max(${f(LINE.least)}, ${f(LINE.ghostR)} * t);
  float line = smoothstep(r, r + max(${f(LINE.softLeast)}, ${f(LINE.soft)} * t), off);
  float before = smoothstep(${f(LINE.besideM)}, ${f(LINE.beforeM)}, l - along) * smoothstep(-${f(LINE.underM)}, -${f(LINE.under1M)}, p.y - g.y * t);
  return min(keep, 1.0 - before * (1.0 - max(line, ${f(LINE.ghost)})));
}
void closeFade(vec3 v) {
  float keep = closeKeep(v);
  if (keep < 1.0 && keep <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
}
`;

const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The same figures for a point, for the tests: how much of what is drawn there is left (0 to 1). x and z the plan, y up. */
export function keepAt(p: { x: number; y: number; z: number }, lens: { x: number; y: number; z: number }, gull: { x: number; y: number; z: number }): number {
  const q = { x: p.x - lens.x, y: p.y - lens.y, z: p.z - lens.z };
  const g = { x: gull.x - lens.x, y: gull.y - lens.y, z: gull.z - lens.z };
  const n = nearFade(Math.hypot(g.x, g.y, g.z));
  const keep = step(n.gone, n.whole, Math.hypot(q.x, q.y, q.z));
  const l = Math.max(Math.hypot(g.x, g.z), 0.05);
  const along = (q.x * g.x + q.z * g.z) / l;
  if (along <= 0 || along >= l) return keep;
  const t = along / l;
  const off = Math.abs(q.x * g.z - q.z * g.x) / l;
  const r = Math.max(LINE.least, LINE.ghostR * t);
  const line = step(r, r + Math.max(LINE.softLeast, LINE.soft * t), off);
  const before = step(LINE.besideM, LINE.beforeM, l - along) * step(-LINE.underM, -LINE.under1M, q.y - g.y * t);
  return Math.min(keep, 1 - before * (1 - Math.max(line, LINE.ghost)));
}

type Shader = { uniforms: Record<string, THREE.IUniform>; fragmentShader: string };

/** Give a compiled material's shader the rule: at its colour, before anything is lit. Lit materials only (vViewPosition). */
export function fadeIn(shader: Shader): void {
  Object.assign(shader.uniforms, FADE);
  shader.fragmentShader = FADE_GLSL + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ncloseFade(vViewPosition);');
}

const NORMALS = new Map<THREE.Side, THREE.MeshNormalMaterial>();
/** The normals of such a thing for the occlusion pass (occlusion.ts): left out where the picture leaves it out. */
export function fadedNormals(side: THREE.Side = THREE.FrontSide): THREE.MeshNormalMaterial {
  const has = NORMALS.get(side);
  if (has) return has;
  const m = new THREE.MeshNormalMaterial({ blending: THREE.NoBlending, side });
  m.onBeforeCompile = (shader) => fadeNormals(shader);
  m.customProgramCacheKey = () => 'close-fade-normals-1';
  NORMALS.set(side, shared(m));
  return m;
}

/** The rule in a normals material's shader, which has no way to the lens of its own. */
export function fadeNormals(shader: Shader & { vertexShader: string }): void {
  Object.assign(shader.uniforms, FADE);
  shader.vertexShader = 'varying vec3 vBeside;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvBeside = -mvPosition.xyz;');
  shader.fragmentShader = 'varying vec3 vBeside;\n' + FADE_GLSL + shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ncloseFade(vBeside);');
}

/** Any lit material made to fade beside the lens and before the gull. Keeps whatever patch and program key it has. */
export function fadeClose<T extends THREE.Material>(m: T): T {
  const patch = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    patch.call(m, shader, renderer);
    fadeIn(shader);
  };
  m.customProgramCacheKey = () => `${key}|close-fade-1`;
  drawNormalsWith(m, fadedNormals(m.side));
  return m;
}

/** A box in a mesh's own frame: x0, x1, y0, y1, z0, z1 (m). */
export type SoftBox = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

const SOFT = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
/** A whole mesh of a shared material made to fade: it wears a copy that does (one copy a material), lit as the first is. */
export function fadeWhole(mesh: THREE.Mesh): void {
  const whole = mesh.material as THREE.MeshStandardMaterial;
  let m = SOFT.get(whole);
  if (!m) {
    m = whole.clone();
    m.onBeforeCompile = whole.onBeforeCompile;
    m.customProgramCacheKey = whole.customProgramCacheKey;
    SOFT.set(whole, shared(fadeClose(m)));
  }
  const thin = (mesh.material = m);
  // Lit as the rest of it is, whatever the hour has made of that.
  mesh.onBeforeRender = () => {
    thin.emissiveIntensity = whole.emissiveIntensity;
  };
}

/**
 * What hangs soft in a mesh that is mostly walls and furniture (a flag on its pole, a curtain) goes by the same rule:
 * the triangles wholly inside `boxes` are taken out of the mesh's index into a child of the same material, made to
 * fade. The walls keep theirs. One draw more, only while the room is drawn.
 */
export function fadeSoft(mesh: THREE.Mesh, boxes: readonly SoftBox[]): THREE.Mesh | undefined {
  const g = mesh.geometry;
  const p = g.getAttribute('position');
  const n = g.index ? g.index.count : p.count;
  const at = (i: number) => (g.index ? g.index.getX(i) : i);
  const within = (v: number) => boxes.some((b) => p.getX(v) >= b[0] && p.getX(v) <= b[1] && p.getY(v) >= b[2] && p.getY(v) <= b[3] && p.getZ(v) >= b[4] && p.getZ(v) <= b[5]);
  const rest: number[] = [];
  const soft: number[] = [];
  for (let i = 0; i < n; i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)];
    (t.every(within) ? soft : rest).push(...t);
  }
  if (!soft.length) return undefined;
  const cut = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) cut.setAttribute(k, a);
  cut.setIndex(soft);
  g.setIndex(rest);
  const child = new THREE.Mesh(cut);
  child.name = `${mesh.name}-soft`;
  child.castShadow = mesh.castShadow;
  child.receiveShadow = mesh.receiveShadow;
  child.material = mesh.material;
  fadeWhole(child);
  mesh.add(child);
  return child;
}
