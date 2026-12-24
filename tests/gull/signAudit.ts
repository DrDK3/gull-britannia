/**
 * Every sign, measured without a browser (docs/signs.md; tests/gull/signsFit.test.ts). A stand-in canvas writes down
 * every word the game's own painters paint, with the widths of real letterforms (signFonts.json, measured in the
 * browser by tools/signs/fonts.cjs), and `readSigns` finds each word again on the mesh that wears its canvas: where it
 * is in the world, how large, how much squeezed, which way round, how far inside its field, and what is behind it and
 * before it.
 */
import * as THREE from 'three';
import FONTS from './signFonts.json';

/** Per font (style, weight, family): the middle's height over the baseline, then each character's advance, ascent and descent, in ems. */
type FontTable = Record<string, { mid: number; ch: Record<string, [number, number, number]> }>;
const TABLE = FONTS as unknown as FontTable;

/** Fonts and characters asked for that the table has not (tools/signs/fonts.cjs measures them). */
export const missing = new Map<string, Set<string>>();

export interface Font {
  key: string;
  px: number;
}

export function parseFont(font: string): Font {
  const m = /^\s*(.*?)(\d+(?:\.\d+)?)px\s+(.*)$/.exec(font);
  if (!m) return { key: `normal 400|${font}`, px: 10 };
  const pre = m[1]!.toLowerCase();
  const w = /\b([1-9]00)\b/.exec(pre)?.[1] ?? (/bold/.test(pre) ? '700' : '400');
  return { key: `${/italic/.test(pre) ? 'italic' : 'normal'} ${w}|${m[3]!.replace(/'/g, '"').trim()}`, px: Number(m[2]) };
}

/** All advances times this: a player's font may be wider than the one measured. */
export const WIDER = { k: 1 };

export function measure(font: string, text: string, spacing = 0): { w: number; asc: number; desc: number; mid: number } {
  const f = parseFont(font);
  const t = TABLE[f.key];
  let w = 0;
  let asc = 0;
  let desc = 0;
  for (const c of text) {
    const g = t?.ch[c];
    if (!g) {
      let s = missing.get(f.key);
      if (!s) missing.set(f.key, (s = new Set()));
      s.add(c);
    }
    const [a, u, d] = g ?? [0.7, 0.72, 0];
    w += a * f.px * WIDER.k + spacing;
    asc = Math.max(asc, u * f.px);
    desc = Math.max(desc, d * f.px);
  }
  return { w, asc, desc, mid: (t?.mid ?? 0.35) * f.px };
}

/** A word as painted: its ink's four corners on its canvas (px: bottom left, bottom right, top right, top left as read). */
export interface Word {
  text: string;
  font: string;
  c: [number, number][];
  /** The letters' height over their own size, and their width over theirs: 1 and 1 when neither squeezed nor stretched. */
  squeeze: number;
  /** Capitals' height on the canvas (px). */
  cap: number;
  /** The clip it was painted under (x0, y0, x1, y1), and whether it is an outline only. */
  clip?: [number, number, number, number];
  stroke: boolean;
}

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];

export class StandInCanvas {
  width = 300;
  height = 150;
  style = {};
  readonly words: Word[] = [];
  private ctx?: unknown;
  getContext(): unknown {
    return (this.ctx ??= context(this));
  }
  toDataURL(): string {
    return '';
  }
  addEventListener(): void {}
}

