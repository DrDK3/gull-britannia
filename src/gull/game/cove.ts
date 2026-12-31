/**
 * (cove, O-130) Bayard's Cove in free flight: one small story told by what four people do and what they leave lying
 * about, and the three things a curious gull can do in it (docs/design/cove.md).
 *
 * The garrison has impounded an old boatman's dinghy, on paper. The private who guards her plays draughts with him on
 * her bottom, a neighbour's red cloth says when the lieutenant is about, and the lieutenant folds his forms into boats
 * in the fort when he thinks nobody is looking.
 *
 *  1. The draughtsman: one red man is in an old nest on the ridge above the game. Brought down, the set is whole.
 *  2. The ticket: what holds the dinghy is a piece of paper. Taken and got away, she is afloat again.
 *  3. The fort's navy: a gull that stands still in the yard is given a boat, and the inspector stops inspecting.
 *
 * There is no marker, prompt, count or book for any of it. Each is done once and kept (`CoveRecord`), and the cove is
 * so from then on. The people are the drawing's (`Npc`): not guards, not solid, and nothing here raises an alert.
 * Nothing is fixed scenery, so nothing is baked. Free flight only. Deterministic and DOM-free.
 */
import { STAND, type AmbientGull } from './ambient';
import { Mode, type Gull } from './gull';
import { ItemState, type Item, type ItemKind } from './items';
import type { Npc, Prop, Tone } from './mission';
import { tagOf, type Priority } from './story';
import { v3, wrapAngle, type Solid, type V3, type World } from './world';

type P2 = readonly [number, number];

/** What has been done in the cove: kept with the player's progress under a key of its own (app/progress.ts). */
export interface CoveRecord {
  /** The missing draughtsman is back on the board. */
  piece: boolean;
  /** The impound ticket is gone, and the dinghy afloat. */
  ticket: boolean;
  /** The lieutenant has given up inspecting. */
  boats: boolean;
}
export const noCove = (): CoveRecord => ({ piece: false, ticket: false, boats: false });
/** Read whatever was kept: only a plain `true` counts, so a damaged record is an untouched cove, never an error. */
export function cleanCove(raw: unknown): CoveRecord {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { piece: r['piece'] === true, ticket: r['ticket'] === true, boats: r['boats'] === true };
}

/** Along the quay to the north-west, and across it to the river: the cove's own two ways. */
const UP: P2 = [-0.39, 0.92];
const OUT: P2 = [0.92, 0.39];
const from = (p: P2, up: number, out: number): P2 => [p[0] + UP[0] * up + OUT[0] * out, p[1] + UP[1] * up + OUT[1] * out];
const bearing = (a: P2, b: P2) => Math.atan2(b[0] - a[0], b[1] - a[1]);

const BOARD: P2 = [-302.6, 27.4];
export const COVE = {
  /** The middle of the game: the dinghy's bottom, and afterwards a fish box. */
  board: BOARD,
  /** Along the quay, for the props' yaw. */
  along: Math.atan2(UP[0], UP[1]),
  seats: { boatman: from(BOARD, 0, -1.02), private: from(BOARD, 0, 1.02), guest: from(BOARD, 2.15, -0.1), guestIn: from(BOARD, 1.0, 0) },
  /** Where they are when the red cloth is up. */
  duty: { boatman: from(BOARD, 0.3, 4.1), private: from(BOARD, -2.5, 0.5) },
  /** The ticket, on the dinghy's stern. */
  ticket: from(BOARD, -1.78, 0),
  /** Afloat at the quay. */
  afloat: [-295.0, 28.9] as P2,
  line: { from: [-308.7, 34.2] as P2, to: [-310.7, 39.4] as P2, stand: [-308.3, 36.4] as P2 },
  /** The old nest, against a chimney of the house behind the game; the gull on the stack beside it. */
  nest: [-310.2, 25.4] as P2,
  stack: [-311.4, 25.0] as P2,
  /** The lieutenant's place in the fort's yard, by the river gunport. */
  yard: [-284.5, -17.7] as P2,
  port: [-281.4, -17.9] as P2,
  /** From the yard to the quay, out by the doorway. */
  way: [[-287.6, -14.6], [-290.35, -10.7], [-291.05, -7.4], [-291.6, -5], [-292.6, 4], [-295.2, 14], [-298.6, 21.6], [-300.2, 24.4]] as readonly P2[],
  /** The paper boats' way: out of the gunport and up the quay on the flood. */
  drift: [[-279.6, -17.9], [-280, -9], [-284.4, -3], [-285, 4], [-287.8, 10], [-289.4, 18], [-292.4, 25]] as readonly P2[],
  /** How far off somebody must be for the cove to change behind their back (m). */
  unseen: 45,
  /** The ticket is out of anybody's reach from here (m from the board). */
  away: 40,
  /** Seconds a gull must stand still in the yard, and how near him. */
  patience: 18,
  near: 9,
} as const;

