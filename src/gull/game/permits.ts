/**
 * The permits (O-129; docs/design/trouble.md, chain 4): a drop on a permit sentry's list, at any of the garrison's five
 * checks (checkpoints.ts), and what comes of it in a queue. He begins the list again; whoever was at the front of it
 * objects; and somebody behind, seeing how long this will be, unwraps their lunch and puts it down. It is there for a
 * gull that is quicker than the other gulls. Hit the queue instead and the lunches go away for the day. A second time
 * he turns his back with the list inside his coat, and nobody unwraps anything.
 *
 * It uses what the street's people already do (Townsfolk.minds) and draws no random number. Free flight's: there is no
 * end sheet there, so Mother reads the entry over the wireless. DOM-free.
 */
import { CHECKPOINT_GROUP, CHECKPOINTS, checkpointSpots, type Checkpoint, type CheckpointSpot } from './checkpoints';
import { ItemState } from './items';
import type { Mission } from './mission';
import type { Answer } from './townsfolk';
import { TroubleLog } from './trouble';
import { v3, type V3 } from './world';

/** `hit`: a drop is on somebody this near their middle (m, as the street judges it). `lunch`: when it is unwrapped (s after). */
export const PERMITS = { hit: 0.55, lunchAt: 6, readAt: 11, thiefAt: 12, retryS: 4, seenM: 45 } as const;

interface Due {
  at: number;
  run: () => boolean;
}

export class PermitsTrouble {
  readonly log = new TroubleLog();
  /** Checks whose queue has packed its lunch away. */
  private readonly packed = new Set<string>();
  private readonly due: Due[] = [];
  private seen = false;

  constructor(private readonly m: Mission) {}

  /** The player's dropping has come down at `at`. */
  splat(at: V3): void {
    CHECKPOINTS.forEach((c, k) => {
      if (Math.hypot(at.e - c.e, at.n - c.n) > 8) return;
      const spots = checkpointSpots(c);
      const near = spots.findIndex((s) => Math.hypot(at.e - s.e, at.n - s.n) < PERMITS.hit);
      if (near < 0 || at.h - this.m.world.groundAt(c.e, c.n) > 3) return;
      if (spots[near]!.role === 'sentry') this.list(c, k, spots);
      else this.queue(c, k, spots);
    });
  }

  tick(): void {
    const now = this.m.elapsed;
    // What the queue is, said once to a gull near one, when the radio is next quiet: before there is a use for it, and not after.
    const g = this.m.gull.pos;
    if (!this.seen && CHECKPOINTS.some((c) => Math.hypot(g.e - c.e, g.n - c.n) < PERMITS.seenM)) {
      this.seen = true;
      if (!this.log.entries.length) this.m.sayLineOnce('permits_seen', 'common.permits_seen', 0, undefined, () => this.log.entries.length > 0);
    }
    for (let i = this.due.length - 1; i >= 0; i--) {
      const d = this.due[i]!;
      if (now < d.at) continue;
      if (d.run() || now > d.at + PERMITS.retryS) this.due.splice(i, 1);
    }
  }

  private then(s: number, run: () => boolean | void): void {
    this.due.push({ at: this.m.elapsed + s, run: () => run() !== false });
  }

  private does(k: number, s: CheckpointSpot, after: number, answer: Answer, hold: number): void {
    this.then(after, () => this.m.people.driver?.minds(CHECKPOINT_GROUP + k, s.e, s.n, answer, hold, true) ?? true);
  }

  private list(c: Checkpoint, k: number, spots: CheckpointSpot[]): void {
    const n = this.log.tally(c.id);
    const [sentry, bearer, ...rest] = spots as [CheckpointSpot, CheckpointSpot, ...CheckpointSpot[]];
    if (n > 2) return;
    this.log.note(this.m.elapsed, n === 1 ? 'permits.list' : 'permits.coat', 'sentry', n);
    if (n === 2) {
      // Inside his coat, with his back to the sky.
      this.does(k, sentry, 3, 'guard', 8);
      this.does(k, bearer, 4, 'shout', 0);
      this.then(PERMITS.readAt, () => this.m.sayLineOnce('trouble_permits_again', 'common.trouble_permits', 2));
      return;
    }
    this.does(k, sentry, 3, 'note', 10);
    this.does(k, bearer, 4, 'shout', 3);
    const last = rest[rest.length - 1]!;
    if (!this.packed.has(c.id)) this.then(PERMITS.lunchAt, () => this.lunch(c, last));
    this.then(PERMITS.readAt, () => this.m.sayLineOnce('trouble_permits', 'common.trouble_permits', 0));
  }

  /** Put down on the pavement by the last of the queue, on the side away from the sentry. */
  private lunch(c: Checkpoint, s: CheckpointSpot): void {
    const m = this.m;
    const b = (c.bearing * Math.PI) / 180;
    const e = s.e + Math.sin(b) * 1.1;
    const n = s.n + Math.cos(b) * 1.1;
    const it = m.addItem('bun', v3(e, n, m.world.footAt(e, n) + 0.02), b, 'the permit queue');
    it.state = ItemState.Placed;
    m.people.lies(it, PERMITS.thiefAt);
    this.log.note(m.elapsed, 'permits.lunch', 'sentry');
  }

  private queue(c: Checkpoint, k: number, spots: CheckpointSpot[]): void {
    if (this.packed.has(c.id)) return;
    this.packed.add(c.id);
    this.log.note(this.m.elapsed, 'permits.queue', 'sentry');
    spots.slice(1).forEach((s, i) => this.does(k, s, 3 + i * 0.4, 'guard', 6));
    this.then(PERMITS.readAt, () => this.m.sayLineOnce('trouble_permits_queue', 'common.trouble_permits', 1));
  }
}