function context(canvas: StandInCanvas): unknown {
  const init = () => ({ font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', letterSpacing: '0px', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, m: [1, 0, 0, 1, 0, 0] as M, clip: undefined as [number, number, number, number] | undefined });
  let s = init();
  const stack: (typeof s)[] = [];
  let path: [number, number][] = [];
  const at = (x: number, y: number): [number, number] => [s.m[0] * x + s.m[2] * y + s.m[4], s.m[1] * x + s.m[3] * y + s.m[5]];
  const word = (text: string, x: number, y: number, maxW: number | undefined, stroke: boolean) => {
    text = String(text);
    if (!text.trim()) return;
    const k = measure(s.font, text, parseFloat(s.letterSpacing) || 0);
    const squeeze = maxW !== undefined && k.w > maxW ? maxW / k.w : 1;
    const w = k.w * squeeze;
    const x0 = s.textAlign === 'center' ? x - w / 2 : s.textAlign === 'right' || s.textAlign === 'end' ? x - w : x;
    const base = s.textBaseline === 'middle' ? y + k.mid : s.textBaseline === 'top' ? y + 0.8 * parseFont(s.font).px : y;
    const c = [at(x0, base + k.desc), at(x0 + w, base + k.desc), at(x0 + w, base - k.asc), at(x0, base - k.asc)];
    const along = Math.hypot(s.m[0], s.m[1]);
    const up = Math.hypot(s.m[2], s.m[3]);
    canvas.words.push({ text, font: s.font, c, squeeze: (squeeze * along) / up, cap: measure(s.font, 'H').asc * up, clip: s.clip, stroke });
  };
  const own: Record<string, unknown> = {
    canvas,
    save: () => void stack.push({ ...s, m: [...s.m] as M }),
    restore: () => void (s = stack.pop() ?? s),
    translate: (x: number, y: number) => void (s.m = mul(s.m, [1, 0, 0, 1, x, y])),
    scale: (x: number, y: number) => void (s.m = mul(s.m, [x, 0, 0, y, 0, 0])),
    rotate: (a: number) => void (s.m = mul(s.m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0])),
    transform: (...m: number[]) => void (s.m = mul(s.m, m as unknown as M)),
    setTransform: (...m: number[]) => void (s.m = m.length === 6 ? (m as unknown as M) : [1, 0, 0, 1, 0, 0]),
    resetTransform: () => void (s.m = [1, 0, 0, 1, 0, 0]),
    beginPath: () => void (path = []),
    rect: (x: number, y: number, w: number, h: number) => void path.push(at(x, y), at(x + w, y + h)),
    clip: (rule?: string) => {
      if (rule || path.length !== 2) return;
      const [[ax, ay], [bx, by]] = path as [[number, number], [number, number]];
      const b: [number, number, number, number] = [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
      s.clip = s.clip ? [Math.max(b[0], s.clip[0]), Math.max(b[1], s.clip[1]), Math.min(b[2], s.clip[2]), Math.min(b[3], s.clip[3])] : b;
    },
    measureText: (t: string) => {
      const k = measure(s.font, String(t), parseFloat(s.letterSpacing) || 0);
      return { width: k.w, actualBoundingBoxAscent: k.asc, actualBoundingBoxDescent: k.desc };
    },
    fillText: (t: string, x: number, y: number, w?: number) => word(t, x, y, w, false),
    strokeText: (t: string, x: number, y: number, w?: number) => word(t, x, y, w, true),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({ setTransform() {} }),
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
  };
  return new Proxy(own, {
    get: (o, k) => (k in o ? o[k as string] : k in s ? s[k as keyof typeof s] : () => undefined),
    set: (o, k, v) => {
      if (k in s) (s as Record<string, unknown>)[k as string] = v;
      else o[k as string] = v;
      return true;
    },
  });
}

/** Give the code a page to paint on; the function returned takes it away again. */
export function standInPage(): () => void {
  const g = globalThis as Record<string, unknown>;
  const had = g['document'];
  g['document'] = { createElement: () => new StandInCanvas(), createElementNS: () => new StandInCanvas() };
  return () => {
    if (had === undefined) delete g['document'];
    else g['document'] = had;
  };
}

// ------------------------------------------------------------------------------------------ the words in the world

export interface Sign {
  text: string;
  word: Word;
  canvas: StandInCanvas;
  mesh: string;
  /** The ink's middle, and its corners (as `Word.c`), in the world. */
  at: THREE.Vector3;
  c: THREE.Vector3[];
  /** The way it is read from, its right and its up. */
  out: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  /** The ink's width and the capitals' height (m). */
  w: number;
  cap: number;
  /** Letters' width over their own proportions (1: neither squeezed nor stretched). */
  stretch: number;
  /** Seen from its own side the letters read backwards. */
  mirrored: boolean;
  /** Seen from behind too (a two-sided material: then its back reads backwards). */
  through: boolean;
  /** Clear of the field's edge: left, right, below and above (m); less than nothing is cut off. */
  margin: [number, number, number, number];
  /** The field (m). */
  field: [number, number];
  /** Of `points`, how many are on no triangle of the piece the word is on: cut off. */
  lost: number;
  /** Points over the ink (seven along, three up), each where it is drawn (a hull and a poster column are bent), and the way out there. */
  points: { p: THREE.Vector3; out: THREE.Vector3 }[];
}

const visible = (o: THREE.Object3D): boolean => {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
};

/** Every word on every mesh under `root` that wears a stand-in canvas. */
export function readSigns(root: THREE.Object3D): Sign[] {
  root.updateMatrixWorld(true);
  const out: Sign[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !visible(mesh)) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat, mi) => {
      const map = (mat as THREE.MeshStandardMaterial).map;
      const img = map?.image as unknown;
      if (!(img instanceof StandInCanvas) || !img.words.length) return;
      const geo = mesh.geometry;
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      if (!uv) return;
      const idx = geo.index;
      const g = Array.isArray(mesh.material) ? geo.groups.filter((x) => x.materialIndex === mi) : [{ start: 0, count: idx ? idx.count : pos.count }];
      const W = img.width;
      const H = img.height;
      const flip = map!.flipY !== false;
      const tris: { p: THREE.Vector3[]; t: [number, number][] }[] = [];
      for (const { start, count } of g)
        for (let i = start; i + 2 < Math.min(start + count, idx ? idx.count : pos.count); i += 3) {
          const p: THREE.Vector3[] = [];
          const t: [number, number][] = [];
          for (let k = 0; k < 3; k++) {
            const v = idx ? idx.getX(i + k) : i + k;
            p.push(new THREE.Vector3().fromBufferAttribute(pos, v).applyMatrix4(mesh.matrixWorld));
            t.push([uv.getX(v) * W, (flip ? 1 - uv.getY(v) : uv.getY(v)) * H]);
          }
          tris.push({ p, t });
        }
      const seen = new Set<string>();
      for (const word of img.words) {
        const id = `${word.text}|${word.c.map((q) => q.map(Math.round).join()).join()}`;
        // An outline under a fill, or a second faint pass, is the same word.
        const near = `${word.text}|${Math.round(word.c[0]![0] / 8)}|${Math.round(word.c[0]![1] / 8)}`;
        if (seen.has(id) || (word.stroke && img.words.some((x) => !x.stroke && x.text === word.text && Math.abs(x.c[0]![0] - word.c[0]![0]) < 4 && Math.abs(x.c[0]![1] - word.c[0]![1]) < 4))) continue;
        if (seen.has(near)) continue;
        seen.add(id).add(near);
        const cx = word.c.reduce((a, q) => a + q[0], 0) / 4;
        const cy = word.c.reduce((a, q) => a + q[1], 0) / 4;
        for (const tr of tris) {
          const b = bary(tr.t, cx, cy);
          if (!b || b.some((x) => x < -1e-6)) continue;
          const s = place(mesh, mat, word, img, tr, tris);
          // The middle on the seam of a quad's two triangles is one sign, not two.
          if (s && !out.some((x) => x.mesh === s.mesh && x.text === s.text && x.at.distanceTo(s.at) < 1e-3 && x.out.dot(s.out) > 0.9)) out.push(s);
        }
      }
    });
  });
  return out;
}

