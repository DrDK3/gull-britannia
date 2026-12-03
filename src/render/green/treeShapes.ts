import * as THREE from 'three';
import { BUMP_GLSL, bumpBlock } from '../bump';
import { TreeKind } from './treeKinds';

/**
 * The trees' shapes and their material. Two unit shapes (height 1, crown about 1 across), a broadleaf and a
 * conifer, each with a near and a far level of detail, drawn instanced. Each tree's kind (treeKinds.ts) reshapes
 * the unit in the vertex shader, so one draw call holds every kind (a domed oak, a tall narrow elm, a rounded
 * sycamore, a small garden tree, a shrub down to the ground; a flat-topped pine on a bare trunk, a dark column of
 * yew or cypress). The far shapes keep the near ones' outline and colour, so nothing pops.
 *
 * Vertex attributes: `color` (bark brown, or a grey shade for leaves: darker underneath and inside, lighter on
 * the sunlit top) and `aPart` (0 wood, 1 leaves). Per instance: `aKind` and the tint in `instanceColor` (the
 * kind's leaf colour times the tree's own variation; bark ignores it). Leaves sway gently with the wind unless
 * motion is reduced (`uSway` 0).
 */

const BARK = 0x2c241c;

function hash(x: number, y: number, k: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

interface Lobe {
  c: [number, number, number];
  r: number;
  /** Vertical squash of the lobe (1 round). */
  sy?: number;
}

class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  part: number[] = [];

  /** A clump of leaves: an icosahedron, roughened, its normals part its own and part the crown's (soft clumps). */
  lobe(l: Lobe, li: number, crownCentre: THREE.Vector3, far = false): void {
    // Far clumps are octahedra (8 faces): a few pixels across by then, and there are many of them.
    const ico = (far ? new THREE.OctahedronGeometry(l.r * 1.12, 0) : new THREE.IcosahedronGeometry(l.r, 0)).toNonIndexed();
    const p = ico.getAttribute('position');
    const own = new THREE.Vector3(...l.c);
    // Lower and inner clumps are darker (leaves shade each other); clumps vary a little in tone.
    const tone = 0.82 + 0.36 * hash(li, 3, 9);
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const local = v.clone().normalize();
      const bump = 1 + 0.42 * (hash(Math.round(v.x * 60) + li * 7, Math.round(v.y * 60), Math.round(v.z * 60)) - 0.5);
      v.multiplyScalar(bump);
      v.y *= l.sy ?? 0.88;
      v.add(own);
      const crownDir = v.clone().sub(crownCentre).normalize();
      const n = local.multiplyScalar(0.3).add(crownDir.multiplyScalar(0.7)).normalize();
      const up = 0.5 + 0.5 * n.y;
      const outer = Math.min(1, v.clone().sub(crownCentre).length() / 0.45);
      const shade = (0.32 + 0.44 * up + 0.2 * outer) * tone;
      // Sunlit tops a little yellower, the shaded underside a little bluer (leaves lit through and in shade).
      const warm = up - 0.5;
      this.push(v, n, [shade * (1 + 0.08 * warm), shade, shade * (1 - 0.16 * warm)], 1);
    }
  }

  /** A tapered limb or trunk from a to b, `sides` around, open ends. */
  limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, sides: number): void {
    const axis = b.clone().sub(a).normalize();
    const side = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = side.clone().cross(axis).normalize();
    const w = axis.clone().cross(u).normalize();
    const bark = new THREE.Color().setHex(BARK, THREE.SRGBColorSpace);
    const ring = (c: THREE.Vector3, r: number, k: number) => {
      const t = (k / sides) * Math.PI * 2;
      const d = u.clone().multiplyScalar(Math.cos(t)).add(w.clone().multiplyScalar(Math.sin(t)));
      return { p: c.clone().add(d.clone().multiplyScalar(r)), n: d };
    };
    for (let k = 0; k < sides; k++) {
      const a0 = ring(a, ra, k);
      const a1 = ring(a, ra, k + 1);
      const b0 = ring(b, rb, k);
      const b1 = ring(b, rb, k + 1);
      for (const q of [a0, b0, a1, a1, b0, b1]) {
        const s = 0.8 + 0.25 * (0.5 + 0.5 * q.n.x);
        this.push(q.p, q.n, [bark.r * s, bark.g * s, bark.b * s], 0);
      }
    }
  }

  push(p: THREE.Vector3, n: THREE.Vector3, c: [number, number, number], part: number): void {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.col.push(c[0], c[1], c[2]);
    this.part.push(part);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 1));
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * A unit broadleaf: a trunk that forks into main limbs, and a crown of clustered clumps (a ring of five low
 * clumps and three above) rather than one ball. Far: three coarser clumps over the same outline.
 */
