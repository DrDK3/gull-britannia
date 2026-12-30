import { VIEWPORT } from '../materialFx';
import { patinaUniforms } from '../patina'; // Gull Britannia: (patina)
import * as THREE from 'three';
import { STONE } from './facade';
import { hash01 } from './streetFit';

/**
 * The 1967 roofscape, where the gull stands (docs/1967/fabric.md, "Roofs"): chimney stacks with a cap course, lead
 * flashing and a row of clay pots on nearly every house (coal fires); ridge tiles; and television aerials lashed to
 * the stacks: the Band I "H" for the BBC from North Hessary Tor and a small Band III Yagi for Westward from Caradon
 * Hill, both west-north-west of the town, and no UHF aerial or dish (UHF came in 1969 and later).
 *
 * Everything is written straight into merged arrays (no three.js object per box), as one mesh and one set of lines:
 * two draw calls for the whole town. Variation by a fixed hash, never Math.random.
 */

type RGB = readonly [number, number, number];

const lin = (hex: number, k = 0.72): RGB => {
  const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
  return [c.r * k, c.g * k, c.b * k];
};

/** Pots: red and buff clay, soot-black inside (sRGB; Victorian pots were red, buff and blue-black). */
const POTS = [0x9c5638, 0xa8603f, 0xb89a6c, 0x8d4b33, 0xa98f66, 0x4a4442].map((h) => lin(h));
const SOOT = lin(0x151413);
const LEAD = lin(0x6f7378);
const CAP = lin(0x8d8a84);
// Gull Britannia: (limewash) clay ridges by the roof: grey-brown on half, the red of the county's own brickyards on three in ten, near black on the rest (E).
const RIDGES = [0x5d5148, 0x5d5148, 0x5d5148, 0x5d5148, 0x5d5148, 0x86543f, 0x7a4c3b, 0x86543f, 0x45403c, 0x45403c].map((h) => lin(h, 0.8));
/** Bearing from the town to North Hessary Tor and Caradon Hill (deg, compass; E: about 300 and 285). */
const BBC_DEG = 300;
const ITV_DEG = 285;

/** What a vertex of the stacks' mesh is, for the shading (aStack.x). */
export const STACK_KIND = { other: 0, shaft: 1, brick: 2, cap: 3, lead: 4, pot: 5, stone: 6 } as const;

/**
 * Gull Britannia: (surfaces) the stacks' material: plain vertex colours, shaded per fragment by what each part is.
 * The shaft: rendered, with faint lift lines, or brick in courses (the joints fade to their mean as they near the
 * pixel's size); damp at its foot above the flashing, the shadow of the oversailing course under the cap, and soot
 * darkening towards the top on the lee. The cap: its top flaunched in cement. The pots: a rolled rim catching the
 * light, sooted from the mouth down. No extra triangles.
 */
function stackMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.35 });
  mat.onBeforeCompile = (shader) => {
    patinaUniforms(shader); // (patina)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aStack;\nvarying vec3 vStack;\nvarying vec3 vSPos;\nvarying vec3 vSNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStack = aStack;\nvSPos = transformed;\nvSNrm = objectNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vStack;
        varying vec3 vSPos;
        varying vec3 vSNrm;
        #ifndef TILE_DECLARED
        #define TILE_DECLARED
        uniform sampler2D uTile; // (a cloud's shadow reads it too: src/gull/view/cloudShade.ts)
        #endif
        uniform float uWet;
        float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float kind = floor(vStack.x + 0.5);
          float y = vSPos.y;
          float side = abs(vSNrm.y) < 0.5 ? 1.0 : 0.0;
          vec2 tg = normalize(vec2(-vSNrm.z, vSNrm.x) + 1e-5);
          float u = dot(vSPos.xz, tg);
          // (patina) runs down the shaft, crusts on it, soot in tongues: by the town's one tile (patina.ts).
          vec4 sA = texture2D(uTile, vec2(u, y) * 0.31 + vStack.y * 0.17);
          vec4 sB = texture2D(uTile, vec2(u * 0.6, y * 0.045) + vStack.y * 0.31);
          if ((kind > 0.5 && kind < 2.5 || kind > 5.5) && side > 0.5) {
            float fromTop = vStack.y - 0.12 - y;
            float up = y - vStack.z;
            if (kind > 1.5 && kind < 2.5) {
              // Brick in courses of 75 mm, stretchers of 225 mm, staggered; lighter joints, each brick its own tone.
              float r = y / 0.075;
              float row = floor(r);
              float x = u / 0.225 + 0.5 * mod(row, 2.0);
              vec2 fw = max(fwidth(vec2(x, r)), vec2(1e-4));
              float kk = (1.0 - smoothstep(0.25, 0.55, fw.x)) * (1.0 - smoothstep(0.25, 0.55, fw.y));
              float j = max(1.0 - clamp((min(fract(r) - 0.13, 1.0 - fract(r)) / fw.y + 0.5), 0.0, 1.0), 1.0 - clamp((min(fract(x) - 0.04, 1.0 - fract(x)) / fw.x + 0.5), 0.0, 1.0));
              j = mix(0.17, j, kk);
              float t = mix(0.5, sHash(vec2(floor(x), row)), kk);
              diffuseColor.rgb = mix(vec3(0.3, 0.11, 0.06) * (0.85 + 0.3 * t), vec3(0.38, 0.36, 0.32), j * 0.7);
            } else if (kind < 1.5) {
              // Render: faint lift lines every 0.6 m.
              float r = y / 0.6;
              float fwr = max(fwidth(r), 1e-4);
              float line = (1.0 - clamp((min(fract(r) - 0.015, 1.0 - fract(r)) / fwr + 0.5), 0.0, 1.0));
              diffuseColor.rgb *= 1.0 - 0.12 * mix(0.015, line, 1.0 - smoothstep(0.25, 0.55, fwr));
            }
            // Under the oversailing course, its shadow; damp just above the flashing; soot towards the top.
            diffuseColor.rgb *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.06, fromTop));
            diffuseColor.rgb *= 1.0 - 0.15 * (1.0 - smoothstep(0.55, 0.9, up));
            diffuseColor.rgb *= 0.84 + 0.32 * sA.r;
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.27, 0.275, 0.25), vec3(0.3, 0.2, 0.05), step(0.55, sA.g)), 0.45 * smoothstep(0.8, 0.88, sA.b));
            float soot = smoothstep(0.35 + 1.6 * sB.r, 0.0, fromTop) * (0.5 + 0.5 * sB.g);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.028, 0.026), soot * 0.72);
          } else if (kind > 2.5 && kind < 3.5) {
            if (side < 0.5) diffuseColor.rgb = vec3(0.3, 0.29, 0.27) * (0.8 + 0.25 * sHash(floor(vSPos.xz * 8.0)));
            else diffuseColor.rgb *= 0.85;
          } else if (kind > 4.5 && side > 0.5) {
            // A pot: the rolled rim at its top, then soot from the mouth down a third of it.
            float h = vStack.y - y;
            float len = max(vStack.y - vStack.z, 0.1);
            float rim = 1.0 - smoothstep(0.04, 0.09, h);
            float band = smoothstep(0.09, 0.11, h) * (1.0 - smoothstep(0.13, 0.15, h));
            diffuseColor.rgb *= 1.0 + 0.25 * rim - 0.35 * band;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025, 0.022, 0.02), smoothstep(len * (0.25 + 0.6 * sB.r), 0.08, h) * 0.7 * (1.0 - rim));
          }
          diffuseColor.rgb *= 1.0 - 0.3 * uWet;
        }`,
      );
  };
  return mat;
}

/** Weathered aluminium tube against the sky, by day. */
const AERIAL = 0x55585c;
/** (proof) How thick an aerial's rod is drawn (m): a little over life, a mast and its elements being 25 to 40 mm. */
export const AERIAL_ROD_M = 0.045;
/**
 * (proof) A line is one pixel wide at any distance, and a rod of an aerial is a pixel wide only at some 20 m: from the river the roofs
 * stood in a black thicket of crosses ten times too heavy. A line takes the share of its pixel that the rod would.
 */
function aerialMaterial(): THREE.LineBasicMaterial {
  const m = new THREE.LineBasicMaterial({ color: AERIAL, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uViewportH = VIEWPORT.uViewportH;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uViewportH;\nvarying float vRod;')
      .replace('#include <project_vertex>', `#include <project_vertex>\nvRod = ${AERIAL_ROD_M} * 0.5 * uViewportH * projectionMatrix[1][1] / max(-mvPosition.z, 0.1);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRod;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= min(vRod, 1.0);');
  };
  m.customProgramCacheKey = () => 'aerials';
  return m;
}

