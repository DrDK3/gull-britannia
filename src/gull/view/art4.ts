/**
 * Helpers for the set pieces of Files 4 to 6 (round 4 of the art): a painted atlas with named regions, a lamplit
 * material that glows in proportion to its own colour, light baked into vertex colours, ropes that sag, lattices,
 * and the stencil mask that keeps the river out of an open hatch.
 *
 * Everything builds into a `Mesher` (props.ts): one merged, vertex-coloured geometry a material, so a whole set piece
 * is a handful of draw calls however much is in it. Uvs outside a painted region fall on a white texel, so plain
 * coloured parts and painted ones share a material.
 */
import * as THREE from 'three';
import { Mesher, PropShop } from './props';
import { WATER_MASK_ORDER } from '../../render/squibModel';
import { shared } from '../../render/dispose';
import { fitFont } from '../../render/lettering'; // Gull Britannia: (signs)

// ------------------------------------------------------------------ the atlas

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A canvas painted in named regions, one texture. Without a document (the unit tests) nothing is painted, but the
 * uvs are the same. The atlas is 1024 or 2048 wide; the white texel that `Mesher` uses by default (PropShop.WHITE)
 * is kept white, so parts added without a uv are plain colour.
 */
export class Atlas {
  readonly regions = new Map<string, Region>();
  readonly canvas?: HTMLCanvasElement;
  private readonly ctx?: CanvasRenderingContext2D;
  private tex?: THREE.CanvasTexture;
  /**
   * (lead, B-35) While set, a region's picture is kept back until `paintHeld`: its place, and so every uv, is known at
   * once. A sheet is shared by things of very different cost (a bucket, and a submarine's rooms at 2.8 s of painting),
   * and whoever asks first must not pay for the dearest.
   */
  hold = false;
  private readonly held: (() => void)[] = [];

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    if (!x) return;
    this.canvas = c;
    this.ctx = x;
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, w, h);
  }

  /** Paint a region (x, y from the canvas's top left, in pixels); `draw` gets a context translated to its corner. */
  region(name: string, x: number, y: number, w: number, h: number, draw?: (c: CanvasRenderingContext2D, w: number, h: number) => void): this {
    this.regions.set(name, { x, y, w, h });
    const c = this.ctx;
    if (c && draw) {
      const paint = () => {
        c.save();
        c.beginPath();
        c.rect(x, y, w, h);
        c.clip();
        c.translate(x, y);
        draw(c, w, h);
        c.restore();
      };
      if (this.hold) this.held.push(paint);
      else paint();
    }
    return this;
  }

  /** How many pictures are kept back. */
  get waiting(): number {
    return this.held.length;
  }

  /** Paint what was kept back, in the order it was asked for; true if there was anything (the card is sent the sheet again). */
  paintHeld(): boolean {
    if (!this.held.length) return false;
    for (const paint of this.held.splice(0)) paint();
    if (this.tex) this.tex.needsUpdate = true;
    return true;
  }

  /**
   * (interiors) Draw every region's edge out into the bare sheet round it, `n` pixels: a floor is laid in tiles, and from
   * across a room the sheet's white showed between them as a dotted line. (Regions themselves are as they were painted.)
   */
  bleed(n = 4): this {
    const c = this.ctx;
    if (!c || !this.canvas || typeof document === 'undefined') return this;
    const was = document.createElement('canvas');
    [was.width, was.height] = [this.w, this.h];
    const k = was.getContext('2d');
    if (!k) return this;
    k.drawImage(this.canvas, 0, 0);
    for (const { x, y, w, h } of this.regions.values()) {
      c.drawImage(was, x, y, w, 1, x, y - n, w, n);
      c.drawImage(was, x, y + h - 1, w, 1, x, y + h, w, n);
      c.drawImage(was, x, y, 1, h, x - n, y, n, h);
      c.drawImage(was, x + w - 1, y, 1, h, x + w, y, n, h);
    }
    for (const { x, y, w, h } of this.regions.values()) c.drawImage(was, x, y, w, h, x, y, w, h);
    return this;
  }

  /** The uv of a point in a region: u across it (0 left), v up it (0 at its foot), as GL reads the texture. */
  uv(name: string, u: number, v: number): [number, number] {
    const r = this.regions.get(name);
    if (!r) return [PropShop.WHITE[0], PropShop.WHITE[1]];
    // Half a texel in from the edges, so that a tile does not bleed into its neighbour.
    const px = r.x + 0.5 + Math.min(1, Math.max(0, u)) * (r.w - 1);
    const py = r.y + 0.5 + (1 - Math.min(1, Math.max(0, v))) * (r.h - 1);
    return [px / this.w, 1 - py / this.h];
  }

  /** Remap a geometry's own 0..1 uvs into a region (a box's faces each take the whole region). */
  mapInto<T extends THREE.BufferGeometry>(g: T, name: string, u0 = 0, v0 = 0, u1 = 1, v1 = 1): T {
    const a = g.getAttribute('uv');
    if (!a) return g;
    for (let i = 0; i < a.count; i++) {
      const [u, v] = this.uv(name, u0 + (u1 - u0) * a.getX(i), v0 + (v1 - v0) * a.getY(i));
      a.setXY(i, u, v);
    }
    return g;
  }

  texture(): THREE.Texture | null {
    if (!this.canvas) return null;
    if (!this.tex) {
      this.tex = new THREE.CanvasTexture(this.canvas);
      this.tex.colorSpace = THREE.SRGBColorSpace;
      this.tex.anisotropy = 4;
      this.tex.generateMipmaps = true;
    }
    return this.tex;
  }
}

