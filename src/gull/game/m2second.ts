/**
 * (sitting2, D327) File 2's second sitting: umbrellas, one pair of field glasses between two sentries, and the Order made
 * fast to the flag.
 *
 * What the garrison learned from the first Inspection, and no more:
 * - **Umbrellas.** The column has been issued with them, and a strike on open umbrellas is a strike on umbrellas. They
 *   are drilled at the start, so that they are seen before anybody speaks of them; after that they go up when they are
 *   called for, and come down when the sky has been clear for a while.
 * - **The glasses.** They are called for by whichever sentry has the garrison's one pair of field glasses: Kulik looks
 *   north, Osipov south, turn and turn about. The glasses are signed in and out at a table behind the stand, and lie on
 *   it alone while the one man walks away and the other walks up. Without them neither can tell the Wing from the sky.
 *   So: come in at the end nobody is looking from, or have the glasses.
 * - **The halyard.** The Order is made fast to the halyard of the garrison's flag, with two hitches, under the Adjutant's
 *   hand. With her away the hitches slip, and the flag comes down; and nobody on that Embankment may look at anything
 *   else until it has. If she is back first she ties it all up again, and the parade is to be broken once more.
 *
 * The rest (the launch, the tide, what is lost) is in m2.ts. DOM-free and deterministic; it draws on no generator, and
 * the first sitting never makes one of these.
 */
import { GuardState, type Guard, type RoutineStep } from './guard';
import { Mode } from './gull';
import { ItemState, type Item } from './items';
import type { Mission2 } from './m2';
import { secondBark } from './story';
import { v3, type V3 } from './world';

const PI = Math.PI;

/** The table the glasses are signed at: on the promenade behind the stand, in sight of the mooring pile. */
export const TABLE = { e: -276.5, n: 306, w: 0.62, l: 0.95, h: 0.74 } as const;
/** Where the glasses go when they are taken: out over the river, clear of the quay (the marker). */
export const RIVER = { e: -248, n: 304 } as const;

/** Each man's post, which way he looks, his way round the end of the stand, and where he stands at the table. */
const MEN = {
  kulik: { yaw: 0, corner: { e: -276.9, n: 316.4 }, at: { e: -276.6, n: 307.1 }, tableYaw: PI },
  osipov: { yaw: PI, corner: { e: -276.9, n: 294.0 }, at: { e: -276.6, n: 304.9 }, tableYaw: 0 },
} as const;
type Man = keyof typeof MEN;

export const GLASSES = {
  /**
   * A man's turn with them (s), and how much of Osipov's is left as the file opens. With these the man who has them looks
   * the way the column is marching, so that a run against the march (the first sitting's) is in his glasses.
   */
  turn: 40,
  first: 12,
  /** Laid down, the next man leaves his post this long after (s). */
  idle: 3,
  /** Signing them in, and out (s). */
  sign: 2.4,
  /** How far he sees the Wing with them (m), how far to each side (degrees), and for how long before he is sure (s). */
  range: 115,
  half: 42,
  sure: 0.7,
  /** "Go" is said with this long or more left before the next man is at the table (s), and kept up to this. */
  go: 6,
  keep: 1.5,
} as const;

export const BROLLIES = {
  /** The drill at the start (s), and how long they stay up after the Wing was last seen (s). */
  drill: 14,
  stay: 9,
  /** Up, or down, in this long (s). */
  open: 1.1,
} as const;

/** The hitches on the lectern, a gull's reach of them (m), how long the flag takes to come down (s), and hers of them (m). */
export const HALYARD = { hitches: 2, reach: 1.5, fall: 6, hand: 2.2 } as const;

/** His round with the glasses: in for them, out with them, his turn, in with them, and back to stand without. */
const PICKS = 1;
const LOOKS = 3;
const LAYS = 5;

export class UmbrellaPlan {
  /** Who has the glasses, if anybody has; and who last had them. */
  holder: Man | undefined = 'osipov';
  private last: Man = 'osipov';
  private fetcher: Man | undefined;
  private laidAt = -1;
  private readonly was: Record<Man, number> = { kulik: 0, osipov: 0 };
  /** The next man has been to the table and found the book and no glasses. */
  missed = false;
  /** 0 furled to 1 open; drawn, and a strike on them counts for nothing above a half. */
  open = 1;
  private upUntil: number = BROLLIES.drill;
  /** How long the man with the glasses has had the Wing in them (s), and how often he has called. */
  private seen = 0;
  calls = 0;
  /** Hitches still tied, and when the last was slipped (the flag comes down from then). */
  hitches: number = HALYARD.hitches;
  flagAt = -1;
  /** 0 at the head of the staff to 1 at its foot. */
  flag = 0;
  /** Run up again, the Order being gone: upside down. */
  flagOver = false;

