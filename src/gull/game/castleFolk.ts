/**
 * (castlefolk, O-96) The people at Dartmouth Castle in free flight. The owner, 24 December 2026: "In free flight, when
 * entering the castle, I need people to be moving - at the moment they are like statues." There was one man, and he was
 * one: the archivist at the middle gunport, his pose never advanced.
 *
 * Ten people on rounds: four at work in the Old Battery's casemates (the archivist and his files, a gunner and his gun,
 * an orderly with the tea, a signaller and his telephone), a sentry on the battery's roof, a lookout on the gun tower,
 * a pair on patrol through St Petrox's yard, and a couple up from the ferry for the view. Each goes round a list of
 * places (`Stop`), does a thing at each for some seconds, turns before he walks, and walks at the game's gait.
 *
 * They are people of the drawing (`Npc`), not guards: nobody here raises an alert, is solid, or ends anything. A gull
 * near is looked at; one under his feet stops him, moves him a step back and is shooed. Indoors nobody ever stands in a
 * doorway, a gunport, on a perch or on the stair (`inTheWay`): a man whose way the gull is in stays at his work, and one
 * who meets it on the way goes back to where he came from.
 *
 * Deterministic, DOM-free, the same on both presets. Free flight only: Files 6 and 8 open as they did.
 */
import type { Npc, Prop } from './mission';
import { EMBRASURES, PASSAGES, PASSAGES_YAW, PASSAGE_DOORS, PASSAGE_PROPS, PASSAGE_ROOMS, STAIR, passageAt, passagePerches, passageUI } from './passages';
import { Rng } from './rng';
import { v3, wrapAngle, type V3, type World } from './world';

type P2 = readonly [number, number];

/** A place on a round: how he gets there, and what he does there. */
export interface Stop {
  /** The way there from the stop before, in the round's frame, the last point the place itself. */
  way: readonly P2[];
  /** The bearing he faces there (rad). */
  face: number;
  anim: string;
  /** How long (s). */
  s: number;
  /** Where his eyes are: up (rad), and right of where he faces. */
  up?: number;
  right?: number;
  mug?: boolean;
  /** What he has with him is in his hands: there, and on the way to it. */
  held?: boolean;
  heldOnWay?: boolean;
  /** A seat, a little behind the place: he sits back onto it. */
  seat?: P2;
}

export interface Round {
  id: string;
  style: Npc['style'];
  /** Walking pace (m/s). */
  pace: number;
  /** The frame its points are in: the battery's (u, i) or the map's (e, n). */
  frame: 'battery' | 'map';
  /** The level he walks on (m ODN); none, the drawn ground. */
  h?: number;
  /** Those with one name leave each place together. */
  party?: string;
  /** What he does about a gull at his feet. */
  minds: 'shoo' | 'point';
  stops: readonly Stop[];
}

export const CASTLE = {
  /** A gull this near is looked at: indoors, and out of doors (m). */
  seesIn: 5,
  seesOut: 14,
  /** A gull this near is shooed, and not again for a while (s). */
  minds: 1.7,
  mindS: 3.4,
  coolS: 16,
  /** A step back: how far, how fast. */
  back: 0.45,
  backV: 0.5,
  /** A man's half width (m). */
  body: 0.22,
  /** How far ahead the gull stops him (m), and how long he thinks about it before he tries again (s). */
  ahead: 1.2,
  wait: 3,
  /** One of a party keeps this far behind another (m). */
  apart: 0.95,
  /** Phase of the walk per metre (guard.ts moveTo's). */
  stride: 3.6,
} as const;

const SEA = PASSAGES_YAW + Math.PI / 2;
const INLAND = PASSAGES_YAW - Math.PI / 2;
const UP = PASSAGES_YAW;
const DOWN = PASSAGES_YAW + Math.PI;

const TOWER = { c: [531.0, -635.6] as P2, brg: (105 * Math.PI) / 180, roof: 15.4 };
/** The gun tower's roof: `a` along its long side, `v` towards the river. */
const onTower = (a: number, v: number): P2 => [TOWER.c[0] + Math.sin(TOWER.brg) * a - Math.cos(TOWER.brg) * v, TOWER.c[1] + Math.cos(TOWER.brg) * a + Math.sin(TOWER.brg) * v];

