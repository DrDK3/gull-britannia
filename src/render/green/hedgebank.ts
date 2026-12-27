/**
 * Gull Britannia (agent fields): the hedgebanks as they are drawn, from the plan of which there are (`planHedges`,
 * ./placeGreen.ts, which this never changes). Pure and deterministic: no three.js, every shape by its place.
 *
 * The plan is lengths of 10 to 14 m from one of the picture's pixels to the next, so a hedge that runs askew of the
 * picture is a flight of steps. Here the lengths are joined into lines that bend through their meetings, the steps
 * eased out (`hedgeLines`); each length is a bank on the ground under it with a hedge grown on top (`hedgeSkin`), whose
 * height, width and leaf are read from the place, so two lengths that meet are the same thing where they meet; an end
 * that meets nothing dies away; and a hedge beside a lane has a gateway in it (`gateways`).
 *
 * Shapes, colours and what grows where are illustrative (E), after docs/1967/green.md.
 */
import type { Leaf } from '../photo/plan';
import { leafIndex } from './leafCards';
import { cellHash } from './greenMask';
import { HEDGE_FOOT_M, type HedgeSegment } from './placeGreen';

type P2 = readonly [number, number];

/** A sample of a road, lane or track a gate can open on: where, which way it runs, and half its width (m). */
export interface Way {
  e: number;
  n: number;
  de: number;
  dn: number;
  half: number;
}

/** The ways of a road network (src/render/roads.ts) that a farm's gate opens on: every class but footpaths and steps. */
export function waysOf(profiles: readonly { c: string; w: number; e: ArrayLike<number>; n: ArrayLike<number>; de: ArrayLike<number>; dn: ArrayLike<number> }[]): Way[] {
  const out: Way[] = [];
  for (const p of profiles) {
    if (p.c === 'f' || p.c === 'w' || p.c === 'x') continue;
    for (let k = 0; k < p.e.length; k++) out.push({ e: p.e[k]!, n: p.n[k]!, de: p.de[k]!, dn: p.dn[k]!, half: p.w });
  }
  return out;
}

/** How a drawn piece of hedge ends: on into the next length, dying away in the grass, or square at a gatepost. */
export type HedgeEnd = 'join' | 'taper' | 'post';

/** One of the plan's lengths as drawn: a curve between its two (eased) ends. */
export interface HedgeLine {
  /** The plan's length. */
  seg: HedgeSegment;
  p0: P2;
  p1: P2;
  /** Unit tangents at the ends, both along the direction of travel. */
  t0: P2;
  t1: P2;
  len: number;
  ends: [HedgeEnd, HedgeEnd];
  /** It has a gateway in the middle of it. */
  gate: boolean;
  /** A trough for the beasts stands at the bank's foot, on this side of its middle (1: right of travel). */
  trough?: 1 | -1;
  /** A road is near enough that the bank's foot must be looked at. */
  tight: boolean;
}

/** The gap in a hedge at a gateway, and the gate's own length between its posts (m). */
export const GATE_GAP_M = 3.3;
/** From the middle of a gateway to the end of the bank beside its post (m). */
const POST_GAP_M = GATE_GAP_M / 2 + 0.2;

/** How far an end of the plan's lengths may be moved to ease a step out (m): in the open, and beside the herds. */
export const EASE_M = { open: 3.3, herd: 0.9 } as const;

export interface HedgeRules {
  groundAt(e: number, n: number): number;
  onRoad?(e: number, n: number): boolean;
  /** One of the banks the grazing beasts keep off (BANKS): drawn where the plan has it, near enough. */
  herd?(seg: HedgeSegment): boolean;
  ways?: readonly Way[];
  /** Where the grazing beasts stand. */
  beasts?: readonly { e: number; n: number }[];
}

const key = (e: number, n: number) => `${e},${n}`;
const unit = (e: number, n: number): P2 => {
  const l = Math.hypot(e, n) || 1;
  return [e / l, n / l];
};

/** The drawn line `t` of the way along (0 … 1): the place and the unit direction there. */
export function lineAt(l: HedgeLine, t: number): { e: number; n: number; de: number; dn: number } {
  const t2 = t * t;
  const t3 = t2 * t;
  const L = l.len;
  const h0 = 2 * t3 - 3 * t2 + 1;
  const h1 = t3 - 2 * t2 + t;
  const h2 = -2 * t3 + 3 * t2;
  const h3 = t3 - t2;
  const e = h0 * l.p0[0] + h1 * L * l.t0[0] + h2 * l.p1[0] + h3 * L * l.t1[0];
  const n = h0 * l.p0[1] + h1 * L * l.t0[1] + h2 * l.p1[1] + h3 * L * l.t1[1];
  const d0 = 6 * t2 - 6 * t;
  const d1 = 3 * t2 - 4 * t + 1;
  const d3 = 3 * t2 - 2 * t;
  const [de, dn] = unit(d0 * (l.p0[0] - l.p1[0]) + L * (d1 * l.t0[0] + d3 * l.t1[0]), d0 * (l.p0[1] - l.p1[1]) + L * (d1 * l.t0[1] + d3 * l.t1[1]));
  return { e, n, de, dn };
}