export class Roofscape {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  /** Gull Britannia: (surfaces) per vertex, what it is (STACK_KIND) and its stack's top and foot (m ODN), for the shading. */
  readonly mark: number[] = [];
  private kind: [number, number, number] = [0, 0, 0];
  readonly lines: number[] = [];
  private aerialMaterial?: THREE.LineBasicMaterial;
  /** Aerials and the pots' count follow the detail: fewer on a software renderer. */
  constructor(readonly low = false) {}

  /** A quad a-b-c-d facing `n` (wound to face it whatever order the corners come in). */
  private quad(a: number[], b: number[], c: number[], d: number[], n: readonly number[], colour: RGB): void {
    this.tri(a, b, c, n, colour);
    this.tri(a, c, d, n, colour);
  }

  private tri(a: readonly number[], b: readonly number[], c: readonly number[], n: readonly number[], colour: RGB): void {
    const ux = b[0]! - a[0]!;
    const uy = b[1]! - a[1]!;
    const uz = b[2]! - a[2]!;
    const vx = c[0]! - a[0]!;
    const vy = c[1]! - a[1]!;
    const vz = c[2]! - a[2]!;
    const d = (uy * vz - uz * vy) * n[0]! + (uz * vx - ux * vz) * n[1]! + (ux * vy - uy * vx) * n[2]!;
    for (const p of d >= 0 ? [a, b, c] : [a, c, b]) {
      this.pos.push(p[0]!, p[1]!, p[2]!);
      this.nor.push(n[0]!, n[1]!, n[2]!);
      this.col.push(colour[0], colour[1], colour[2]);
      this.mark.push(...this.kind);
    }
  }

  /**
   * A box without a bottom: centre (e, n), from y0 up h, half-sizes hu along the unit vector (ue, un) and hv across
   * it; the top in `top` colour if given. Scene frame: x = e, y, z = −n.
   */
  box(e: number, n: number, y0: number, ue: number, un: number, hu: number, hv: number, h: number, colour: RGB, top?: RGB, open = false): void {
    const ve = un;
    const vn = -ue;
    const c = [
      [e - ue * hu - ve * hv, n - un * hu - vn * hv],
      [e + ue * hu - ve * hv, n + un * hu - vn * hv],
      [e + ue * hu + ve * hv, n + un * hu + vn * hv],
      [e - ue * hu + ve * hv, n - un * hu + vn * hv],
    ];
    const y1 = y0 + h;
    for (let i = 0; i < 4; i++) {
      const p = c[i]!;
      const q = c[(i + 1) % 4]!;
      const de = q[0]! - p[0]!;
      const dn = q[1]! - p[1]!;
      const l = Math.hypot(de, dn) || 1;
      // Outward normal of the edge p→q (the corners run counter-clockwise or clockwise: pick the one away from the centre).
      let ne = dn / l;
      let nn = -de / l;
      const me = (p[0]! + q[0]!) / 2 - e;
      const mn = (p[1]! + q[1]!) / 2 - n;
      const flip = ne * me + nn * mn < 0;
      if (flip) {
        ne = -ne;
        nn = -nn;
      }
      const a = [p[0]!, y0, -p[1]!];
      const b = [q[0]!, y0, -q[1]!];
      const bt = [q[0]!, y1, -q[1]!];
      const at = [p[0]!, y1, -p[1]!];
      if (flip) this.quad(b, a, at, bt, [ne, 0, -nn], colour);
      else this.quad(a, b, bt, at, [ne, 0, -nn], colour);
    }
    if (open) return; // Gull Britannia: (roofs12) its top is under the next course, or inside it
    const t = c.map((p) => [p[0]!, y1, -p[1]!]);
    // Facing up: wound counter-clockwise seen from above (in x, z).
    const cross = (t[1]![0]! - t[0]![0]!) * (t[2]![2]! - t[0]![2]!) - (t[1]![2]! - t[0]![2]!) * (t[2]![0]! - t[0]![0]!);
    if (cross < 0) this.quad(t[0]!, t[1]!, t[2]!, t[3]!, [0, 1, 0], top ?? colour);
    else this.quad(t[0]!, t[3]!, t[2]!, t[1]!, [0, 1, 0], top ?? colour);
  }

