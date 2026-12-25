/**
 * Gull Britannia (agent enrich3, D278, from "at the moment they are like statues"): what moves of the additions, and how,
 * as a function of the mission's clock and nothing else, so that a frozen script, a test and the game all see the same.
 * The puppets play their piece, the rooks go to and fro, the raker rakes, the ladle goes round, two lids tremble over the
 * steam and the net's corks ride the water; and whatever the gull has taken is not there (additionsPlay.ts).
 *
 * A thing that moves is a piece of the one mesh its addition always was (kit67.ts `piece`): its own corners are written
 * again when it has moved, near to only, and it costs neither a draw nor a triangle. Under reduced motion everything
 * stands as it was made.
 */
import * as THREE from 'three';
import { CHESS_SQUARE, type AdditionId, type ThingId } from '../../gull/game/additions67';
import type { Piece } from './kit67';

/** What the drawing is told of the play. */
export interface AliveState {
  /** The mission's clock (s). */
  t: number;
  /** Reduced motion. */
  still: boolean;
  away(id: ThingId): boolean;
  takenAt(id: ThingId): number | undefined;
}

/** Where the pieces of one mesh are put this frame. */
export interface Stage {
  /** Put `name` where it was made, moved in its own frame by `m`. */
  move(name: string, m: THREE.Matrix4): void;
  /** ... or in the frame of `by`, moved by `m` first (a jaw on a head that has turned). */
  with(name: string, by: string, m: THREE.Matrix4, own: THREE.Matrix4): void;
  hide(name: string): void;
}

const E = new THREE.Euler();
/** A turn (radians about x, y, z) and a place, as a matrix. */
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Matrix4 => new THREE.Matrix4().makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z);
const ease = (u: number) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};
/** Up from nought at `a` to one at `b`, held, and down again from `c` to `d`. */
const bump = (t: number, a: number, b: number, c: number, d: number) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));

/** How long the puppets' piece is before it begins again, and how long they look for the sausages (s). */
export const PLAY_S = 14;
const LOOK_S = 9;

/** The puppets at a moment of their piece. */
function puppets(s: Stage, st: AliveState): void {
  const gone = st.away('sausages');
  const t = st.t % PLAY_S;
  const since = st.t - (st.takenAt('sausages') ?? -Infinity);
  // They stop, and lean out over the shelf to see where the sausages went; then the show goes on without them.
  const look = gone && since < LOOK_S ? bump(since, 0.3, 1.1, LOOK_S - 1.4, LOOK_S) : 0;
  const play = 1 - look;
  // The crocodile creeps up, snaps twice, is hit three times, goes under, and comes up behind it all.
  const hit = [5.0, 6.0, 7.0].map((h) => bump(t, h - 0.1, h + 0.08, h + 0.12, h + 0.62));
  const duck = Math.max(...hit);
  const under = bump(t, 8.2, 8.9, 10.2, 10.7);
  const snap = Math.max(bump(t, 2.0, 2.3, 2.32, 2.45), bump(t, 2.9, 3.2, 3.22, 3.35), bump(t, 10.9, 11.3, 11.4, 11.6));
  const creep = bump(t, 0.6, 1.8, 4.4, 4.9);
  const croc = at(
    play * (-0.05 * creep + 0.03 * duck),
    play * (0.012 * Math.sin(st.t * 2.1) - 0.07 * duck - 0.16 * under + 0.03 * creep) - 0.02 * look,
    -0.05 * look,
    -0.42 * look + play * 0.05 * Math.sin(st.t * 1.3),
    play * 0.12 * Math.sin(st.t * 0.9) + 0.25 * look,
    play * (0.06 * Math.sin(st.t * 1.7) - 0.24 * duck),
  );
  s.move('croc', croc);
  // Shut is 0.36 below where it was made, with the teeth just meeting; it gapes a little wider before a snap.
  s.with('jaw', 'croc', croc, at(0, 0, 0, 0, 0, play * (0.1 * Math.sin(st.t * 1.1) + 0.3 * snap) - 0.12 * snap * (1 - snap)));
  if (gone) s.hide('sausages');
  else {
    const lift = play * (0.03 * creep - 0.05 * duck - 0.09 * under);
    s.move('sausages', at(-0.03 * creep * play, lift, 0, 0.03 * Math.sin(st.t * 2.3), 0, 0.05 * Math.sin(st.t * 1.9) + 0.09 * duck));
  }
  // Punch bobs and turns to his public; up goes the stick, and down.
  const raise = Math.max(...[5.0, 6.0, 7.0].map((h) => bump(t, h - 0.62, h - 0.2, h - 0.14, h + 0.02)));
  const crow = bump(t, 11.4, 11.9, 13.2, 13.8);
  const punch = at(
    0,
    play * (0.014 * Math.abs(Math.sin(st.t * 2.6)) + 0.05 * crow * Math.abs(Math.sin(st.t * 6))) - 0.01 * look,
    0,
    -0.5 * look - 0.07 * duck * play,
    play * (0.32 * Math.sin(st.t * 0.8) * (1 - raise) + 0.35 * crow * Math.sin(st.t * 3)) + 0.5 * look,
    play * (0.05 * Math.sin(st.t * 1.6) - 0.14 * duck),
  );
  s.move('punch', punch);
  s.with('stick', 'punch', punch, at(0, 0, 0, 0, 0, play * (1.0 * raise - 0.42 * duck + 0.5 * crow)));
}

