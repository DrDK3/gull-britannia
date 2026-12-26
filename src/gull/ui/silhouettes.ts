/**
 * (badges, O-114) The spotter's book's figures: a silhouette for each species, drawn here as paths. A species that has
 * none yet gets the general one of its kind, so nothing is ever blank.
 *
 * A figure is a list of parts in its own units (x to the right, y up; every animal faces right), fitted to a box of
 * 100 by 80. Each part has a tone, from 0 (paper) to 1 (ink); the figure's outline is drawn round all of them together
 * (ui/BookArt.tsx). No DOM, no three.js.
 */
import type { Kind } from '../game/wildlife';

type P = readonly [number, number];
export type Tone = 0 | 0.3 | 0.6 | 1;
/** A filled part, or (`w`) a stroke of that width. `fine`: a mark on the figure, not part of its outline. */
interface Part {
  pts: readonly P[];
  /** Straight-sided; otherwise the points are joined by a smooth curve. */
  sharp?: boolean;
  tone: Tone;
  w?: number;
  fine?: boolean;
}
export interface FigurePart {
  d: string;
  tone: Tone;
  w?: number;
  fine?: boolean;
}

// ------------------------------------------------------------------ building

const rad = (d: number) => (d * Math.PI) / 180;
const turn = ([x, y]: P, a: number, [ox, oy]: P = [0, 0]): P => [ox + x * Math.cos(a) - y * Math.sin(a), oy + x * Math.sin(a) + y * Math.cos(a)];
const fill = (tone: Tone, pts: readonly P[], sharp = false): Part => ({ pts, tone, sharp });
const poly = (tone: Tone, ...pts: P[]): Part => ({ pts, tone, sharp: true });
const line = (w: number, ...pts: P[]): Part => ({ pts, tone: 1, w });
const mark = (tone: Tone, w: number, ...pts: P[]): Part => ({ pts, tone, w, fine: true });
const spot = (tone: Tone, pts: readonly P[]): Part => ({ pts, tone, fine: true });
function oval(tone: Tone, x: number, y: number, rx: number, ry = rx, a = 0): Part {
  return fill(tone, Array.from({ length: 12 }, (_, i) => turn([rx * Math.cos((i * Math.PI) / 6), ry * Math.sin((i * Math.PI) / 6)], rad(a), [x, y])));
}
const eye = (x: number, y: number, r: number, tone: Tone = 0): Part[] => [{ ...oval(tone, x, y, r), fine: true }, ...(tone === 0 ? [{ ...oval(1, x + r * 0.15, y, r * 0.5), fine: true }] : [])];
/** A tube along a line of points, as wide as `w` says at each. */
function tube(tone: Tone, c: readonly P[], w: readonly number[]): Part {
  const left: P[] = [];
  const right: P[] = [];
  c.forEach(([x, y], i) => {
    const a = c[Math.max(0, i - 1)]!;
    const b = c[Math.min(c.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / l) * (w[i]! / 2);
    const ny = ((b[0] - a[0]) / l) * (w[i]! / 2);
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  });
  return fill(tone, [...left, ...right]);
}

interface BirdSpec {
  /** Body length and depth, and how upright it stands (degrees). */
  len?: number;
  deep?: number;
  tilt?: number;
  /** The head: how big, and where it is from the front of the body. */
  head: number;
  at: P;
  /** The neck's width at its foot (its top is the head's); a bend for a long one. */
  neck?: number;
  bend?: readonly P[];
  bill: { len: number; deep: number; tip?: 'point' | 'hook' | 'down' | 'flat'; tone?: Tone; dip?: number };
  tail: { len: number; w: number; drop?: number; fork?: number };
  legs?: { len: number; w: number; at?: number; foot?: number; tone?: Tone };
  /** Tones: the body, the wing over it, the head, the wing's tip and the tail. */
  body?: Tone;
  wing?: Tone;
  hood?: Tone;
  tip?: Tone;
  tailTone?: Tone;
  /** The wing's length along the body, to beyond the tail for a long-winged bird. */
  wingLen?: number;
  more?: (b: (u: number, v: number) => P, head: P, r: number) => Part[];
}

/** A bird standing, side on. */
function bird(o: BirdSpec): Part[] {
  const L = o.len ?? 60;
  const D = o.deep ?? 26;
  const a = rad(o.tilt ?? 15);
  const b = (u: number, v: number): P => turn([u * L, v * D], a);
  const body = o.body ?? 1;
  const head: P = [b(0.5, 0)[0] + o.at[0], b(0.5, 0)[1] + o.at[1]];
  const r = o.head;
  const t = o.tail;
  const td = a - rad(t.drop ?? 0);
  const root = b(-0.42, 0.08);
  const out = (u: number, v: number): P => turn([-u, v], td, root);
  const parts: Part[] = [];
  const l = o.legs;
  if (l) {
    const foot = l.foot ?? l.len * 0.3;
    for (const k of [-0.11, 0.07]) {
      const [x, y] = b((l.at ?? -0.02) + k, -0.4);
      const down = b(0, -0.5)[1] - l.len;
      parts.push({ ...line(l.w, [x, y], [x - 1, (y + down) / 2], [x + 0.6, down], [x + foot, down - 0.4]), tone: l.tone ?? 1 });
    }
  }
  parts.push(poly(o.tailTone ?? body, out(-3, t.w * 0.5), out(t.len, t.w * 0.55), out(t.len - (t.fork ?? 0), 0), out(t.len, -t.w * 0.55), out(-3, -t.w * 0.6)));
  parts.push(fill(body, [b(0.5, 0.1), b(0.47, -0.2), b(0.27, -0.46), b(0, -0.5), b(-0.28, -0.33), b(-0.5, -0.04), b(-0.46, 0.14), b(-0.2, 0.4), b(0.12, 0.5), b(0.38, 0.4)]));
  const c = [b(0.26, 0.05), ...(o.bend ?? []).map((p): P => [b(0.5, 0)[0] + p[0], b(0.5, 0)[1] + p[1]]), head];
  const w0 = o.neck ?? D * 0.8;
  parts.push(tube(o.bend ? body : body, c, c.map((_, i) => w0 + ((r * 1.7 - w0) * i) / (c.length - 1))));
  const q = o.bill;
  const dip = rad(q.dip ?? 0);
  const bl = (x: number, y: number): P => turn([x, y], -dip, head);
  const bt = q.tone ?? 1;
  const tip: P[] = q.tip === 'hook' ? [bl(r + q.len * 0.7, q.deep * 0.5), bl(r + q.len, q.deep * 0.05), bl(r + q.len * 0.95, -q.deep * 0.75), bl(r + q.len * 0.78, -q.deep * 0.3)] : q.tip === 'down' ? [bl(r + q.len * 0.6, q.deep * 0.2), bl(r + q.len, -q.deep * 0.9), bl(r + q.len * 0.5, -q.deep * 0.35)] : q.tip === 'flat' ? [bl(r + q.len * 0.4, q.deep * 0.1), bl(r + q.len, 0), bl(r + q.len, -q.deep * 0.45)] : [bl(r + q.len, -q.deep * 0.05)];
  parts.push(poly(bt, bl(r * 0.5, q.deep * 0.55), bl(r, q.deep * 0.5), ...tip, bl(r * 0.5, -q.deep * 0.6)));
  parts.push(oval(o.hood ?? body, head[0], head[1], r * 1.08, r, 0));
  const wl = o.wingLen ?? 0.6;
  const wing = o.wing ?? body;
  parts.push({ ...fill(wing, [b(0.3, 0.26), b(0.22, -0.12), b(-0.08, -0.24), b(-wl, -0.02), b(-wl - 0.05, 0.08), b(-0.25, 0.32), b(0.08, 0.47)]) });
  if (o.tip !== undefined) parts.push(poly(o.tip, b(-wl * 0.62, 0.16), b(-wl * 0.62, -0.1), b(-wl - 0.16, -0.02), b(-wl - 0.14, 0.05)));
  if (wing === body) parts.push(mark(body === 1 ? 0 : 1, 1, b(0.25, -0.02), b(0.05, -0.2), b(-0.25, -0.16), b(-wl + 0.06, -0.01)));
  parts.push(...(o.more?.(b, head, r) ?? []));
  const dark = (o.hood ?? body) >= 0.6;
  parts.push(...eye(head[0] + r * 0.28, head[1] + r * 0.18, Math.max(1.1, r * 0.2), dark ? 0 : 1));
  return parts;
}

/** A bird (or a bat) on the wing, seen from below, heading up and to the right. `wing` is one wing's outline from the shoulder. */
function soar(o: { wing: readonly P[]; sharp?: boolean; body: readonly P[]; tail: readonly P[]; tone?: Tone; bodyTone?: Tone; tips?: readonly P[]; bill?: readonly P[]; at?: number; marks?: readonly Part[] }): Part[] {
  const a = rad(o.at ?? -28);
  const T = (p: P) => turn(p, a);
  const M = ([x, y]: P): P => [-x, y];
  const tone = o.tone ?? 1;
  const both = (pts: readonly P[]) => [pts.map(T), pts.map((p) => T(M(p)))];
  const parts: Part[] = [];
  parts.push(fill(tone, [...o.tail, ...[...o.tail].reverse().map(M)].map(T), true));
  for (const w of both(o.wing)) parts.push({ pts: w, tone, sharp: o.sharp });
  if (o.bill) parts.push(fill(1, [...o.bill, ...[...o.bill].reverse().map(M)].map(T), true));
  parts.push(fill(o.bodyTone ?? tone, [...o.body, ...[...o.body].reverse().map(M)].map(T)));
  if (o.tips) for (const w of both(o.tips)) parts.push({ pts: w, tone: 1, sharp: true });
  for (const m of o.marks ?? []) parts.push({ ...m, pts: m.pts.map(T) });
  return parts;
}

const water = (y: number, x0: number, x1: number): Part[] => [mark(1, 1.3, [x0, y], [x0 + (x1 - x0) * 0.3, y + 1.4], [x0 + (x1 - x0) * 0.6, y - 0.6], [x1, y + 0.6]), mark(1, 1, [x0 + (x1 - x0) * 0.2, y - 5], [x0 + (x1 - x0) * 0.45, y - 4], [x0 + (x1 - x0) * 0.75, y - 5.4])];

// ------------------------------------------------------------------ the gulls and the birds

const gull = (o: Partial<BirdSpec> = {}): Part[] =>
  bird({ len: 62, deep: 25, tilt: 8, head: 8.5, at: [5, 14], neck: 17, body: 0, wing: 0.3, hood: 0, tip: 1, wingLen: 0.68, bill: { len: 11, deep: 5, tip: 'hook', tone: 0.6 }, tail: { len: 14, w: 7 }, legs: { len: 17, w: 2, foot: 7 }, ...o });

const small = (o: Partial<BirdSpec> = {}): Part[] =>
  bird({ len: 46, deep: 27, tilt: 22, head: 10.5, at: [3, 10], neck: 24, bill: { len: 7, deep: 5 }, tail: { len: 20, w: 7, drop: -4 }, legs: { len: 11, w: 1.6, foot: 5 }, wingLen: 0.5, ...o });

const crow = (o: Partial<BirdSpec> = {}): Part[] =>
  bird({ len: 60, deep: 28, tilt: 18, head: 10, at: [4, 13], neck: 21, bill: { len: 14, deep: 7, tip: 'hook' }, tail: { len: 20, w: 11, drop: 4 }, legs: { len: 18, w: 2.6, foot: 8 }, wingLen: 0.66, ...o });

const BIRDS: Readonly<Record<string, () => Part[]>> = {
  'herring-gull': () => gull(),
  'great-black-backed-gull': () => gull({ len: 66, deep: 30, wing: 1, head: 10.5, neck: 22, bill: { len: 13, deep: 7.5, tip: 'hook', tone: 0.6 } }),
  'lesser-black-backed-gull': () => gull({ wing: 0.6, len: 60, deep: 22, head: 8, bill: { len: 10, deep: 4.4, tip: 'hook', tone: 0.6 }, legs: { len: 19, w: 2, foot: 7 } }),
  'black-headed-gull': () => gull({ len: 52, deep: 20, head: 7.6, at: [4, 11], neck: 13, hood: 1, bill: { len: 9, deep: 2.8, tone: 1 }, legs: { len: 13, w: 1.6, foot: 5 } }),
  pigeon: () => bird({ len: 56, deep: 30, tilt: 14, head: 7.4, at: [0, 17], neck: 20, body: 0.3, wing: 0.3, hood: 0.6, tailTone: 0.6, bill: { len: 6, deep: 3 }, tail: { len: 18, w: 9 }, legs: { len: 10, w: 2.2, foot: 6 }, more: (b) => [mark(1, 3, b(-0.12, 0.2), b(-0.2, -0.14)), mark(1, 3, b(-0.28, 0.16), b(-0.34, -0.1))] }),
  jackdaw: () => crow({ len: 50, head: 10, bill: { len: 8.5, deep: 5.5 }, more: (_, h, r) => [spot(0.3, [[h[0] - r * 0.95, h[1] + r * 0.45], [h[0] - r * 0.1, h[1] + r * 0.2], [h[0] - r * 0.2, h[1] - r * 0.7], [h[0] - r * 1.1, h[1] - r * 0.9]])] }),
  'house-sparrow': () => small({ body: 0, wing: 0.6, hood: 0.3, tailTone: 0.6, bill: { len: 6.5, deep: 6.5 }, more: (b, h, r) => [spot(1, [[h[0] + r * 0.7, h[1] - r * 0.25], [h[0] + r * 0.4, h[1] - r * 0.95], [h[0] + r * 0.15, h[1] - r * 1.7], [h[0] - r * 0.3, h[1] - r * 1.2]]), mark(1, 1.3, b(0.1, 0.32), b(-0.3, 0.18)), mark(1, 1.3, b(0.08, 0.18), b(-0.34, 0.08))] }),
  starling: () => small({ len: 50, deep: 25, tilt: 28, head: 9, bill: { len: 12, deep: 3.4 }, tail: { len: 12, w: 8 }, more: (b) => ([[0.3, -0.1], [0.12, -0.28], [0.16, 0.05], [-0.05, -0.36], [-0.08, 0.15], [-0.2, -0.2], [-0.22, 0.2], [0.34, 0.2]] as const).map(([u, v]) => ({ ...oval(0, ...b(u, v), 1.1), fine: true })) }),
  blackbird: () => small({ len: 50, deep: 25, head: 9.4, bill: { len: 9.5, deep: 4, tone: 0.3 }, tail: { len: 27, w: 10, drop: -8 }, legs: { len: 13, w: 1.8, foot: 6 } }),
  robin: () => small({ len: 42, deep: 30, head: 11.5, at: [2, 11], neck: 28, body: 0, wing: 0.6, hood: 0.3, tailTone: 0.6, bill: { len: 5.5, deep: 2.8 }, legs: { len: 13, w: 1.4, foot: 5 }, more: (b, h, r) => [spot(1, [[h[0] + r * 0.95, h[1] + r * 0.1], [h[0] + r * 0.2, h[1] + r * 0.05], [h[0] - r * 0.45, h[1] - r * 0.5], b(0.2, 0.1), b(0.22, -0.2), b(0.38, -0.32), b(0.51, -0.06), [h[0] + r * 0.85, h[1] - r * 0.5]])] }),
  'rock-pipit': () => small({ len: 48, deep: 22, tilt: 14, head: 8.8, at: [4, 9], neck: 19, body: 0.3, wing: 0.6, hood: 0.6, tailTone: 0.6, bill: { len: 8, deep: 2.8 }, tail: { len: 23, w: 6, drop: -4 }, legs: { len: 14, w: 1.5, foot: 6 }, more: (b) => ([[0.38, -0.06], [0.28, -0.2], [0.14, -0.3], [0.4, -0.22]] as const).map(([u, v]) => mark(1, 1.5, b(u, v), b(u - 0.05, v - 0.1))) }),
  'cirl-bunting': () => small({ len: 48, tilt: 26, body: 0, wing: 0.6, hood: 0.3, tailTone: 1, bill: { len: 6, deep: 5.5 }, tail: { len: 24, w: 7, fork: 5, drop: -2 }, more: (b, h, r) => [mark(1, 2.2, [h[0] - r * 0.7, h[1] + r * 0.3], [h[0] + r * 0.95, h[1] + r * 0.12]), spot(1, [[h[0] + r * 0.85, h[1] - r * 0.4], [h[0] + r * 0.3, h[1] - r * 0.55], [h[0] - r * 0.2, h[1] - r * 1.15], [h[0] + r * 0.55, h[1] - r * 1.2]]), mark(0.6, 3.5, b(0.44, 0.12), b(0.4, -0.18), b(0.24, -0.34)), mark(1, 1.2, b(0.1, 0.28), b(-0.32, 0.14))] }),
  cormorant: () => {
    // Wings hung out to dry, on a post.
    const parts = bird({ len: 56, deep: 22, tilt: 58, head: 6.4, at: [4, 24], neck: 15, bend: [[-3, 10]], bill: { len: 13, deep: 4.2, tip: 'hook', tone: 0.6 }, tail: { len: 20, w: 9, drop: 22 }, legs: { len: 6, w: 3.4, foot: 6 }, wingLen: 0.3 });
    const wing = (k: 1 | -1): Part => fill(1, ([[k * 4, 24], [k * 20, 33], [k * 34, 29], [k * 45, 12], [k * 47, -10], [k * 38, -4], [k * 32, -14], [k * 26, -5], [k * 19, -12], [k * 14, -2], [k * 6, 2]] as P[]).map(([x, y]): P => [x + 6, y]), true);
    return [wing(-1), wing(1), poly(0.6, [-8, -21], [14, -21], [17, -48], [-11, -48]), ...parts, mark(0, 1, [28, 26], [40, 8]), mark(0, 1, [-16, 26], [-28, 8])];
  },
  shag: () => bird({ len: 60, deep: 23, tilt: 48, head: 6.2, at: [7, 27], neck: 15, bend: [[-1, 11]], bill: { len: 13, deep: 3.2, tip: 'hook', tone: 0.6 }, tail: { len: 20, w: 9, drop: 18 }, legs: { len: 8, w: 3.4, foot: 8 }, wingLen: 0.52, more: (_, h, r) => [fill(1, [[h[0] + r * 0.6, h[1] + r * 0.7], [h[0] + r * 1.2, h[1] + r * 2.1], [h[0] + r * 0.1, h[1] + r * 1.5], [h[0] - r * 0.6, h[1] + r * 0.6]])] }),
  'grey-heron': () => bird({ len: 58, deep: 22, tilt: 28, head: 5.2, at: [15, 44], neck: 13, bend: [[8, 6], [-1, 20], [6, 36]], body: 0.3, wing: 0.3, hood: 0, tip: 1, wingLen: 0.62, bill: { len: 23, deep: 4.4, tone: 0.6 }, tail: { len: 10, w: 8, drop: 20 }, legs: { len: 50, w: 2, foot: 9 }, more: (_, h, r) => [line(1.8, [h[0] + 1, h[1] + r * 0.6], [h[0] - 7, h[1] + 3], [h[0] - 17, h[1] - 2]), mark(1, 1.2, [h[0] - 8, h[1] - 12], [h[0] - 8, h[1] - 22], [h[0] - 3, h[1] - 32])] }),
  oystercatcher: () => bird({ len: 56, deep: 26, tilt: 10, head: 9, at: [4, 12], neck: 20, body: 0, wing: 1, hood: 1, tailTone: 1, bill: { len: 26, deep: 4, tone: 0.6 }, tail: { len: 12, w: 9 }, legs: { len: 20, w: 2.6, foot: 7, tone: 0.6 }, more: (b, h, r) => [spot(1, [[h[0] - r, h[1]], [h[0] + r * 0.7, h[1] - r * 0.6], b(0.52, 0.08), b(0.44, -0.12), b(0.26, -0.08), b(0.2, 0.42)]), ...eye(h[0] + r * 0.28, h[1] + r * 0.18, 2)] }),
  kingfisher: () => [...bird({ len: 40, deep: 27, tilt: 44, head: 11.5, at: [5, 12], neck: 24, body: 0.3, wing: 1, hood: 1, tailTone: 1, bill: { len: 27, deep: 5.4, dip: 3 }, tail: { len: 8, w: 7 }, legs: { len: 3, w: 2, foot: 4 }, wingLen: 0.54, more: (_, h, r) => [spot(0, [[h[0] - r * 0.95, h[1] + r * 0.05], [h[0] - r * 0.25, h[1] - r * 0.15], [h[0] - r * 0.5, h[1] - r * 0.65], [h[0] - r * 1.15, h[1] - r * 0.45]])] }), line(3.4, [-32, -23], [-6, -22], [18, -25], [44, -22]), line(2, [22, -25], [34, -34])],
  mallard: () => [...bird({ len: 66, deep: 26, tilt: 5, head: 9.4, at: [4, 18], neck: 15, body: 0.3, wing: 0.3, hood: 1, tailTone: 1, bill: { len: 14, deep: 5.4, tip: 'flat', tone: 0.6, dip: 8 }, tail: { len: 13, w: 8, drop: -16 }, wingLen: 0.5, more: (b, h, r) => [mark(0, 2.6, [h[0] - r * 1.1, h[1] - r * 1.15], [h[0] + r * 0.75, h[1] - r * 1.25]), spot(1, [b(0.51, 0.1), b(0.46, -0.2), b(0.34, -0.32), b(0.34, 0.3)]), mark(1, 3, b(-0.14, -0.08), b(-0.3, -0.04))] }), ...water(-14, -52, 52)],
  'mute-swan': () => [fill(0, [[-46, 6], [-52, 18], [-40, 16], [-34, 26], [-16, 28], [6, 22], [22, 10], [26, -2], [18, -10], [-20, -11], [-38, -6]]), tube(0, [[14, 4], [25, 14], [20, 34], [15, 48], [22, 58], [30, 57]], [22, 15, 9, 8, 8.5, 9]), oval(0, 30, 56, 7.4, 6, -18), poly(0.6, [35, 58], [49, 48], [48, 45], [35, 51]), spot(1, [[33, 60], [39, 57], [36, 53], [32, 55]]), mark(1, 1.2, [-34, 14], [-14, 18], [8, 12]), mark(1, 1.2, [-40, 8], [-18, 9], [6, 4]), ...eye(30.5, 57, 1.3, 1), ...water(-11, -58, 42)],
  rook: () => crow({ bill: { len: 17, deep: 7.4, tone: 0.3 }, more: (b, h, r) => [spot(0.3, [[h[0] + r * 0.5, h[1] + r * 0.6], [h[0] + r * 1.1, h[1] + r * 0.2], [h[0] + r * 0.9, h[1] - r * 0.5], [h[0] + r * 0.4, h[1] - r * 0.2]]), fill(1, [b(0.12, -0.36), b(-0.24, -0.26), b(-0.16, -0.66), b(0.05, -0.72)])] }),
  'carrion-crow': () => crow({ bill: { len: 14, deep: 9, tip: 'hook' } }),
  swift: () => soar({ at: -40, wing: [[2, 10], [16, 13], [34, 4], [50, -16], [55, -28], [40, -14], [22, -3], [2, -4]], body: [[0, 19], [4, 15], [5.4, 6], [4, -8], [1.4, -18]], tail: [[0, -21], [5, -31], [3, -14]] }),
  swallow: () => soar({ at: -36, tone: 1, bodyTone: 0, wing: [[2, 9], [18, 13], [34, 5], [50, -10], [54, -18], [38, -10], [20, -5], [2, -7]], body: [[0, 20], [4.4, 16], [5.4, 6], [4, -8], [1.4, -18]], tail: [[0, -21], [5, -25], [15, -50], [6, -20], [3, -12]], marks: [spot(1, [[-4, 16], [0, 20.5], [4, 16], [4.6, 11], [0, 9.4], [-4.6, 11]])] }),
  'house-martin': () => soar({ at: -36, tone: 1, bodyTone: 0, wing: [[2, 9], [18, 13], [32, 5], [45, -9], [48, -15], [34, -8], [18, -5], [2, -7]], body: [[0, 20], [4.8, 16], [6, 6], [4.6, -8], [1.6, -16]], tail: [[0, -21], [9, -29], [4, -10]], marks: [spot(1, [[-4.4, 16], [0, 20.5], [4.4, 16], [3, 13], [-3, 13]])] }),
  gannet: () => soar({ at: -34, tone: 0, wing: [[3, 8], [16, 13], [36, 10], [60, -3], [70, -13], [48, -4], [24, -2], [3, -5]], sharp: true, tips: [[50, 4], [60, -3], [70, -13], [48, -4.5]], body: [[0, 27], [4, 22], [6, 10], [5, -8], [1.5, -22]], tail: [[0, -34], [4, -20]], bill: [[0, 40], [2.4, 24]] }),
  buzzard: () => soar({ at: -20, tone: 0.6, wing: [[4, 12], [20, 18], [40, 17], [52, 14], [48, 9], [54, 7], [49, 3], [52, 0], [45, -2], [30, -8], [14, -9], [4, -8]], sharp: true, body: [[0, 24], [5, 20], [7, 8], [6, -8], [3, -16]], tail: [[0, -31], [9, -30], [14, -25], [4, -8]], marks: [mark(1, 1.2, [-11, -23], [0, -26], [11, -23]), mark(1, 1.2, [-9, -19], [0, -21.5], [9, -19]), mark(0, 3.4, [18, 0], [32, 1], [42, 5]), mark(0, 3.4, [-18, 0], [-32, 1], [-42, 5])] }),
  kestrel: () => soar({ at: -8, tone: 0.6, wing: [[3, 11], [15, 19], [30, 16], [44, 6], [52, -4], [36, 0], [20, 0], [3, -5]], body: [[0, 22], [4.6, 18], [6, 8], [5, -6], [2.6, -14]], tail: [[0, -42], [8, -41], [11, -36], [4, -8]], marks: [mark(1, 4, [-9.4, -36], [0, -38], [9.4, -36]), mark(0, 1, [-14, 8], [-24, 9], [-36, 4]), mark(0, 1, [14, 8], [24, 9], [36, 4])] }),
  peregrine: () => soar({ at: -30, tone: 0.6, bodyTone: 0, wing: [[4, 13], [18, 21], [30, 14], [44, 0], [54, -17], [38, -7], [22, -2], [4, -8]], body: [[0, 25], [6, 20], [8, 9], [7, -7], [4, -16]], tail: [[0, -32], [6.4, -31], [5, -8]], marks: [spot(1, [[-5.6, 18], [0, 25.5], [5.6, 18], [6, 13], [3.4, 16], [-3.4, 16], [-6, 13]]), mark(1, 1.1, [-5, 6], [0, 5], [5, 6]), mark(1, 1.1, [-5, 1], [0, 0], [5, 1]), mark(1, 1.1, [-5, -4], [0, -5], [5, -4])] }),
  // On a post, looking at whoever is looking.
  'barn-owl': () => [
    poly(0.6, [-9, -2], [9, -2], [12, -28], [-12, -28]),
    line(3, [-6, 6], [-6, -3], [-10, -4]),
    line(3, [6, 6], [6, -3], [10, -4]),
    fill(0, [[-20, 58], [-21, 36], [-13, 14], [-5, 4], [5, 4], [13, 14], [21, 36], [20, 58]]),
    fill(0.3, [[-20, 54], [-25, 40], [-22, 20], [-10, 0], [-9, 16], [-12, 36]]),
    fill(0.3, [[20, 54], [25, 40], [22, 20], [10, 0], [9, 16], [12, 36]]),
    fill(0.3, [[-22, 62], [-20, 78], [-8, 86], [8, 86], [20, 78], [22, 62], [12, 50], [-12, 50]]),
    spot(0, [[0, 79], [9, 83], [18, 76], [17, 63], [8, 54], [0, 49], [-8, 54], [-17, 63], [-18, 76], [-9, 83]]),
    { ...oval(1, -8, 69, 3.4), fine: true },
    { ...oval(1, 8, 69, 3.4), fine: true },
    mark(1, 2.2, [0, 68], [0, 59]),
    ...([[-5, 38], [4, 32], [-3, 24], [5, 44], [3, 16]] as const).map(([x, y]) => ({ ...oval(1, x, y, 1.1), fine: true })),
  ],
};

// ------------------------------------------------------------------ the cats

interface CatPaint {
  coat: Tone;
  marks?: (Part & { fine?: boolean })[];
  hat?: Part[];
}
const EYES: Part[] = [{ ...oval(0, 64, 80, 2.5, 3), fine: true }, { ...oval(0, 74, 80, 2.2, 3), fine: true }, mark(1, 1.3, [64.3, 82.4], [64.3, 77.6]), mark(1, 1.3, [74.2, 82.4], [74.2, 77.6]), mark(0, 0.9, [76, 74], [86, 76]), mark(0, 0.9, [76, 72.5], [86, 71.5])];
/** Sitting, looking at you. */
function sitting(c: CatPaint): Part[] {
  const t = c.coat;
  return [
    tube(t, [[22, 5], [6, 3], [-8, 8], [-14, 20], [-6, 26]], [10, 9, 8, 7, 4]),
    fill(t, [[70, 66], [71, 48], [69, 26], [70, 8], [76, 3], [74, 0], [20, 0], [14, 10], [16, 28], [26, 46], [40, 60], [52, 70]]),
    poly(t, [55, 84], [56, 101], [66, 90]),
    poly(t, [70, 90], [79, 100], [80, 83]),
    fill(t, [[53, 80], [57, 90], [68, 93], [78, 89], [82, 80], [77, 71], [68, 68], [58, 71]]),
    ...(c.marks ?? []),
    mark(t >= 0.6 ? 0 : 1, 1.1, [40, 2], [44, 18], [36, 32], [22, 30]),
    mark(t >= 0.6 ? 0 : 1, 1.1, [60, 26], [59, 3]),
    ...(t >= 0.6 ? EYES : EYES.map((p) => (p.tone === 0 && p.w ? { ...p, tone: 1 as Tone } : p))),
    ...(c.hat ?? []),
  ];
}
/** On its way somewhere, tail up. */
function strolling(c: CatPaint): Part[] {
  const t = c.coat;
  return [
    tube(t, [[4, 46], [-7, 60], [-10, 78], [-2, 90]], [9, 7, 6, 4]),
    ...([[14, 4, 0.9], [24, 26, 1], [66, 58, 1], [74, 84, 1]] as const).map(([x, f]) => tube(t, [[x, 34], [(x + f) / 2 + 1, 16], [f, 1], [f + 5, 1]], [13, 8, 6, 5])),
    fill(t, [[2, 44], [6, 54], [30, 53], [58, 54], [78, 56], [84, 46], [78, 32], [50, 30], [24, 28], [6, 32]]),
    poly(t, [78, 68], [79, 82], [88, 74]),
    poly(t, [90, 74], [98, 82], [98, 68]),
    fill(t, [[75, 60], [78, 70], [88, 74], [98, 70], [103, 62], [99, 54], [88, 50], [79, 52]]),
    ...(c.marks ?? []),
    ...eye(92, 64, 2.3),
    mark(t >= 0.6 ? 0 : 1, 0.9, [98, 58], [109, 60]),
    mark(t >= 0.6 ? 0 : 1, 0.9, [98, 56], [109, 55]),
    ...(c.hat ?? []),
  ];
}
/** Asleep. */
function curled(c: CatPaint): Part[] {
  const t = c.coat;
  return [
    fill(t, [[-46, 4], [-44, 24], [-26, 38], [2, 41], [28, 34], [44, 18], [46, 4], [30, -3], [-30, -3]]),
    poly(t, [18, 26], [18, 40], [28, 32]),
    poly(t, [34, 32], [44, 38], [44, 24]),
    oval(t, 31, 18, 16, 13, -14),
    tube(t, [[-40, 6], [-20, 0], [4, 1], [20, 6]], [13, 13, 12, 6]),
    mark(t >= 0.6 ? 0 : 1, 1.2, [-36, 10], [-16, 7], [6, 8], [18, 11]),
    mark(t >= 0.6 ? 0 : 1, 1.4, [22, 19], [26, 16.4], [30, 18]),
    mark(t >= 0.6 ? 0 : 1, 1.4, [36, 17], [40, 14.6], [43, 17]),
    ...(c.marks ?? []),
    ...(c.hat ?? []),
  ];
}
const STRIPES: Part[] = ([[[20, 53], [18, 42]], [[32, 53], [31, 40]], [[44, 53], [44, 40]], [[56, 54], [57, 41]], [[68, 55], [70, 44]]] as const).map(([a, b]) => mark(1, 2.4, a, b));
const CATS: Readonly<Record<string, () => Part[]>> = {
  'cat-tabby': () => strolling({ coat: 0.3, marks: [...STRIPES, mark(1, 2, [-9.5, 66], [-3.5, 67]), mark(1, 2, [-12, 76], [-6, 76]), mark(1, 1.4, [84, 72], [85, 66]), mark(1, 1.4, [89, 73], [89, 68])] }),
  'cat-black': () => sitting({ coat: 1 }),
  'cat-ginger': () => curled({ coat: 0.3, marks: [mark(0.6, 2.6, [-28, 34], [-24, 22]), mark(0.6, 2.6, [-14, 38], [-12, 24]), mark(0.6, 2.6, [0, 39.5], [1, 26]), mark(0.6, 2.6, [13, 37], [13, 28])] }),
  'cat-black-white': () => sitting({ coat: 1, marks: [spot(0, [[63, 70], [72, 70], [70.5, 56], [68, 40], [61, 48], [59, 60]]), spot(0, [[66, 78], [69, 82], [72.4, 78], [74, 72], [69, 69.6], [63.6, 72]]), spot(0, [[62, 6], [70, 6], [75, 3], [73, 0.6], [61, 0.6]])] }),
  'cat-tortoiseshell': () => strolling({ coat: 0.3, marks: [spot(1, [[8, 53], [24, 53], [26, 42], [16, 36], [5, 42]]), spot(0.6, [[30, 53], [44, 53], [40, 44], [30, 40]]), spot(1, [[50, 53.6], [68, 55], [66, 44], [54, 38], [46, 44]]), spot(1, [[78, 69], [87, 73.6], [88, 64], [80, 60]]), spot(0.6, [[70, 40], [79, 44], [78, 34], [68, 33]])] }),
  // The porter's cap, two sizes up.
  'cat-station': () => sitting({ coat: 0.6, marks: [spot(0, [[63, 70], [72, 70], [70, 54], [66, 44], [60, 54]])], hat: [fill(1, [[54, 90], [52, 101], [66, 106], [82, 101], [80, 90], [68, 93]]), mark(0, 1.6, [54, 93.5], [67, 96], [80, 93.5]), { ...oval(0.3, 68, 100, 2.8), fine: true }, fill(1, [[60, 91], [72, 93], [86, 88], [82, 86], [70, 89]])] }),
  'cat-dolphin': () => [...curled({ coat: 1, marks: [spot(0, [[34, 10], [40, 11], [44, 7], [38, 4]])] }), poly(0, [-66, -3], [66, -3], [74, -14], [-74, -14]), mark(1, 1, [-50, -6], [-30, -10], [-6, -7], [10, -11]), mark(1, 1, [24, -6], [34, -10], [52, -8]), mark(1, 1.6, [15, -6], [20, -11]), mark(1, 1.6, [20, -6], [15, -11])],
  // A sailor's cap, with the ribbons.
  'cat-ship': () => sitting({ coat: 0.3, marks: [mark(1, 2.2, [30, 50], [38, 42]), mark(1, 2.2, [22, 38], [31, 31]), mark(1, 2.2, [40, 60], [47, 51]), mark(1, 1.5, [-11, 12], [-6, 16]), spot(0, [[63, 70], [72, 70], [70, 54], [66, 44], [60, 54]])], hat: [fill(0, [[50, 97], [52, 104], [68, 107], [85, 103], [86, 96], [68, 98]]), poly(1, [54, 89], [54, 97], [82, 97], [81, 89]), poly(1, [55, 92], [44, 82], [41, 74], [47, 76], [56, 88])] }),
};

// ------------------------------------------------------------------ everything else

const leg = (tone: Tone, x: number, top: number, w: number, foot = 0): Part => tube(tone, [[x, top], [x + foot * 0.3, top * 0.45], [x, 1.5]], [w, w * 0.6, w * 0.6]);
const BEASTS: Readonly<Record<string, () => Part[]>> = {
  'south-devon-cattle': () => [
    tube(0.6, [[4, 60], [-3, 46], [-1, 26], [-3, 18]], [4, 3, 3, 6]),
    leg(0.6, 24, 32, 11),
    leg(0.6, 74, 34, 10),
    leg(0.3, 12, 36, 14, -6),
    leg(0.3, 66, 34, 12),
    fill(0.3, [[2, 60], [8, 67], [30, 65], [54, 66], [74, 70], [86, 66], [84, 46], [74, 32], [56, 28], [36, 26], [18, 28], [4, 40]]),
    fill(0, [[26, 28], [30, 20], [38, 20], [40, 27]]),
    fill(0.3, [[74, 70], [88, 78], [97, 77], [108, 60], [113, 52], [108, 46], [99, 49], [90, 52], [82, 44]]),
    poly(0.3, [88, 76], [77, 80], [82, 71]),
    spot(0, [[107, 58], [113, 53], [109, 46], [103, 49]]),
    line(2.4, [93, 78], [96, 84], [102, 85]),
    ...eye(97, 68, 1.7, 1),
    mark(1, 1.2, [109, 51], [111, 52.5]),
    mark(1, 1, [66, 60], [62, 46], [66, 34]),
  ],
  sheep: () => [
    leg(1, 24, 26, 7),
    leg(1, 68, 26, 7),
    leg(1, 16, 26, 7),
    leg(1, 60, 26, 7),
    fill(0, [[4, 40], [8, 54], [18, 60], [28, 64], [40, 62], [52, 65], [64, 61], [74, 58], [80, 46], [78, 32], [68, 24], [56, 25], [44, 21], [30, 24], [18, 22], [8, 28]]),
    poly(1, [82, 62], [73, 65], [78, 56]),
    fill(1, [[78, 60], [86, 65], [94, 58], [99, 47], [94, 42], [86, 46], [79, 50]]),
    ...eye(89, 57, 1.5),
    ...([[20, 48], [34, 52], [48, 50], [62, 48], [28, 38], [44, 36], [58, 36]] as const).map(([x, y]) => mark(1, 1.1, [x - 4, y], [x, y + 3.4], [x + 4, y])),
  ],
  horse: () => [
    tube(1, [[4, 64], [-6, 54], [-8, 34], [-4, 20]], [7, 9, 9, 3]),
    leg(1, 22, 40, 11),
    leg(1, 76, 42, 10),
    leg(0.6, 10, 44, 15, -10),
    leg(0.6, 68, 42, 12),
    fill(0.6, [[2, 62], [10, 71], [28, 70], [46, 66], [62, 71], [78, 74], [84, 60], [78, 44], [60, 38], [40, 37], [18, 40], [4, 48]]),
    fill(0.6, [[62, 70], [74, 86], [88, 101], [98, 100], [108, 84], [114, 74], [109, 68], [101, 72], [95, 80], [88, 68], [82, 52]]),
    poly(0.6, [90, 100], [92, 110], [98, 100]),
    fill(1, [[60, 72], [70, 87], [84, 102], [93, 106], [88, 96], [78, 82], [70, 68]]),
    ...eye(99, 90, 1.7),
    mark(0, 1, [109, 73], [111, 75]),
  ],
  rabbit: () => [
    oval(0, 6, 14, 8),
    fill(0.3, [[8, 8], [8, 26], [22, 40], [42, 40], [58, 32], [66, 18], [66, 4], [60, 0], [18, 0]]),
    fill(0.3, [[54, 30], [54, 46], [66, 53], [78, 48], [84, 39], [78, 31], [66, 27]]),
    fill(0.3, [[58, 48], [46, 66], [44, 80], [51, 82], [59, 70], [66, 52]]),
    fill(0.3, [[62, 50], [57, 68], [59, 82], [66, 82], [70, 68], [70, 51]]),
    mark(1, 1.4, [52, 74], [58, 60]),
    mark(1, 1.4, [63, 76], [65, 60]),
    mark(1, 1.2, [14, 22], [28, 30], [40, 18], [36, 2]),
    ...eye(71, 43, 2.3, 1),
    mark(1, 0.9, [80, 36], [92, 38]),
    mark(1, 0.9, [80, 34.6], [91, 33]),
  ],
  fox: () => [
    tube(0.6, [[10, 34], [-8, 26], [-28, 22], [-46, 27]], [9, 15, 18, 5]),
    spot(0, [[-34, 28.6], [-46, 28.4], [-50, 27], [-44, 23], [-36, 17]]),
    leg(1, 24, 30, 9),
    leg(1, 72, 32, 8),
    leg(1, 14, 32, 11, -6),
    leg(1, 64, 32, 9),
    fill(0.6, [[6, 34], [10, 44], [30, 46], [54, 47], [72, 51], [80, 42], [74, 30], [56, 25], [34, 24], [14, 25]]),
    fill(0.6, [[68, 48], [76, 60], [86, 65], [96, 60], [112, 51], [111, 48], [98, 47], [88, 44], [78, 38]]),
    poly(0.6, [76, 60], [76, 76], [86, 65]),
    poly(1, [85, 64], [90, 77], [95, 60]),
    spot(0, [[110, 49], [98, 47.4], [88, 44.6], [79, 39], [75, 32], [82, 42], [92, 50], [102, 51]]),
    { ...oval(1, 111, 50.4, 2.2), fine: true },
    ...eye(94, 57, 1.8, 1),
  ],
  hedgehog: () => {
    const spines: P[] = [];
    for (let i = 0; i <= 26; i++) {
      const a = Math.PI * (1.04 - (i / 26) * 0.86);
      const r = i % 2 ? 1 : 1.17;
      spines.push([36 + 40 * r * Math.cos(a), 6 + 38 * r * Math.sin(a)]);
    }
    return [
      ...[22, 32, 54, 62].map((x) => tube(0.3, [[x, 8], [x + 1, 1], [x + 5, 0]], [8, 6, 4])),
      fill(0.3, [[58, 6], [62, 26], [74, 26], [84, 16], [95, 11], [94, 7], [82, 4]]),
      poly(1, ...spines, [70, 6], [40, 2], [2, 3]),
      oval(0.3, 70, 24, 4.4),
      { ...oval(1, 94.6, 9.4, 2.4), fine: true },
      ...eye(80, 15.6, 1.8, 1),
      ...([[14, 18], [26, 30], [40, 34], [54, 28], [24, 14], [38, 20], [52, 14]] as const).map(([x, y]) => mark(0, 1.1, [x, y], [x - 4, y + 6])),
    ];
  },
  otter: () => [
    tube(1, [[6, 20], [-14, 12], [-34, 4], [-48, 2]], [16, 11, 7, 2]),
    ...([[14, 22], [66, 60]] as const).map(([x]) => tube(1, [[x, 18], [x + 2, 7], [x - 1, 1.5], [x + 7, 1.5]], [14, 9, 6, 4])),
    fill(1, [[2, 20], [8, 34], [26, 41], [46, 36], [62, 35], [76, 44], [84, 34], [78, 18], [60, 12], [38, 12], [16, 10]]),
    fill(1, [[70, 40], [78, 52], [90, 56], [102, 51], [106, 44], [98, 39], [88, 36], [80, 28]]),
    oval(1, 82, 54, 3),
    spot(0.3, [[104, 43], [97, 39.6], [87, 36.4], [80, 28], [76, 22], [84, 40], [94, 45]]),
    ...eye(95, 49.6, 1.6),
    mark(1, 1, [103, 44], [113, 46]),
    mark(1, 1, [103, 43], [113, 41]),
    mark(1, 1.3, [-52, -2], [-20, -0.6], [30, -2.4], [100, -1]),
  ],
  'grey-seal': () => [
    fill(1, [[-34, 6], [-46, 16], [-56, 18], [-54, 8], [-58, -2], [-44, 0]]),
    fill(0.6, [[-40, 6], [-22, 20], [4, 28], [30, 34], [46, 46], [58, 54], [70, 52], [80, 44], [80, 38], [70, 35], [64, 24], [58, 8], [44, 0], [0, -2], [-28, 0]]),
    fill(1, [[34, 14], [44, 10], [40, -6], [28, -8], [22, -4], [30, 2]]),
    spot(0.3, [[62, 20], [56, 6], [44, 1], [10, 0], [30, 8], [50, 18]]),
    ...([[-10, 14], [4, 20], [16, 16], [28, 24], [-20, 10], [40, 30]] as const).map(([x, y], i) => ({ ...oval(1, x, y, 2 + (i % 2), 1.5), fine: true })),
    ...eye(69, 46.6, 2),
    { ...oval(1, 80, 43, 2, 1.6), fine: true },
    mark(1, 0.9, [76, 39.6], [87, 36]),
    mark(1, 0.9, [76, 40.6], [88, 40]),
    mark(1, 2.6, [-64, -7], [-20, -8], [30, -9], [84, -7]),
  ],
  porpoise: () => [
    fill(1, [[-50, 0], [-34, 12], [-10, 20], [14, 20], [36, 12], [52, 0], [40, -4], [-38, -4]]),
    poly(1, [-8, 18], [-4, 34], [2, 33], [14, 19]),
    ...water(-1, -66, 66),
    mark(1, 1.1, [40, 16], [42, 24], [38, 30]),
    mark(1, 1.1, [44, 15], [48, 24], [50, 30]),
    mark(1, 1.1, [48, 12], [56, 20], [60, 23]),
    ...eye(40, 4.6, 1.5),
    { ...spot(0, [[-58, -2.4], [58, -2.4], [58, -6], [-58, -6]]), sharp: true },
    ...water(-1.4, -66, 66),
  ],
  'greater-horseshoe-bat': () => soar({ at: -10, sharp: true, tone: 0.6, bodyTone: 1, wing: [[3, 12], [14, 16], [22, 27], [34, 25], [48, 14], [56, -4], [46, -3], [38, -13], [28, -6], [18, -14], [10, -8], [3, -9]], body: [[0, 20], [6, 18], [7.4, 8], [6, -6], [2, -13]], tail: [[0, -19], [9, -13], [4, -6]], marks: [fill(1, [[-1, 18], [-3, 30], [-8, 27], [-7, 16]], true), fill(1, [[1, 18], [3, 30], [8, 27], [7, 16]], true), mark(1, 1.2, [22, 27], [20, 10], [18, -14]), mark(1, 1.2, [22, 27], [31, 9], [38, -13]), mark(1, 1.2, [-22, 27], [-20, 10], [-18, -14]), mark(1, 1.2, [-22, 27], [-31, 9], [-38, -13]), { ...oval(0, -2.6, 14.6, 1.2), fine: true }, { ...oval(0, 2.6, 14.6, 1.2), fine: true }, mark(0, 1.2, [-1.8, 9], [-2.4, 11.6], [0, 13], [2.4, 11.6], [1.8, 9])] }),
  'shore-crab': () => [
    ...([1, -1] as const).flatMap((k) => [
      ...([[26, 12, 44, 18, 54, 2], [27, 6, 46, 8, 55, -10], [25, 0, 42, -3, 48, -19], [20, -6, 32, -12, 35, -25]] as const).map((q): Part => ({ ...line(4, [k * q[0], q[1]], [k * q[2], q[3]], [k * q[4], q[5]]), sharp: true })),
      tube(1, [[k * 20, 17], [k * 34, 27], [k * 32, 38]], [7, 7, 8]),
      fill(1, [[k * 38, 36], [k * 40, 48], [k * 30, 60], [k * 28, 50], [k * 24, 58], [k * 21, 46], [k * 26, 36]]),
      line(2, [k * 7, 20], [k * 9, 27]),
      oval(1, k * 9, 28, 2.6),
    ]),
    fill(0.6, [[-30, 14], [-22, 21], [0, 24], [22, 21], [30, 14], [22, -2], [12, -11], [-12, -11], [-22, -2]]),
    mark(1, 1.4, [-12, 10], [-8, 2], [0, 0], [8, 2], [12, 10]),
    mark(1, 1.4, [-6, -6], [0, -4.6], [6, -6]),
  ],
  'grey-mullet': () => fish({ deep: 21, tail: 14, fins: [[-2, 9], [-24, 7]], tone: 0.3, stripes: true }),
  mackerel: () => fish({ deep: 18, tail: 17, fins: [[8, 8], [-14, 6]], tone: 0, bars: true }),
};

/** A fish, heading right. */
function fish(o: { deep: number; tail: number; fins: readonly (readonly [number, number])[]; tone: Tone; stripes?: boolean; bars?: boolean }): Part[] {
  const d = o.deep / 2;
  const top = (x: number) => d * Math.sqrt(Math.max(0, 1 - ((x - 6) / 50) ** 2));
  return [
    poly(0.6, [-38, 0], [-56, o.tail], [-50, 0], [-56, -o.tail]),
    ...o.fins.map(([x, h]) => poly(0.6, [x + 6, top(x) - 1], [x - 1, top(x) + h], [x - 9, top(x) - 1])),
    poly(0.6, [10, -d + 1], [2, -d - 6], [-4, -d + 1]),
    poly(0.6, [-18, -d + 2], [-24, -d - 4], [-28, -d + 4]),
    fill(o.tone, [[52, 0], [44, d * 0.6], [26, d], [2, d * 0.96], [-22, d * 0.6], [-42, d * 0.2], [-42, -d * 0.2], [-22, -d * 0.6], [2, -d * 0.96], [26, -d], [44, -d * 0.6]]),
    ...(o.stripes ? [-0.4, 0, 0.4].map((k) => mark(0.6, 1.2, [30, d * k * 1.2], [0, d * k * 1.3], [-34, d * k * 0.4])) : []),
    ...(o.bars ? [-32, -25, -18, -11, -4, 3, 10, 17, 24].map((x) => mark(1, 2.2, [x + 1, top(x) * (x < -8 ? 0.8 : 0.93)], [x - 2, d * 0.4], [x + 1.4, d * 0.12])) : []),
    mark(1, 1.2, [33, d * 0.8], [30, 0], [33, -d * 0.8]),
    poly(0.6, [28, -1], [16, -5], [18, 1]),
    ...eye(42, d * 0.2, 2.6),
  ];
}

const OWN: Readonly<Record<string, () => Part[]>> = { ...BIRDS, ...CATS, ...BEASTS };

/** The general figure of a kind, for a species with none of its own yet. */
const GENERAL: Readonly<Record<Kind, () => Part[]>> = {
  bird: () => small(),
  mammal: () => [
    tube(1, [[8, 32], [-10, 36], [-24, 30]], [8, 6, 3]),
    ...[14, 24, 64, 73].map((x) => leg(1, x, 26, 10)),
    fill(1, [[4, 30], [10, 42], [34, 44], [60, 44], [76, 46], [80, 34], [70, 22], [40, 19], [14, 20]]),
    oval(1, 88, 48, 13, 10, -14),
    poly(1, [80, 54], [81, 68], [90, 58]),
    ...eye(92, 50, 1.8),
  ],
  fish: () => fish({ deep: 22, tail: 15, fins: [[2, 8]], tone: 1 }),
  other: () => BEASTS['shore-crab']!(),
};

// ------------------------------------------------------------------ fitting

export const FIGURE_BOX = { w: 100, h: 80, pad: 4 } as const;
const F = (x: number) => (Math.round(x * 10) / 10).toString();

/** A smooth closed (or open) curve through points, as cubic Béziers (Catmull-Rom). */
function curve(p: readonly P[], closed: boolean): string {
  const n = p.length;
  const at = (i: number): P => (closed ? p[(i + n) % n]! : p[Math.max(0, Math.min(n - 1, i))]!);
  let d = `M${F(p[0]![0])} ${F(p[0]![1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${F(b[0] + (c[0] - a[0]) / 6)} ${F(b[1] + (c[1] - a[1]) / 6)} ${F(c[0] - (e[0] - b[0]) / 6)} ${F(c[1] - (e[1] - b[1]) / 6)} ${F(c[0])} ${F(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}

function fit(parts: readonly Part[]): FigurePart[] {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const q of parts)
    for (const [x, y] of q.pts) {
      const w = (q.w ?? 0) / 2;
      x0 = Math.min(x0, x - w);
      x1 = Math.max(x1, x + w);
      y0 = Math.min(y0, y - w);
      y1 = Math.max(y1, y + w);
    }
  const { w, h, pad } = FIGURE_BOX;
  const k = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
  const ox = w / 2 - (k * (x0 + x1)) / 2;
  const oy = h / 2 + (k * (y0 + y1)) / 2;
  return parts.map((q) => {
    const pts = q.pts.map(([x, y]): P => [ox + k * x, oy - k * y]);
    const open = q.w !== undefined;
    const d = q.sharp ? `M${pts.map((p) => `${F(p[0])} ${F(p[1])}`).join('L')}${open ? '' : 'Z'}` : curve(pts, !open);
    return { d, tone: q.tone, ...(open ? { w: Math.max(0.6, Math.round(q.w! * k * 100) / 100) } : {}), ...(q.fine ? { fine: true } : {}) };
  });
}

const made = new Map<string, readonly FigurePart[]>();
/** Whether a species has a figure of its own. */
export const hasFigure = (id: string): boolean => Object.hasOwn(OWN, id);
/** A species' figure (its kind's general one, if it has none), in a box of 100 by 80. `general`: only the kind. */
export function figure(id: string, kind: Kind, general = false): readonly FigurePart[] {
  const own = !general && hasFigure(id);
  const key = own ? id : `:${kind}`;
  let f = made.get(key);
  if (!f) made.set(key, (f = fit(own ? OWN[id]!() : GENERAL[kind]())));
  return f;
}