  constructor(
    private readonly m: Mission2,
    readonly glasses: Item,
  ) {
    for (const k of ['kulik', 'osipov'] as const) {
      const g = m[k];
      g.routine = this.round(k);
      g.routineText = 'glasses, turn about';
      g.jumpToStep(k === 'osipov' ? LOOKS : LAYS + 2);
      this.was[k] = g.stepIndex();
    }
    this.give('osipov');
    m.osipov.cutStep(GLASSES.first);
  }

  private round(k: Man): RoutineStep[] {
    const M = MEN[k];
    const post = this.m.postOf(k);
    const table: RoutineStep = { ...M.at, yaw: M.tableYaw, wait: GLASSES.sign, anim: 'read' };
    const corner: RoutineStep = { ...M.corner, wait: 0 };
    return [
      { ...corner, label: 'to the table' },
      { ...table, label: 'signs them out' },
      { ...corner, label: 'back with them' },
      { ...post, yaw: M.yaw, wait: GLASSES.turn, anim: 'glass', watch: true, label: 'the glasses' },
      { ...corner, label: 'to the table' },
      { ...table, label: 'signs them in' },
      { ...corner, label: 'back to his post' },
      { ...post, yaw: M.yaw, wait: 1e6, anim: 'idle', label: 'no glasses' },
    ];
  }

  private give(k: Man): void {
    this.holder = this.last = k;
    this.fetcher = undefined;
    this.glasses.pickUpByGuard();
    this.m[k].carrying = this.glasses;
  }

  man(k: Man): Guard {
    return this.m[k];
  }

  /** Out of the garrison's reach for good: in the river, or up where nobody on the Embankment is going. */
  get gone(): boolean {
    const it = this.glasses;
    if (it.state === ItemState.Consumed || it.onWater) return true;
    return it.state === ItemState.Loose && it.vel.e === 0 && it.vel.n === 0 && it.vel.h === 0 && it.pos.h > it.home.pos.h + 1.85;
  }

  get up(): boolean {
    return this.open > 0.5;
  }

  /** The man who has them to his eyes now, if one has. */
  looker(): Man | undefined {
    const k = this.holder;
    if (!k) return undefined;
    const g = this.m[k];
    return g.atStep && g.stepIndex() === LOOKS && g.anim === 'glass' ? k : undefined;
  }

  /** Which way he is looking: +1 north, −1 south. */
  lookDir(k: Man): 1 | -1 {
    return k === 'kulik' ? 1 : -1;
  }

  /** Whether `p` is in the glasses now. */
  sees(p: V3): boolean {
    const k = this.looker();
    if (!k) return false;
    const eye = this.m[k].headPosition();
    const de = p.e - eye.e;
    const dn = (p.n - eye.n) * this.lookDir(k);
    if (Math.hypot(de, dn) > GLASSES.range || dn <= 0) return false;
    return (Math.atan2(Math.abs(de), dn) * 180) / PI < GLASSES.half && this.m.lineOfSight(eye, p);
  }

  /** He has them on the Wing, though he has not called yet. */
  get noticing(): boolean {
    return this.seen > 0;
  }

  tick(dt: number): void {
    const m = this.m;
    this.tickGlasses();
    // The Wing in the glasses: a moment to be sure, then the whistle.
    if (m.wingAloft() && this.sees(m.gull.pos)) {
      this.seen += dt;
      if (this.seen >= GLASSES.sure) {
        if (this.upUntil < m.elapsed) this.call();
        this.upUntil = m.elapsed + BROLLIES.stay;
      }
    } else this.seen = 0;
    // They are carried furled by men who are running.
    const want = m.elapsed < this.upUntil && m.chaosTimer <= 0 ? 1 : 0;
    this.open = Math.max(0, Math.min(1, this.open + Math.sign(want - this.open) * Math.min(dt / BROLLIES.open, Math.abs(want - this.open))));
    // Down, and the Order aboard the Dorothy May: they run it up again, and it is not noticed at first.
    if (m.delivered && this.flag >= 1) {
      this.flagOver = true;
      this.flagAt = -1;
    }
    const down = this.flagAt >= 0 ? 1 : 0;
    this.flag = Math.max(0, Math.min(1, this.flag + Math.sign(down - this.flag) * Math.min(dt / HALYARD.fall, Math.abs(down - this.flag))));
  }