/** A round of quiet moves that comes back to where it began: [when, piece, from square to square]. */
interface Move { s: number; man: string; x0: number; z0: number; x1: number; z1: number }
const LIFT_S = 1.3;
const square = CHESS_SQUARE;
/** Rooks a step aside and back; and an ending the players have been repeating since eleven o'clock. */
const GAME: readonly Move[] = [
  { s: 4, man: 'rook:white', x0: 0, z0: 0, x1: 0, z1: -square },
  { s: 11, man: 'rook:black', x0: 0, z0: 0, x1: 0, z1: -square },
  { s: 19, man: 'rook:white', x0: 0, z0: -square, x1: 0, z1: 0 },
  { s: 25, man: 'rook:black', x0: 0, z0: -square, x1: 0, z1: 0 },
];
const GAME_S = 32;
const ENDING: readonly Move[] = [
  { s: 6, man: 'rook:end', x0: 0, z0: 0, x1: 4 * square, z1: 0 },
  { s: 15, man: 'queen:end', x0: 0, z0: 0, x1: 0, z1: -square },
  { s: 24, man: 'rook:end', x0: 4 * square, z0: 0, x1: 0, z1: 0 },
  { s: 35, man: 'queen:end', x0: 0, z0: -square, x1: 0, z1: 0 },
];
const ENDING_S = 41;

/** Where a man is at `t` of its game: on a square, or in the air between two. */
export function manAt(moves: readonly Move[], man: string, t: number): { x: number; y: number; z: number } {
  let [x, y, z] = [0, 0, 0];
  for (const m of moves) {
    if (m.man !== man || t < m.s) continue;
    const u = ease((t - m.s) / LIFT_S);
    x = m.x0 + (m.x1 - m.x0) * u;
    z = m.z0 + (m.z1 - m.z0) * u;
    y = t < m.s + LIFT_S ? 0.07 * Math.sin(Math.PI * Math.min(1, (t - m.s) / LIFT_S)) : 0;
  }
  return { x, y, z };
}

function boards(s: Stage, st: AliveState): void {
  // The game stops when the knight goes: a man in the air is set down first.
  const taken = st.away('knight') ? (st.takenAt('knight') ?? st.t) : Infinity;
  let t = st.t;
  if (t > taken) {
    const r = taken % GAME_S;
    const m = GAME.find((x) => r > x.s && r < x.s + LIFT_S);
    t = Math.min(t, m ? taken - r + m.s + LIFT_S : taken);
  }
  for (const man of ['rook:white', 'rook:black']) {
    const p = manAt(GAME, man, t % GAME_S);
    s.move(man, at(p.x, p.y, p.z));
  }
  for (const man of ['rook:end', 'queen:end']) {
    const p = manAt(ENDING, man, st.t % ENDING_S);
    s.move(man, at(p.x, p.y, p.z));
  }
  if (st.away('knight')) s.hide('knight');
}

const CORKS = 74;
/** How the pieces of each addition are put; an addition without any is not here. */
export const ALIVE: Partial<Record<AdditionId, (s: Stage, st: AliveState) => void>> = {
  kitchen(s, st) {
    // Round with the porridge, a turn in twelve seconds, and a lid that trembles now and then as the steam gets under it.
    s.move('ladle', at(0, 0.012 * Math.sin(st.t * 1.05), 0, 0, -0.4 + 0.4 * Math.cos(st.t * 0.52), 0));
    for (const i of [0, 2]) {
      const b = Math.max(0, Math.sin(st.t * 0.7 + i * 1.9) - 0.55) / 0.45;
      s.move(`lid:${i}`, at(0, 0.006 * b * Math.abs(Math.sin(st.t * 21)), 0, 0.02 * b * Math.sin(st.t * 19 + i), 0, 0.022 * b * Math.sin(st.t * 23)));
    }
    if (st.away('loaf')) s.hide('loaf');
  },
  punch: puppets,
  chess: boards,
  kvass(s, st) {
    if (st.away('glass')) s.hide('glass');
  },
  'ice-cream'(s, st) {
    if (st.away('cone')) s.hide('cone');
  },
  'net-beach'(s, st) {
    if (st.away('salmon')) s.hide('salmon');
  },
  'net-boat'(s, st) {
    for (let i = 1; i <= CORKS; i++) {
      const a = st.t * 1.5 - i * 0.62;
      s.move(`cork:${i}`, at(0, 0.02 * Math.sin(a) + 0.009 * Math.sin(st.t * 2.7 + i * 2.1), 0, 0.12 * Math.sin(a + 0.8), 0, 0.12 * Math.cos(a)));
    }
  },
  'road-gang'(s, st) {
    // A long pull towards him on the tar, a lift, and out again.
    const u = (st.t % 3.2) / 3.2;
    const pull = u < 0.62;
    const k = pull ? ease(u / 0.62) : 1 - ease((u - 0.62) / 0.38);
    s.move('rake', at(0.3 - 0.52 * k, pull ? 0 : 0.05 * Math.sin((Math.PI * (u - 0.62)) / 0.38), 0));
  },
};