  /** A clay pot: a six-sided prism, its top a sooty mouth with a rim. */
  pot(e: number, n: number, y0: number, r: number, h: number, colour: RGB): void {
    const k = 6;
    const y1 = y0 + h;
    for (let i = 0; i < k; i++) {
      const a0 = (i / k) * Math.PI * 2;
      const a1 = ((i + 1) / k) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      const p0 = [e + Math.cos(a0) * r, n + Math.sin(a0) * r];
      const p1 = [e + Math.cos(a1) * r, n + Math.sin(a1) * r];
      // A slight taper and a rolled top: wider at the rim.
      const rt = r * 1.12;
      const q0 = [e + Math.cos(a0) * rt, n + Math.sin(a0) * rt];
      const q1 = [e + Math.cos(a1) * rt, n + Math.sin(a1) * rt];
      const nrm = [Math.cos(am), 0, -Math.sin(am)];
      this.quad([p1[0]!, y0, -p1[1]!], [p0[0]!, y0, -p0[1]!], [q0[0]!, y1, -q0[1]!], [q1[0]!, y1, -q1[1]!], nrm, colour);
      // The mouth: a dark disc a little below the rim.
      this.tri([e, y1 - 0.02, -n], [q1[0]!, y1, -q1[1]!], [q0[0]!, y1, -q0[1]!], [0, 1, 0], SOOT);
    }
  }

  /** A line segment (scene frame) for the aerials. */
  private seg(a: readonly number[], b: readonly number[]): void {
    this.lines.push(a[0]!, a[1]!, -a[2]!, b[0]!, b[1]!, -b[2]!);
  }