function bary(t: [number, number][], x: number, y: number): [number, number, number] | undefined {
  const [[ax, ay], [bx, by], [cx, cy]] = t as [[number, number], [number, number], [number, number]];
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(d) < 1e-9) return undefined;
  const a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
  const b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
  return [a, b, 1 - a - b];
}

type Tri = { p: THREE.Vector3[]; t: [number, number][] };
const corner = (x: Tri, i: number) => `${x.p[i]!.x.toFixed(4)},${x.p[i]!.y.toFixed(4)},${x.p[i]!.z.toFixed(4)}`;
const byCorner = new WeakMap<Tri[], Map<string, [Tri, number][]>>();

/** The triangles joined to `tr` side by side with the picture running on across the join (400 at most). */
function joined(tr: Tri, all: Tri[]): Tri[] {
  let index = byCorner.get(all);
  if (!index) {
    byCorner.set(all, (index = new Map()));
    for (const x of all) for (let i = 0; i < 3; i++) {
      const l = index.get(corner(x, i));
      if (l) l.push([x, i]);
      else index.set(corner(x, i), [[x, i]]);
    }
  }
  const piece = new Set([tr]);
  for (const x of piece) {
    if (piece.size > 400) break;
    const shared = new Map<Tri, number>();
    for (let i = 0; i < 3; i++) for (const [y, k] of index.get(corner(x, i))!) if (!piece.has(y) && Math.hypot(y.t[k]![0] - x.t[i]![0], y.t[k]![1] - x.t[i]![1]) < 3) shared.set(y, (shared.get(y) ?? 0) + 1);
    for (const [y, n] of shared) if (n >= 2) piece.add(y);
  }
  return [...piece];
}