/** The footpath through St Petrox's yard and up to the battery (the map's), and a line beside it. */
const YARD: readonly P2[] = [[502.6, -657], [509, -658.2], [518, -659.4], [525.4, -661.6], [539.6, -669.9]];
function beside(line: readonly P2[], off: number): P2[] {
  return line.map((p, k) => {
    const a = line[Math.max(0, k - 1)]!;
    const b = line[Math.min(line.length - 1, k + 1)]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] + ((b[1] - a[1]) / L) * off, p[1] - ((b[0] - a[0]) / L) * off];
  });
}
const heading = (a: P2, b: P2) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/** The bench on the level above the battery's path: where it stands and what it looks at (the river's mouth). */
export const BENCH = { e: 545.6, n: -671.7, face: (52 * Math.PI) / 180 } as const;
/** A point by the bench: along the way it faces, and to the right of that. */
const byBench = (f: number, r: number): P2 => [BENCH.e + Math.sin(BENCH.face) * f + Math.cos(BENCH.face) * r, BENCH.n + Math.cos(BENCH.face) * f - Math.sin(BENCH.face) * r];

/** The signaller's telephone, on the passage's back wall. */
export const PHONE = { u: 8.0, i: 8.3, h: 1.05 } as const;

function patrol(id: string, off: number, up: number): Round {
  const out = beside(YARD, off);
  const back = [...out].reverse();
  return {
    id, style: 'soldier', pace: 1.05, frame: 'map', party: 'patrol', minds: 'shoo',
    stops: [
      { way: back, face: heading(YARD[1]!, YARD[0]!) + off * 0.5, anim: up ? 'look_around' : 'idle', s: 6 },
      { way: out, face: heading(YARD[3]!, YARD[4]!) - off * 0.5, anim: up ? 'idle' : 'look_around', s: 6, up: -0.1 },
    ],
  };
}

function visitor(id: string, r: number, first: string): Round {
  // The tea rooms' door is shut (it is June 1967 and the tea is requisitioned): they read the notice, and sit.
  return {
    id, style: 'civilian', pace: r < 0 ? 1.0 : 0.86, frame: 'map', party: 'visitors', minds: 'point',
    stops: [
      { way: [byBench(0.62, r)], face: BENCH.face, anim: 'sit', s: 24, seat: byBench(0.04, r) },
      { way: [[548.2 + r * 0.6, -674.1 - r * 0.8]], face: BENCH.face, anim: first, s: 7, up: 0.05 },
      { way: [[544.2 + r * 0.6, -674.2 + r * 0.8], [541.4 + r * 0.6, -677.2 + r * 0.8]], face: heading([541.4, -677.2], [539, -679.4]), anim: 'idle', s: 8, up: 0.1 },
      { way: r < 0 ? [[543.9, -673], byBench(0.2, -1.8), byBench(1.0, r)] : [[545.2, -674], byBench(0.2, 1.8), byBench(1.0, r)], face: BENCH.face, anim: 'look_up', s: 4 },
    ],
  };
}