/** The plan's lengths joined into lines, eased, with their gateways: one drawn length for each of the plan's, in its order. */
export function hedgeLines(segs: readonly HedgeSegment[], rules: HedgeRules): HedgeLine[] {
  interface Node {
    at: P2;
    to: number[];
    herd: boolean;
    pinned: boolean;
    now: P2;
  }
  const nodes = new Map<string, Node>();
  const node = (e: number, n: number): Node => {
    let v = nodes.get(key(e, n));
    if (!v) nodes.set(key(e, n), (v = { at: [e, n], to: [], herd: false, pinned: false, now: [e, n] }));
    return v;
  };
  const ends = segs.map((s, k) => {
    const a = node(s[0], s[1]);
    const b = node(s[2], s[3]);
    a.to.push(k);
    b.to.push(k);
    if (rules.herd?.(s)) a.herd = b.herd = true;
    return [a, b] as const;
  });
  const other = (k: number, v: Node) => (ends[k]![0] === v ? ends[k]![1] : ends[k]![0]);

  const draw = (): HedgeLine[] => {
    for (const v of nodes.values()) {
      v.now = v.at;
      if (v.to.length !== 2 || v.pinned) continue;
      const a = other(v.to[0]!, v).at;
      const b = other(v.to[1]!, v).at;
      const de = ((a[0] + b[0]) / 2 - v.at[0]) / 2;
      const dn = ((a[1] + b[1]) / 2 - v.at[1]) / 2;
      const d = Math.hypot(de, dn);
      const f = Math.min(1, (v.herd ? EASE_M.herd : EASE_M.open) / (d || 1));
      v.now = [v.at[0] + de * f, v.at[1] + dn * f];
    }
    // At a meeting of three or four the straightest pair runs through and the others end against it.
    const through = new Map<Node, Map<number, number>>();
    for (const v of nodes.values()) {
      const pair = new Map<number, number>();
      through.set(v, pair);
      const left = [...v.to];
      while (left.length >= 2) {
        let best: [number, number, number] | undefined;
        for (const a of left) for (const b of left) {
          if (a >= b) continue;
          const u = unit(other(a, v).now[0] - v.now[0], other(a, v).now[1] - v.now[1]);
          const w = unit(other(b, v).now[0] - v.now[0], other(b, v).now[1] - v.now[1]);
          const dot = u[0] * w[0] + u[1] * w[1];
          if (!best || dot < best[0]) best = [dot, a, b];
        }
        if (v.to.length > 2 && best![0] > -0.35) break;
        pair.set(best![1], best![2]);
        pair.set(best![2], best![1]);
        left.splice(left.indexOf(best![1]), 1);
        left.splice(left.indexOf(best![2]), 1);
      }
    }
    return segs.map((seg, k): HedgeLine => {
      const [a, b] = ends[k]!;
      const len = Math.hypot(b.now[0] - a.now[0], b.now[1] - a.now[1]);
      const tangent = (v: Node, from: Node, to: Node): P2 => {
        const on = through.get(v)!.get(k);
        if (on === undefined) return unit(to.now[0] - from.now[0], to.now[1] - from.now[1]);
        const far = other(on, v).now;
        return v === from ? unit(to.now[0] - far[0], to.now[1] - far[1]) : unit(far[0] - from.now[0], far[1] - from.now[1]);
      };
      return { seg, p0: a.now, p1: b.now, t0: tangent(a, a, b), t1: tangent(b, a, b), len, ends: [a.to.length > 1 ? 'join' : 'taper', b.to.length > 1 ? 'join' : 'taper'], gate: false, tight: false };
    });
  };

  let lines = draw();
  const { onRoad } = rules;
  if (onRoad) {
    // Eased onto a road, a line goes back to where the plan had it (the plan keeps its lengths off the roads).
    let moved = false;
    lines.forEach((l, k) => {
      const hit = [0.1, 0.3, 0.5, 0.7, 0.9].some((t) => {
        const p = lineAt(l, t);
        return [0, 1.2, -1.2].some((o) => onRoad(p.e + p.dn * o, p.n - p.de * o));
      });
      if (!hit) return;
      moved = true;
      ends[k]![0].pinned = ends[k]![1].pinned = true;
    });
    if (moved) lines = draw();
    for (const l of lines) l.tight = [0, 0.25, 0.5, 0.75, 1].some((t) => {
      const p = lineAt(l, t);
      return [2, -2].some((o) => onRoad(p.e + p.dn * o, p.n - p.de * o));
    });
  }
  gateways(lines, rules);
  troughs(lines, rules);
  return lines;
}

/** How near a bank a herd must be to have its water there, and one trough and the next (m). */
export const TROUGH_M = { beast: 22, apart: 60, long: 2.1, wide: 0.6, high: 0.42 } as const;

/**
 * Which of the banks the beasts know have a trough: the one nearest to a herd, on the herd's side, level along it. It
 * is tucked in at the foot, where no beast walks: they keep their noses' length off those banks (src/gull/game/banks.ts).
 */
function troughs(lines: readonly HedgeLine[], { beasts, herd, groundAt, onRoad }: HedgeRules): void {
  if (!beasts?.length || !herd) return;
  const can: { l: HedgeLine; d: number; e: number; n: number; side: 1 | -1 }[] = [];
  for (const l of lines) {
    if (l.gate || l.tight || !herd(l.seg)) continue;
    const c = lineAt(l, 0.5);
    let d: number = TROUGH_M.beast;
    let side: 1 | -1 | 0 = 0;
    for (const b of beasts) {
      const far = Math.hypot(b.e - c.e, b.n - c.n);
      if (far < d) [d, side] = [far, (b.e - c.e) * c.dn - (b.n - c.n) * c.de > 0 ? 1 : -1];
    }
    if (!side) continue;
    const at = (a: number): P2 => [c.e + c.de * a + c.dn * 1.6 * side, c.n + c.dn * a - c.de * 1.6 * side];
    const [p, q] = [at(-1), at(1)];
    if (Math.abs(groundAt(...p) - groundAt(...q)) > 0.16 || onRoad?.(...p) || onRoad?.(...q)) continue;
    can.push({ l, d, e: c.e, n: c.n, side });
  }
  can.sort((a, b) => a.d - b.d || a.e - b.e || a.n - b.n);
  const kept: P2[] = [];
  for (const { l, e, n, side } of can) {
    if (kept.some((k) => Math.hypot(k[0] - e, k[1] - n) < TROUGH_M.apart)) continue;
    kept.push([e, n]);
    l.trough = side;
  }
}

/** Between the edge of a way and the middle of a hedge with a gate on to it (m), and one gate and the next. */
export const GATE_REACH_M = { least: 1.6, most: 14, apart: 45 } as const;

/**
 * Which lengths have a gateway: beside a road, a lane or a track (the way passes within GATE_REACH_M of the length's
 * middle), level enough to hang a gate, going on at one end or both, the nearest to the way first and none within `apart` of
 * another. A field that meets no way has none.
 */