/** The boatman's way from his seat to the quay's edge: round the dinghy's head, clear of the private's seat. */
const ROUND: readonly P2[] = [from(BOARD, 2.1, -1.1), from(BOARD, 2.1, 1.7)];

/** Mother's one line for each, said once ever. */
export const COVE_LINES: Record<keyof CoveRecord, string> = {
  piece: 'That nest is your family’s, Scrumpy. The draughtsman has been missing since 1963. The Section will say no more about it.',
  ticket: 'No paper, no offence. That boat was only ever detained in writing.',
  boats: 'He has inspected the cove and found it satisfactory. He has reported this by sitting down.',
};

/** (secondlook) After the first of the three, whichever it is, and never again: that there is more, and nothing of where or how much. */
export const COVE_MORE = 'That cove is not finished with you, Scrumpy. The Section declines to be more specific.';

/** The gull's turn over the roofs: seconds up and down, how wide, how high, and how near is too near to leave the nest. */
export const WHEEL = { rests: 26, flies: 30, r: 13, up: 13, turn: 0.62, shy: 24 } as const;

/** The rounds' clock (s): folding in the yard, then out along the quay, a look at the ticket, and back. */
const FOLDS_S = 70;
const LOOKS_S = 9;
/** The cloth goes up this long before he leaves the yard (s): time to get up and look as if one had been standing. */
const WARNING_S = 5;
/** (secondlook) Mother leaves this long (s) between a first find and the word that there is more. */
const MORE_AFTER_S = 12;
/** A turn at the board (s), and how much of it is the move itself. handoff: (earshot) six to fourteen, not one beat. */
const TURN_S: readonly [number, number] = [6, 14];
const MOVE_S = 3.2;

interface Folk {
  npc: Npc;
  pace: number;
  /** The way still to walk. */
  path: P2[];
}

/** (secondlook) The floor of the fort's yard: its middle, how far it goes and what is above it (the wall is at 6.85 m). */
const YARD: P2 = [-289.5, -16.5];
const YARD_R_M = 9;
const YARD_FLOOR_M = 4.6;

/** What the cove needs of the flight it is in. */
export interface CoveHost {
  readonly world: World;
  readonly gull: Gull;
  readonly elapsed: number;
  beak?: Item;
  addItem(kind: ItemKind, pos: V3, yaw?: number, label?: string): Item;
  addProp(p: Prop): Prop;
  addPerch(id: string, pos: V3, name: string): unknown;
  sfx(name: string, at?: V3, gain?: number, rate?: number): void;
  toast(text: string, tone?: Tone): void;
  say(speaker: string, text: string, dur?: number, priority?: Priority, moot?: () => boolean): void;
}

/** Whether this world has the cove's quay under its feet (the tests' stand-in towns do not). */
export function hasCove(w: World): boolean {
  return [COVE.board, COVE.seats.guest, COVE.yard].every(([e, n]) => {
    const h = w.footAt(e, n);
    return h > 3 && h < 4.4;
  });
}

export class Cove {
  readonly npcs: Npc[];
  readonly boatman: Folk;
  readonly private: Folk;
  readonly neighbour: Folk;
  readonly lieutenant: Folk;
  /** The gull of the family, by its nest. */
  readonly bird: AmbientGull;
  private readonly stackH: number;
  readonly piece: Item;
  readonly ticket: Item;
  /** Set when something is done: the controller saves the record and clears it. */
  changed = false;
  private done: CoveRecord = noCove();
  /** What the cove looks like: it follows `done`, but never under the gull's eyes. */
  private shown: CoveRecord = noCove();
  private readonly props = new Map<string, Prop>();
  private readonly hull: Solid;
  private readonly box: Solid;
  private t = 0;
  private mode: 'fold' | 'out' | 'look' | 'back' | 'give' | 'join' | 'sat' = 'fold';
  private modeT = 0;
  private still = 0;
  private turn = 0;
  private turnT = 0;
  /** handoff: (earshot) This turn's length (s); the moves made, and whether the last took a man: tellers.ts makes them heard. */
  private turnS = 9;
  moves = 0;
  took = false;
  private lookUpFor = 0;
  private coverFor = 0;
  private nearFor = 0;
  private readsFor = 0;
  private lost = 0;
  private givenTo?: P2;
  /** (secondlook) When Mother says that there is more here: MORE_AFTER_S after the first of the three. */
  private moreAt = Infinity;