export const ROUNDS: readonly Round[] = [
  {
    // Jr Sgt Pichugin: a page at the gunport, a box from the rack, a page at his table. Clear of the casemate's perch.
    id: 'archivist', style: 'soldier', pace: 0.9, frame: 'battery', h: PASSAGES.floor, minds: 'shoo',
    stops: [
      { way: [[6.2, 3.45], [6.15, 1.95], [5.45, 1.65]], face: SEA, anim: 'read', s: 10, held: true, heldOnWay: true },
      { way: [[6.1, 1.85], [7.05, 3.3]], face: UP, anim: 'file', s: 8, up: 0.25, held: true, heldOnWay: true },
      { way: [[6.25, 3.5], [5.3, 3.52]], face: SEA, anim: 'read', s: 8, held: true, heldOnWay: true },
    ],
  },
  {
    // The gunner: the breech of an exhibit, polished; a step back to look; the sea, in case.
    id: 'castle_gunner', style: 'soldier', pace: 0.9, frame: 'battery', h: PASSAGES.floor, minds: 'shoo',
    stops: [
      { way: [[3.7, 2.7], [3.72, 3.92], [3.3, 3.92]], face: DOWN, anim: 'polish', s: 11 },
      { way: [[3.72, 3.92], [3.72, 3.0]], face: DOWN + 0.35, anim: 'idle', s: 5, up: -0.35 },
      { way: [[3.7, 2.7], [3.7, 1.62]], face: SEA, anim: 'look_around', s: 6 },
    ],
  },
  {
    // The tea: from the samovar in the magazine, along the passage, and back for more.
    id: 'castle_tea', style: 'soldier', pace: 1.0, frame: 'battery', h: PASSAGES.floor, minds: 'shoo',
    stops: [
      { way: [[4.0, 7.45], [-2.2, 7.4], [-2.2, 4.6], [-1.42, 3.6]], face: UP + 0.25, anim: 'pour', s: 7 },
      { way: [[-2.2, 4.6], [-2.2, 7.4], [4.0, 7.45], [4.05, 7.9]], face: SEA, anim: 'idle', s: 5, right: -0.5 },
      { way: [[4.6, 7.45], [6.9, 7.4]], face: UP - 0.5, anim: 'pour', s: 6 },
    ],
  },
  {
    // The signaller: he winds the telephone and waits; then the forms next door, which nobody has rung about either.
    id: 'castle_signals', style: 'soldier', pace: 1.0, frame: 'battery', h: PASSAGES.floor, minds: 'shoo',
    stops: [
      { way: [[10.4, 4.0], [10.4, 7.4], [8.6, 7.5], [8.0, 7.83]], face: INLAND, anim: 'wind', s: 5, held: true, up: -0.1 },
      { way: [[8.0, 7.83]], face: INLAND, anim: 'phone', s: 9, held: true, up: 0.1 },
      { way: [[8.6, 7.5], [10.4, 7.4], [10.4, 4.0], [11.2, 2.95]], face: UP, anim: 'file', s: 7, up: 0.1 },
    ],
  },
  {
    // The sentry on the battery's roof, behind the parapet over the gunports.
    id: 'castle_sentry', style: 'soldier', pace: 1.1, frame: 'battery', h: PASSAGES.top, minds: 'shoo',
    stops: [
      { way: [[0.6, 1.9]], face: SEA, anim: 'look_around', s: 5 },
      { way: [[11.4, 1.9]], face: SEA, anim: 'idle', s: 4, up: 0.05 },
    ],
  },
  {
    // The lookout on the gun tower's leads, clear of the survey's station in the middle of them.
    id: 'castle_lookout', style: 'soldier', pace: 1.0, frame: 'map', h: TOWER.roof, minds: 'shoo',
    stops: [
      { way: [onTower(-3.8, 3.1)], face: TOWER.brg - Math.PI / 2, anim: 'glass', s: 8 },
      { way: [onTower(3.8, 3.1)], face: TOWER.brg - Math.PI / 2 + 0.5, anim: 'glass', s: 8 },
    ],
  },
  patrol('castle_patrol0', 0.45, 0),
  patrol('castle_patrol1', -0.45, 1),
  visitor('castle_visitor0', -0.42, 'point'),
  visitor('castle_visitor1', 0.42, 'look_around'),
];

// ------------------------------------------------------------------ the battery's floor

const inBox = (b: { u0: number; u1: number; i0: number; i1: number }, u: number, i: number, r = 0) => u > b.u0 - r && u < b.u1 + r && i > b.i0 - r && i < b.i1 + r;
const LANDING = { u0: 12.6, u1: STAIR.u1, i0: STAIR.i1, i1: STAIR.landing };
const OPEN = [...PASSAGE_ROOMS, ...PASSAGE_DOORS, LANDING];
/** The things on the floor, and the gun's barrel over it. */
const THINGS = [...PASSAGE_PROPS, { u0: 2.2, u1: 2.6, i0: 2.1, i1: 4.1 }];