function gateways(lines: readonly HedgeLine[], { ways, groundAt, onRoad }: HedgeRules): void {
  if (!ways?.length) return;
  const C = 20;
  const cells = new Map<number, Way[]>();
  for (const w of ways) {
    const k = Math.floor(w.e / C) * 100003 + Math.floor(w.n / C);
    const l = cells.get(k);
    if (l) l.push(w);
    else cells.set(k, [w]);
  }
  const found: { d: number; k: number; e: number; n: number }[] = [];
  lines.forEach((l, k) => {
    if (l.ends[0] !== 'join' && l.ends[1] !== 'join') return;
    const m = lineAt(l, 0.5);
    let d = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const w of cells.get((Math.floor(m.e / C) + i) * 100003 + Math.floor(m.n / C) + j) ?? []) d = Math.min(d, Math.hypot(w.e - m.e, w.n - m.n) - w.half);
    }
    if (d < GATE_REACH_M.least || d > GATE_REACH_M.most) return;
    const g = (a: number, o: number) => groundAt(m.e + m.de * a + m.dn * o, m.n + m.dn * a - m.de * o);
    if (Math.abs(g(2, 0) - g(-2, 0)) > 0.9 || Math.abs(g(0, 2) - g(0, -2)) > 1.5) return;
    if (onRoad && [-1.9, 0, 1.9].some((a) => onRoad(m.e + m.de * a, m.n + m.dn * a))) return;
    found.push({ d, k, e: m.e, n: m.n });
  });
  found.sort((a, b) => a.d - b.d || a.k - b.k);
  const taken: typeof found = [];
  for (const f of found) {
    if (taken.some((t) => Math.hypot(t.e - f.e, t.n - f.n) < GATE_REACH_M.apart)) continue;
    taken.push(f);
    lines[f.k]!.gate = true;
  }
}

/** Smooth noise of a place, 0 … 1, its lumps `size` m across. */
export function placeNoise(e: number, n: number, size: number, what: number): number {
  const x = e / size;
  const y = n / size;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = (x - i) ** 2 * (3 - 2 * (x - i));
  const v = (y - j) ** 2 * (3 - 2 * (y - j));
  const h = (a: number, b: number) => cellHash(i + a, j + b, what);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}

function lumps(x: number, y: number, z: number, size: number, what: number): number {
  const k = Math.floor(y / size);
  const f = y / size - k;
  const u = f * f * (3 - 2 * f);
  return placeNoise(x, z, size, what + k * 7) * (1 - u) + placeNoise(x, z, size, what + (k + 1) * 7) * u;
}

const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** What the hedge is at a place: the bank's height, the hedge's over it, half its width, how far its top leans, its leaf. */
export function hedgeAt(e: number, n: number): { bank: number; top: number; wide: number; lean: number; hazel: number; stone: number } {
  const grown = step(0.3, 0.72, placeNoise(e, n, 42, 101));
  const rough = placeNoise(e, n, 6.5, 102) - 0.5;
  return {
    bank: 0.6 + 0.4 * placeNoise(e, n, 55, 103),
    top: Math.min(3, Math.max(1.2, 1.3 + 1.35 * grown + rough * (0.5 + 0.9 * grown))),
    wide: 0.62 + 0.3 * grown + 0.25 * (placeNoise(e, n, 5, 104) - 0.5),
    lean: (placeNoise(e, n, 12, 105) - 0.5) * 0.5 * grown,
    hazel: step(0.42, 0.68, placeNoise(e, n, 13, 106)),
    stone: step(0.6, 0.72, placeNoise(e, n, 24, 107)),
  };
}

/** What a vertex is made of, for the shader (./townGreen.ts): leaves, the bank's grass, its stone facing, or a plain thing. */
export const STUFF = { leaf: 0, bank: 1, stone: 2, plain: 3 } as const;
/** Gull Britannia (canopy): a leaf card's sprig rides on STUFF.leaf, its number on the sheet and one, times this (all under a half). */
export const SPRIG_STEP = 0.02;
/** What a stretch of hedge is made of: hazel where it is hazel, otherwise thorn, with a sycamore, an elm or an ash shooting up in it every so often. */
function hedgeLeaf(c: Cut, up: number, pick: number): Leaf {
  if (pick < (0.5 - up) * 1.1) return 'bramble';
  const stand = placeNoise(c.e, c.n, 7, 211);
  if (stand > 0.72) return placeNoise(c.e, c.n, 31, 213) > 0.5 ? 'elm' : 'sycamore';
  if (c.hazel > 0.5) return 'beech'; // (the sheet's hazel is all discs: a beech's leaf reads as the hazel it stands for)
  return stand < 0.4 ? 'blackthorn' : 'hawthorn';
}