  constructor(private readonly host: CoveHost) {
    const w = host.world;
    const at = (p: P2, up = 0) => v3(p[0], p[1], w.footAt(p[0], p[1]) + up);
    const man = (id: string, style: Npc['style'], p: P2, faces: P2, pace: number): Folk => ({
      pace,
      path: [],
      npc: { id, style, pos: at(p), yaw: bearing(p, faces), anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false },
    });
    this.boatman = man('cove_boatman', 'civilian', COVE.seats.boatman, COVE.board, 1.0);
    this.private = man('cove_private', 'soldier', COVE.seats.private, COVE.board, 1.5);
    this.neighbour = man('cove_neighbour', 'civilian', COVE.line.stand, COVE.board, 1.0);
    this.lieutenant = man('cove_lieutenant', 'officer', COVE.yard, COVE.port, 1.2);
    this.npcs = [this.boatman.npc, this.private.npc, this.neighbour.npc, this.lieutenant.npc];

    const prop = (id: string, kind: string, p: V3, yaw: number, data?: Record<string, unknown>) => this.props.set(id, host.addProp({ id, kind, pos: p, yaw, visible: false, data }));
    const Y = COVE.along;
    prop('cove-hull', 'cove_hull', at(COVE.board), Y);
    prop('cove-box', 'cove_box', at(COVE.board), Y);
    prop('cove-cloth', 'cove_tablecloth', at(COVE.board), Y);
    prop('cove-afloat', 'cove_afloat', v3(COVE.afloat[0], COVE.afloat[1], w.waterLevel), Y, { moving: true });
    prop('cove-chain', 'cove_chain', at(from(COVE.board, -1.9, 1.0)), Y);
    prop('cove-board', 'cove_board', at(COVE.board, 0.6), Y, { whole: false });
    prop('cove-seat-a', 'cove_seat', at(COVE.seats.boatman), Y);
    prop('cove-seat-b', 'cove_seat', at(COVE.seats.private), Y);
    prop('cove-seat-c', 'cove_seat', at(COVE.seats.guest), Y);
    prop('cove-seat-d', 'cove_seat', at(COVE.yard), Y);
    const L = COVE.line;
    const mid: P2 = [(L.from[0] + L.to[0]) / 2, (L.from[1] + L.to[1]) / 2];
    prop('cove-line', 'cove_line', at(mid), bearing(L.from, L.to), { len: Math.hypot(L.to[0] - L.from[0], L.to[1] - L.from[1]), red: 0 });
    prop('cove-nest', 'cove_nest', at(COVE.nest), 0.6);
    prop('cove-paper', 'cove_paper', at(COVE.board, 0.6), Y + 0.5);
    for (let i = 0; i < 5; i++) prop(`cove-boat-${i}`, 'cove_paper', v3(COVE.port[0], COVE.port[1], w.waterLevel), 0, { moving: true });

    const h = w.footAt(BOARD[0], BOARD[1]);
    // Solids turn from east, anticlockwise (world.ts): the long side lies along the quay.
    this.hull = { kind: 'box', e: BOARD[0], n: BOARD[1], yaw: Math.PI / 2 - Y, hx: 1.6, hy: 0.6, h0: h, h1: h + 0.58, tag: 'cove' };
    this.box = { kind: 'box', e: BOARD[0], n: BOARD[1], yaw: Math.PI / 2 - Y, hx: 0.42, hy: 0.36, h0: h, h1: h + 0.58, tag: 'cove' };

    const nest = this.props.get('cove-nest')!.pos;
    this.piece = host.addItem('draughtsman', v3(nest.e, nest.n, nest.h + 0.12), 0.3, 'an old nest');
    this.ticket = host.addItem('ticket', at(COVE.ticket, 0.42), Y, 'the dinghy');
    host.addPerch('cove:nest', at(COVE.nest, 0.1), 'An old nest');
    this.stackH = w.footAt(...COVE.stack);
    this.bird = { id: 'cove-gull', pos: at(COVE.stack, STAND), yaw: 1.2, airborne: false, flapping: false, flapPhase: 0, calling: false };
    this.show(this.done);
  }