/** The uv that Mesher uses for plain parts, in an atlas of this size: kept white. */
export function whiteTexel(a: Atlas): void {
  const c = a.canvas?.getContext('2d');
  if (!c) return;
  const px = PropShop.WHITE[0] * 1024;
  const py = (1 - PropShop.WHITE[1]) * 1024;
  // Mesher's white uv is fixed (fractions of the texture): in a 2048-wide atlas it falls at twice the pixels.
  const x = px * (a.w / 1024);
  const y = py * (a.h / 1024);
  c.fillStyle = '#ffffff';
  c.fillRect(Math.floor(x) - 10, Math.floor(y) - 10, 20, 20);
}

/**
 * Text painted on a plate in an atlas region. `aspect` is the drawn plate's width over its height (m): a region is
 * stretched over its plate, so the letters are drawn that much wider or narrower and stand true on it.
 */
export function letter(c: CanvasRenderingContext2D, w: number, h: number, text: string, bg: string | null, fg: string, font: string, opts: { stroke?: string; aspect?: number } = {}): void {
  if (bg) {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
  }
  // Gull Britannia: (signs) smaller letters before narrow ones (src/render/lettering.ts).
  const s = opts.aspect ? w / h / opts.aspect : 1;
  fitFont(c, text, font, (w * 0.92) / s);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const tw = c.measureText(text).width;
  const k = Math.min(s, (w * 0.92) / Math.max(1, tw));
  c.save();
  c.translate(w / 2, h / 2 + h * 0.04);
  c.scale(k, 1);
  if (opts.stroke) {
    c.lineWidth = Math.max(2, h * 0.06);
    c.strokeStyle = opts.stroke;
    c.strokeText(text, 0, 0);
  }
  c.fillStyle = fg;
  c.fillText(text, 0, 0);
  c.restore();
}

/** A deterministic scatter for painting (no Math.random in anything the game might compare). */
export function hash(i: number): number {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ------------------------------------------------------------------ materials

/**
 * Lit by its own lamps: a standard material whose glow is its own colour (texture and vertex colour) times
 * `emissive`, so a cream wall glows cream and a black stove stays black. Shared by everything lamplit in a set piece.
 */
export function lampLitMaterial(map: THREE.Texture | null, glow = 0xffd7a0, intensity = 0.55, rough = 0.78): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: rough, metalness: 0.05, emissive: new THREE.Color(glow), emissiveIntensity: intensity });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'lamplit-1';
  return m;
}

/** A plain painted material for a set piece (vertex colours over an atlas). */
export function paintedMaterial(map: THREE.Texture | null, rough = 0.72, metal = 0.1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: rough, metalness: metal });
}

/** The stencil mask that keeps the river's surface out of an opening (drawn before the water: squibModel.ts). */
let MASK: THREE.MeshBasicMaterial | undefined;
export function waterMaskMaterial(): THREE.MeshBasicMaterial {
  return (MASK ??= shared(new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  })));
}