export function broadleafShape(near: boolean): THREE.BufferGeometry {
  const b = new Builder();
  const centre = new THREE.Vector3(0, 0.62, 0);
  if (near) {
    const fork = new THREE.Vector3(0, 0.36, 0);
    b.limb(new THREE.Vector3(0, -0.05, 0), fork, 0.045, 0.034, 5);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      b.limb(fork, new THREE.Vector3(Math.sin(a) * 0.2, 0.6, Math.cos(a) * 0.2), 0.03, 0.012, 3);
    }
    const lobes: Lobe[] = [];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3 * hash(k, 1, 2);
      lobes.push({ c: [Math.sin(a) * 0.25, 0.47 + 0.06 * hash(k, 2, 3), Math.cos(a) * 0.25], r: 0.22 + 0.04 * hash(k, 4, 5), sy: 0.82 });
    }
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 1.0;
      lobes.push({ c: [Math.sin(a) * 0.13, 0.72, Math.cos(a) * 0.13], r: 0.24, sy: 0.9 });
    }
    lobes.forEach((l, i) => b.lobe(l, i, centre));
  } else {
    // The same outline in three clumps (the trunk is under a pixel by then).
    const lobes: Lobe[] = [
      { c: [0.15, 0.55, 0.09], r: 0.3, sy: 0.82 },
      { c: [-0.15, 0.56, 0.1], r: 0.3, sy: 0.82 },
      { c: [0.0, 0.66, -0.15], r: 0.31, sy: 0.85 },
    ];
    lobes.forEach((l, i) => b.lobe(l, i, centre, true));
    b.limb(new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0, 0.36, 0), 0.05, 0.035, 3);
  }
  return b.geometry();
}

/**
 * A unit conifer: a bare trunk and a crown of flattened clumps high up (a Scots or Monterey pine). The yew and
 * cypress kind stretches the same clumps down into a dark column (in the shader). Far: fewer clumps.
 */
export function coniferShape(near: boolean): THREE.BufferGeometry {
  const b = new Builder();
  const centre = new THREE.Vector3(0, 0.78, 0);
  b.limb(new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0, 0.84, 0), 0.04, 0.02, near ? 5 : 3);
  const lobes: Lobe[] = near
    ? [
        { c: [0.2, 0.7, 0.05], r: 0.2, sy: 0.5 },
        { c: [-0.17, 0.73, 0.14], r: 0.2, sy: 0.5 },
        { c: [-0.05, 0.69, -0.21], r: 0.19, sy: 0.5 },
        { c: [0.08, 0.84, 0.06], r: 0.2, sy: 0.55 },
        { c: [-0.08, 0.9, -0.06], r: 0.15, sy: 0.6 },
      ]
    : [
        { c: [0.1, 0.72, 0.05], r: 0.27, sy: 0.55 },
        { c: [-0.08, 0.84, -0.06], r: 0.22, sy: 0.6 },
      ];
  lobes.forEach((l, i) => b.lobe(l, i, centre, !near));
  if (near) {
    for (let k = 0; k < 2; k++) {
      const a = k * Math.PI + 0.7;
      b.limb(new THREE.Vector3(0, 0.62, 0), new THREE.Vector3(Math.sin(a) * 0.18, 0.72, Math.cos(a) * 0.18), 0.018, 0.008, 3);
    }
  }
  return b.geometry();
}

/**
 * The vertex shader's reshaping by kind, in the unit tree's frame (before the instance matrix). Shared by the
 * colour material and the shadow (depth) material, so shadows match the shapes.
 */