  /** What has been done, to be saved. */
  record(): CoveRecord {
    return { ...this.done };
  }

  /** Take up what was done on another day (before the flight starts): the cove is found as it was left. */
  load(r: CoveRecord): void {
    this.done = { ...r };
    if (r.piece) this.piece.consume();
    if (r.ticket) this.ticket.consume();
    // (the lead) The cove first, then the man: his seat is by the dinghy or by the box, by what is shown.
    this.show(this.done);
    if (r.boats) {
      this.mode = 'sat';
      this.place(this.lieutenant, this.guest());
    }
  }

  private guest(): P2 {
    return this.shown.ticket ? COVE.seats.guestIn : COVE.seats.guest;
  }

  /** Put the cove in the state `r`. */
  private show(r: CoveRecord): void {
    const see = (id: string, on: boolean) => (this.props.get(id)!.visible = on);
    const w = this.host.world;
    this.shown = { ...r };
    for (const id of ['cove-board', 'cove-seat-a', 'cove-seat-b', 'cove-line', 'cove-nest']) see(id, true);
    see('cove-hull', !r.ticket);
    see('cove-box', r.ticket);
    see('cove-afloat', r.ticket);
    see('cove-chain', r.ticket);
    see('cove-cloth', r.boats && r.ticket);
    see('cove-paper', r.boats);
    see('cove-seat-c', r.boats);
    see('cove-seat-d', !r.boats);
    const c = this.props.get('cove-seat-c')!;
    const [e, n] = this.guest();
    c.pos = v3(e, n, w.footAt(e, n));
    const p = from(COVE.board, r.ticket ? -0.3 : -0.75, 0.14);
    const deck = this.props.get('cove-board')!.pos.h;
    this.props.get('cove-paper')!.pos = v3(p[0], p[1], deck);
    this.props.get('cove-board')!.data!['whole'] = r.piece;
    w.removeSolid(this.hull);
    w.removeSolid(this.box);
    w.addSolid(r.ticket ? this.box : this.hull);
  }

  private finish(k: keyof CoveRecord): void {
    if (this.done[k]) return;
    this.done[k] = true;
    this.changed = true;
    this.host.say(tagOf('mother'), COVE_LINES[k], 6, 'normal');
    this.moreAt = [this.done.piece, this.done.ticket, this.done.boats].filter(Boolean).length === 1 ? this.t + MORE_AFTER_S : Infinity;
  }

  /** Whether this is one of its two things and nobody has moved it yet: noticing it is the player's part (free.ts). */
  toBeFound(it: Item): boolean {
    return (it === this.piece || it === this.ticket) && it.state === ItemState.Placed;
  }

  /** (secondlook) The ticket is where a beak would reach it, were there not a hand on it: what a press is told (free.ts). */
  underHand(g: V3): boolean {
    const p = this.ticket.pos;
    return this.ticket.locked && this.ticket.state === ItemState.Placed && Math.hypot(g.e - p.e, g.n - p.n, g.h - p.h) < 1.8;
  }

  /** (secondlook) A place on the floor of the fort's yard, inside its walls. */
  inYard(p: V3): boolean {
    return p.h < YARD_FLOOR_M && Math.hypot(p.e - YARD[0], p.n - YARD[1]) < YARD_R_M;
  }

  /** The red cloth is up: the lieutenant is out, or about to be. */
  get warned(): boolean {
    return this.mode === 'out' || this.mode === 'look' || (this.mode === 'back' && this.lieutenant.path.length > 2) || (this.mode === 'fold' && this.still === 0 && this.modeT > FOLDS_S - WARNING_S);
  }

  // handoff: (earshot) What tellers.ts reads: where the board is, the seconds to the next man set down, and the lieutenant on his way back to the fort.
  get boardAt(): V3 {
    return this.props.get('cove-board')!.pos;
  }
  get nextMove(): number {
    return this.warned || this.boatman.path.length || this.private.path.length ? Infinity : this.turnS - this.turnT;
  }
  get goingBack(): boolean {
    return this.mode === 'back';
  }

