import * as THREE from 'three';
import { KIT_CLOSE_EYE, Kit, kitMaterial } from '../landmarks';
import { castOnlyInto } from '../shadowCull';

/**
 * Gull Britannia: (fronts) the landmarks' near level. What gives a front its depth from a gull's height (an architrave
 * that stands out round its glass, the glazing bars before it, a sill with a drip, a door's panels and its knocker, a
 * railing's balusters, a lamp on its bracket) is a centimetre or two of moulding: from the harbour it is under a pixel,
 * and drawn there it would shimmer and cost every eye in the town. So a builder draws it into its kit's `close` kit
 * beside the flat front it has always drawn, and this level keeps those pieces in squares of 5 m and draws the squares
 * about the camera, nearest first, until the preset's triangles are spent. The last metres of the range are dissolved,
 * so nothing pops, and where the triangles run out first it is the range that shrinks. Drawing only: the group hangs
 * under `near-things`, which the bake and the water's mirror leave out.
 */

/** How far the near level is drawn (m), at most how many triangles of it, and how many of those (the nearest) cast a shadow, by preset. */
export const CLOSE = { high: { reach: 62, triangles: 29_000, cast: 8_000 }, low: { reach: 40, triangles: 14_500, cast: 0 } } as const;
const CELL = 5;
/** The last metres of the range, over which a piece is dissolved. */
export const CLOSE_FADE_M = 4;

interface Square {
  /** Made when the camera first comes within reach of it: there are some three hundred, and few are ever seen. */
  mesh?: THREE.Mesh;
  /** Its triangles in the kit's lists, until then. */
  tris?: number[];
  triangles: number;
  x: number;
  y: number;
  z: number;
  r: number;
  d: number;
}

export class CloseLevel {
  readonly group = new THREE.Group();
  /** What is drawn now, for the tests and the tools. */
  drawn = { squares: 0, triangles: 0, reach: 0 };
  /** Every triangle there is. */
  readonly triangles: number;
  readonly squares: Square[] = [];
  private readonly cap: { reach: number; triangles: number; cast: number };
  private readonly material = kitMaterial(true);
  /** The kit's triangles, kept small, for the squares not made yet. */
  private readonly from: { pos: Float32Array; nor: Int8Array; col: Float32Array; face: Uint8Array };
  private readonly last = new THREE.Vector3(NaN, NaN, NaN);
  /** For the tools' comparisons: nothing of it drawn. */
  away = false;

  constructor(kit: Kit, private readonly low: boolean) {
    this.from = { pos: Float32Array.from(kit.pos), nor: Int8Array.from(kit.nor, (v) => Math.round(v * 127)), col: Float32Array.from(kit.col), face: Uint8Array.from(kit.face) };
    this.cap = low ? CLOSE.low : CLOSE.high;
    this.group.name = 'fronts-near';
    const n = kit.pos.length / 9;
    this.triangles = n;
    const cells = new Map<string, number[]>();
    for (let t = 0; t < n; t++) {
      const k = `${Math.floor(kit.pos[t * 9]! / CELL)},${Math.floor(kit.pos[t * 9 + 2]! / CELL)}`;
      const l = cells.get(k);
      if (l) l.push(t);
      else cells.set(k, [t]);
    }
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    for (const tris of cells.values()) {
      box.makeEmpty();
      for (const t of tris) for (let k = 0; k < 9; k += 3) box.expandByPoint(p.set(kit.pos[t * 9 + k]!, kit.pos[t * 9 + k + 1]!, kit.pos[t * 9 + k + 2]!));
      const s = box.getBoundingSphere(new THREE.Sphere());
      this.squares.push({ tris, triangles: tris.length, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, d: 0 });
    }
    this.herald();
  }

