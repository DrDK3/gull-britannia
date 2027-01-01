/**
 * (interiors, O-131) The light in a room, worked out once when the room is built: where its lamps, hatches and windows
 * are, what stands in their way, and how dark it is in the corners. The town outside has the sun and a shadow map; a
 * room below has neither, and until now every room was painted one even colour with a little more of it under each lamp.
 *
 *  - The room's shell (its floor, walls, ceiling, the tops of its tables) is a list of flat `Patch`es, each a rectangle
 *    of one small picture of light (`LightSheet`): a shadow under a table, a pool under a shade, the light through a
 *    round door. The picture is a dozen texels a metre and is looked up beside the paint (roomMaterial, uv1).
 *  - Everything else in the room (furniture, pipes, a mug) is lit at its corners by the same light (`shade`), and is
 *    pointed at the picture's one texel of plain light.
 *
 * So it is one texture and one look-up for a whole room, no real light, and the same on every preset. DOM-free: the
 * tests build it as the game does.
 */
import * as THREE from 'three';
import { shared } from '../../render/dispose';

export type V = readonly [number, number, number];

export interface Lamp {
  at: V;
  /** Its colour, linear, times how bright it is at a metre. */
  colour: V;
  /** The distance at which it is half gone (m): a small flame is small. */
  r: number;
  /** How far it reaches at all (m). */
  reach: number;
  /** A shade: the way it is turned, and the cosine at which its light is gone and is whole. */
  dir?: V;
  from?: number;
  whole?: number;
  /** Light with no shadows (a glow that fills a corner). */
  soft?: boolean;
}

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export interface RoomPlan {
  lamps: readonly Lamp[];
  /** What stands in the room and throws a shadow. */
  boxes: readonly Box[];
  /** Whether the room's own walls are in the way between two points (a bulkhead's round door lets light by). */
  walls(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean;
  /** The light that is everywhere (it is less in a corner): by where. */
  ambient(x: number, y: number, z: number): V;
  /** How far off a thing darkens what it stands on (m). */
  near?: number;
}

/** How far along the segment a to b (0 to 1) it meets a box, or 2 (its ends' own surfaces do not count). */
function meets(b: Box, ax: number, ay: number, az: number, dx: number, dy: number, dz: number): number {
  let t0 = 0.004;
  let t1 = 0.996;
  for (let k = 0; k < 3; k++) {
    const o = k === 0 ? ax : k === 1 ? ay : az;
    const d = k === 0 ? dx : k === 1 ? dy : dz;
    const lo = k === 0 ? b.x0 : k === 1 ? b.y0 : b.z0;
    const hi = k === 0 ? b.x1 : k === 1 ? b.y1 : b.z1;
    if (Math.abs(d) < 1e-9) {
      if (o <= lo || o >= hi) return 2;
      continue;
    }
    let a = (lo - o) / d;
    let c = (hi - o) / d;
    if (a > c) [a, c] = [c, a];
    if (a > t0) t0 = a;
    if (c < t1) t1 = c;
    if (t0 >= t1) return 2;
  }
  return t0;
}

/** Ten ways out of a surface, about its normal (a ring low down, a ring high up, one straight): x and y across it, z out. */
const WAYS: readonly V[] = (() => {
  const out: V[] = [[0, 0, 1]];
  for (let k = 0; k < 5; k++) out.push([Math.cos(k * 1.2566) * 0.88, Math.sin(k * 1.2566) * 0.88, 0.47]);
  for (let k = 0; k < 4; k++) out.push([Math.cos(k * 1.5708 + 0.5) * 0.5, Math.sin(k * 1.5708 + 0.5) * 0.5, 0.866]);
  return out;
})();
/** Fewer will do for the corner of a mug. */
const FEW: readonly V[] = [[0, 0, 1], [0.8, 0, 0.6], [-0.4, 0.69, 0.6], [-0.4, -0.69, 0.6]];
const weigh = (l: readonly V[]) => l.reduce((s, w) => s + w[2], 0);
const WEIGHT = weigh(WAYS);
const FEW_WEIGHT = weigh(FEW);

/** Light at points of a room. */
export class RoomLight {
  /** The boxes by the metre of z they stand in, so that a point asks only the ones about it. */
  private readonly slots = new Map<number, Box[]>();

  constructor(private readonly plan: RoomPlan) {
    for (const b of plan.boxes)
      for (let k = Math.floor(b.z0); k <= Math.floor(b.z1); k++) {
        const l = this.slots.get(k);
        if (l) l.push(b);
        else this.slots.set(k, [b]);
      }
  }

  private hidden(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    if (this.plan.walls(ax, ay, az, bx, by, bz)) return true;
    const k1 = Math.floor(Math.max(az, bz));
    for (let k = Math.floor(Math.min(az, bz)); k <= k1; k++) {
      const l = this.slots.get(k);
      if (l) for (let i = 0; i < l.length; i++) if (meets(l[i]!, ax, ay, az, bx - ax, by - ay, bz - az) < 2) return true;
    }
    return false;
  }

  /** How open a short look is: 1 clear, 0.6 with something at its far end, 0 with something close. */
  private look(ax: number, ay: number, az: number, dx: number, dy: number, dz: number): number {
    let near = 2;
    const k1 = Math.floor(Math.max(az, az + dz));
    for (let k = Math.floor(Math.min(az, az + dz)); k <= k1; k++) {
      const l = this.slots.get(k);
      if (l) for (let i = 0; i < l.length; i++) near = Math.min(near, meets(l[i]!, ax, ay, az, dx, dy, dz));
    }
    if (near < 0.4) return 0;
    if (this.plan.walls(ax, ay, az, ax + dx, ay + dy, az + dz)) return this.plan.walls(ax, ay, az, ax + dx * 0.4, ay + dy * 0.4, az + dz * 0.4) ? 0 : 0.6;
    return near < 2 ? 0.6 : 1;
  }

  /** The light at (x, y, z) on a surface facing (nx, ny, nz), linear, into `out`. */
  at(x: number, y: number, z: number, nx: number, ny: number, nz: number, out: [number, number, number], few = false): void {
    const P = this.plan;
    // A hair off the surface, so that a thing does not stand in its own light.
    const ox = x + nx * 0.015;
    const oy = y + ny * 0.015;
    const oz = z + nz * 0.015;
    // How open it is hereabouts: short looks round about.
    const s = P.near ?? 0.45;
    const [tx, ty, tz] = Math.abs(ny) < 0.9 ? [nz, 0, -nx] : [1, 0, 0];
    const tl = Math.hypot(tx, ty, tz) || 1;
    const [ax, ay, az] = [tx / tl, ty / tl, tz / tl];
    const [bx, by, bz] = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
    let open = 0;
    for (const w of few ? FEW : WAYS) {
      const dx = (ax * w[0] + bx * w[1] + nx * w[2]) * s;
      const dy = (ay * w[0] + by * w[1] + ny * w[2]) * s;
      const dz = (az * w[0] + bz * w[1] + nz * w[2]) * s;
      open += w[2] * this.look(ox, oy, oz, dx, dy, dz);
    }
    open = 0.12 + (0.88 * open) / (few ? FEW_WEIGHT : WEIGHT);
    const a = P.ambient(x, y, z);
    let r = a[0] * open;
    let g = a[1] * open;
    let b = a[2] * open;
    for (const l of P.lamps) {
      const dx = l.at[0] - ox;
      const dy = l.at[1] - oy;
      const dz = l.at[2] - oz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.reach * l.reach) continue;
      const d = Math.sqrt(d2) + 1e-4;
      let f = Math.max(l.soft ? 0.25 : 0, (nx * dx + ny * dy + nz * dz) / d);
      if (f <= 0) continue;
      if (l.dir) {
        const c = -(dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]) / d;
        const c0 = l.from ?? 0;
        const c1 = l.whole ?? 0.6;
        if (c <= c0) continue;
        f *= Math.min(1, (c - c0) / (c1 - c0));
      }
      if (!l.soft && this.hidden(ox, oy, oz, l.at[0], l.at[1], l.at[2])) continue;
      const edge = 1 - d / l.reach;
      f *= Math.min(1, edge * 3) / (1 + d2 / (l.r * l.r));
      if (l.soft) f *= open;
      r += l.colour[0] * f;
      g += l.colour[1] * f;
      b += l.colour[2] * f;
    }
    out[0] = r;
    out[1] = g;
    out[2] = b;
  }

  /** Light a geometry's own corners (its colours are scaled). A facet turned from every lamp keeps the room's dark. */
  shade(g: THREE.BufferGeometry, max = MOST): void {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const c = g.getAttribute('color');
    // Six corners meet at most points of a part, and each was asked for alone: once is enough.
    const known = new Map<string, [number, number, number]>();
    for (let i = 0; i < p.count; i++) {
      const key = `${Math.round(p.getX(i) * 250)},${Math.round(p.getY(i) * 250)},${Math.round(p.getZ(i) * 250)},${Math.round(n.getX(i) * 4)},${Math.round(n.getY(i) * 4)},${Math.round(n.getZ(i) * 4)}`;
      let l = known.get(key);
      if (!l) {
        l = [0, 0, 0];
        this.at(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), l, true);
        known.set(key, l);
      }
      c.setXYZ(i, c.getX(i) * Math.min(max, l[0]), c.getY(i) * Math.min(max, l[1]), c.getZ(i) * Math.min(max, l[2]));
    }
  }
}