function place(mesh: THREE.Mesh, mat: THREE.Material, word: Word, canvas: StandInCanvas, tr: { p: THREE.Vector3[]; t: [number, number][] }, all: { p: THREE.Vector3[]; t: [number, number][] }[]): Sign | undefined {
  // World metres per pixel along x and down y, on the triangle the word's middle is on.
  const o = bary(tr.t, 0, 0)!;
  const ix = bary(tr.t, 1, 0)!;
  const iy = bary(tr.t, 0, 1)!;
  const mix = (b: number[]) => tr.p.reduce((a, p, k) => a.addScaledVector(p, b[k]!), new THREE.Vector3());
  const p0 = mix(o);
  const dx = mix(ix).sub(p0);
  const dy = mix(iy).sub(p0);
  const to = (x: number, y: number) => p0.clone().addScaledVector(dx, x).addScaledVector(dy, y);
  const c = word.c.map(([x, y]) => to(x, y));
  const at = c.reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(0.25);
  const right = c[1]!.clone().sub(c[0]!);
  const up = c[3]!.clone().sub(c[0]!);
  const w = right.length();
  const inkH = Math.hypot(word.c[3]![0] - word.c[0]![0], word.c[3]![1] - word.c[0]![1]);
  const cap = (word.cap * up.length()) / inkH;
  const inkW = Math.hypot(word.c[1]![0] - word.c[0]![0], word.c[1]![1] - word.c[0]![1]);
  const stretch = (word.squeeze * (w / inkW)) / (up.length() / inkH);
  const n = tr.p[1]!.clone().sub(tr.p[0]!).cross(tr.p[2]!.clone().sub(tr.p[0]!)).normalize();
  if (mat.side === THREE.BackSide) n.negate();
  const read = right.clone().cross(up).normalize();
  const through = mat.side === THREE.DoubleSide;
  // The field: the box, on the canvas, of the piece of the mesh the word is on (triangles joined by a side).
  const piece = joined(tr, all);
  const us = piece.flatMap((x) => x.t.map((q) => q[0]));
  const vs = piece.flatMap((x) => x.t.map((q) => q[1]));
  let [x0, x1, y0, y1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  if (word.clip) [x0, y0, x1, y1] = [Math.max(x0, word.clip[0]), Math.max(y0, word.clip[1]), Math.min(x1, word.clip[2]), Math.min(y1, word.clip[3])];
  const mx = dx.length();
  const my = dy.length();
  const xs = word.c.map((q) => q[0]);
  const ys = word.c.map((q) => q[1]);
  const points: Sign['points'] = [];
  let lost = 0;
  const [bl, br, , tl] = word.c as [[number, number], [number, number], [number, number], [number, number]];
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 3; j++) {
      const f = 0.02 + (0.96 * i) / 6;
      const v = 0.08 + (0.84 * j) / 2;
      const x = bl[0] + (br[0] - bl[0]) * f + (tl[0] - bl[0]) * v;
      const y = bl[1] + (br[1] - bl[1]) * f + (tl[1] - bl[1]) * v;
      let hit = false;
      for (const t of piece) {
        const b = bary(t.t, x, y);
        if (!b || b.some((k) => k < -1e-3)) continue;
        const out = t.p[1]!.clone().sub(t.p[0]!).cross(t.p[2]!.clone().sub(t.p[0]!)).normalize();
        if (mat.side === THREE.BackSide || (through && out.dot(read) < 0)) out.negate();
        points.push({ p: t.p.reduce((a, q, k) => a.addScaledVector(q, b[k]!), new THREE.Vector3()), out });
        hit = true;
        break;
      }
      if (!hit) lost++;
    }
  return {
    text: word.text, word, canvas, mesh: mesh.name || mesh.parent?.name || '', at, c,
    out: through ? read : n, right: right.normalize(), up: up.normalize(), w, cap, stretch,
    mirrored: !through && read.dot(n) < 0, through,
    margin: [(Math.min(...xs) - x0) * mx, (x1 - Math.max(...xs)) * mx, (y1 - Math.max(...ys)) * my, (Math.min(...ys) - y0) * my],
    field: [(x1 - x0) * mx, (y1 - y0) * my], lost, points,
  };
}