type RGB = readonly [number, number, number];
const lin = (hex: number): RGB => {
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return [f(((hex >> 16) & 255) / 255), f(((hex >> 8) & 255) / 255), f((hex & 255) / 255)];
};
const HAWTHORN = lin(0x344a26);
const HAZEL = lin(0x4a602c);
const BRAMBLE = lin(0x3b5229);
const GRASS = lin(0x4a5a2b);
const GRASS_FOOT = lin(0x3a4823);
/** Grass in seed. */
const SEED = lin(0x66683a);
const IRON = lin(0x3a302a);
const STONE = lin(0x5c574e);
const FERN = lin(0x4c682d);
const PARSLEY = lin(0xcfd0bf);
const FOXGLOVE = lin(0x94396f);
const OAK = lin(0x6d6557);
/** An old trough's stone, green with damp. */
const TROUGH = lin(0x55564a);
/** Standing water with the sky in it: a matt material has no mirror. */
const WATER = lin(0x5c6c74);
const GRANITE = lin(0x77746c);
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const shade = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** Above 0 when a, b, d turn anticlockwise seen from the side away from `from`. */
function facing(a: readonly number[], b: readonly number[], d: readonly number[], from: readonly number[]): number {
  const [ux, uy, uz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const [vx, vy, vz] = [d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!];
  return (uy * vz - uz * vy) * (a[0]! - from[0]!) + (uz * vx - ux * vz) * (a[1]! - from[1]!) + (ux * vy - uy * vx) * (a[2]! - from[2]!);
}

/** Triangles, in the scene's frame (x east, y up, z south). */
export class Mesh {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly stuff: number[] = [];
  /** A leaf card's corner, half size and seed; elsewhere (size 0) how far along the hedge and up the bank, for the stones. */
  readonly card: number[] = [];
  readonly index: number[] = [];

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, stuff: number, a = 0, b = 0, size = 0, seed = 0): number {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.col.push(c[0], c[1], c[2]);
    this.stuff.push(stuff);
    this.card.push(a, b, size, seed);
    return this.pos.length / 3 - 1;
  }
  /** Four corners in turn, seen from the side away from `from`. */
  quad(p: readonly (readonly number[])[], c: RGB, stuff: number, from: readonly number[]): void {
    const [a, p1, q, p3] = p as [number[], number[], number[], number[]];
    const [b, d] = facing(a, p1, p3, from) < 0 ? [p3, p1] : [p1, p3];
    const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
    const v = [d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!];
    const x = u[1]! * v[2]! - u[2]! * v[1]!;
    const y = u[2]! * v[0]! - u[0]! * v[2]!;
    const z = u[0]! * v[1]! - u[1]! * v[0]!;
    const l = Math.hypot(x, y, z) || 1;
    const k = [a, b, q, d].map((w) => this.vertex(w[0]!, w[1]!, w[2]!, x / l, y / l, z / l, c, stuff));
    this.index.push(k[0]!, k[1]!, k[2]!, k[0]!, k[2]!, k[3]!);
  }
  /** A tuft of grass: a card of blades that fan from its foot. */
  tuft(x: number, y: number, z: number, n: readonly number[], c: RGB, size: number, seed: number): void {
    const from = this.stuff.length;
    this.leaves(x, y + size * 0.85, z, n, c, size, seed);
    for (let v = from; v < this.stuff.length; v++) this.stuff[v] = STUFF.bank;
  }
  /** Gull Britannia (canopy): `leaf` is the photographed sprig it carries where there are any (none: flowers, which the shader draws). */
  leaves(x: number, y: number, z: number, n: readonly number[], c: RGB, size: number, seed: number, leaf?: Leaf): void {
    const stuff = STUFF.leaf + (leaf ? (leafIndex(leaf) + 1) * SPRIG_STEP : 0);
    const k = this.vertex(x, y, z, n[0]!, n[1]!, n[2]!, c, stuff, -1, -1, size, seed);
    this.vertex(x, y, z, n[0]!, n[1]!, n[2]!, c, stuff, 1, -1, size, seed);
    this.vertex(x, y, z, n[0]!, n[1]!, n[2]!, c, stuff, 1, 1, size, seed);
    this.vertex(x, y, z, n[0]!, n[1]!, n[2]!, c, stuff, -1, 1, size, seed);
    this.index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
}

/** A cut across a hedgebank: its middle on the ground, the way it runs, and everything `hedgeAt` says there as drawn. */
interface Cut {
  e: number;
  n: number;
  de: number;
  dn: number;
  /** Ground in the middle and under each foot (left of travel, right). */
  g: number;
  foot: [number, number];
  gs: [number, number];
  shoulder: [number, number];
  /** The ground's rise to the right. */
  cross: number;
  bank: number;
  top: number;
  wide: number;
  lean: number;
  hazel: number;
  stone: [number, number];
  /** 1 along the hedge, dying to 0 at an end that meets nothing. */
  k: number;
  s: number;
}

/** How far an end that meets nothing takes to die away (m), and the short stub beyond a gateway. */
const TAPER_M = { free: 4, stub: 1.9 } as const;
/** A hedge draws in to its end by a gatepost over this (m). */
const POST_M = 0.8;

function cutAt(l: HedgeLine, s: number, rules: HedgeRules): Cut {
  const { e, n, de, dn } = lineAt(l, s / l.len);
  const G = rules.groundAt;
  const h = hedgeAt(e, n);
  const g = G(e, n);
  let k = 1;
  const taper = l.gate ? TAPER_M.stub : TAPER_M.free;
  if (l.ends[0] === 'taper') k = Math.min(k, s / taper);
  if (l.ends[1] === 'taper') k = Math.min(k, (l.len - s) / taper);
  const post = l.gate ? Math.min(1, Math.max(0, (Math.abs(s - l.len / 2) - POST_GAP_M) / POST_M)) : 1;
  const drawn = Math.sqrt(1 - (1 - post) ** 2);
  // A stub three metres long beyond a gate is a bush, not a column of the hedge's whole height.
  const stub = l.gate && l.ends[s < l.len / 2 ? 0 : 1] === 'taper' ? 0.5 : 1;
  k = Math.max(0, k);
  const soft = Math.sqrt(1 - (1 - k) ** 2);
  // The stone facing is a side's, read a metre and a half out on that side, so that both lengths at a meeting agree.
  const stone = [-1, 1].map((q) => (k < 1 ? 0 : hedgeAt(e + dn * q * 1.5, n - de * q * 1.5).stone * h.stone)) as [number, number];
  const foot = [-1, 1].map((q) => {
    let f = HEDGE_FOOT_M * (0.3 + 0.7 * soft);
    if (l.tight && rules.onRoad) for (let i = 0; i < 4 && f > 0.6 && rules.onRoad(e + dn * q * (f + 0.1), n - de * q * (f + 0.1)); i++) f -= 0.2;
    return f;
  }) as [number, number];
  const gs = [G(e - dn * foot[0], n + de * foot[0]), G(e + dn * foot[1], n - de * foot[1])] as [number, number];
  return {
    e, n, de, dn, g, foot, gs, stone,
    shoulder: [foot[0] * (0.66 + 0.2 * stone[0]), foot[1] * (0.66 + 0.2 * stone[1])],
    cross: Math.max(-0.9, Math.min(0.9, (gs[1] - gs[0]) / (foot[0] + foot[1]))),
    // Its top wanders by a hand or two in every couple of metres: slumped, trodden, built up again.
    bank: h.bank * (0.12 + 0.88 * soft) * (0.72 + 0.56 * placeNoise(e, n, 1.7, 191)),
    top: h.top * (0.1 + 0.9 * soft) * (0.66 + 0.34 * drawn) * stub,
    wide: Math.min(h.wide * (0.3 + 0.7 * soft) * (0.6 + 0.4 * drawn), Math.min(foot[0], foot[1]) * 0.95),
    // Towards one side of the country, not of the line: two lengths may be drawn from opposite ends.
    lean: h.lean * k * (dn - de),
    hazel: h.hazel,
    k,
    s,
  };
}

/** The bank's top at `o` to the right of the middle: half tilted to the slope, and never under the ground beside it. */
const crown = (c: Cut, o: number) => Math.max(c.g + c.bank + c.cross * o * 0.5, c.g + (o < 0 ? ((c.gs[0] - c.g) * -o) / c.foot[0] : ((c.gs[1] - c.g) * o) / c.foot[1]) + 0.12 * c.k);

/** A point of the hedge's skin, `a` round it from the right side's foot (0) over the top to the left's (π): (o, y). */
function leafAt(c: Cut, a: number): [number, number] {
  const co = Math.cos(a);
  const up = Math.sin(a) ** 0.7;
  const o = Math.sign(co) * Math.abs(co) ** 0.6 * c.wide * (0.88 + 0.2 * Math.sin(Math.PI * Math.min(1, up * 1.2)));
  return [o + c.lean * up, crown(c, Math.max(-c.shoulder[0], Math.min(c.shoulder[1], o * 0.9))) - 0.12 + c.top * up];
}

function leafColour(c: Cut, up: number, tone: number): RGB {
  return shade(mix(mix(HAWTHORN, HAZEL, c.hazel), BRAMBLE, Math.max(0, 0.45 - up) * 1.2), (0.62 + 0.5 * up) * tone);
}

export interface SkinForm {
  /** Between one cut and the next, along the hedge (m, about). */
  step: number;
  /** Points of the leaf's skin across, and of each side of the bank. */
  leaf: number;
  bank: number;
  /** Lumps, leaf sprays and what grows on the bank: the near form. */
  near: boolean;
}
export const FORMS = {
  far: { step: 3.4, leaf: 7, bank: 2, near: false },
  near: { step: 0.5, leaf: 11, bank: 6, near: true },
  nearLow: { step: 0.8, leaf: 9, bank: 3, near: true },
} as const satisfies Record<string, SkinForm>;

/** The pieces of a length that are drawn: all of it, or the two sides of its gateway. */
export function piecesOf(l: HedgeLine): { from: number; to: number; ends: [HedgeEnd, HedgeEnd] }[] {
  if (!l.gate) return [{ from: 0, to: l.len, ends: l.ends }];
  return [{ from: 0, to: l.len / 2 - POST_GAP_M, ends: [l.ends[0], 'post'] }, { from: l.len / 2 + POST_GAP_M, to: l.len, ends: ['post', l.ends[1]] }];
}

/** One length of hedgebank into `m`: its bank, its hedge, its gate. */
export function hedgeSkin(m: Mesh, l: HedgeLine, form: SkinForm, rules: HedgeRules): void {
  for (const p of piecesOf(l)) {
    const steps = Math.max(1, Math.round((p.to - p.from) / form.step));
    // A cut beyond each end as well, for the skin's own slope there: two lengths that meet are shaded alike.
    const cuts: Cut[] = [];
    for (let i = -1; i <= steps + 1; i++) cuts.push(cutAt(l, p.from + ((p.to - p.from) * i) / steps, rules));
    sheet(m, cuts, form, 'right', p.ends);
    sheet(m, cuts, form, 'left', p.ends);
    sheet(m, cuts, form, 'leaf', p.ends);
    if (form.near) sprays(m, l, p, rules);
  }
  if (l.gate) gate(m, l, rules);
  if (l.trough) trough(m, l, l.trough, rules);
}

/** A sheet of the skin, cut by cut: one side of the bank, or the hedge from its right foot over to its left. */
function sheet(m: Mesh, cuts: readonly Cut[], form: SkinForm, what: 'left' | 'right' | 'leaf', ends: readonly HedgeEnd[]): void {
  const across = what === 'leaf' ? form.leaf : form.bank;
  const grid: { p: number[]; c: RGB; stuff: number; b: number }[][] = cuts.map((c) => {
    const row: { p: number[]; c: RGB; stuff: number; b: number }[] = [];
    const place = (o: number, y: number): number[] => [c.e + c.dn * o, y, -(c.n - c.de * o)];
    if (what === 'leaf') {
      for (let j = 0; j < across; j++) {
        const f = j / (across - 1);
        const a = Math.PI * f;
        const [o, y] = leafAt(c, a);
        const p = place(o, y);
        const up = Math.sin(a) ** 0.7;
        let tone = 1;
        if (j && j < across - 1) {
          // Lumps of leaf, pushed out of the skin and in: the same big ones in both forms, so that nothing jumps.
          const big = lumps(p[0]!, p[1]!, p[2]!, 1.5, 111) - 0.5;
          const small = form.near ? lumps(p[0]!, p[1]!, p[2]!, 0.55, 131) - 0.5 : 0;
          const out = (big * 0.5 + small * 0.34) * Math.min(1, c.wide * 1.4) * (0.35 + 0.65 * c.k);
          const co = Math.cos(a);
          p[0]! += c.dn * co * out;
          p[2]! += c.de * co * out;
          p[1]! += Math.max(0.25, up) * out * 1.3;
          tone = 1 + big * 0.35 + small * 0.5;
        }
        row.push({ p, c: leafColour(c, up, tone), stuff: STUFF.leaf, b: 0 });
      }
      return row;
    }
    const q = what === 'right' ? 1 : 0;
    const sign = q ? 1 : -1;
    for (let j = 0; j < across; j++) {
      // From under the ground at the foot up to the shoulder (the left side the other way, so both face outwards).
      const f = (q ? j : across - 1 - j) / (across - 1);
      const o = c.foot[q]! + (c.shoulder[q]! - c.foot[q]!) * f;
      const y0 = c.gs[q]! - 0.35;
      const y1 = crown(c, sign * c.shoulder[q]!);
      const p = place(sign * o, y0 + (y1 - y0) * f);
      let tone = 1;
      if (form.near && f > 0 && f < 1) {
        const lump = lumps(p[0]!, p[1]!, p[2]!, 0.7, 151) - 0.5;
        // Slumped here, bulging there, with a finer raggedness on it; a stone face is steadier than an earth one.
        const fine = lumps(p[0]!, p[1]!, p[2]!, 0.28, 157) - 0.5;
        const out = (lump * 0.42 + fine * 0.16) * c.k * (1 - 0.55 * c.stone[q]!);
        p[0]! += c.dn * sign * out;
        p[2]! += c.de * sign * out;
        p[1]! += out * 0.5;
        // In its own shade under the hedge, and where it goes in.
        tone += lump * 0.4 + fine * 0.3 - 0.5 * f ** 3;
      }
      const st = c.stone[q]!;
      row.push({ p, c: shade(mix(mix(GRASS_FOOT, GRASS, f), STONE, st * 0.9), tone), stuff: STUFF.bank + st, b: p[1]! - c.gs[q]! });
    }
    return row;
  });
  const first = m.pos.length / 3;
  const inner = cuts.length - 2;
  for (let i = 1; i <= inner; i++) {
    for (let j = 0; j < across; j++) {
      const v = grid[i]![j]!;
      const a = grid[i + 1]![j]!.p;
      const b = grid[i - 1]![j]!.p;
      const c = grid[i]![Math.min(across - 1, j + 1)]!.p;
      const d = grid[i]![Math.max(0, j - 1)]!.p;
      const u = [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
      const w = [c[0]! - d[0]!, c[1]! - d[1]!, c[2]! - d[2]!];
      let x = u[1]! * w[2]! - u[2]! * w[1]!;
      let y = u[2]! * w[0]! - u[0]! * w[2]!;
      let z = u[0]! * w[1]! - u[1]! * w[0]!;
      const L = Math.hypot(x, y, z) || 1;
      x /= L;
      y /= L;
      z /= L;
      m.vertex(v.p[0]!, v.p[1]!, v.p[2]!, x, y, z, v.c, v.stuff, cuts[i]!.s, v.b);
    }
  }
  for (let i = 0; i + 1 < inner; i++) {
    for (let j = 0; j + 1 < across; j++) {
      const a = first + i * across + j;
      const b = a + across;
      m.index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  // Where it does not run on into the next length it is closed: the hedge's end rounded in leaf, the bank's by the hedge's.
  if (what !== 'leaf') return;
  for (const [end, i] of [[0, 1], [1, inner]] as const) {
    if (ends[end] === 'join') continue;
    const c = cuts[i]!;
    const back = end ? 1 : -1;
    const row = grid[i]!;
    const n: [number, number, number] = [c.de * back, 0, -c.dn * back];
    const out = (p: readonly number[], d: number): number[] => [p[0]! + n[0] * d, p[1]!, p[2]! + n[2] * d];
    const mid = m.vertex(...(out([c.e, c.g + c.bank + c.top * 0.45, -c.n], ends[end] === 'post' ? 0.12 : 0.3 * c.wide) as [number, number, number]), n[0], 0.2, n[2], leafColour(c, 0.5, 0.9), STUFF.leaf);
    const ring = row.map((v) => m.vertex(v.p[0]!, v.p[1]!, v.p[2]!, n[0], 0.3, n[2], v.c, STUFF.leaf));
    // Seen from beyond the end, the ring runs from the right foot over to the left: clockwise at the far end's face.
    for (let j = 0; j + 1 < ring.length; j++) m.index.push(mid, ring[back > 0 ? j + 1 : j]!, ring[back > 0 ? j : j + 1]!);
    m.index.push(mid, ring[back > 0 ? 0 : ring.length - 1]!, ring[back > 0 ? ring.length - 1 : 0]!);
    // The bank's own end: a wall of stone at a gate, turf where it dies away.
    const place = (o: number, y: number): number[] => [c.e + c.dn * o, y, -(c.n - c.de * o)];
    const face = [place(-c.foot[0], c.gs[0] - 0.35), place(c.foot[1], c.gs[1] - 0.35), place(c.shoulder[1], crown(c, c.shoulder[1])), place(-c.shoulder[0], crown(c, -c.shoulder[0]))];
    const post = ends[end] === 'post';
    m.quad(face, post ? STONE : GRASS_FOOT, post ? STUFF.stone : STUFF.bank, [c.e - n[0], c.g, -c.n - n[2]]);
    for (let v = m.pos.length / 3 - 4; v < m.pos.length / 3; v++) {
      m.card[v * 4] = (m.pos[v * 3]! - c.e) * c.dn + (m.pos[v * 3 + 2]! + c.n) * c.de;
      m.card[v * 4 + 1] = m.pos[v * 3 + 1]! - c.g;
    }
  }
}

/** Sprays of leaf over a piece of hedge, and what grows on its bank in June: bramble, fern, cow parsley, foxgloves. */
function sprays(m: Mesh, l: HedgeLine, p: { from: number; to: number }, rules: HedgeRules): void {
  const [ke, kn] = [Math.round(l.seg[0] + l.seg[2]), Math.round(l.seg[1] + l.seg[3])];
  let k = Math.round(p.from * 10);
  const r = () => cellHash(ke, kn, 1000 + k++);
  const span = p.to - p.from;
  // The cuts are worked at a metre and the sprays take the nearest: a spray is a foot across.
  const cuts: Cut[] = [];
  const many = Math.max(1, Math.round(span * 2));
  for (let i = 0; i <= many; i++) cuts.push(cutAt(l, p.from + (span * i) / many, rules));
  const at = (f: number) => cuts[Math.round(f * many)]!;
  const put = (c: Cut, a: number, o: number, y: number): [number, number, number] => [c.e + c.de * a + c.dn * o, y, -(c.n + c.dn * a - c.de * o)];
  for (let i = 0; i < span * 32; i++) {
    const c = at(r());
    const a = Math.PI * (0.03 + 0.94 * r());
    const size = (0.13 + 0.17 * r()) * (0.5 + 0.5 * c.k);
    const shift = (r() - 0.5) * 0.5;
    const tall = r();
    const [tone, seed] = [r(), r() * 50];
    if (c.k < 0.12) continue;
    const [o, y] = leafAt(c, a);
    const up = Math.sin(a) ** 0.7;
    const [x, , z] = put(c, shift, o * 0.96, y);
    // Shoots of the year stand over the top: (canopy) more of them, and further where the hedge has not been cut, for a ragged line.
    const lift = up > 0.8 && tall > 0.45 ? (tall - 0.45) * (0.35 + 0.45 * placeNoise(c.e, c.n, 5, 217)) * c.k : 0;
    const co = Math.cos(a);
    m.leaves(x, y - 0.06 + lift, z, unit3(c.dn * co, 0.35 + up * 0.8, c.de * co), leafColour(c, up, 0.85 + 0.5 * tone), size * 1.4, seed, hedgeLeaf(c, up, fract(seed * 7.13)));
  }
  // Rank grass, bramble and trailing leaf along the bank's foot and where the hedge comes down on it: no ruled lines.
  for (let i = 0; i < span * 20; i++) {
    const c = at(r());
    const q = r() < 0.5 ? 0 : 1;
    const where = r();
    const [shift, tone, size] = [(r() - 0.5) * 0.5, 0.7 + 0.6 * r(), 0.1 + 0.13 * r()];
    if (c.k < 0.12) continue;
    const sign = q ? 1 : -1;
    // Grass at the foot (thickest), on the face, and hanging with the bramble over the shoulder.
    const f = where < 0.5 ? 0.02 : where < 0.7 ? 0.15 + 0.7 * r() : 1;
    const o = sign * (c.foot[q]! + (c.shoulder[q]! - c.foot[q]!) * f + (f ? 0 : 0.1));
    const y = c.gs[q]! + (crown(c, sign * c.shoulder[q]!) - c.gs[q]!) * f;
    const [x, , z] = put(c, shift, o, y);
    const n = unit3(c.dn * sign * 0.6, 0.8, c.de * sign * 0.6);
    if (f < 1) m.tuft(x, y - 0.05, z, n, shade(mix(GRASS, SEED, where * 0.7 * tone), tone * 1.15), size * 1.25, r() * 50);
    else m.leaves(x, y - size * 0.7, z, n, shade(mix(BRAMBLE, FERN, c.hazel * 0.5), tone * 0.85), size * 1.6, r() * 50, where > 0.86 ? 'ivy' : 'bramble');
  }
  for (let i = 0; i < span * 6; i++) {
    const c = at(r());
    const q = r() < 0.5 ? 0 : 1;
    const f = 0.1 + 0.85 * r();
    const what = r();
    const shift = (r() - 0.5) * 0.5;
    const big = r();
    if (c.k < 0.3) continue;
    const sign = q ? 1 : -1;
    const o = sign * (c.foot[q]! + (c.shoulder[q]! - c.foot[q]!) * f);
    const y = c.gs[q]! + (crown(c, sign * c.shoulder[q]!) - c.gs[q]!) * f;
    const n = unit3(c.dn * sign, 0.8, c.de * sign);
    // Cow parsley and foxgloves come in drifts along the bank.
    const drift = placeNoise(c.e, c.n, 9, 171);
    if (what < 0.3 && drift > 0.52) {
      const [x, , z] = put(c, shift, o, y);
      const h = 0.4 + 0.35 * big;
      stalk(m, x, y, z, h, 0.012, FERN, FERN);
      m.leaves(x, y + h, z, [0, 1, 0], PARSLEY, 0.09 + 0.07 * big, r() * 50);
    } else if (what > 0.86 && drift < 0.36) {
      const [x, , z] = put(c, shift, o, y);
      const h = 0.55 + 0.5 * big;
      stalk(m, x, y, z, h, 0.014, FERN, FERN);
      // The bells, biggest at the foot of the spike.
      for (let j = 0; j < 5; j++) m.leaves(x, y + h * (0.42 + 0.115 * j), z, n, shade(FOXGLOVE, 0.9 + 0.12 * j), 0.062 - 0.008 * j, r() * 50);
    } else {
      const [x, , z] = put(c, shift, o, y);
      m.leaves(x, y + 0.05, z, n, shade(what < 0.65 ? BRAMBLE : mix(FERN, GRASS, big * 0.6), 0.75 + 0.4 * big), what < 0.65 ? 0.13 + 0.13 * big : 0.2 + 0.2 * big, r() * 50, what < 0.65 ? 'bramble' : 'bracken');
    }
  }
}

const fract = (x: number) => x - Math.floor(x);
const unit3 = (x: number, y: number, z: number): [number, number, number] => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/** A stem or a spike: three thin faces coming to a point. */
function stalk(m: Mesh, x: number, y: number, z: number, h: number, r: number, foot: RGB, tip: RGB): void {
  const top = m.vertex(x, y + h, z, 0, 1, 0, tip, STUFF.plain);
  const ring = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return m.vertex(x + Math.cos(a) * r, y, z - Math.sin(a) * r, Math.cos(a), 0.4, -Math.sin(a), foot, STUFF.plain);
  });
  for (let i = 0; i < 3; i++) m.index.push(ring[i]!, ring[(i + 1) % 3]!, top);
}

/** A five-barred gate shut across the gap, hung between two posts of granite or of oak. */
function gate(m: Mesh, l: HedgeLine, rules: HedgeRules): void {
  const c = lineAt(l, 0.5);
  const half = GATE_GAP_M / 2;
  const g = (a: number) => rules.groundAt(c.e + c.de * a, c.n + c.dn * a);
  const [g0, g1] = [g(-half), g(half)];
  /** A stick between two places along the gate (a) and up from the ground (y), `w` deep and `t` thick. */
  const stick = (a0: number, y0: number, a1: number, y1: number, w: number, t: number, col: RGB, ends = false) => {
    const la = a1 - a0;
    const ly = y1 - y0;
    const len = Math.hypot(la, ly);
    const [ua, uy] = [(-ly / len) * (w / 2), (la / len) * (w / 2)];
    const at = (a: number, y: number, o: number) => [c.e + c.de * a + c.dn * o, g0 + ((g1 - g0) * (a + half)) / (2 * half) + y, -(c.n + c.dn * a - c.de * o)];
    const ring = (a: number, y: number) => [at(a - ua, y - uy, t / 2), at(a + ua, y + uy, t / 2), at(a + ua, y + uy, -t / 2), at(a - ua, y - uy, -t / 2)];
    const A = ring(a0, y0);
    const B = ring(a1, y1);
    const heart = at((a0 + a1) / 2, (y0 + y1) / 2, 0);
    for (let i = 0; i < 4; i++) m.quad([A[i]!, B[i]!, B[(i + 1) % 4]!, A[(i + 1) % 4]!], col, STUFF.plain, heart);
    if (ends) m.quad(B, shade(col, 1.15), STUFF.plain, heart);
  };
  const v = cellHash(Math.round(c.e), Math.round(c.n), 181);
  const granite = v < 0.55;
  for (const a of [-half, half]) stick(a, -0.4, a, granite ? 1.35 : 1.5, granite ? 0.27 : 0.2, granite ? 0.24 : 0.2, granite ? GRANITE : shade(OAK, 0.75), true);
  const e = half - 0.2;
  const wood = shade(OAK, 0.85 + 0.3 * cellHash(Math.round(c.e), Math.round(c.n), 182));
  for (const a of [-e, e]) stick(a, 0.12, a, a < 0 === v < 0.5 ? 1.35 : 1.22, 0.1, 0.07, wood, true);
  for (const y of [0.2, 0.38, 0.58, 0.82, 1.12]) stick(-e, y, e, y, y > 1 ? 0.1 : 0.075, 0.03, wood);
  const s = v < 0.5 ? 1 : -1;
  stick(-e * s, 0.2, e * 0.55 * s, 1.1, 0.07, 0.025, wood);
  // Its ironwork: two strap hinges on the hanging post's side, long at the top, and the latch on the other.
  for (const [y, long] of [[1.12, 0.62], [0.38, 0.4]] as const) stick(-half * s, y, (long - half) * s, y, 0.05, 0.085, IRON);
  stick((e - 0.12) * s, 0.98, half * s, 0.98, 0.04, 0.09, IRON);
}

/** A stone trough, full to a hand below its rim. */
function trough(m: Mesh, l: HedgeLine, side: 1 | -1, rules: HedgeRules): void {
  const c = cutAt(l, l.len / 2, rules);
  const { long, wide, high } = TROUGH_M;
  const mid = c.foot[side > 0 ? 1 : 0]! + wide / 2;
  const spot = (a: number, o: number): P2 => [c.e + c.de * a + c.dn * o * side, c.n + c.dn * a - c.de * o * side];
  const corners = [[-long / 2, mid - wide / 2], [long / 2, mid - wide / 2], [long / 2, mid + wide / 2], [-long / 2, mid + wide / 2]] as const;
  const ground = corners.map(([a, o]) => rules.groundAt(...spot(a, o)));
  const rim = Math.max(...ground) + high;
  const foot = Math.min(...ground) - 0.1;
  const heart = [spot(0, mid)[0], (rim + foot) / 2, -spot(0, mid)[1]];
  const at = (a: number, o: number, y: number) => { const [e, n] = spot(a, o); return [e, y, -n]; };
  /** The corners drawn in by `t`, at a height. */
  const ring = (t: number, y: number) => corners.map(([a, o]) => at(a - Math.sign(a) * t, o - Math.sign(o - mid) * t, y));
  const [low, top, lip, water] = [ring(0, foot), ring(0, rim), ring(0.09, rim), ring(0.09, rim - 0.1)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    // Mossed at the foot, bare where the beasts' necks rub it.
    const from = m.pos.length / 3;
    m.quad([low[i]!, low[j]!, top[j]!, top[i]!], TROUGH, STUFF.plain, heart);
    const moss = shade(GRASS_FOOT, 0.8);
    for (let v = from; v < from + 4; v++) if (m.pos[v * 3 + 1]! < foot + 0.01) for (let k = 0; k < 3; k++) m.col[v * 3 + k] = moss[k]!;
    m.quad([top[i]!, top[j]!, lip[j]!, lip[i]!], shade(TROUGH, 1.2), STUFF.plain, heart);
    // The inside faces the water: seen from beyond the wall, its heart is outside.
    const out = [0, 2].map((k) => lip[i]![k]! + lip[j]![k]! - heart[k]!);
    m.quad([lip[i]!, lip[j]!, water[j]!, water[i]!], shade(TROUGH, 0.6), STUFF.plain, [out[0]!, rim, out[1]!]);
  }
  m.quad(water, WATER, STUFF.plain, heart);
}

/** Where the drawn hedges' feet and gateways are, in the mask's cells (its G outside the towns: ./greenMask.ts). */
export const FIELD_MASK = { foot: 105, gateway: 255 } as const;

/** Paint them into the mask: rank grass within a few metres of a bank, earth trodden bare before and behind a gate. */
export function markFields(mask: Uint8Array, box: { e0: number; n0: number; cell: number; nx: number; ny: number }, lines: readonly HedgeLine[]): void {
  const put = (e: number, n: number, reach: number, at: (d: number) => number) => {
    const { cell } = box;
    for (let j = Math.floor((n - reach - box.n0) / cell); j <= Math.floor((n + reach - box.n0) / cell); j++) {
      for (let i = Math.floor((e - reach - box.e0) / cell); i <= Math.floor((e + reach - box.e0) / cell); i++) {
        if (i < 0 || j < 0 || i >= box.nx || j >= box.ny) continue;
        const k = (j * box.nx + i) * 4;
        // A town's cells keep their own meaning there (a vegetable plot).
        if (mask[k + 2]) continue;
        const v = at(Math.hypot(box.e0 + (i + 0.5) * cell - e, box.n0 + (j + 0.5) * cell - n));
        if (v > mask[k + 1]!) mask[k + 1] = v;
      }
    }
  };
  for (const l of lines) {
    for (const t of [0, 0.25, 0.5, 0.75]) {
      const p = lineAt(l, t);
      put(p.e, p.n, 6, (d) => FIELD_MASK.foot * Math.min(1, Math.max(0, (6 - d) / 3)));
    }
  }
  for (const l of lines) {
    if (!l.gate) continue;
    const p = lineAt(l, 0.5);
    for (const o of [-2.5, 2.5]) put(p.e + p.dn * o, p.n - p.de * o, 5.5, (d) => FIELD_MASK.gateway * Math.min(1, Math.max(0, (5.5 - d) / 3)));
  }
}