/** The brightest light the picture holds: a texel is this at its whitest. */
export const MOST = 2;

const encode = (v: number) => {
  const x = Math.min(1, Math.max(0, v / MOST));
  return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
};

/** A rectangle of a room's shell: a corner, two sides at right angles (unit) and how long they are, the way it faces. */
export interface Patch {
  o: V;
  u: V;
  v: V;
  lu: number;
  lv: number;
  n: V;
  /** The light's own share here, by where (m along u and v): wear and dirt too broad for the paint's tile. */
  wear?: (s: number, t: number) => V | number;
}

/** A room's picture of light: its patches side by side. */
export class LightSheet {
  readonly width: number;
  readonly height: number;
  private readonly places: { x: number; y: number; w: number; h: number }[] = [];

  constructor(
    private readonly patches: readonly Patch[],
    readonly perMetre = 12,
    width = 640,
  ) {
    this.width = width;
    // The first corner is plain light (white()): then the patches in rows, in their own order.
    let x = 5;
    let y = 0;
    let row = 5;
    for (const p of patches) {
      const w = Math.min(width, Math.max(3, Math.ceil(p.lu * perMetre) + 1));
      const h = Math.max(3, Math.ceil(p.lv * perMetre) + 1);
      if (x + w > width) {
        x = 0;
        y += row;
        row = 0;
      }
      this.places.push({ x, y, w, h });
      x += w;
      row = Math.max(row, h);
    }
    this.height = Math.ceil((y + row) / 4) * 4;
  }