  step(dt: number): void {
    this.t += dt;
    if (this.t >= this.moreAt) {
      this.moreAt = Infinity;
      this.host.say(tagOf('mother'), COVE_MORE, 6, 'normal');
    }
    const g = this.host.gull;
    const far = Math.hypot(g.pos.e - COVE.board[0], g.pos.n - COVE.board[1]);
    // The dinghy goes back in the water while nobody is looking.
    if (this.done.ticket && !this.shown.ticket && far > COVE.unseen) {
      this.show({ ...this.shown, ticket: true });
      if (this.mode === 'sat') this.place(this.lieutenant, this.guest());
    }
    this.game(dt, far);
    this.minds(dt, far);
    this.inspector(dt);
    this.washing(dt);
    this.afloat();
    this.family(g.pos, dt);
    this.astray(dt);
  }

  // ------------------------------------------------------------------ the two at the board

  private game(dt: number, far: number): void {
    const { boatman: a, private: b } = this;
    const g = this.host.gull.pos;
    const up = this.warned;
    // The draughtsman set down by the board (or let fall on it) is what they have been short of.
    const p = this.piece;
    if (!this.done.piece && p.state === ItemState.Loose && !p.onWater && Math.hypot(p.vel.e, p.vel.n, p.vel.h) < 0.05 && Math.hypot(p.pos.e - COVE.board[0], p.pos.n - COVE.board[1]) < 3) {
      p.consume();
      this.finish('piece');
      this.show({ ...this.shown, piece: true });
      this.lookUpFor = 7;
      this.host.sfx('deliver', this.props.get('cove-board')!.pos, -3);
    }
    this.lookUpFor = Math.max(0, this.lookUpFor - dt);
    if (up) {
      this.goTo(a, COVE.duty.boatman, ROUND);
      this.goTo(b, COVE.duty.private);
    } else {
      this.goTo(a, COVE.seats.boatman, [...ROUND].reverse());
      if (this.readsFor <= 0) this.goTo(b, COVE.seats.private);
    }
    this.walk(a, dt);
    this.walk(b, dt);
    if (!a.path.length) {
      if (up) this.pose(a, dt, bearing(COVE.duty.boatman, COVE.afloat), 'look_around');
      else this.sits(a, dt, 0, far, g);
    }
    if (!b.path.length) {
      if (up) this.pose(b, dt, bearing(COVE.board, COVE.duty.private) + Math.PI / 2, 'attention');
      else if (this.readsFor > 0) this.pose(b, dt, bearing(this.at(b), COVE.ticket), this.readsFor > 4 ? 'look_around' : 'read');
      else this.sits(b, dt, 1, far, g);
    }
    this.readsFor = Math.max(0, this.readsFor - dt);
    if (up || a.path.length || b.path.length) return;
    this.turnT += dt;
    if (this.turnT < this.turnS) return;
    this.turnT = 0;
    this.turn = 1 - this.turn;
    // handoff: (earshot) The next turn by the count of the moves (no random stream is touched), and one man in five taken.
    this.moves++;
    const k = (this.moves * 0.618034) % 1;
    this.turnS = TURN_S[0] + (TURN_S[1] - TURN_S[0]) * k;
    this.took = (this.moves * 7) % 5 === 3 && this.moves % 2 === 0;
  }

  /** Whose move it is, he reaches over the board; the other studies it. Both look at the gull that helped them. */
  private sits(f: Folk, dt: number, side: number, far: number, g: V3): void {
    const moving = this.turn === side && this.turnT > this.turnS - MOVE_S;
    this.pose(f, dt, bearing(this.at(f), COVE.board), moving && this.lookUpFor <= 0 ? 'draught' : 'ponder');
    if (this.lookUpFor > 0 || (this.done.piece && far < 7 && !moving)) this.eyes(f, g);
    // (secondlook) The bottle top turned over in the boatman's fingers, and the private points up at where the twelfth man
    // went: he is the one of the two who faces the roof. (The boatman's own glance could not be seen: it is behind him.)
    else if (!this.done.piece && side === 1 && this.turn === 1 && this.turnT > 0.3 && this.turnT < Math.min(4.5, this.turnS - MOVE_S - 0.2)) {
      const nest = this.props.get('cove-nest')!.pos;
      this.pose(f, 0, f.npc.yaw, 'roofward');
      this.eyes(f, nest);
    }
  }

  // ------------------------------------------------------------------ the ticket