// ------------------------------------------------------------------------------------------ what is about a sign

/** The drawn triangles of a scene in a grid of 2 m cells, for the short looks a sign needs. */
export class Drawn {
  private readonly cells = new Map<string, number[]>();
  readonly p: number[] = [];
  readonly names: string[] = [];
  private readonly tri: number[] = [];
  static readonly CELL = 2;

  add(root: THREE.Object3D, skip: (m: THREE.Mesh) => boolean = () => false): this {
    root.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !visible(m) || skip(m)) return;
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
      if (mat && (mat.transparent && mat.opacity < 0.5)) return;
      const pos = m.geometry.getAttribute('position');
      if (!pos) return;
      const idx = m.geometry.index;
      const inst = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh) : undefined;
      const mats: THREE.Matrix4[] = [];
      if (inst) for (let i = 0; i < inst.count; i++) {
        const q = new THREE.Matrix4();
        inst.getMatrixAt(i, q);
        mats.push(q.premultiply(m.matrixWorld));
      }
      else mats.push(m.matrixWorld);
      const name = this.names.push(m.name || m.parent?.name || '?') - 1;
      const back = mat?.side === THREE.DoubleSide;
      for (const q of mats)
        for (let i = 0; i + 2 < (idx ? idx.count : pos.count); i += 3) {
          const k = this.p.length;
          for (let j = 0; j < 3; j++) {
            v.fromBufferAttribute(pos, idx ? idx.getX(i + j) : i + j).applyMatrix4(q);
            this.p.push(v.x, v.y, v.z);
          }
          this.tri.push(name * 2 + (back ? 1 : 0));
          const C = Drawn.CELL;
          const r = (a: number) => [Math.min(this.p[k + a]!, this.p[k + 3 + a]!, this.p[k + 6 + a]!), Math.max(this.p[k + a]!, this.p[k + 3 + a]!, this.p[k + 6 + a]!)].map((x) => Math.floor(x / C)) as [number, number];
          const [x0, x1] = r(0);
          const [z0, z1] = r(2);
          for (let x = x0; x <= x1; x++)
            for (let z = z0; z <= z1; z++) {
              const key = `${x},${z}`;
              const l = this.cells.get(key);
              if (l) l.push(k / 9);
              else this.cells.set(key, [k / 9]);
            }
        }
    });
    return this;
  }

  /** The first thing drawn along `d` from `o` within `far` (m), either side of a face; its distance and its mesh. */
  look(o: THREE.Vector3, d: THREE.Vector3, far: number, near = 1e-4, not?: { name: string; t: number }): { t: number; name: string } | undefined {
    const C = Drawn.CELL;
    const e = o.clone().addScaledVector(d, far);
    const done = new Set<number>();
    let best: { t: number; name: string } | undefined;
    const ray = new THREE.Ray(o, d);
    const [a, b, c, hit] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let x = Math.floor(Math.min(o.x, e.x) / C); x <= Math.floor(Math.max(o.x, e.x) / C); x++)
      for (let z = Math.floor(Math.min(o.z, e.z) / C); z <= Math.floor(Math.max(o.z, e.z) / C); z++)
        for (const i of this.cells.get(`${x},${z}`) ?? []) {
          if (done.has(i)) continue;
          done.add(i);
          a.fromArray(this.p, i * 9);
          b.fromArray(this.p, i * 9 + 3);
          c.fromArray(this.p, i * 9 + 6);
          if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
          const t = hit.distanceTo(o);
          if (t < near || t > far || (best && t >= best.t)) continue;
          const name = this.names[this.tri[i]! >> 1]!;
          // The sign's own face is not its carrier.
          if (not && name === not.name && Math.abs(t - not.t) < 4e-4) continue;
          best = { t, name };
        }
    return best;
  }
}

