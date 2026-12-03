/**
 * Voices in the scene: the people the gull flies past say something now and then, in their own words. Each named
 * person has a pool for each file (story/m1.ts, m2.ts: `barks`), by tier: calm, suspicious, alarmed, afterwards. A
 * guard on his round already speaks at each step of it, and in alarm from his own kinds of line (guard.ts); this adds
 * the rest of his calm and afterwards lines, and gives the people who are not guards (the clerk, the cook, the
 * courier at lunch, the Commandant, the Marshal, Borovsky with his mop) a voice of their own. The men of File 2's
 * column who have names (No. 4 Section's Starshina, corporal and Private Lapin: cast.ts `gameIds`) speak as people
 * who are not guards do.
 *
 * What is said is a speech bubble over the speaker (the view draws `speech`), never the radio. It draws on a generator
 * of its own and sets nothing but `speech`, which nothing in play reads. DOM-free.
 */
import { GuardState, type Guard } from './guard';
import type { Mission, Npc } from './mission';
import type { Marcher } from './parade';
import { Rng } from './rng';
import { STORY, castFor, type BarkPool, type FileId, type Tier } from './story';

/** Seconds between two remarks, at least and at most. */
export const CHATTER_MIN = 10;
export const CHATTER_MAX = 22;
/** How near the gull a speaker must be to be heard (m). */
export const EARSHOT = 35;
/** A person does not repeat any of his last few lines. */
const MEMORY = 4;

type Speaker = { kind: 'guard'; who: Guard; pool: BarkPool } | { kind: 'npc'; who: Npc; pool: BarkPool } | { kind: 'marcher'; who: Marcher; pool: BarkPool };

export class Voices {
  readonly rng: Rng;
  /** What was said, for tests: who, the tier, the line. */
  readonly said: { who: string; tier: Tier; text: string; t: number }[] = [];
  private next: number;
  private readonly recent = new Map<string, string[]>();

  constructor(
    readonly m: Mission,
    readonly file: FileId | undefined,
    seed = 1967,
  ) {
    this.rng = new Rng((seed ^ 0xb0ce) >>> 0);
    this.next = CHATTER_MIN;
  }

  /** The pool for one of the mission's people in this file, if the story wrote one. */
  poolFor(id: string): BarkPool | undefined {
    if (!this.file) return undefined;
    const who = castFor(id);
    return who ? STORY[this.file].barks.find((p) => p.who === who) : undefined;
  }

  step(): void {
    const m = this.m;
    const t = m.elapsed;
    if (t < this.next) return;
    this.next = t + this.rng.range(CHATTER_MIN, CHATTER_MAX);
    const g = m.gull.pos;
    const near = (p: { e: number; n: number; h: number }) => Math.hypot(p.e - g.e, p.n - g.n, p.h - g.h) < EARSHOT;
    const chaos = ((m as unknown as { chaosTimer?: number }).chaosTimer ?? 0) > 0;
    const who: Speaker[] = [];
    for (const gd of m.guards) {
      const pool = this.poolFor(gd.id);
      if (pool && !gd.speech && near(gd.pos) && (gd.state === GuardState.Routine || gd.state === GuardState.Return)) who.push({ kind: 'guard', who: gd, pool });
    }
    for (const n of m.npcs) {
      // The Commandant shouts for himself while the parade is in pieces (m2.ts).
      if (n.id === 'grushkov' && chaos) continue;
      const pool = this.poolFor(n.id);
      if (pool && !n.speech && near(n.pos)) who.push({ kind: 'npc', who: n, pool });
    }
    for (const mm of m.marchers) {
      const pool = this.poolFor(mm.id);
      if (pool && !mm.speech && near(mm.pos)) who.push({ kind: 'marcher', who: mm, pool });
    }
    // The Starshina says very little: with others in earshot, he is in the running one time in four.
    const quiet = who.length > 1 && this.rng.next() >= 0.25;
    const talkers = quiet ? who.filter((x) => castFor(x.who.id) !== 'filin') : who;
    if (!talkers.length) return;
    const s = talkers[Math.floor(this.rng.next() * talkers.length)]!;
    const tier = this.tierFor(s, chaos);
    const lines = s.pool[tier];
    const recent = this.recent.get(s.who.id) ?? [];
    const fresh = lines.filter((l) => !recent.includes(l));
    const text = (fresh.length ? fresh : lines)[Math.floor(this.rng.next() * (fresh.length || lines.length))]!;
    this.recent.set(s.who.id, [...recent, text].slice(-MEMORY));
    const dur = Math.max(3, 2 + text.length / 18);
    if (s.kind === 'npc') s.who.speech = { text, t: dur };
    else s.who.say(text, dur);
    this.said.push({ who: s.who.id, tier, text, t });
  }

  /** Calm until something has happened; then, for a while, what they say afterwards. In uproar, alarm. */
  private tierFor(s: Speaker, chaos: boolean): Tier {
    const a = this.m.alert;
    if (s.kind !== 'guard') {
      if (chaos || a.level >= 2) return 'alarmed';
      if (a.level === 1) return 'suspicious';
    }
    if (a.peak > 0 && this.rng.next() < 0.6) return 'afterwards';
    return 'calm';
  }
}