  /** The private and his ticket: a hand over it whenever a gull is about, unless he is at a move or at attention. */
  private minds(dt: number, far: number): void {
    const it = this.ticket;
    if (this.done.ticket) return;
    const g = this.host.gull;
    const b = this.private;
    if (it.state === ItemState.Placed) {
      const d = Math.hypot(g.pos.e - it.pos.e, g.pos.n - it.pos.n);
      this.nearFor = d < 5 && Math.abs(g.pos.h - it.pos.h) < 4 ? this.nearFor + dt : 0;
      const busy = this.warned || b.path.length > 0 || (this.turn === 1 && this.turnT > this.turnS - MOVE_S);
      this.coverFor = !busy && this.nearFor > 0.8 ? 0.4 : Math.max(0, this.coverFor - dt);
      it.locked = this.coverFor > 0 && !busy;
      if (it.locked && b.npc.anim === 'ponder') {
        b.npc.anim = 'guard';
        this.eyes(b, g.pos);
      }
      this.lost = 0;
      return;
    }
    if (it.state === ItemState.Held && this.lost === 0) {
      // Gone from under his hand.
      this.lost = 1e-6;
      this.host.sfx('huh', b.npc.pos, 0);
      this.lookUpFor = 0;
    }
    if (it.state === ItemState.Held || it.state === ItemState.Loose) {
      if (!this.warned && far < 14 && !b.path.length && this.readsFor <= 0 && it.state === ItemState.Held) {
        b.npc.anim = 'point';
        this.eyes(b, g.pos);
      }
      if ((it.state === ItemState.Loose && it.onWater) || Math.hypot(it.pos.e - COVE.board[0], it.pos.n - COVE.board[1]) > COVE.away) {
        if (it.state === ItemState.Loose) this.host.sfx('plop', it.pos, -4);
        this.finish('ticket');
        this.readsFor = 12;
        return;
      }
      // Put down on the quay it is only a ticket on a quay, and he has string.
      this.lost = it.state === ItemState.Loose ? this.lost + dt : 1e-6;
      if (this.lost > 5 && Math.hypot(g.pos.e - it.pos.e, g.pos.n - it.pos.n) > 2) {
        it.placeHome();
        this.lost = 0;
        this.host.toast('The ticket has been tied on again.', 'info');
      }
    }
  }

  // ------------------------------------------------------------------ the lieutenant

  private inspector(dt: number): void {
    const f = this.lieutenant;
    const n = f.npc;
    const g = this.host.gull;
    this.modeT += dt;
    const walking = this.walk(f, dt);
    const to = (m: typeof this.mode) => {
      this.mode = m;
      this.modeT = 0;
    };
    switch (this.mode) {
      case 'fold': {
        const d = Math.hypot(g.pos.e - n.pos.e, g.pos.n - n.pos.n);
        const here = g.mode === Mode.Ground && d < COVE.near && Math.abs(g.pos.h - n.pos.h) < 5;
        const quiet = here && Math.hypot(g.vel.e, g.vel.n) < 0.25;
        // A gull has come down. It is either somebody or it is a gull, and only standing still will settle it.
        this.still = quiet ? this.still + dt : here ? Math.max(0.01, this.still - 2 * dt) : 0;
        if (here && this.modeT > FOLDS_S - WARNING_S - 1) this.modeT = FOLDS_S - WARNING_S - 1;
        const s = this.still;
        this.pose(f, dt, bearing(COVE.yard, COVE.port), s <= 0 || s > 11 ? 'fold' : 'read');
        if (s > 6 && s < 11) this.eyes(f, g.pos);
        if (s >= COVE.patience) {
          const de = g.pos.e - n.pos.e;
          const dn = g.pos.n - n.pos.n;
          const k = Math.max(0, Math.min(1, (d - 1.3) / Math.max(d, 0.01)));
          // Towards the gull, as far as the yard's floor goes.
          let p: P2 = [n.pos.e, n.pos.n];
          for (let x = 0.1; x <= 1; x += 0.1) {
            const q: P2 = [n.pos.e + de * k * x, n.pos.n + dn * k * x];
            if (Math.abs(this.host.world.footAt(q[0], q[1]) - n.pos.h) > 0.2) break;
            p = q;
          }
          this.givenTo = p;
          this.goTo(f, p);
          to('give');
        } else if (this.modeT > FOLDS_S) {
          f.path = [...COVE.way];
          to('out');
        }
        break;
      }
      case 'out':
        if (!walking) to('look');
        break;
      case 'look':
        // The ticket, or the place where it was: it goes down on the clipboard either way.
        this.pose(f, dt, bearing(this.at(f), COVE.ticket), 'read');
        if (this.modeT > LOOKS_S) {
          f.path = [...COVE.way.slice(0, -1).reverse(), COVE.yard];
          to('back');
        }
        break;
      case 'back':
        if (!walking) to('fold');
        break;
      case 'give': {
        if (walking) break;
        this.pose(f, dt, Math.atan2(g.pos.e - n.pos.e, g.pos.n - n.pos.n), 'pour');
        if (this.modeT < 2.5 || !this.givenTo) break;
        const a = n.yaw;
        const p = v3(n.pos.e + Math.sin(a) * 0.6, n.pos.n + Math.cos(a) * 0.6, n.pos.h + 0.02);
        this.host.addItem('paper_boat', p, a, 'the lieutenant');
        this.host.sfx('deliver', p, -5);
        this.finish('boats');
        this.givenTo = undefined;
        n.capOff = true;
        f.path = [...COVE.way.slice(1), from(this.guest(), 0.9, 0.6), this.guest()];
        to('join');
        break;
      }
      case 'join': {
        if (walking) break;
        // (the lead) The dinghy may have gone afloat while he walked: his seat is then by the box, a step further on.
        const seat = this.guest();
        if (Math.hypot(n.pos.e - seat[0], n.pos.n - seat[1]) > 0.05) {
          this.goTo(f, seat);
          break;
        }
        this.show({ ...this.shown, boats: true });
        to('sat');
        break;
      }
      case 'sat':
        n.capOff = true;
        this.pose(f, dt, bearing(this.at(f), COVE.board), 'ponder');
        if (this.lookUpFor > 0) this.eyes(f, g.pos);
        break;
    }
  }