const MORPH = /* glsl */ `
  {
    float k = aKind;
    vec3 p = transformed;
    // No two crowns quite alike: each a little wider one way than the other (the drawn crown only).
    float ph = dot(instanceMatrix[3].xz, vec2(0.071, 0.113));
    if (aPart > 0.5) p.xz *= 0.9 + 0.2 * vec2(fract(ph * 13.13), fract(ph * 7.77));
    if (k < 0.5) {
      // Oak: broad and domed, the crown a little lower and wider.
      if (aPart > 0.5) { p.xz *= 1.06; p.y = 0.6 + (p.y - 0.6) * 0.86; }
    } else if (k < 1.5) {
      // Elm: tall and narrow, billowing, its crown reaching lower down the trunk.
      if (aPart > 0.5) { p.xz *= 0.8 + 0.08 * sin(p.y * 17.0); p.y = 0.97 - (0.97 - p.y) * 1.18; }
      else p.xz *= 0.8;
    } else if (k < 2.5) {
      // Sycamore, ash: rounded.
      if (aPart > 0.5) p.xz *= 0.97;
    } else if (k < 3.5) {
      // Garden tree: a rounder head on a short stem.
      if (aPart > 0.5) { p.y = 0.62 + (p.y - 0.62) * 1.05; }
    } else if (k < 4.5) {
      // Shrub: leaves to the ground, no stem.
      if (aPart > 0.5) { p.y = max(0.02, 0.03 + (p.y - 0.3) * 1.45); p.xz *= 1.05; }
      else p *= vec3(0.2, 0.15, 0.2);
    } else if (k < 5.5) {
      // Pine: as drawn.
    } else {
      // Yew, cypress: the clumps stretched into a dense, tapering column from the ground.
      if (aPart > 0.5) {
        p.y = 0.03 + (p.y - 0.6) * 2.7;
        p.y = clamp(p.y, 0.02, 0.97);
        p.xz *= 0.85 * (1.15 - 0.55 * p.y);
      } else p *= vec3(0.6, 0.3, 0.6);
    }
    transformed = p;
    // Sway: the crown's top moves most; each tree in its own time.
    float lift = aPart * max(p.y - 0.25, 0.0);
    float sw = uSway * lift * lift;
    transformed.x += sw * (sin(uTime * 1.31 + ph) * 0.028 + sin(uTime * 2.9 + ph * 2.0) * 0.009);
    transformed.z += sw * sin(uTime * 1.07 + ph * 1.7) * 0.022;
  }
`;

function vertexHead(src: string): string {
  return src.replace('#include <common>', '#include <common>\nattribute float aKind;\nattribute float aPart;\nuniform float uTime;\nuniform float uSway;');
}

export interface TreeUniforms {
  uTime: { value: number };
  uSway: { value: number };
}

/** Leaves and bark: vertex colours, clumps of light and shade (noise in the tree's own frame), and the morph. */
export function treeMaterial(u: TreeUniforms): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = u.uTime;
    shader.uniforms.uSway = u.uSway;
    shader.vertexShader = vertexHead(shader.vertexShader)
      .replace('#include <common>', '#include <common>\nvarying vec3 vLeaf;\nvarying float vPart;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLeaf = position * vec3(7.0, 9.0, 7.0) + instanceMatrix[3].xyz * 0.37;\nvPart = aPart;\n${MORPH}`)
      // Bark keeps its own colour; leaves take the kind's tint.
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.xyz = mix(color.xyz, vColor.xyz, aPart);');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vLeaf;
        varying float vPart;
        float lHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float lNoise(vec3 p) {
          vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(lHash(i), lHash(i + vec3(1, 0, 0)), f.x), mix(lHash(i + vec3(0, 1, 0)), lHash(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(lHash(i + vec3(0, 0, 1)), lHash(i + vec3(1, 0, 1)), f.x), mix(lHash(i + vec3(0, 1, 1)), lHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }
        ${BUMP_GLSL}`,
      )
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.66 + 0.48 * (lNoise(vLeaf) * 0.65 + lNoise(vLeaf * 2.7) * 0.35), vPart);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${bumpBlock('lNoise(vLeaf) * 0.65 + lNoise(vLeaf * 2.7) * 0.35', 1.6, 15, 450)}`);
  };
  return m;
}

/** The shadow caster's material, reshaped and swaying as the drawn tree is. */
export function treeDepthMaterial(u: TreeUniforms): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = u.uTime;
    shader.uniforms.uSway = u.uSway;
    shader.vertexShader = vertexHead(shader.vertexShader).replace('#include <begin_vertex>', `#include <begin_vertex>\n${MORPH}`);
  };
  return m;
}

/** Kinds drawn with the conifer shape. */
export const isConiferKind = (k: TreeKind): boolean => k === TreeKind.Pine || k === TreeKind.Yew;