/** A flat mask over an opening, x0..x1 across and z0..z1 along, at height y (prop frame). */
export function waterMask(x0: number, x1: number, z0: number, z1: number, y: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const m = new THREE.Mesh(g, waterMaskMaterial());
  m.name = 'water-mask';
  m.renderOrder = WATER_MASK_ORDER;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

/** A mesh of a material, casting and taking shadows (or not). */
export function meshOf(geo: THREE.BufferGeometry, mat: THREE.Material, name: string, shadow = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ light baked into colours

export interface Bulb {
  x: number;
  y: number;
  z: number;
  /** How far its pool reaches (m), and how bright at its heart. */
  r: number;
  k: number;
}

/**
 * Lamplight baked into a merged geometry's vertex colours: each vertex is scaled by `ambient` plus the light of every
 * bulb that reaches it (falling off with distance, and with the angle it faces the bulb). Done once when built.
 */
export function bake(g: THREE.BufferGeometry, bulbs: readonly Bulb[], ambient: number, max = 1.35): void {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const c = g.getAttribute('color');
  if (!p || !c) return;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    let l = ambient;
    for (const b of bulbs) {
      const dx = b.x - x;
      const dy = b.y - y;
      const dz = b.z - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > b.r * b.r * 4) continue;
      const d = Math.sqrt(d2) + 1e-4;
      const face = n ? Math.max(0.15, (n.getX(i) * dx + n.getY(i) * dy + n.getZ(i) * dz) / d) : 1;
      l += b.k * face / (1 + d2 / (b.r * b.r)) ** 1.5;
    }
    l = Math.min(max, l);
    c.setXYZ(i, c.getX(i) * l, c.getY(i) * l, c.getZ(i) * l);
  }
  c.needsUpdate = true;
}

// ------------------------------------------------------------------ shapes

type P3 = readonly [number, number, number];

/** A rope or a chain between two points, sagging `sag` metres at its middle, as a run of rods. */
export function sagging(m: Mesher, colour: number, r: number, a: P3, b: P3, sag: number, segs = 8, sides = 5): void {
  let prev: [number, number, number] = [a[0], a[1], a[2]];
  for (let k = 1; k <= segs; k++) {
    const t = k / segs;
    const q: [number, number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    m.rod(colour, r, prev, q, sides);
    prev = q;
  }
}

/**
 * A flat quad from four corners in order round its edge, facing `normal` (its winding is chosen to suit). With an
 * atlas, p0 takes (u0, v0) of the region, p1 (u1, v0), p2 (u1, v1) and p3 (u0, v1).
 */
export function quad(m: Mesher, colour: number, p0: P3, p1: P3, p2: P3, p3: P3, normal: P3, atlas?: Atlas, region?: string, uv: readonly [number, number, number, number] = [0, 0, 1, 1]): void {
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p2[0] - p0[0];
  const vy = p2[1] - p0[1];
  const vz = p2[2] - p0[2];
  const n = (uy * vz - uz * vy) * normal[0] + (uz * vx - ux * vz) * normal[1] + (ux * vy - uy * vx) * normal[2];
  const pts = n >= 0 ? [p0, p1, p2, p0, p2, p3] : [p0, p2, p1, p0, p3, p2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  const len = Math.hypot(normal[0], normal[1], normal[2]) || 1;
  const nn = [normal[0] / len, normal[1] / len, normal[2] / len];
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...nn, ...nn, ...nn, ...nn, ...nn, ...nn], 3));
  if (atlas && region) {
    const a = atlas.uv(region, uv[0], uv[1]);
    const b = atlas.uv(region, uv[2], uv[1]);
    const c = atlas.uv(region, uv[2], uv[3]);
    const d = atlas.uv(region, uv[0], uv[3]);
    const us = n >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    g.setAttribute('uv', new THREE.Float32BufferAttribute(us.flat(), 2));
    m.add(g, colour, undefined, { uv: 'own' });
  } else m.add(g, colour);
}

/**
 * A flat grid of cells between breakpoints along two axes (each cell one quad), for surfaces that take baked light
 * or a tiled texture: `at(s, t)` places a point, `uvOf` maps a cell to its part of the region, `skip` leaves holes.
 */
