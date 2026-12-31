/**
 * Trouble on purpose (O-129; the design is docs/design/trouble.md): the one mechanism every chain of cause and effect
 * uses. A chain is started by something the player did, and goes from person to person by what each of them hears, sees
 * or finds. What they do is what guards already do (a distraction's steps, guard.ts); what is kept here is the memory:
 *
 * - `TroubleLog`: what happened, when, and who suffered it, in order. The report of the file is written from it
 *   (story/trouble.ts). And how often each trick has been played, so that a trick wears out.
 * - `Grudge`: one man's memory of the visits paid to the thing he guards, and what each costs the next.
 * - `send`: a man taken off his round on an errand, if he is in a state to go.
 *
 * It draws no random number, so a run in which nobody makes trouble plays exactly as it did. DOM-free.
 */
import { GuardState, type DistractionStep, type Guard } from './guard';

/** Who can suffer an entry: the authors a report may have, and the rest of the cast. */
export type Sufferer = 'borovsky' | 'dunayev' | 'cook' | 'filin' | 'lapin' | 'pascoe' | 'utkin' | 'sentry' | 'voronova' | 'kulik' | 'osipov' | 'melkov';

export interface TroubleEntry {
  /** Mission seconds. */
  t: number;
  /** 'pasty.statement', 'kerb.water'…: the chain, and the link of it. */
  what: string;
  who: Sufferer;
  /** Which time round this trick was. */
  n: number;
}

export class TroubleLog {
  readonly entries: TroubleEntry[] = [];
  private readonly played = new Map<string, number>();

  note(t: number, what: string, who: Sufferer, n = 1): void {
    this.entries.push({ t, what, who, n });
  }

  /** The player has played this trick once more: which time it is. */
  tally(trick: string): number {
    const n = (this.played.get(trick) ?? 0) + 1;
    this.played.set(trick, n);
    return n;
  }

  times(trick: string): number {
    return this.played.get(trick) ?? 0;
  }

  has(what: string): boolean {
    return this.entries.some((x) => x.what === what);
  }

  /** The chains that ran, in the order they first did (a visit to the table is not a chain). */
  chains(): string[] {
    const out: string[] = [];
    for (const x of this.entries) {
      const c = x.what.slice(0, x.what.indexOf('.'));
      if (CHAINS.includes(c) && !out.includes(c)) out.push(c);
    }
    return out;
  }
}

/** The chains, by the first half of their entries' names. */
export const CHAINS = ['pasty', 'kerb', 'mob', 'permits', 'count'];

/** What the visits before this one make of a man: how many times quicker he is to be sure of the gull. */
export const WARY = [1, 1.25, 1.6, 2.2, 2.6, 3, 3.4, 3.8] as const;
/** A visit: this near what he guards on the map and this little above it (m); over once this far off for this long (s). */
export const VISIT = { near: 6.5, up: 5, far: 12, away: 3 } as const;

/** One man's memory of a gull at the thing he guards. The first visit is the wind. */
export class Grudge {
  visits = 0;
  private inside = false;
  private gone = 0;

  /** Every step: where the gull is from the thing (m, on the map, and above it). True on the step a visit ends. */
  step(dt: number, flat: number, up: number): boolean {
    if (!this.inside) {
      if (flat < VISIT.near && up < VISIT.up && up > -2) {
        this.inside = true;
        this.gone = 0;
        this.visits++;
      }
      return false;
    }
    this.gone = flat > VISIT.far ? this.gone + dt : 0;
    if (this.gone < VISIT.away) return false;
    this.inside = false;
    return true;
  }

  /** How much quicker he is now, from the visits already behind him. */
  get wary(): number {
    const before = this.inside ? this.visits - 1 : this.visits;
    return WARY[Math.min(before, WARY.length - 1)]!;
  }
}

/** Off his round on an errand, unless he is after the gull or busy already. Says whether he went. */
export function send(g: Guard, errand: string, steps: DistractionStep[]): boolean {
  if (g.stoodDown || g.isBusy() || g.state === GuardState.Alert || g.state === GuardState.Recover) return false;
  g.distractions[errand] = steps;
  g.startDistraction(errand);
  return true;
}