export interface About {
  /** What stands before the ink within `front` m: how many of the points, what, how far. */
  covered: number;
  by?: string;
  /** The carrier behind the ink: how far (least and most), and how many points have none within `back` m. */
  proud: [number, number];
  air: number;
  points: number;
}

export function about(s: Sign, drawn: Drawn, front = 0.6, back = 0.25): About {
  let covered = 0;
  let by: string | undefined;
  let air = 0;
  let lo = Infinity;
  let hi = 0;
  for (const { p, out } of s.points) {
    const f = drawn.look(p, out, front, 0.0015);
    if (f) {
      covered++;
      by ??= `${f.name}@${f.t.toFixed(3)}`;
    }
    const b = drawn.look(p.clone().addScaledVector(out, 0.0015), out.clone().negate(), back, 0, { name: s.mesh, t: 0.0015 });
    if (!b) air++;
    else {
      lo = Math.min(lo, b.t - 0.0015);
      hi = Math.max(hi, b.t - 0.0015);
    }
  }
  return { covered, by, proud: [lo, hi], air, points: s.points.length };
}

/** Show one level of every far-and-near model in `root` (0 is the near one; past the last, the last). */
export function level(root: THREE.Object3D, k: number): void {
  root.traverse((o) => {
    const l = o as THREE.LOD;
    if (l.isLOD) l.levels.forEach((x, i) => (x.object.visible = i === Math.min(k, l.levels.length - 1)));
  });
}

/** A board: the words on one field of one mesh, seen from one side, largest letters first. */
export interface Board {
  mesh: string;
  /** The field's middle, its way out, its size (m). */
  at: THREE.Vector3;
  out: THREE.Vector3;
  field: [number, number];
  signs: Sign[];
  words: string;
}

export function boards(signs: readonly Sign[]): Board[] {
  const out: Board[] = [];
  const near = new Map<string, Board[]>();
  for (const s of signs) {
    const at = s.at.clone().addScaledVector(s.right, (s.margin[1] - s.margin[0]) / 2).addScaledVector(s.up, (s.margin[3] - s.margin[2]) / 2);
    const key = s.mesh;
    const list = near.get(key) ?? near.set(key, []).get(key)!;
    const b = list.find((x) => x.at.distanceTo(at) < 0.03 && x.out.dot(s.out) > 0.9 && Math.abs(x.field[0] - s.field[0]) < 0.02);
    if (b) b.signs.push(s);
    else {
      const n: Board = { mesh: s.mesh, at, out: s.out, field: s.field, signs: [s], words: '' };
      list.push(n);
      out.push(n);
    }
  }
  for (const b of out) b.words = b.signs.map((s) => s.text.trim()).join(' / ');
  return out;
}