  /** Where in the picture the point `s` m along patch `i`'s u and `t` along its v is. */
  uv(i: number, s: number, t: number): [number, number] {
    const q = this.places[i]!;
    const p = this.patches[i]!;
    const cl = (v: number) => Math.min(1, Math.max(0, v));
    return [(q.x + 0.5 + cl(s / p.lu) * (q.w - 1)) / this.width, (q.y + 0.5 + cl(t / p.lv) * (q.h - 1)) / this.height];
  }

  /** Where patch `i` is in the picture (texels). */
  place(i: number): { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
    return this.places[i]!;
  }

  /** The texel of plain light: what is lit at its corners is pointed at it. */
  white(): [number, number] {
    return [2 / this.width, 2 / this.height];
  }

  paint(light: RoomLight): THREE.DataTexture {
    const W = this.width;
    const data = new Uint8Array(W * this.height * 4).fill(255);
    const one = encode(1);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) data.set([one, one, one, 255], (y * W + x) * 4);
    const l: [number, number, number] = [0, 0, 0];
    this.patches.forEach((p, i) => {
      const q = this.places[i]!;
      for (let y = 0; y < q.h; y++)
        for (let x = 0; x < q.w; x++) {
          // (Kept a little in from the edges, or a wall's foot is in the floor.)
          const s = Math.min(p.lu - 0.02, Math.max(0.02, (p.lu * x) / (q.w - 1)));
          const t = Math.min(p.lv - 0.02, Math.max(0.02, (p.lv * y) / (q.h - 1)));
          light.at(p.o[0] + p.u[0] * s + p.v[0] * t, p.o[1] + p.u[1] * s + p.v[1] * t, p.o[2] + p.u[2] * s + p.v[2] * t, p.n[0], p.n[1], p.n[2], l);
          const k = p.wear?.(s, t) ?? 1;
          const at = ((q.y + y) * W + q.x + x) * 4;
          data[at] = encode(l[0] * (typeof k === 'number' ? k : k[0]));
          data[at + 1] = encode(l[1] * (typeof k === 'number' ? k : k[1]));
          data[at + 2] = encode(l[2] * (typeof k === 'number' ? k : k[2]));
        }
    });
    const tex = new THREE.DataTexture(data, W, this.height, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return shared(tex);
  }
}