  private call(): void {
    const k = this.looker()!;
    this.calls++;
    this.m.sfx('whistle', this.m[k].headPosition(), 0);
    this.m[k].say(secondBark('m2', k, 'umbrellas', (this.calls - 1) % 2), 3);
    this.m.sayLineOnce('umbrellas', 'm2.second.umbrellas');
  }

  private tickGlasses(): void {
    const m = this.m;
    const it = this.glasses;
    for (const k of ['kulik', 'osipov'] as const) {
      const g = m[k];
      const now = g.stepIndex();
      if (now === this.was[k]) continue;
      const from = this.was[k];
      this.was[k] = now;
      if (from === LAYS && now === LAYS + 1 && this.holder === k) {
        // Signed in, and laid on the table.
        g.carrying = undefined;
        this.holder = undefined;
        it.placeHome();
        this.laidAt = m.elapsed;
      } else if (from === PICKS && now === PICKS + 1 && this.fetcher === k) {
        if (it.state === ItemState.Placed) this.give(k);
        else this.notThere(k);
      }
    }
    if (this.holder && it.state !== ItemState.CarriedByGuard) this.holder = undefined;
    // (Back from tidying something else away with that hand.)
    if (this.holder && !m[this.holder].carrying && m[this.holder].state !== GuardState.Recover) m[this.holder].carrying = it;
    // On the table (signed in, or tidied back to it): the next man comes for them.
    if (it.state !== ItemState.Placed || this.holder) {
      if (it.state !== ItemState.Placed) this.laidAt = -1;
      return;
    }
    if (this.laidAt < 0) this.laidAt = m.elapsed;
    if (!this.fetcher && m.elapsed - this.laidAt > GLASSES.idle) {
      const next: Man = this.last === 'kulik' ? 'osipov' : 'kulik';
      if (m[next].state !== GuardState.Routine) return;
      this.fetcher = next;
      m[next].setRoutine(this.round(next), 'glasses, turn about');
      this.was[next] = 0;
    }
  }

  /** The book, the pencil, and no glasses. */
  private notThere(k: Man): void {
    const g = this.m[k];
    this.fetcher = undefined;
    const M = MEN[k];
    g.setRoutine([
      { ...M.corner, wait: 0 },
      { ...this.m.postOf(k), yaw: M.yaw, wait: 1e6, anim: 'idle', label: 'no glasses' },
    ]);
    this.was[k] = 0;
    if (this.missed) return;
    this.missed = true;
    g.say(secondBark('m2', k, 'missing'), 4);
    this.m.glassesMissed();
  }

  /** How long until the next man is at the table (s): Infinity with nobody on his way and time in hand. */
  tableFor(): number {
    if (this.glasses.state !== ItemState.Placed) return 0;
    const M = (k: Man) => {
      const g = this.m[k];
      const left = g.stepIndex() === 0 ? Math.hypot(g.pos.e - MEN[k].corner.e, g.pos.n - MEN[k].corner.n) + Math.hypot(MEN[k].corner.e - MEN[k].at.e, MEN[k].corner.n - MEN[k].at.n) : Math.hypot(g.pos.e - MEN[k].at.e, g.pos.n - MEN[k].at.n);
      return left / g.walkSpeed;
    };
    if (this.fetcher) return M(this.fetcher);
    const next: Man = this.last === 'kulik' ? 'osipov' : 'kulik';
    const post = this.m.postOf(next);
    const way = (Math.hypot(post.e - MEN[next].corner.e, post.n - MEN[next].corner.n) + Math.hypot(MEN[next].corner.e - MEN[next].at.e, MEN[next].corner.n - MEN[next].at.n)) / this.m[next].walkSpeed;
    return Math.max(0, GLASSES.idle - (this.m.elapsed - this.laidAt)) + way;
  }

  /** The glasses are on the table with nobody by them or looking at them, and there is time to fetch them. */
  unattended(): boolean {
    if (this.glasses.state !== ItemState.Placed) return false;
    const p = this.glasses.pos;
    for (const g of [this.m.kulik, this.m.osipov]) if (Math.hypot(g.pos.e - p.e, g.pos.n - p.n) < 2.4 || g.watches(p)) return false;
    return this.tableFor() > (this.m.gull.mode === Mode.Ground ? GLASSES.go : GLASSES.keep);
  }

  /** Where the marker stands for the glasses. */
  mark(): V3 {
    const it = this.glasses;
    const m = this.m;
    if (m.beak === it) return v3(RIVER.e, RIVER.n, m.world.waterLevel + 9);
    if (it.state === ItemState.Loose || this.unattended()) return it.pos;
    return m.perchById('pile').pos;
  }
}
