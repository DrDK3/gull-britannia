import * as THREE from 'three';
import type { WoodlandInput } from '../trees';
import { BANDSTAND } from '../landmarks67/bandstand';
import { setGreenMask } from './ground';
import { buildGreenMask, GREEN_BOX, maskAt } from './greenMask';
import { Kit } from '../landmarks';
import { CRICKET, inEstate, MAST, PARADE, paradeAt, SALUTING_BASE } from './grounds';
import { HEDGE_FOOT_M, hedgeFit, planAvenueGardens, planGardens, planHedges, planHerds, type Ground, type HedgeSegment, type Spot } from './placeGreen';

/**
 * The green that is drawn but not solid: flower beds and Cordyline palms in the Royal Avenue Gardens, sheds and
 * washing lines in the back gardens, South Devon cattle and sheep in the fields; and the ground's green mask
 * (lawns, vegetable plots, where the towns are) for the terrain's shader. All instanced: seven draw calls in all. And the hedgebanks where the picture shows them.
 * It lives under the woodland's group, which the collision capture leaves out (src/gull/view/heightCapture.ts):
 * none of it is solid and none of it affects play. Shapes and colours are illustrative (E): docs/1967/green.md.
 */

type Part = [THREE.BufferGeometry, number, number?];

/** Merge parts (geometry, sRGB colour, optional shade) into one vertex-coloured, non-indexed geometry. */
function merge(parts: Part[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  for (const [g0, hex, shade] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    c.setHex(hex, THREE.SRGBColorSpace).multiplyScalar(shade ?? 1);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

/** A garden shed: tarred or green-painted boards, a felted pent roof, a door. Front faces +x. */
function shedShape(): THREE.BufferGeometry {
  const roof = new THREE.BoxGeometry(2.0, 0.07, 2.7).rotateZ(0.12).translate(0, 2.0, 0);
  return merge([
    [box(1.8, 1.85, 2.4), 0xffffff],
    [roof, 0x2b2a28],
    [box(0.04, 1.6, 0.75, 0.91, 0, 0.4), 0x3a3026],
    [box(0.04, 0.45, 0.6, 0.91, 1.0, -0.6), 0x5a646a],
  ]);
}

/** A washing line: two posts 6 m apart, the line, and a wash of sheets, shirts and towels in whites and pastels. */
function washingShape(): THREE.BufferGeometry {
  const parts: Part[] = [
    [box(0.07, 1.95, 0.07, -3, 0, 0), 0x6b5e4e],
    [box(0.07, 1.95, 0.07, 3, 0, 0), 0x6b5e4e],
    [box(6, 0.02, 0.02, 0, 1.86, 0), 0xd8d4c8],
  ];
  const wash: [number, number, number, number][] = [
    [-2.2, 1.3, 0.9, 0xf2f0e8], [-1.0, 0.55, 0.6, 0xa8c4dc], [-0.2, 0.7, 0.75, 0xf0e8d0], [0.7, 0.5, 0.5, 0xe2a8b0], [1.5, 0.9, 1.0, 0xf6f4ee], [2.5, 0.45, 0.55, 0xc8d8a8],
  ];
  for (const [x, w, h, hex] of wash) parts.push([box(w, h, 0.015, x, 1.85 - h, 0), hex]);
  return merge(parts);
}

/**
 * A Cordyline (the 'Torbay palm'): a pale stem, forked once, each branch ending in a dense burst of sword leaves,
 * the old ones hanging in a brown skirt below the green (agent trees: it was a dozen sticks a head, and read as a
 * bare twig from a gull's height).
 */
function palmShape(): THREE.BufferGeometry {
  const parts: Part[] = [[new THREE.CylinderGeometry(0.1, 0.17, 3.2, 6).translate(0, 1.6, 0), 0x8a7a64]];
  const heads: [number, number, number][] = [[0.55, 4.0, 0.1], [-0.4, 4.4, -0.25]];
  const up = new THREE.Vector3(0, 1, 0);
  for (const [x, y, z] of heads) {
    const branch = new THREE.CylinderGeometry(0.07, 0.1, 1.2, 5);
    const dir = new THREE.Vector3(x, y - 3.1, z).normalize();
    branch.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir)).translate(x / 2, 3.1 + (y - 3.1) / 2, z / 2);
    parts.push([branch, 0x8a7a64]);
    // The skirt of dead leaves under the head.
    parts.push([new THREE.CylinderGeometry(0.2, 0.32, 0.55, 7, 1, true).translate(x, y - 0.38, z), 0x6e5a3a, 0.9]);
    for (let k = 0; k < 26; k++) {
      const a = k * 2.39996;
      // Upright in the middle, spreading, then arching over and down at the outside.
      const t = k / 26;
      const rise = 1.25 - 1.9 * t;
      const d = new THREE.Vector3(Math.cos(a), rise, Math.sin(a)).normalize();
      const len = 0.85 + 0.35 * ((k * 7) % 5) / 5;
      const blade = new THREE.ConeGeometry(0.075, len, 3).scale(1, 1, 0.35).translate(0, len / 2, 0);
      blade.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d)).translate(x, y, z);
      parts.push([blade, t < 0.75 ? 0x4f6a2c : 0x6d6a34, t < 0.3 ? 1.12 : t < 0.75 ? 0.95 : 0.85]);
    }
  }
  return merge(parts);
}