/** Whether a man can be at (u, i) on the battery's floor: inside its rooms, and in none of the things in them. */
export function canStand(u: number, i: number, r: number = CASTLE.body): boolean {
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const pu = u + Math.sin(a) * r;
    const pi = i + Math.cos(a) * r;
    if (!OPEN.some((b) => inBox(b, pu, pi, 1e-6))) return false;
  }
  return !THINGS.some((b) => inBox(b, u, i, r - 0.02));
}

const PERCHES = passagePerches().map((p) => passageUI(p.e, p.n));

/** Whether (u, i) is in one of the ways a gull goes: a doorway or its mouth, a gunport, a casemate's perch, the stair. */
export function inTheWay(u: number, i: number): boolean {
  const m = 0.25;
  return (
    PASSAGE_DOORS.some((d) => u > d.u0 - 0.05 && u < d.u1 + 0.05 && i > d.i0 - m && i < d.i1 + m) ||
    EMBRASURES.some((x) => u > x.u0 && u < x.u1 && i < PASSAGES.front + m) ||
    PERCHES.some((p) => Math.hypot(p[0] - u, p[1] - i) < 0.7) ||
    (u > STAIR.u0 - 0.5 && u < STAIR.u1 + 0.2)
  );
}

/** Whether a man at one place on the floor sees a gull at another: nothing but air between. */
function sees(u0: number, i0: number, u1: number, i1: number): boolean {
  const d = Math.hypot(u1 - u0, i1 - i0);
  const n = Math.ceil(d / 0.3);
  for (let k = 1; k < n; k++) {
    const u = u0 + ((u1 - u0) * k) / n;
    const i = i0 + ((i1 - i0) * k) / n;
    if (!OPEN.some((b) => inBox(b, u, i)) && !EMBRASURES.some((x) => u > x.u0 && u < x.u1 && i < PASSAGES.front + 0.1)) return false;
  }
  return true;
}

// ------------------------------------------------------------------ a man on his round

type State = 'stand' | 'turn' | 'walk' | 'mind';

interface Folk {
  readonly round: Round;
  readonly npc: Npc;
  /** The stop he is at or going to, and the way there as he walks it. */
  k: number;
  path: P2[];
  /** The point of the way he is making for. */
  w: number;
  state: State;
  /** Seconds in this state, or done at this stop. */
  t: number;
  /** How long this stay is. */
  stay: number;
  v: number;
  cool: number;
  /** What he was at when the gull came. */
  was: State;
  backed: number;
  /** On his way back to where he came from. */
  returning: boolean;
  /** How far onto the seat (0 to 1). */
  sat: number;
}

const step = (x: number, to: number, by: number) => (x < to ? Math.min(to, x + by) : Math.max(to, x - by));

export class CastleFolk {
  readonly folk: Folk[] = [];
  /** What the mission draws beside them: the telephone and the bench. */
  readonly props: Prop[] = [];

  constructor(
    private readonly world: World,
    seed = 1,
  ) {
    const rng = new Rng(seed ^ 0x0ca571e);
    for (const round of ROUNDS) {
      const s = round.stops[0]!;
      const at = s.way[s.way.length - 1]!;
      const npc: Npc = { id: round.id, style: round.style, pos: v3(), yaw: s.face, anim: s.anim, headYaw: s.right ?? 0, headPitch: s.up ?? 0, phase: rng.range(0, 6), moving: false, mug: s.mug, held: s.held };
      const f: Folk = { round, npc, k: 0, path: [at], w: 0, state: 'stand', t: 0, stay: s.s, v: 0, cool: 0, was: 'stand', backed: 0, returning: false, sat: s.seat ? 1 : 0 };
      // The seed says how far through his first stay each is found (a party alike).
      const mate = round.party && this.folk.find((x) => x.round.party === round.party);
      f.t = mate ? mate.t : rng.range(0, s.s * 0.6);
      this.put(f, s.seat ?? at, true);
      this.folk.push(f);
    }
    const [pe, pn] = passageAt(PHONE.u, PHONE.i);
    this.props.push({ id: 'castle-phone', kind: 'wall_phone', pos: v3(pe, pn, PASSAGES.floor + PHONE.h), yaw: SEA });
    const bh = world.footAt(BENCH.e, BENCH.n);
    this.props.push({ id: 'castle-bench', kind: 'bench', pos: v3(BENCH.e, BENCH.n, bh), yaw: BENCH.face, solids: [{ solid: { kind: 'box', e: BENCH.e, n: BENCH.n, yaw: Math.PI / 2 - BENCH.face, hx: 0.3, hy: 0.9, h0: bh, h1: bh + 0.48 }, dh0: 0, dh1: 0.48 }] });
  }