/**
 * No sun indoors. The shadow map is coarse and a hull is thin, so stripes of the sun lay on the walls below decks; and
 * it was its gleam, not its colour, which the share of the day (`sky`) does not touch.
 */
const NO_SUN = `#include <lights_fragment_end>
	reflectedLight.directDiffuse *= 0.0;
	reflectedLight.directSpecular *= 0.0;`;

/**
 * The paint of a room lit by its own light: the colour (the sheet's paint times the corner's) times the light. `sky` is
 * the share of the day outside that reaches it as well: very little, or a cabin at dusk is as blue as the river.
 */
export function roomMaterial(map: THREE.Texture | null, light: THREE.Texture, glow = 1, sky = 0.12, rough = 0.88): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: rough, metalness: 0, emissive: new THREE.Color(0xffffff), emissiveIntensity: glow });
  m.onBeforeCompile = (shader) => {
    shader.uniforms['uRoomLight'] = { value: light };
    shader.uniforms['uRoomSky'] = { value: sky };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aRoomUv;\nvarying vec2 vRoomUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRoomUv = aRoomUv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uRoomLight;\nuniform float uRoomSky;\nvarying vec2 vRoomUv;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n\tdiffuseColor.rgb *= texture2D( uRoomLight, vRoomUv ).rgb * ${MOST.toFixed(1)};\n\ttotalEmissiveRadiance *= diffuseColor.rgb;\n\tdiffuseColor.rgb *= uRoomSky;`)
      .replace('#include <lights_fragment_end>', NO_SUN);
  };
  m.customProgramCacheKey = () => 'room-2';
  return m;
}

/** A room's shell as it is laid: its patches, and the triangles on them (each corner knows its place on its patch). */
export class Shell {
  readonly patches: Patch[] = [];
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly on: number[] = [];

  /** How many corners it has. */
  get count(): number {
    return this.on.length / 3;
  }

  patch(p: Patch): number {
    return this.patches.push(p) - 1;
  }

  private corner(i: number, s: number, t: number, uv: readonly [number, number]): void {
    const p = this.patches[i]!;
    for (let k = 0; k < 3; k++) this.pos.push(p.o[k]! + p.u[k]! * s + p.v[k]! * t);
    this.nor.push(...p.n);
    this.uv.push(...uv);
    this.on.push(i, s, t);
  }

  /** A triangle on patch `i`: three corners (s, t) with their places on the paint, turned to face the way the patch does. */
  tri(i: number, c: readonly (readonly [number, number])[], uv: (s: number, t: number) => readonly [number, number]): void {
    const p = this.patches[i]!;
    const [a, b, d] = c as [readonly [number, number], readonly [number, number], readonly [number, number]];
    const turn = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    const cx = p.u[1] * p.v[2] - p.u[2] * p.v[1];
    const cy = p.u[2] * p.v[0] - p.u[0] * p.v[2];
    const cz = p.u[0] * p.v[1] - p.u[1] * p.v[0];
    const out = turn * (cx * p.n[0] + cy * p.n[1] + cz * p.n[2]) > 0;
    for (const q of out ? [a, b, d] : [a, d, b]) this.corner(i, q[0], q[1], uv(q[0], q[1]));
  }

  /** The rectangle s0..s1 by t0..t1 of patch `i`. */
  rect(i: number, s0: number, s1: number, t0: number, t1: number, uv: (s: number, t: number) => readonly [number, number]): void {
    this.tri(i, [[s0, t0], [s1, t0], [s1, t1]], uv);
    this.tri(i, [[s0, t0], [s1, t1], [s0, t1]], uv);
  }

  /** The shell and what stands in the room (lit at its corners already) as one geometry, with its places in the light. */
  join(sheet: LightSheet, rest: THREE.BufferGeometry): THREE.BufferGeometry {
    const out = new THREE.BufferGeometry();
    const mine: Record<string, number[]> = { position: this.pos, normal: this.nor, color: new Array<number>(this.pos.length).fill(1), uv: this.uv };
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]] as const) {
      const b = rest.getAttribute(name).array as Float32Array;
      const c = new Float32Array(mine[name]!.length + b.length);
      c.set(mine[name]!);
      c.set(b, mine[name]!.length);
      out.setAttribute(name, new THREE.BufferAttribute(c, size));
    }
    const n = this.on.length / 3;
    const uv = new Float32Array((n + rest.getAttribute('position').count) * 2);
    for (let i = 0; i < n; i++) uv.set(sheet.uv(this.on[i * 3]!, this.on[i * 3 + 1]!, this.on[i * 3 + 2]!), i * 2);
    const white = sheet.white();
    for (let i = n * 2; i < uv.length; i += 2) uv.set(white, i);
    out.setAttribute('aRoomUv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere();
    rest.dispose();
    return out;
  }
}

/** Two plain geometries (Mesher's) as one. */
export function joinPlain(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]] as const) {
    const [p, q] = [a, b].map((g) => g.getAttribute(name).array as Float32Array) as [Float32Array, Float32Array];
    const c = new Float32Array(p.length + q.length);
    c.set(p);
    c.set(q, p.length);
    out.setAttribute(name, new THREE.BufferAttribute(c, size));
  }
  a.dispose();
  b.dispose();
  return out;
}

/** Cut a geometry's triangles until no side is longer than `most` (m), so that light laid at its corners has somewhere to fall. */
export function cutFine(g: THREE.BufferGeometry, most: number): THREE.BufferGeometry {
  // A corner as eleven numbers: place, facing, colour, paint.
  const [P, N, C, U] = (['position', 'normal', 'color', 'uv'] as const).map((n) => g.getAttribute(n).array as Float32Array) as [Float32Array, Float32Array, Float32Array, Float32Array];
  const out: [number[], number[], number[], number[]] = [[], [], [], []];
  type Corner = number[];
  const read = (i: number): Corner => [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!, N[i * 3]!, N[i * 3 + 1]!, N[i * 3 + 2]!, C[i * 3]!, C[i * 3 + 1]!, C[i * 3 + 2]!, U[i * 2]!, U[i * 2 + 1]!];
  const mid = (a: Corner, b: Corner): Corner => a.map((v, j) => (v + b[j]!) / 2);
  const len = (a: Corner, b: Corner) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
  const lay = (c: Corner) => {
    out[0].push(c[0]!, c[1]!, c[2]!);
    out[1].push(c[3]!, c[4]!, c[5]!);
    out[2].push(c[6]!, c[7]!, c[8]!);
    out[3].push(c[9]!, c[10]!);
  };
  const put = (a: Corner, b: Corner, c: Corner, deep: number): void => {
    const [ab, bc, ca] = [len(a, b), len(b, c), len(c, a)];
    const top = Math.max(ab, bc, ca);
    // A sliver (a rod's side) is not cut: its light changes along it, and nobody sees how.
    if (top <= most || deep > 7 || Math.min(ab, bc, ca) < 0.05) {
      lay(a);
      lay(b);
      lay(c);
      return;
    }
    const [p, q, r] = top === ab ? [a, b, c] : top === bc ? [b, c, a] : [c, a, b];
    const m = mid(p, q);
    put(p, m, r, deep + 1);
    put(m, q, r, deep + 1);
  };
  const far = (i: number, j: number) => Math.abs(P[i * 3]! - P[j * 3]!) + Math.abs(P[i * 3 + 1]! - P[j * 3 + 1]!) + Math.abs(P[i * 3 + 2]! - P[j * 3 + 2]!) > most;
  const keep = (i: number) => {
    for (let k = i * 3; k < i * 3 + 3; k++) {
      out[0].push(P[k]!);
      out[1].push(N[k]!);
      out[2].push(C[k]!);
    }
    out[3].push(U[i * 2]!, U[i * 2 + 1]!);
  };
  for (let i = 0; i * 3 + 8 < P.length; i += 3) {
    if (far(i, i + 1) || far(i + 1, i + 2) || far(i + 2, i)) put(read(i), read(i + 1), read(i + 2), 0);
    else for (let k = i; k < i + 3; k++) keep(k);
  }
  const r = new THREE.BufferGeometry();
  (['position', 'normal', 'color', 'uv'] as const).forEach((n, k) => r.setAttribute(n, new THREE.Float32BufferAttribute(out[k]!, n === 'uv' ? 2 : 3)));
  g.dispose();
  return r;
}

/** Light a room: its shell to the picture of light, its things at their corners (`glass` glows already), and all of it as one. */
export function lightRoom(shell: Shell, things: THREE.BufferGeometry, glass: THREE.BufferGeometry, light: RoomLight, perMetre: number, width: number, fine = 0.7): { geometry: THREE.BufferGeometry; sheet: THREE.DataTexture; white: [number, number] } {
  const sheet = new LightSheet(shell.patches, perMetre, width);
  const rest = cutFine(things, fine);
  light.shade(rest);
  return { geometry: shell.join(sheet, joinPlain(rest, glass)), sheet: sheet.paint(light), white: sheet.white() };
}

/** Give a geometry that glows, or was lit by hand, the texel of plain light. */
export function plainLight(g: THREE.BufferGeometry, white: readonly [number, number]): THREE.BufferGeometry {
  const n = g.getAttribute('position').count;
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) uv.set(white, i * 2);
  g.setAttribute('aRoomUv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Light for the people in a room (rig.ts RIG_LAMP.along) at `n` places: the mean over a few points about each and all ways round. */
export function lightAlong(light: RoomLight, n: number, about: (k: number) => readonly V[]): THREE.Vector3[] {
  const l: [number, number, number] = [0, 0, 0];
  return Array.from({ length: n }, (_, i) => {
    const v = new THREE.Vector3();
    const at = about((i + 0.5) / n);
    for (const p of at)
      for (const f of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const) {
        light.at(p[0], p[1], p[2], f[0], f[1], f[2], l);
        v.x += l[0];
        v.y += l[1];
        v.z += l[2];
      }
    // (A figure's own shading takes a third of it off again: rig.ts, rigUp.)
    return v.multiplyScalar(1.5 / (at.length * 5));
  });
}

// ------------------------------------------------------------------ a room with a window

/**
 * A room that has the day in it as well as lamps, in the fixed scenery: its light is worked out twice, once for the lamps
 * and once for a whole clear day at its openings, and the day's share is turned up and down with the day outside
 * (`day`). It is worked out in small jobs (`work`), because the town is built with the page and nobody is near yet: until
 * they are done the room is evenly lit.
 */
export class DayRoom {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  /** The day at the openings: its colour, linear, times how bright it is. */
  readonly day = { value: new THREE.Vector3(1, 1, 1) };
  private readonly tex: THREE.DataTexture;
  private readonly lit: { geometry: THREE.BufferGeometry; attribute: THREE.BufferAttribute; from: number }[] = [];
  private readonly jobs: (() => void)[] = [];
  private readonly sheet: LightSheet;

  /** `things` and `glass` stand still; what moves is given to `part`. `paint` is the room's paint, a job a picture. */
  constructor(
    private readonly shell: Shell,
    things: THREE.BufferGeometry,
    private readonly lamps: RoomLight,
    private readonly sky: RoomLight,
    map: THREE.Texture | null,
    paint: readonly (() => void)[],
    perMetre: number,
    width: number,
  ) {
    this.sheet = new LightSheet(shell.patches, perMetre, width);
    const data = new Uint8Array(width * this.sheet.height * 4).fill(110);
    for (let y = 0; y < 5; y++) data.fill(0, y * width * 4, (y * width + 5) * 4);
    this.tex = shared(new THREE.DataTexture(data, width, this.sheet.height, THREE.RGBAFormat));
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
    const own = shell.count;
    this.geometry = shell.join(this.sheet, things);
    this.light(this.geometry, own);
    this.material = dayMaterial(map, this.tex, this.day);
    for (const p of paint) this.jobs.push(p);
    if (paint.length && map) this.jobs.push(() => (map.needsUpdate = true));
    shell.patches.forEach((_, i) => this.jobs.push(() => this.lay(i)));
  }

  /**
   * A part that is moved by itself, lit where it stands now (its geometry in the room's own frame). (oddments) `own`: the
   * room's light with other boxes in its way, for a part whose skin is inside the box that stands for it.
   */
  part(g: THREE.BufferGeometry, own?: { lamps: RoomLight; sky: RoomLight }): THREE.BufferGeometry {
    plainLight(g, this.sheet.white());
    this.light(g, 0, own);
    return g;
  }

  /** The corners of `g` from `from` on are lit one by one, whatever part of them is a lamp's glass (coloured over 1) apart. */
  private light(g: THREE.BufferGeometry, from: number, by: { lamps: RoomLight; sky: RoomLight } = { lamps: this.lamps, sky: this.sky }): void {
    const n = g.getAttribute('position').count;
    const a = new Float32Array(n * 4);
    for (let i = from; i < n; i++) a.set([0.2, 0.2, 0.2, 0.2], i * 4);
    const attribute = new THREE.BufferAttribute(a, 4);
    g.setAttribute('aLit', attribute);
    this.lit.push({ geometry: g, attribute, from });
    // (The places are read as the geometry is now: a part moved into its own frame afterwards keeps its light.)
    const p = (g.getAttribute('position').array as Float32Array).slice();
    const q = (g.getAttribute('normal').array as Float32Array).slice();
    const c = g.getAttribute('color');
    const [l, d]: [[number, number, number], [number, number, number]] = [[0, 0, 0], [0, 0, 0]];
    for (let i0 = from; i0 < n; i0 += 300)
      this.jobs.push(() => {
        const known = new Map<string, readonly number[]>();
        for (let i = i0; i < Math.min(n, i0 + 300); i++) {
          const k = i * 3;
          if (Math.max(c.getX(i), c.getY(i)) > 1) {
            a.set([1, 1, 1, 0], i * 4);
            continue;
          }
          const key = `${Math.round(p[k]! * 200)},${Math.round(p[k + 1]! * 200)},${Math.round(p[k + 2]! * 200)},${Math.round(q[k]! * 4)},${Math.round(q[k + 1]! * 4)},${Math.round(q[k + 2]! * 4)}`;
          let v = known.get(key);
          if (!v) {
            by.lamps.at(p[k]!, p[k + 1]!, p[k + 2]!, q[k]!, q[k + 1]!, q[k + 2]!, l, true);
            by.sky.at(p[k]!, p[k + 1]!, p[k + 2]!, q[k]!, q[k + 1]!, q[k + 2]!, d, true);
            known.set(key, (v = [Math.min(MOST, l[0]), Math.min(MOST, l[1]), Math.min(MOST, l[2]), Math.min(MOST, d[0])]));
          }
          a.set(v, i * 4);
        }
        attribute.needsUpdate = true;
      });
  }

  private lay(i: number): void {
    const q = this.sheet.place(i);
    const p = this.shell.patches[i]!;
    const data = this.tex.image.data as Uint8Array;
    const [l, d]: [[number, number, number], [number, number, number]] = [[0, 0, 0], [0, 0, 0]];
    for (let y = 0; y < q.h; y++)
      for (let x = 0; x < q.w; x++) {
        const s = Math.min(p.lu - 0.02, Math.max(0.02, (p.lu * x) / (q.w - 1)));
        const t = Math.min(p.lv - 0.02, Math.max(0.02, (p.lv * y) / (q.h - 1)));
        const [px, py, pz] = [0, 1, 2].map((k) => p.o[k]! + p.u[k]! * s + p.v[k]! * t) as [number, number, number];
        this.lamps.at(px, py, pz, p.n[0], p.n[1], p.n[2], l);
        this.sky.at(px, py, pz, p.n[0], p.n[1], p.n[2], d);
        data.set([encode(l[0]), encode(l[1]), encode(l[2]), Math.round(255 * Math.sqrt(Math.min(1, d[0] / MOST)))], ((q.y + y) * this.sheet.width + q.x + x) * 4);
      }
    this.tex.needsUpdate = true;
  }

  get ready(): boolean {
    return this.jobs.length === 0;
  }

  /** Do some of what is left, for about `ms` thousandths of a second (all of it if none is given). */
  work(ms = Infinity): void {
    const end = performance.now() + ms;
    while (this.jobs.length && performance.now() < end) this.jobs.shift()!();
  }
}

/** The paint of a DayRoom: as roomMaterial, with the day's share of the light in the picture's fourth figure. */
function dayMaterial(map: THREE.Texture | null, light: THREE.Texture, day: { value: THREE.Vector3 }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.92, metalness: 0, emissive: new THREE.Color(0xffffff) });
  m.onBeforeCompile = (shader) => {
    shader.uniforms['uRoomLight'] = { value: light };
    shader.uniforms['uRoomDay'] = day;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aRoomUv;\nattribute vec4 aLit;\nvarying vec2 vRoomUv;\nvarying vec4 vRoomLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRoomUv = aRoomUv;\n\tvRoomLit = aLit;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uRoomLight;\nuniform vec3 uRoomDay;\nvarying vec2 vRoomUv;\nvarying vec4 vRoomLit;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
	vec4 roomTex = texture2D( uRoomLight, vRoomUv );
	diffuseColor.rgb *= roomTex.rgb * ${MOST.toFixed(1)} + vRoomLit.rgb + ( roomTex.a * roomTex.a * ${MOST.toFixed(1)} + vRoomLit.a ) * uRoomDay;
	totalEmissiveRadiance *= diffuseColor.rgb;
	diffuseColor.rgb *= 0.06;`,
      )
      .replace('#include <lights_fragment_end>', NO_SUN);
  };
  m.customProgramCacheKey = () => 'room-day-2';
  return shared(m);
}