/** A flower bed: an oval of colour (the instance's) raised a little in an edging of dark earth. */
function bedShape(): THREE.BufferGeometry {
  // Gull Britannia (agent closeup): a rounder oval (28 sides, not 14, which showed as a polygon from a gull on the
  // grass), and the bedding mounded a little in the middle as a planted bed is, not a flat lid.
  const earth = new THREE.CylinderGeometry(1, 1.05, 0.22, 28).scale(0.9, 1, 2.2).translate(0, 0.11, 0);
  const flowers = new THREE.CylinderGeometry(0.8, 0.9, 0.16, 28, 1, true).scale(0.9, 1, 2.2).translate(0, 0.27, 0);
  const mound = new THREE.SphereGeometry(0.8, 28, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 0.12, 2.2).translate(0, 0.35, 0);
  return merge([
    [earth, 0x4a3424, 0.7],
    [flowers, 0xffffff],
    [mound, 0xffffff],
  ]);
}

/** A South Devon bullock, head down grazing. Faces +x. */
function cowShape(): THREE.BufferGeometry {
  const parts: Part[] = [
    [box(1.9, 0.75, 0.72, 0, 0.62, 0), 0xffffff],
    [box(0.5, 0.42, 0.42, 1.1, 0.35, 0), 0xffffff, 0.92],
    [box(0.25, 0.3, 0.3, 1.38, 0.18, 0), 0xffffff, 0.8],
  ];
  for (const [x, z] of [[0.7, 0.24], [0.7, -0.24], [-0.7, 0.24], [-0.7, -0.24]]) parts.push([box(0.14, 0.64, 0.14, x!, 0, z!), 0x3b2a1e]);
  return merge(parts);
}

/** A ewe: a cream fleece, a pale face, dark legs. Faces +x. */
function sheepShape(): THREE.BufferGeometry {
  const parts: Part[] = [
    [box(1.0, 0.5, 0.58, 0, 0.38, 0), 0xffffff],
    [box(0.28, 0.3, 0.24, 0.6, 0.3, 0), 0xd9d0bd, 0.9],
  ];
  for (const [x, z] of [[0.33, 0.16], [0.33, -0.16], [-0.33, 0.16], [-0.33, -0.16]]) parts.push([box(0.08, 0.4, 0.08, x!, 0, z!), 0x2e2a26]);
  return merge(parts);
}

// Geraniums, marigolds, begonias, lobelia and alyssum, salvias: the bedding of a municipal garden (E).
/**
 * A unit length of Devon hedgebank along +x (0…1, stretched to each length): a grassy earth bank about 0.6 m high
 * with sloping sides, 2.6 m across at the foot, the hedge on top to about 2 m (hazel, hawthorn, blackthorn; E). Cut
 * in four along its length so it can bend with the ground (hedgeFit), and reaching half a metre below the ground so a
 * bank on a side slope never shows its foot.
 */