  /**
   * One triangle, never drawn: what compiles every shader before the title finds this level's there, and the sun sets its
   * material up for the shadows, so that the first square made in flight waits for neither.
   */
  private herald(): void {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(9), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(3), 1));
    const m = new THREE.Mesh(g, this.material);
    m.name = 'fronts-near';
    m.visible = false;
    m.receiveShadow = true;
    m.castShadow = !this.low;
    this.group.add(m);
  }

  private make(s: Square): THREE.Mesh {
    const kit = this.from;
    const tris = s.tris!;
    const pos = new Float32Array(tris.length * 9);
    const nor = new Int8Array(tris.length * 9);
    const col = new Float32Array(tris.length * 9);
    const face = new Float32Array(tris.length * 3);
    tris.forEach((t, i) => {
      for (let k = 0; k < 9; k++) {
        pos[i * 9 + k] = kit.pos[t * 9 + k]!;
        nor[i * 9 + k] = kit.nor[t * 9 + k]!;
        col[i * 9 + k] = kit.col[t * 9 + k]!;
      }
      for (let k = 0; k < 3; k++) face[i * 3 + k] = kit.face[t * 3 + k]!;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aFace', new THREE.BufferAttribute(face, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(s.x, s.y, s.z), s.r);
    const mesh = new THREE.Mesh(g, this.material);
    mesh.name = 'fronts-near';
    mesh.receiveShadow = true;
    if (!this.low) castOnlyInto(mesh, 0b001);
    this.group.add(mesh);
    s.tris = undefined;
    return (s.mesh = mesh);
  }

  /** `eye` in the fixed scenery's frame (metres above datum). */
  update(eye: THREE.Vector3): void {
    if (this.away) {
      for (const s of this.squares) if (s.mesh) s.mesh.visible = false;
      this.last.set(NaN, NaN, NaN);
      this.drawn = { squares: 0, triangles: 0, reach: 0 };
      return;
    }
    const near = KIT_CLOSE_EYE.value;
    near.x = eye.x;
    near.y = eye.y;
    near.z = eye.z;
    if (eye.distanceToSquared(this.last) < 0.25) return;
    this.last.copy(eye);
    const inReach: Square[] = [];
    for (const s of this.squares) {
      if (s.mesh) s.mesh.visible = false;
      s.d = Math.max(0, Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z) - s.r);
      if (s.d < this.cap.reach) inReach.push(s);
    }
    inReach.sort((a, b) => a.d - b.d);
    let triangles = 0;
    let squares = 0;
    let reach = this.cap.reach;
    for (const s of inReach) {
      if (triangles + s.triangles > this.cap.triangles && squares) {
        reach = Math.min(reach, s.d);
        break;
      }
      triangles += s.triangles;
      squares++;
      const mesh = s.mesh ?? this.make(s);
      mesh.visible = true;
      mesh.castShadow = triangles <= this.cap.cast;
    }
    near.w = reach;
    this.drawn = { squares, triangles, reach };
  }
}

/**
 * Pieces of one colour on a front, gathered and added at once: `x` along, `y` up and `z` out of the wall, in the frame a
 * matrix gives them. A box has no back; its foot only when asked.
 */
export class Bits {
  private readonly pos: number[] = [];