export function cellGrid(
  m: Mesher,
  colour: number,
  S: readonly number[],
  T: readonly number[],
  at: (s: number, t: number) => P3,
  normal: P3,
  atlas?: Atlas,
  region?: string,
  uvOf?: (s0: number, s1: number, t0: number, t1: number) => readonly [number, number, number, number],
  skip?: (s: number, t: number) => boolean,
): void {
  for (let i = 0; i + 1 < S.length; i++)
    for (let j = 0; j + 1 < T.length; j++) {
      const s0 = S[i]!;
      const s1 = S[i + 1]!;
      const t0 = T[j]!;
      const t1 = T[j + 1]!;
      if (s1 - s0 < 1e-4 || t1 - t0 < 1e-4) continue;
      if (skip?.((s0 + s1) / 2, (t0 + t1) / 2)) continue;
      quad(m, colour, at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1), normal, atlas, region, uvOf ? uvOf(s0, s1, t0, t1) : [0, 0, 1, 1]);
    }
}

/** Breakpoints from a to b every `step`, with any extra ones inside, sorted and without repeats. */
export function steps(a: number, b: number, step: number, extra: readonly number[] = []): number[] {
  const out: number[] = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(Math.round(x * 1e4) / 1e4);
  out.push(b);
  for (const e of extra) if (e > a && e < b) out.push(e);
  out.sort((p, q) => p - q);
  return out.filter((x, i) => i === 0 || x - out[i - 1]! > 1e-4);
}

/** A box whose six faces each take a whole region of an atlas. */
export function paintedBox(m: Mesher, atlas: Atlas, region: string, colour: number, w: number, h: number, d: number, at: P3, ry = 0): void {
  const g = atlas.mapInto(new THREE.BoxGeometry(w, h, d), region);
  if (ry) g.rotateY(ry);
  g.translate(at[0], at[1], at[2]);
  m.add(g, colour, undefined, { uv: 'own', flat: true });
}

/** A handwheel (a valve's or the planes'): rim, hub and spokes, facing along `axis` ('x', 'y' or 'z'). */
export function handwheel(m: Mesher, colour: number, r: number, at: P3, axis: 'x' | 'y' | 'z', spokes = 4): void {
  const rim = new THREE.TorusGeometry(r, r * 0.12, 5, 16);
  const hub = new THREE.CylinderGeometry(r * 0.18, r * 0.18, r * 0.25, 8).rotateX(Math.PI / 2);
  const parts: THREE.BufferGeometry[] = [rim, hub];
  for (let i = 0; i < spokes; i++) {
    const s = new THREE.BoxGeometry(r * 0.1, r * 1.9, r * 0.08).rotateZ((i / spokes) * Math.PI);
    parts.push(s);
  }
  for (const g of parts) {
    if (axis === 'x') g.rotateY(Math.PI / 2);
    else if (axis === 'y') g.rotateX(Math.PI / 2);
    g.translate(at[0], at[1], at[2]);
    m.add(g, colour);
  }
}

/** A lattice girder or gate in a vertical plane: top and bottom rails, posts at the ends, diagonals between. */
export function lattice(m: Mesher, colour: number, from: P3, to: P3, h: number, bay = 0.6, r = 0.03): void {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / bay));
  const at = (t: number, y: number): P3 => [from[0] + dx * t, from[1] + y, from[2] + dz * t];
  m.rod(colour, r * 1.3, at(0, 0), at(1, 0), 4);
  m.rod(colour, r * 1.3, at(0, h), at(1, h), 4);
  for (let i = 0; i <= n; i++) m.rod(colour, r, at(i / n, 0), at(i / n, h), 4);
  for (let i = 0; i < n; i++) {
    m.rod(colour, r * 0.8, at(i / n, 0), at((i + 1) / n, h), 4);
    m.rod(colour, r * 0.8, at(i / n, h), at((i + 1) / n, 0), 4);
  }
}

/** A lifebelt standing in a vertical plane facing `yaw` (red and white quarters). */
export function lifebelt(m: Mesher, at: P3, yaw: number, r = 0.33): void {
  for (let q = 0; q < 4; q++) {
    const g = new THREE.TorusGeometry(r, r * 0.24, 6, 8, Math.PI / 2).rotateZ((q * Math.PI) / 2 + Math.PI / 4).rotateY(yaw).translate(at[0], at[1], at[2]);
    m.add(g, q % 2 ? 0xf2efe6 : 0xc8321f);
  }
}