  // ------------------------------------------------------------------ the neighbour, the boats, the family

  private washing(dt: number): void {
    const f = this.neighbour;
    const red = this.props.get('cove-line')!.data!;
    // The cloth is under the draughts once nobody is inspecting.
    red['red'] = this.shown.boats ? -1 : Math.max(0, Math.min(1, (red['red'] as number) + (this.warned ? dt : -dt) / 0.7));
    const watch = this.warned ? bearing(COVE.line.stand, COVE.way[3]!) : bearing(COVE.line.stand, COVE.line.to) - 0.5;
    this.pose(f, dt, watch, this.warned || this.t % 26 > 17 ? 'idle' : 'polish');
  }

  /** The paper boats come out one at a time and go up the quay on the flood, and each sinks in the end. */
  private afloat(): void {
    const wl = this.host.world.waterLevel;
    const D = COVE.drift;
    const T = 140;
    for (let i = 0; i < 5; i++) {
      const p = this.props.get(`cove-boat-${i}`)!;
      const s = (this.t / T + i / 5) % 1;
      p.visible = !this.shown.boats && !(this.mode === 'join');
      const x = s * (D.length - 1);
      const k = Math.min(D.length - 2, Math.floor(x));
      const [a, b] = [D[k]!, D[k + 1]!];
      const u = x - k;
      const w = Math.sin(this.t * 0.7 + i * 2);
      p.pos.e = a[0] + (b[0] - a[0]) * u + w * 0.2;
      p.pos.n = a[1] + (b[1] - a[1]) * u;
      p.pos.h = wl + 0.02 + Math.sin(this.t * 1.9 + i) * 0.02 - 0.3 * Math.max(0, (s - 0.95) / 0.05);
      p.yaw = bearing(a, b) + w * 0.35;
    }
    const d = this.props.get('cove-afloat')!;
    d.pos.h = wl + Math.sin(this.t * 0.9) * 0.03;
    d.yaw = COVE.along + Math.sin(this.t * 0.23) * 0.05;
  }

  /**
   * The gull on the stack: up for a turn or two over the roofs every so often, white against the hill, for whoever is
   * across the water or up the town; on its feet and calling when one is near.
   */
  private wheelT = 0;
  private family(g: V3, dt: number): void {
    const b = this.bird;
    const d = Math.hypot(g.e - COVE.stack[0], g.n - COVE.stack[1]);
    const t = (this.wheelT += dt);
    if (!b.airborne) {
      b.calling = d < 70 && this.t % 11 < 1.6;
      if (d < 25 && !b.calling) b.yaw += wrapAngle(Math.atan2(g.e - b.pos.e, g.n - b.pos.n) - b.yaw) * 0.04;
      if (t < WHEEL.rests || d < WHEEL.shy) return;
      this.wheelT = 0;
      b.airborne = true;
      b.calling = false;
      return;
    }
    const k = Math.min(1, t / 5, (WHEEL.flies - t) / 5);
    const out = k <= 0 ? 0 : k * k * (3 - 2 * k);
    const a = t * WHEEL.turn;
    const next = { e: COVE.stack[0] + Math.sin(a) * WHEEL.r * out, n: COVE.stack[1] + Math.cos(a) * WHEEL.r * out, h: this.stackH + STAND + WHEEL.up * Math.sqrt(out) };
    if (out > 0.02) b.yaw = Math.atan2(next.e - b.pos.e, next.n - b.pos.n);
    // Over on one wing in the turn: a gull seen edge on is nothing at all from across the river.
    b.bank = 0.6 * out;
    b.flapping = t < 6 || t % 7 < 3 || t > WHEEL.flies - 3;
    if (b.flapping) b.flapPhase += dt * 2.8;
    b.pos = next;
    if (t < WHEEL.flies) return;
    b.airborne = b.flapping = false;
    b.bank = 0;
    this.wheelT = 0;
  }