const NONE = new THREE.Matrix4();
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/** The pieces of one finished skin, moved by writing their own corners again. */
export class Pieces implements Stage {
  private readonly by = new Map<string, { p: Piece; pos: Float32Array; nor: Float32Array; last: THREE.Matrix4; want: THREE.Matrix4; inside: string[] }>();
  private readonly order: string[];
  private readonly m = new THREE.Matrix4();
  private readonly n = new THREE.Matrix3();
  private readonly v = new THREE.Vector3();
  /** Corners written since it was made (for the tests: what stands still costs nothing). */
  written = 0;

  constructor(private readonly geo: THREE.BufferGeometry, pieces: readonly Piece[]) {
    const [pos, nor] = [geo.getAttribute('position'), geo.getAttribute('normal')];
    const v = new THREE.Vector3();
    for (const p of pieces) {
      const inv = p.rest.clone().invert();
      // A normal goes out by the inverse's transpose, so it comes back by the transpose.
      const back = new THREE.Matrix3().setFromMatrix4(p.rest).transpose();
      const [lp, ln] = [new Float32Array((p.to - p.from) * 3), new Float32Array((p.to - p.from) * 3)];
      for (let i = p.from; i < p.to; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(inv).toArray(lp, (i - p.from) * 3);
        v.fromBufferAttribute(nor, i).applyMatrix3(back).normalize().toArray(ln, (i - p.from) * 3);
      }
      const inside = pieces.filter((q) => q !== p && q.from >= p.from && q.to <= p.to).map((q) => q.name);
      this.by.set(p.name, { p, pos: lp, nor: ln, last: NONE.clone(), want: NONE.clone(), inside });
    }
    // Whoever has another inside it is written first.
    this.order = [...this.by.keys()].sort((a, b) => this.size(b) - this.size(a));
  }
  private size(name: string): number {
    const { p } = this.by.get(name)!;
    return p.to - p.from;
  }

  move(name: string, m: THREE.Matrix4): void {
    this.by.get(name)?.want.copy(m);
  }
  with(name: string, by: string, m: THREE.Matrix4, own: THREE.Matrix4): void {
    const [a, b] = [this.by.get(name), this.by.get(by)];
    if (!a || !b) return;
    // rest(a) · want = rest(b) · m · rest(b)⁻¹ · rest(a) · own
    a.want.copy(a.p.rest).invert().multiply(b.p.rest).multiply(m).multiply(this.m.copy(b.p.rest).invert()).multiply(a.p.rest).multiply(own);
  }
  hide(name: string): void {
    this.by.get(name)?.want.copy(HIDDEN);
  }

  /** Everything back as it was made. */
  rest(): void {
    for (const q of this.by.values()) q.want.copy(NONE);
  }

  /** Write what has moved. */
  write(): void {
    const [pos, nor] = [this.geo.getAttribute('position') as THREE.BufferAttribute, this.geo.getAttribute('normal') as THREE.BufferAttribute];
    let [lo, hi] = [Infinity, -Infinity];
    for (const name of this.order) {
      const q = this.by.get(name)!;
      if (q.want.equals(q.last)) continue;
      q.last.copy(q.want);
      const { from, to } = q.p;
      this.m.multiplyMatrices(q.p.rest, q.want);
      const gone = this.m.determinant() === 0;
      if (!gone) this.n.getNormalMatrix(this.m);
      for (let i = from, k = 0; i < to; i++, k += 3) {
        this.v.fromArray(q.pos, k).applyMatrix4(this.m);
        pos.setXYZ(i, this.v.x, this.v.y, this.v.z);
        if (gone) continue;
        this.v.fromArray(q.nor, k).applyMatrix3(this.n).normalize();
        nor.setXYZ(i, this.v.x, this.v.y, this.v.z);
      }
      // What is inside it was written with it, and is to be put in its own place again.
      for (const other of q.inside) this.by.get(other)!.last.elements[15] = NaN;
      this.written += to - from;
      [lo, hi] = [Math.min(lo, from), Math.max(hi, to)];
    }
    if (hi < 0) return;
    for (const a of [pos, nor]) {
      // One stretch, with whatever has not gone to the card yet (a mesh out of the picture is not sent).
      const was = a.updateRanges[0];
      const [s, e] = was ? [Math.min(was.start, lo * 3), Math.max(was.start + was.count, hi * 3)] : [lo * 3, hi * 3];
      a.clearUpdateRanges();
      a.addUpdateRange(s, e - s);
      a.needsUpdate = true;
    }
  }
}