function hedgeShape(): THREE.BufferGeometry {
  // A prism along x (-0.03…1.03, cut in four) over a convex cross-section of (z, y) points, one colour per side; no
  // floor (it is under the ground), the ends closed.
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const prism = (section: [number, number][], colours: number[]) => {
    const xs = [-0.03, 0.235, 0.5, 0.765, 1.03];
    for (let k = 0; k < section.length - 1; k++) {
      const [z0, y0] = section[k]!;
      const [z1, y1] = section[k + 1]!;
      // Outward normal of the side from (z0, y0) to (z1, y1), the section running clockwise seen from +x.
      const len = Math.hypot(z1 - z0, y1 - y0);
      const nz = (y1 - y0) / len;
      const ny = -(z1 - z0) / len;
      c.setHex(colours[k]!, THREE.SRGBColorSpace);
      for (let i = 0; i < 4; i++) {
        const xa = xs[i]!;
        const xb = xs[i + 1]!;
        for (const [x, z, y] of [[xa, z0, y0], [xb, z1, y1], [xa, z1, y1], [xa, z0, y0], [xb, z0, y0], [xb, z1, y1]] as const) {
          pos.push(x, y, z);
          nor.push(0, ny, nz);
          col.push(c.r, c.g, c.b);
        }
      }
    }
    c.setHex(colours[colours.length - 1]!, THREE.SRGBColorSpace);
    for (const [x, sx] of [[xs[0]!, -1], [xs[4]!, 1]] as const) {
      for (let k = 1; k < section.length - 1; k++) {
        const tri = sx > 0 ? [section[0]!, section[k + 1]!, section[k]!] : [section[0]!, section[k]!, section[k + 1]!];
        for (const [z, y] of tri) {
          pos.push(x, y, z);
          nor.push(sx, 0, 0);
          col.push(c.r, c.g, c.b);
        }
      }
    }
  };
  // The bank, battered, from half a metre below the ground; the hedge on it, rounded over the top.
  prism([[HEDGE_FOOT_M, -0.55], [0.78, 0.6], [-0.78, 0.6], [-HEDGE_FOOT_M, -0.55]], [0x56603a, 0x5e6a40, 0x56603a, 0x4e5834]);
  prism([[0.75, 0.5], [0.66, 1.72], [0.38, 2.04], [-0.38, 2.04], [-0.66, 1.72], [-0.75, 0.5]], [0x2e4120, 0x3a5228, 0x3e562a, 0x3a5228, 0x2e4120, 0x2a3a1c]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

function hedgeMesh(segs: readonly HedgeSegment[], ground: (e: number, n: number) => number): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(hedgeShape(), speckled(false), Math.max(1, segs.length));
  m.count = segs.length;
  const bends = new Float32Array(Math.max(1, segs.length) * 4);
  const mx = new THREE.Matrix4();
  segs.forEach((seg, k) => {
    const [e0, n0, e1, n1] = seg;
    const f = hedgeFit(seg, ground);
    const len = Math.hypot(e1 - e0, n1 - n0) || 1;
    // Sheared, not rotated: x runs from one end to the other (rising with the ground), y stays upright, z is level
    // across, +z to the right (the shader tilts it to the side slope and bends it along: the shape's x is 0…1).
    mx.set(e1 - e0, 0, (n1 - n0) / len, e0, f.h1 - f.h0, 1, 0, f.h0, -(n1 - n0), 0, (e1 - e0) / len, -n0, 0, 0, 0, 1);
    m.setMatrixAt(k, mx);
    bends.set([f.bend[0], f.bend[1], f.bend[2], f.cross], k * 4);
  });
  m.geometry.setAttribute('aBend', new THREE.InstancedBufferAttribute(bends, 4));
  m.instanceMatrix.needsUpdate = true;
  m.computeBoundingSphere();
  m.receiveShadow = true;
  return m;
}

const BED_COLOURS = [0xb8382c, 0xd0a838, 0xc06088, 0x7878b8, 0xe0dccc, 0xc86a30];

/**
 * One shader for the hedges and the flower beds (one program to compile, not two): leaves and grass in lumps of
 * light and shade (noise in the world's frame), so a hedge is not a painted box; on a bed (`bed` 1) the flowers'
 * colour speckled with leaf green, so it reads as bedding, not paint.
 */
function speckled(bed: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: bed ? 0.85 : 0.95, metalness: 0 });
  m.userData.bed = bed ? 1 : 0;
  m.onBeforeCompile = speckleCompile;
  return m;
}