  get npcs(): Npc[] {
    return this.folk.map((f) => f.npc);
  }

  step(dt: number, gull: V3, down: boolean): void {
    for (const f of this.folk) this.one(f, dt, gull, down);
  }

  /** His place in his round's frame. */
  private here(f: Folk): P2 {
    return f.round.frame === 'battery' ? passageUI(f.npc.pos.e, f.npc.pos.n) : [f.npc.pos.e, f.npc.pos.n];
  }

  private bearingOf(f: Folk, a: P2, b: P2): number {
    if (f.round.frame === 'map') return heading(a, b);
    return heading(passageAt(a[0], a[1]), passageAt(b[0], b[1]));
  }

  private put(f: Folk, p: P2, at = false): void {
    const [e, n] = f.round.frame === 'battery' ? passageAt(p[0], p[1]) : p;
    const pos = f.npc.pos;
    pos.e = e;
    pos.n = n;
    if (f.round.h !== undefined) pos.h = f.round.h;
    else {
      // The drawn ground under him (the middle of five readings: a stone or a post beside him is not it), eased.
      const q = 0.28;
      const foot = [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]].map(([a, b]) => this.world.footAt(e + a!, n + b!)).sort((a, b) => a - b);
      const h = foot[2]!;
      pos.h = at ? h : pos.h + Math.max(-0.02, Math.min(0.02, (h - pos.h) * 0.2));
    }
  }

  private clear(f: Folk, p: P2): boolean {
    if (f.round.frame === 'battery' && f.round.h === PASSAGES.floor) return canStand(p[0], p[1]) && !inTheWay(p[0], p[1]);
    const [e, n] = f.round.frame === 'battery' ? passageAt(p[0], p[1]) : p;
    return Math.abs(this.world.footAt(e, n) - f.npc.pos.h) < 0.25;
  }

  private indoors(f: Folk): boolean {
    return f.round.frame === 'battery' && f.round.h === PASSAGES.floor;
  }

  /** Whether the gull stands on the way from `from` along `pts`, within `reach` m of the start. */
  private blocked(f: Folk, g: P2, from: P2, pts: readonly P2[], reach: number): boolean {
    let a = from;
    let done = 0;
    for (const b of pts) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const len = Math.min(L, reach - done);
      if (len <= 0) return false;
      const s = L > 0 ? Math.max(0, Math.min(len, ((g[0] - a[0]) * (b[0] - a[0]) + (g[1] - a[1]) * (b[1] - a[1])) / L)) : 0;
      const x = L > 0 ? a[0] + ((b[0] - a[0]) * s) / L : a[0];
      const y = L > 0 ? a[1] + ((b[1] - a[1]) * s) / L : a[1];
      if ((s > 0 || done > 0) && Math.hypot(g[0] - x, g[1] - y) < 0.55) return true;
      done += L;
      a = b;
    }
    return false;
  }

  private one(f: Folk, dt: number, gull: V3, down: boolean): void {
    const { npc, round } = f;
    const stop = round.stops[f.k]!;
    const me = this.here(f);
    const pos = npc.pos;
    const flat = Math.hypot(gull.e - pos.e, gull.n - pos.n);
    const dh = gull.h - pos.h;
    const indoors = this.indoors(f);
    const g: P2 = round.frame === 'battery' ? passageUI(gull.e, gull.n) : [gull.e, gull.n];
    const near = flat < (indoors ? CASTLE.seesIn : CASTLE.seesOut) && Math.abs(dh) < (indoors ? 2.6 : 9) && (!indoors || sees(me[0], me[1], g[0], g[1]));
    const floor = down && Math.abs(dh) < 1.2;
    f.cool = Math.max(0, f.cool - dt);
    f.t += dt;

    // A gull at his feet, and he is in nobody's way: he stops for it.
    const seated = f.sat > 0;
    if (f.state !== 'mind' && !seated && near && flat < CASTLE.minds && Math.abs(dh) < 2 && f.cool <= 0 && !(indoors && inTheWay(me[0], me[1]))) {
      f.was = f.state === 'stand' ? 'stand' : 'walk';
      f.state = 'mind';
      f.t = 0;
      f.v = 0;
      f.backed = 0;
    }

    let anim = 'idle';
    let headYaw = 0;
    let headPitch = 0;
    let turnTo: number | undefined;
    let moving = false;
    let held = false;
    switch (f.state) {
      case 'stand': {
        const settled = Math.abs(wrapAngle(stop.face - npc.yaw)) < 0.12;
        turnTo = stop.face;
        if (settled) anim = stop.anim;
        held = stop.held ?? false;
        headYaw = stop.right ?? 0;
        headPitch = stop.up ?? 0;
        if (stop.seat) {
          const was = f.sat;
          if (settled) f.sat = step(f.sat, f.t < f.stay ? 1 : 0, dt / 0.6);
          const s = f.path[f.path.length - 1]!;
          if (f.sat !== was) this.put(f, [s[0] + (stop.seat[0] - s[0]) * f.sat, s[1] + (stop.seat[1] - s[1]) * f.sat]);
          anim = f.sat > 0.15 && f.t < f.stay + 0.4 ? 'sit' : 'idle';
        }
        if (f.t < f.stay || f.sat > 0) break;
        // Time to go: with the rest of his party, and not through the gull.
        const k = (f.k + 1) % round.stops.length;
        const ready = (x: Folk) => x === f || x.round.party !== round.party || x.k === k || (x.k === f.k && x.state === 'stand' && x.t >= x.stay && x.sat === 0);
        if (round.party && !this.folk.every(ready)) break;
        const next = round.stops[k]!;
        if (floor && this.blocked(f, g, me, next.way, Infinity)) {
          f.stay = f.t + CASTLE.wait;
          break;
        }
        f.k = k;
        f.returning = false;
        f.path = [me, ...next.way];
        f.w = 1;
        f.state = 'turn';
        f.t = 0;
        break;
      }
      case 'turn': {
        // Round to the way first, then off.
        held = stop.heldOnWay ?? false;
        const to = f.path[f.w]!;
        if (Math.hypot(to[0] - me[0], to[1] - me[1]) < 0.05) {
          f.state = 'walk';
          break;
        }
        turnTo = this.bearingOf(f, me, to);
        if (Math.abs(wrapAngle(turnTo - npc.yaw)) < 0.3) f.state = 'walk';
        break;
      }
      case 'walk': {
        held = stop.heldOnWay ?? false;
        const to = f.path[f.w]!;
        const dx = to[0] - me[0];
        const dy = to[1] - me[1];
        const d = Math.hypot(dx, dy);
        const last = f.w === f.path.length - 1;
        // The gull in his way: back to where he came from, if that way is clear, and round it if neither is.
        if (floor && !f.returning && flat < CASTLE.ahead + 0.6 && this.blocked(f, g, me, f.path.slice(f.w), CASTLE.ahead)) {
          const back = f.path.slice(0, f.w).reverse();
          if (!this.blocked(f, g, me, back, CASTLE.ahead)) {
            f.path = [me, ...back];
            f.w = 1;
            f.returning = true;
            f.v = 0;
            f.state = 'turn';
            break;
          }
        }
        const want = this.bearingOf(f, me, to);
        const off = d > 0.02 ? Math.abs(wrapAngle(want - npc.yaw)) : 0;
        turnTo = d > 0.05 ? want : undefined;
        const v = round.pace * (off > 0.9 ? 0.35 : 1) * (last ? Math.min(1, Math.max(0.25, d / 0.45)) : 1);
        // One of his own party close before him: he hangs back a little.
        const mate = round.party && this.folk.some((x) => {
          if (x === f || x.round.party !== round.party) return false;
          const de = x.npc.pos.e - pos.e;
          const dn = x.npc.pos.n - pos.n;
          const L = Math.hypot(de, dn);
          return L < CASTLE.apart && Math.abs(wrapAngle(Math.atan2(de, dn) - want)) < 0.9;
        });
        f.v = step(f.v, mate ? 0.12 : v, 2.4 * dt);
        const go = Math.min(d, f.v * dt);
        if (d > 0) this.put(f, [me[0] + (dx / d) * go, me[1] + (dy / d) * go]);
        npc.phase += go * CASTLE.stride;
        moving = true;
        if (d - go < 0.01) {
          if (!last) f.w++;
          else {
            // There. (Gone back: his work where he left it, for a moment, and then the same errand again.)
            if (f.returning) f.k = (f.k + round.stops.length - 1) % round.stops.length;
            f.path = [this.here(f)];
            f.stay = f.returning ? CASTLE.wait : stop.s;
            f.returning = false;
            f.state = 'stand';
            f.t = 0;
            f.v = 0;
          }
        }
        break;
      }
      case 'mind': {
        turnTo = Math.atan2(gull.e - pos.e, gull.n - pos.n);
        held = (f.was === 'stand' ? stop.held : stop.heldOnWay) ?? false;
        anim = f.t > 0.5 && f.t < CASTLE.mindS - 0.5 ? round.minds : 'idle';
        // A step back from it, where there is floor to step on.
        if (f.t > 0.5 && f.backed < CASTLE.back && flat < CASTLE.minds) {
          const by = CASTLE.backV * dt;
          const away: P2 = [me[0] - ((g[0] - me[0]) / Math.max(0.01, flat)) * by, me[1] - ((g[1] - me[1]) / Math.max(0.01, flat)) * by];
          if (this.clear(f, away)) {
            this.put(f, away);
            f.backed += by;
          } else f.backed = CASTLE.back;
        }
        if (f.t >= CASTLE.mindS) {
          f.cool = CASTLE.coolS;
          // Back to what he was at: his place, or his way.
          if (f.was === 'stand') {
            f.path = [me, f.path[f.path.length - 1]!];
            f.w = 1;
            f.returning = false;
          }
          f.state = 'turn';
          f.t = 0;
        }
        break;
      }
    }
    if (turnTo !== undefined) {
      const rate = moving ? 5 : 3;
      npc.yaw = wrapAngle(npc.yaw + Math.max(-rate * dt, Math.min(rate * dt, wrapAngle(turnTo - npc.yaw))));
    }
    // His eyes on the gull, as far as a neck goes.
    if (near) {
      const b = wrapAngle(Math.atan2(gull.e - pos.e, gull.n - pos.n) - npc.yaw);
      if (Math.abs(b) < 1.9) {
        headYaw = Math.max(-1.15, Math.min(1.15, b));
        headPitch = Math.max(-0.6, Math.min(0.6, Math.atan2(dh - 1.5, Math.max(0.5, flat))));
      }
    }
    const e = 1 - Math.exp(-dt * 6);
    npc.headYaw += (headYaw - npc.headYaw) * e;
    npc.headPitch += (headPitch - npc.headPitch) * e;
    npc.moving = moving;
    npc.anim = anim;
    npc.held = held;
    npc.mug = !moving && f.state === 'stand' && (stop.mug ?? false);
    // (Npc.phase is the walk's cycle and, standing, the clock his gestures run on.)
    if (!moving) npc.phase += dt;
  }
}