  /** The draughtsman dropped anywhere else finds its way back to the nest: gulls have always taken it there. */
  private strayFor = 0;
  private astray(dt: number): void {
    const p = this.piece;
    this.strayFor = p.state === ItemState.Loose ? this.strayFor + dt : 0;
    if (this.strayFor < (p.onWater ? 10 : 40)) return;
    this.strayFor = 0;
    p.placeHome();
  }

  // ------------------------------------------------------------------ people: walking, turning, looking

  private at(f: Folk): P2 {
    return [f.npc.pos.e, f.npc.pos.n];
  }

  private place(f: Folk, p: P2): void {
    f.path = [];
    f.npc.pos = v3(p[0], p[1], this.host.world.footAt(p[0], p[1]));
  }

  private goTo(f: Folk, p: P2, via: readonly P2[] = []): void {
    const last = f.path[f.path.length - 1] ?? this.at(f);
    if (Math.hypot(last[0] - p[0], last[1] - p[1]) > 0.03) f.path = [...via, p];
  }

  /** A step along the way; true while there is way to go. He turns before he walks and walks the way he faces. */
  private walk(f: Folk, dt: number): boolean {
    const n = f.npc;
    const to = f.path[0];
    n.moving = !!to;
    if (!to) return false;
    const de = to[0] - n.pos.e;
    const dn = to[1] - n.pos.n;
    const d = Math.hypot(de, dn);
    const want = d > 0.02 ? Math.atan2(de, dn) : n.yaw;
    const off = wrapAngle(want - n.yaw);
    n.yaw = wrapAngle(n.yaw + Math.max(-4 * dt, Math.min(4 * dt, off)));
    n.anim = 'idle';
    n.headYaw *= 0.9;
    n.headPitch *= 0.9;
    const go = Math.min(d, Math.abs(off) > 0.8 ? 0 : f.pace * dt);
    n.moving = go > 0;
    if (d > 0) {
      n.pos.e += (de / d) * go;
      n.pos.n += (dn / d) * go;
    }
    // In the fort's doorway what is drawn at the place is the arch over his head.
    const foot = this.host.world.footAt(n.pos.e, n.pos.n);
    const h = foot > n.pos.h + 1 ? n.pos.h : foot;
    n.pos.h += Math.max(-0.02, Math.min(0.02, (h - n.pos.h) * 0.2));
    n.phase += go * 4.4;
    if (d - go < 0.02) f.path.shift();
    return true;
  }

  private pose(f: Folk, dt: number, yaw: number, anim: string): void {
    const n = f.npc;
    n.yaw = wrapAngle(n.yaw + Math.max(-4 * dt, Math.min(4 * dt, wrapAngle(yaw - n.yaw))));
    n.anim = anim;
    n.moving = false;
    n.phase += dt;
    n.headYaw *= 0.92;
    n.headPitch *= 0.92;
  }

  /** His eyes on something, as far as a neck goes. */
  private eyes(f: Folk, p: V3): void {
    const n = f.npc;
    const y = wrapAngle(Math.atan2(p.e - n.pos.e, p.n - n.pos.n) - n.yaw);
    const up = Math.atan2(p.h - (n.pos.h + 1.3), Math.max(0.5, Math.hypot(p.e - n.pos.e, p.n - n.pos.n)));
    n.headYaw += (Math.max(-1.1, Math.min(1.1, y)) - n.headYaw) * 0.12;
    n.headPitch += (Math.max(-0.5, Math.min(0.6, up)) - n.headPitch) * 0.12;
  }
}
