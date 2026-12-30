/**
 * (landfall, O-128 1c) Whether the gull is in trouble just now: the one test behind the calmer screen, in every file.
 *
 * It begins when a soldier is roused (suspicious, looking into it, searching or sure: Mission.tension) or an incident
 * reaches the ladder (alert.ts). THE DANGER HAS PASSED when nobody has been roused, and nothing has happened, for
 * DANGER_PASSED_S seconds. The rung itself is not the test: the ladder remembers a mistake for the rest of the file, and
 * a screen that waited for "calm" would never have its wind or its lessons back. Nor is a man who only glances: he has
 * his mark on the ring. A long call is not trouble either, though a soldier hears it: it is what the player means to do.
 *
 * While it lasts the coach teaches nothing and reminds of nothing (Lesson.pressing excepted: an order's own next step),
 * the mission's prompt keeps to what is in reach or in the beak, and the quiet HUD puts away the height, the place and
 * the wind (Hud.tsx). All of it comes back by itself. DOM-free and deterministic.
 */
import type { AlertRecord } from './alert';

/** Seconds of nobody roused and nothing happening before the danger has passed. */
export const DANGER_PASSED_S = 6;

/** What the test reads of a mission. */
export interface InDanger {
  readonly running: boolean;
  readonly completed: boolean;
  readonly elapsed: number;
  readonly tension: number;
  readonly alert: { readonly log: readonly AlertRecord[] };
  inLessons(): boolean;
  standingEasy(): boolean;
}

export class Danger {
  /** Mission time a soldier was last roused. */
  private rousedAt = -Infinity;
  /** Whether the danger is on. */
  on = false;

  /** Each step, once the tension and the ladder are worked. */
  step(m: InDanger): void {
    if (m.tension > 0) this.rousedAt = m.elapsed;
    let last = this.rousedAt;
    for (let i = m.alert.log.length - 1; i >= 0; i--) {
      const r = m.alert.log[i]!;
      if (r.kind === 'call') continue;
      last = Math.max(last, r.t);
      break;
    }
    this.on = m.running && !m.completed && !m.inLessons() && !m.standingEasy() && m.elapsed - last < DANGER_PASSED_S;
  }
}