  quad(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): this {
    this.pos.push(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, c[0]!, c[1]!, c[2]!, a[0]!, a[1]!, a[2]!, c[0]!, c[1]!, c[2]!, d[0]!, d[1]!, d[2]!);
    return this;
  }
  /** From (x0, y0) to (x1, y1), z0 to z1 out. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, foot = false): this {
    if (x1 <= x0 || y1 <= y0) return this;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
      .quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
      .quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
      .quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (foot) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }
  /** A box that stands between two others (a stile, an upright bar): its face and two sides. */
  post(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): this {
    if (x1 <= x0 || y1 <= y0) return this;
    return this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
      .quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
      .quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  }
  /** One that lies between two others (a level bar): its face, its top and its foot. */
  rail(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): this {
    if (x1 <= x0 || y1 <= y0) return this;
    return this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
      .quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
      .quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }
  /** An architrave `t` wide round an opening: jambs and head (and foot), its inner edge seen as the reveal. */
  frame(x0: number, x1: number, y0: number, y1: number, t: number, z0: number, z1: number, foot = false): this {
    this.box(x0 - t, x0, y0 - (foot ? t : 0), y1, z0, z1).box(x1, x1 + t, y0 - (foot ? t : 0), y1, z0, z1).box(x0 - t, x1 + t, y1, y1 + t, z0, z1, true);
    if (foot) this.box(x0, x1, y0 - t, y0, z0, z1);
    return this;
  }
  /** Glazing bars over a light: `nx` panes across and `ny` up, `t` thick. */
  bars(x0: number, x1: number, y0: number, y1: number, nx: number, ny: number, t: number, z0: number, z1: number): this {
    for (let i = 1; i < nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx;
      this.post(x - t / 2, x + t / 2, y0, y1, z0, z1);
    }
    for (let j = 1; j < ny; j++) {
      const y = y0 + ((y1 - y0) * j) / ny;
      this.rail(x0, x1, y - t / 2, y + t / 2, z0, z1);
    }
    return this;
  }
  /** A moulding along a curve or a rake (points in x, y), `t` across it. */
  run(pts: readonly (readonly [number, number])[], t: number, z0: number, z1: number): this {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1]!;
      const [bx, by] = pts[i]!;
      const l = Math.hypot(bx - ax, by - ay);
      if (l < 1e-4) continue;
      const nx = (-(by - ay) / l) * (t / 2);
      const ny = ((bx - ax) / l) * (t / 2);
      this.quad([ax - nx, ay - ny, z1], [bx - nx, by - ny, z1], [bx + nx, by + ny, z1], [ax + nx, ay + ny, z1])
        .quad([ax + nx, ay + ny, z1], [bx + nx, by + ny, z1], [bx + nx, by + ny, z0], [ax + nx, ay + ny, z0])
        .quad([bx - nx, by - ny, z1], [ax - nx, ay - ny, z1], [ax - nx, ay - ny, z0], [bx - nx, by - ny, z0]);
    }
    return this;
  }
  /** A flat line along points, `t` across it, at `z` out. */
  line(pts: readonly (readonly [number, number])[], t: number, z: number): this {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1]!;
      const [bx, by] = pts[i]!;
      const l = Math.hypot(bx - ax, by - ay) || 1;
      const nx = (-(by - ay) / l) * (t / 2);
      const ny = ((bx - ax) / l) * (t / 2);
      this.quad([ax - nx, ay - ny, z], [bx - nx, by - ny, z], [bx + nx, by + ny, z], [ax + nx, ay + ny, z]);
    }
    return this;
  }
  /** An upright or a level bar of `n` sides between two points, `r` thick, with no ends. */
  rod(a: readonly [number, number, number], b: readonly [number, number, number], r: number, n = 4, r1 = r): this {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const s = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const p = new THREE.Vector3().crossVectors(d, s).normalize();
    const q = new THREE.Vector3().crossVectors(d, p);
    const at = (c: readonly number[], k: number, rr: number) => {
      const t = ((k + 0.5) / n) * Math.PI * 2;
      const x = Math.cos(t) * rr;
      const y = Math.sin(t) * rr;
      return [c[0]! + p.x * x + q.x * y, c[1]! + p.y * x + q.y * y, c[2]! + p.z * x + q.z * y];
    };
    for (let k = 0; k < n; k++) this.quad(at(a, k, r), at(a, k + 1, r), at(b, k + 1, r1), at(b, k, r1));
    return this;
  }
  /** A round boss (a knob, a finial's ball). */
  ball(x: number, y: number, z: number, r: number): this {
    const g = new THREE.OctahedronGeometry(r).getAttribute('position');
    for (let i = 0; i < g.count; i++) this.pos.push(g.getX(i) + x, g.getY(i) + y, g.getZ(i) + z);
    return this;
  }
  add(kit: Kit | undefined, m: THREE.Matrix4, hex: number): void {
    if (!kit || !this.pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    kit.add(g, m, hex);
  }
}