function speckleCompile(this: THREE.Material, shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.uniforms.uBed = { value: this.userData.bed as number };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vHg;\nattribute vec4 aBend;')
    // A hedgebank's bends along its length and its tilt across (hedgeMesh; zero on a bed): piecewise between the
    // ends and the three bends, and the side slope times how far across.
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      {
        float hx = clamp(position.x, 0.0, 1.0) * 4.0;
        float b0 = hx < 1.0 ? 0.0 : hx < 2.0 ? aBend.x : hx < 3.0 ? aBend.y : aBend.z;
        float b1 = hx < 1.0 ? aBend.x : hx < 2.0 ? aBend.y : hx < 3.0 ? aBend.z : 0.0;
        transformed.y += mix(b0, b1, fract(min(hx, 3.999))) + position.z * aBend.w;
      }
      vHg = (instanceMatrix * vec4(transformed, 1.0)).xyz;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      varying vec3 vHg;
      uniform float uBed;
      float hHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float hNoise(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hHash(i), hHash(i + vec3(1, 0, 0)), f.x), mix(hHash(i + vec3(0, 1, 0)), hHash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hHash(i + vec3(0, 0, 1)), hHash(i + vec3(1, 0, 1)), f.x), mix(hHash(i + vec3(0, 1, 1)), hHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      if (uBed > 0.5) {
        float bf = hHash(floor(vHg * 11.0) * vec3(1.0, 0.0, 1.0));
        float top = step(0.12, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));
        vec3 farBed = mix(diffuseColor.rgb, vec3(0.035, 0.07, 0.025) * (0.7 + 0.6 * bf), top * step(bf, 0.32));
        // Gull Britannia (agent closeup): close to, the bedding as plants, not squares of paint: a round bloom in
        // nearly every 7 cm cell, close set as bedding is (off its centre, its own size and shade, a darker eye),
        // among leaves in light and shade.
        // It gives way to the speckle once a cell is under about a pixel, so it does not shimmer.
        vec2 bp = vHg.xz * 14.0;
        vec2 bc = floor(bp);
        float bh = hHash(vec3(bc.x, 3.0, bc.y));
        vec2 bo = (vec2(bh, fract(bh * 7.13)) - 0.5) * 0.4;
        float br = length(fract(bp) - 0.5 - bo) / (0.75 + 0.5 * fract(bh * 3.7));
        float bloom = (1.0 - smoothstep(0.3, 0.4, br)) * step(0.06, bh);
        float eye = 1.0 - smoothstep(0.04, 0.08, br);
        vec3 leaf = vec3(0.04, 0.09, 0.03) * (0.6 + 0.8 * hNoise(vHg * 9.0));
        vec3 flower = diffuseColor.rgb * (0.8 + 0.35 * fract(bh * 11.3)) * (1.0 - 0.45 * eye);
        vec3 nearBed = mix(diffuseColor.rgb, mix(leaf, flower, bloom), top);
        float bpx = max(fwidth(bp.x), fwidth(bp.y));
        diffuseColor.rgb = mix(nearBed, farBed, smoothstep(0.35, 0.9, bpx));
      } else diffuseColor.rgb *= 0.6 + 0.65 * (hNoise(vHg * 1.4) * 0.6 + hNoise(vHg * 4.0) * 0.4);`,
    );
}

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, spots: readonly Spot[], ground: (e: number, n: number) => number, colour: (s: Spot) => THREE.Color, scale: (s: Spot) => number = () => 1, sink = 0.05): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
  m.count = spots.length;
  const q = new THREE.Quaternion();
  const mx = new THREE.Matrix4();
  const Y = new THREE.Vector3(0, 1, 0);
  spots.forEach((s, k) => {
    q.setFromAxisAngle(Y, s.yaw);
    const sc = scale(s);
    mx.compose(new THREE.Vector3(s.e, ground(s.e, s.n) - sink, -s.n), q, new THREE.Vector3(sc, sc, sc));
    m.setMatrixAt(k, mx);
    m.setColorAt(k, colour(s));
  });
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.computeBoundingSphere();
  return m;
}

export interface TownGreen {
  group: THREE.Group;
  counts: { beds: number; palms: number; sheds: number; lines: number; cattle: number; sheep: number; hedges: number };
  /** The hedgebanks' lengths (for tools that pose a camera on one). */
  hedges: readonly HedgeSegment[];
}

/** Builds the mask (handed to the ground's shader) and the drawn-only green. */
export function buildTownGreen(input: WoodlandInput, pixel: (e: number, n: number) => [number, number, number] | undefined, tree?: (e: number, n: number, r: number) => boolean): TownGreen {
  const group = new THREE.Group();
  group.name = 'green';
  const buildings = input.buildings ?? [];
  const mask = buildGreenMask({ buildings, onRoad: input.onRoad, groundAt: input.groundAt, greenAt: (e, n) => {
    const p = pixel(e, n);
    return !!p && p[1] > p[0] * 1.02 && p[1] > p[2] * 1.02;
  } });
  setGreenMask(mask, GREEN_BOX.nx, GREEN_BOX.ny, new THREE.Vector4(GREEN_BOX.e0, GREEN_BOX.n0, GREEN_BOX.nx * GREEN_BOX.cell, GREEN_BOX.ny * GREEN_BOX.cell));

  const foot = new Set<number>();
  for (const ring of buildings) {
    let a = Infinity;
    let b = -Infinity;
    let c = Infinity;
    let d = -Infinity;
    for (const [e, n] of ring) {
      a = Math.min(a, e);
      b = Math.max(b, e);
      c = Math.min(c, n);
      d = Math.max(d, n);
    }
    for (let i = Math.floor(a / 4); i <= Math.floor(b / 4); i++) for (let j = Math.floor(c / 4); j <= Math.floor(d / 4); j++) foot.add(i * 100003 + j);
  }
  const g: Ground = {
    groundAt: input.groundAt,
    pixel,
    onRoad: input.onRoad,
    bare: input.bare,
    town: (e, n) => maskAt(mask, e, n, 2) > 0,
    built: (e, n) => foot.has(Math.floor(e / 4) * 100003 + Math.floor(n / 4)),
  };
  const area = { e0: GREEN_BOX.e0, e1: GREEN_BOX.e0 + GREEN_BOX.nx * GREEN_BOX.cell, n0: GREEN_BOX.n0, n1: GREEN_BOX.n0 + GREEN_BOX.ny * GREEN_BOX.cell };
  // Gull Britannia (agent grounds): no herd or field hedge in the College's laid-out grounds.
  const gFields: Ground = { ...g, built: (e, n) => g.built(e, n) || inEstate(e, n) };
  // Gull Britannia: (fauna2) the hedges first, and the herds told of them: no beast grazes with its head in a bank, nor stands in a tree.
  const hedges = planHedges(gFields, area);
  const herds = planHerds(gFields, area, hedges, tree);
  const gardens = planGardens(g, area);
  const rag = planAvenueGardens(BANDSTAND.at);

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  const c = new THREE.Color();
  const tint = (hex: number, v: number, spread = 0.2) => c.setHex(hex, THREE.SRGBColorSpace).multiplyScalar(1 - spread / 2 + spread * v).clone();
  const G = input.groundAt;
  const beds = instanced(bedShape(), speckled(true), rag.beds, G, (s) => tint(BED_COLOURS[Math.floor(s.v * BED_COLOURS.length)]!, 0.5, 0), undefined, 0.02);
  // The beds share the hedges' shader: no bends.
  beds.geometry.setAttribute('aBend', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, rag.beds.length) * 4), 4));
  const palms = instanced(palmShape(), mat, rag.palms, G, () => new THREE.Color(1, 1, 1), (s) => 0.85 + 0.4 * s.v);
  const sheds = instanced(shedShape(), mat, gardens.sheds, G, (s) => tint(s.v < 0.55 ? 0x4d3a2a : s.v < 0.8 ? 0x4a5e40 : 0x7a7466, s.v));
  const lines = instanced(washingShape(), mat, gardens.lines, G, () => new THREE.Color(1, 1, 1), undefined, 0);
  const cattle = herds.filter((h) => h.kind === 'cattle').flatMap((h) => h.animals);
  const sheep = herds.filter((h) => h.kind === 'sheep').flatMap((h) => h.animals);
  // South Devons, light red-gold, a darker Devon Red now and then.
  const cows = instanced(cowShape(), mat, cattle, G, (s) => tint(s.v < 0.8 ? 0xa0623a : 0x6e3524, s.v), (s) => 0.9 + 0.2 * s.v);
  const ewes = instanced(sheepShape(), mat, sheep, G, (s) => tint(0xe4dfcf, s.v, 0.12), (s) => 0.9 + 0.2 * s.v);
  // Gull Britannia (fauna): the view finds the herds by name, and draws the near ones itself.
  cows.name = 'herd-cattle';
  ewes.name = 'herd-sheep';
  sheds.castShadow = sheds.receiveShadow = true;
  palms.castShadow = true;
  const banks = hedgeMesh(hedges, G);
  for (const m of [beds, palms, sheds, lines, cows, ewes, banks]) if (m.count) group.add(m);
  group.add(collegeThings(G));
  return {
    group,
    counts: { beds: rag.beds.length, palms: rag.palms.length, sheds: gardens.sheds.length, lines: gardens.lines.length, cattle: cattle.length, sheep: sheep.length, hedges: hedges.length },
    hedges,
  };
}

/**
 * Gull Britannia (agent grounds): the College's mast and saluting base on the parade ground, and the sight screens at
 * the cricket field's ends (./grounds.ts). Drawing only (under the woodland's group, which the bake leaves out): a
 * gull flies through the mast's rigging. One merged mesh.
 */
function collegeThings(G: (e: number, n: number) => number): THREE.Mesh {
  const kit = new Kit();
  const WHITE = 0xeeece4;
  const [me, mn] = MAST.at;
  const g = G(me, mn);
  const H = MAST.height;
  // A tapering white mast in three lengths, a topmast, a yard across and a gaff aft; a stone foot.
  kit.box(me, g - 0.2, mn, 1.6, 0.6, 1.6, 0, 0xb9b3a6);
  for (let i = 0; i < 4; i++) {
    const w = 0.42 - i * 0.08;
    kit.box(me, g + 0.4 + (i * (H - 0.4)) / 4, mn, w, (H - 0.4) / 4 + 0.05, w, 0, WHITE);
  }
  kit.box(me, g + H * 0.62, mn, 0.18, 0.18, 11, SALUTING_BASE.bearingDeg, WHITE);
  kit.box(me, g + H * 0.62 + 0.1, mn, 0.5, 0.25, 0.5, 0, 0x2a2a2a);
  const back = (SALUTING_BASE.bearingDeg + 90) * (Math.PI / 180);
  kit.box(me + Math.sin(back) * 2.2, g + H * 0.48, mn + Math.cos(back) * 2.2, 0.14, 0.14, 4.4, SALUTING_BASE.bearingDeg + 90, WHITE);
  kit.box(me, g + H, mn, 0.5, 0.5, 0.5, 0, 0xc9a640); // the truck, gilt
  // Shrouds as thin dark lines to the ground on either side (boxes leaning in): four.
  for (const side of [-1, 1]) {
    for (const k of [-1, 1]) {
      const a = ((SALUTING_BASE.bearingDeg + (side > 0 ? 0 : 180) + k * 25) * Math.PI) / 180;
      const fe = me + Math.sin(a) * 7;
      const fn = mn + Math.cos(a) * 7;
      const top = new THREE.Vector3(me, g + H * 0.6, -mn);
      const foot = new THREE.Vector3(fe, G(fe, fn) + 0.1, -fn);
      const len = top.distanceTo(foot);
      const mid = top.clone().add(foot).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize());
      kit.add(new THREE.BoxGeometry(0.05, len, 0.05), new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)), 0x2b2b2b);
    }
  }
  // The saluting base: a white dais with steps at its front and a rail round three sides.
  const [be, bn] = SALUTING_BASE.at;
  const bg = G(be, bn);
  const b = SALUTING_BASE.bearingDeg;
  kit.box(be, bg - 0.3, bn, SALUTING_BASE.d, SALUTING_BASE.h + 0.3, SALUTING_BASE.w, b, WHITE);
  const toRiver = ((b + 90) * Math.PI) / 180;
  for (let k = 0; k < 2; k++) {
    const o = SALUTING_BASE.d / 2 + 0.25 + k * 0.45;
    kit.box(be + Math.sin(toRiver) * o, bg - 0.3, bn + Math.cos(toRiver) * o, 0.45, SALUTING_BASE.h * (0.66 - k * 0.33) + 0.3, 1.6, b, 0xd8d4c8);
  }
  const ub = (b * Math.PI) / 180;
  for (const s of [-1, 1]) kit.box(be + Math.sin(ub) * s * (SALUTING_BASE.w / 2 - 0.05), bg + SALUTING_BASE.h, bn + Math.cos(ub) * s * (SALUTING_BASE.w / 2 - 0.05), SALUTING_BASE.d, 0.9, 0.06, b, 0x1d2a44);
  kit.box(be - Math.sin(toRiver) * (SALUTING_BASE.d / 2 - 0.05), bg + SALUTING_BASE.h, bn - Math.cos(toRiver) * (SALUTING_BASE.d / 2 - 0.05), 0.06, 0.9, SALUTING_BASE.w, b, 0x1d2a44);
  // Sight screens: white boards on legs behind each end of the pitch, at the boundary.
  for (const c of CRICKET) {
    const a = (c.bearingDeg * Math.PI) / 180;
    for (const s of [-1, 1]) {
      const se = c.e + Math.sin(a) * s * (c.r + 1.5);
      const sn = c.n + Math.cos(a) * s * (c.r + 1.5);
      const sg = G(se, sn);
      kit.box(se, sg + 0.6, sn, 0.15, 3.6, 7, c.bearingDeg + 90, WHITE);
      for (const k of [-1, 1]) kit.box(se + Math.cos(a) * k * 3, sg - 0.2, sn - Math.sin(a) * k * 3, 0.12, 0.9, 0.12, 0, 0x5a5048);
    }
  }
  paradeMarks(kit, G);
  return kit.mesh('college-grounds');
}

/**
 * Gull Britannia (agent ramparts, O-72: "improve graphic fidelity of the grounds"): the parade ground's edge and its
 * paint. A granite kerb round the tar, a white line a metre and a half inside it, the markers' line across the river
 * side with a white spot every 3 m where each file's right-hand man stands, and a dashed centre line from the stair to
 * the mast. Laid in 4 m lengths on the ground under each (the parade is level to a few centimetres). Drawing only,
 * like the rest of this mesh: a kerb 0.12 m high is under a gull's notice.
 */
function paradeMarks(kit: Kit, G: (e: number, n: number) => number): void {
  const B = PARADE.bearingDeg;
  const A = PARADE.length / 2;
  const C = PARADE.width / 2;
  const PAINT = 0xe6e3d8;
  /** A straight run from (a0, c0) to (a1, c1) in the parade's frame, in lengths of 4 m or less. */
  const run = (a0: number, c0: number, a1: number, c1: number, w: number, h: number, lift: number, hex: number, dash = 1): void => {
    const len = Math.hypot(a1 - a0, c1 - c0);
    const k = Math.max(1, Math.ceil(len / 4));
    const along = (a1 - a0) !== 0 ? B : B + 90;
    for (let i = 0; i < k; i++) {
      const f = (i + 0.5) / k;
      const [e, n] = paradeAt(a0 + (a1 - a0) * f, c0 + (c1 - c0) * f);
      kit.box(e, G(e, n) + lift, n, w, h, (len / k) * dash, along, hex);
    }
  };
  // The kerb: grey granite, its top 0.12 m over the tar.
  for (const [a0, c0, a1, c1] of [[-A, -C, A, -C], [-A, C, A, C], [-A, -C, -A, C], [A, -C, A, C]] as const) run(a0, c0, a1, c1, 0.3, 0.2, -0.08, 0x8e8a82);
  // The white line inside it.
  const I = 1.5;
  for (const [a0, c0, a1, c1] of [[-A + I, -C + I, A - I, -C + I], [-A + I, C - I, A - I, C - I], [-A + I, -C + I, -A + I, C - I], [A - I, -C + I, A - I, C - I]] as const) run(a0, c0, a1, c1, 0.1, 0.012, 0.03, PAINT);
  // The markers' line, 6 m in from the river side (clear of the gun pit), with its spots, none at the mast's foot.
  run(-A + 6, C - 6, A - 6, C - 6, 0.08, 0.012, 0.03, PAINT);
  for (let a = -A + 6; a <= A - 6; a += 3) {
    if (Math.abs(a) < 3) continue;
    const [e, n] = paradeAt(a, C - 6);
    kit.box(e, G(e, n) + 0.031, n, 0.4, 0.012, 0.4, B, PAINT);
  }
  // A dashed centre line across, from the range's side to the markers' line before the mast.
  run(0, -C + I, 0, C - 6, 0.1, 0.012, 0.03, PAINT, 0.5);
}