  /**
   * A chimney stack: foot and top (m ODN), centre `at`, `along` the ridge (unit), half-sizes along and across; in
   * `colour` (rendered, or stone), with a cap course, lead flashing and pots; an aerial on some. `seed` varies it.
   * Gull Britannia: (roofs12, H-11) a `plain` one, or a `far` one, is a shaft and its cap: on the low preset the stacks the rule
   * of two to a house added, which the title's vertices have no room for otherwise; on any, those far outside the play area.
   */
  stack(at: readonly [number, number], along: readonly [number, number], foot: number, top: number, hu: number, hv: number, colour: RGB, seed: number, aerial = true, plain = false, far = false, few = false): void {
    const [e, n] = at;
    const [ue, un] = along;
    // A stone stack stays stone; of the rest, about one in three is bare brick (E).
    const stone = colour === STONE;
    this.kind = [stone ? STACK_KIND.stone : hash01(seed, 8) < 0.35 ? STACK_KIND.brick : STACK_KIND.shaft, top, foot];
    this.box(e, n, foot, ue, un, hu, hv, top - foot - 0.12, colour, undefined, true);
    // The cap: an oversailing course, flaunched on top (shading).
    this.kind = [STACK_KIND.cap, top, foot];
    this.box(e, n, top - 0.12, ue, un, hu + 0.06, hv + 0.06, 0.12, CAP);
    if (plain || far) {
      this.kind = [0, 0, 0];
      return;
    }
    // Flashing where the stack meets the slates.
    this.kind = [STACK_KIND.lead, top, foot];
    // handoff: (level12) `few`: a council house's stack, one pot or two and no lead drawn (Townstal's level rows: src/render/dart.ts).
    if (!few) this.box(e, n, foot + 0.52, ue, un, hu + 0.035, hv + 0.035, 0.07, LEAD, undefined, this.low);
    // Pots in a row across the stack (its long side): one per flue, one to four (E).
    const count = few ? (hash01(seed, 1) < 0.3 ? 2 : 1) : this.low ? 1 + Math.floor(hash01(seed, 1) * 2) : 1 + Math.floor(hash01(seed, 1) * 4);
    const ve = un;
    const vn = -ue;
    const long = hv >= hu;
    const span = (long ? hv : hu) * 1.6;
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0 : (i / (count - 1) - 0.5) * span;
      const pe = e + (long ? ve : ue) * f;
      const pn = n + (long ? vn : un) * f;
      const h = 0.35 + 0.4 * hash01(seed, 10 + i) + (hash01(seed, 20 + i) < 0.15 ? 0.3 : 0);
      this.kind = [STACK_KIND.pot, top + h, top];
      this.pot(pe, pn, top, 0.12 + 0.03 * hash01(seed, 30 + i), h, POTS[Math.floor(hash01(seed, 40 + i) * POTS.length)]!);
    }
    this.kind = [0, 0, 0];
    // Two houses in three had a television by 1967 (E): an aerial lashed to the stack.
    if (aerial && !this.low && hash01(seed, 2) < 0.62) this.aerial(e, n, top, seed);
  }

  /** The aerials on a mast lashed to a stack: a Band I H (or X) and, on most, a Band III Yagi below it. */
  aerial(e: number, n: number, top: number, seed: number): void {
    const mastTop = top + 2.2 + 1.2 * hash01(seed, 3);
    this.seg([e, top - 0.6, n], [e, mastTop, n]);
    const dir = ((BBC_DEG + 12 * (hash01(seed, 4) - 0.5)) * Math.PI) / 180;
    const de = Math.sin(dir);
    const dn = Math.cos(dir);
    const pe = dn;
    const pn = -de;
    if (hash01(seed, 5) < 0.7) {
      // The H: a boom pointing at the transmitter, a vertical dipole at its front and a reflector behind (Band I is
      // vertically polarised here: E). Elements 2.8 m tall.
      const y = mastTop - 0.4;
      const f = [e + de * 0.6, n + dn * 0.6];
      const b = [e - de * 0.6, n - dn * 0.6];
      this.seg([f[0]!, y, f[1]!], [b[0]!, y, b[1]!]);
      this.seg([f[0]!, y - 1.35, f[1]!], [f[0]!, y + 1.35, f[1]!]);
      this.seg([b[0]!, y - 1.45, b[1]!], [b[0]!, y + 1.45, b[1]!]);
    } else {
      // The X: two crossed elements in the vertical plane across the boom's end.
      const y = mastTop - 0.3;
      const c = [e + de * 0.3, n + dn * 0.3];
      this.seg([c[0]!, y, c[1]!], [e, y, n]);
      this.seg([c[0]! - pe * 1.0, y - 1.0, c[1]! - pn * 1.0], [c[0]! + pe * 1.0, y + 1.0, c[1]! + pn * 1.0]);
      this.seg([c[0]! - pe * 1.0, y + 1.0, c[1]! - pn * 1.0], [c[0]! + pe * 1.0, y - 1.0, c[1]! + pn * 1.0]);
    }
    if (hash01(seed, 6) < 0.75) {
      // The ITV Yagi: a 1.3 m boom with five short horizontal elements.
      const dir2 = ((ITV_DEG + 10 * (hash01(seed, 7) - 0.5)) * Math.PI) / 180;
      const ae = Math.sin(dir2);
      const an = Math.cos(dir2);
      const y = top + 0.9;
      this.seg([e, y, n], [e + ae * 1.3, y, n + an * 1.3]);
      for (let i = 0; i < 5; i++) {
        const s = 0.15 + i * 0.28;
        const hw = 0.34 - i * 0.025;
        const c = [e + ae * s, n + an * s];
        this.seg([c[0]! - an * hw, y, c[1]! + ae * hw], [c[0]! + an * hw, y, c[1]! - ae * hw]);
      }
    }
  }

  /** Ridge tiles along a ridge from a to b (m ODN at y): a half-round row, about 0.25 m wide. */
  ridge(a: readonly [number, number], b: readonly [number, number], y: number): void {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.5) return;
    this.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y - 0.06, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 2 + 0.05, 0.13, 0.13, RIDGES[Math.floor(hash01(Math.round(a[0] * 8) * 977 + Math.round(a[1] * 8), 7) * RIDGES.length)]!);
  }

  /** The mesh and the aerials' lines, as a group named 'roofscape'. */
  group(): THREE.Group {
    const g = new THREE.Group();
    g.name = 'roofscape';
    if (this.pos.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      geo.setAttribute('aStack', new THREE.Float32BufferAttribute(this.mark, 3));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, stackMaterial());
      mesh.name = 'roofscape-stacks';
      mesh.castShadow = mesh.receiveShadow = true;
      g.add(mesh);
    }
    if (this.lines.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(this.lines, 3));
      geo.computeBoundingSphere();
      this.aerialMaterial = aerialMaterial();
      const lines = new THREE.LineSegments(geo, this.aerialMaterial);
      lines.name = 'roofscape-aerials';
      g.add(lines);
    }
    // Gull Britannia: (the lead, C-16) the lists are in the meshes now, and this object is kept for its aerials' light
    // (setNight): let go, they are 96 MB of plain numbers a page no longer holds.
    this.pos.length = this.nor.length = this.col.length = this.mark.length = this.lines.length = 0;
    return g;
  }

  /**
   * The aerials are drawn as unlit lines, so they do not darken with the light on their own: at dusk and at night,
   * when the eye's exposure rises, they stood out white over the whole town. `night` is 0 by day and 1 in the dark.
   */
  setNight(night: number): void {
    this.aerialMaterial?.color.setHex(AERIAL).multiplyScalar(1 - 0.85 * Math.min(1, Math.max(0, night)));
  }
}
