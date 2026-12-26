/**
 * What the wildlife says for itself (agent fauna2): the cat's hiss with its swipe, the swan's at a gull too close, a
 * mallard's quack, and so on. What calls, and when, is decided here from what each creature is doing; the mission sends
 * it on as a sound from the creature's own place, with who said it, and the view opens its beak. How it sounds is the
 * app's (src/gull/app/sound/fx/defs/wildlife.ts). The songs the beds scatter are not here: they come from the creatures
 * through src/gull/app/sound/callers.ts.
 *
 * Every draw is from a stream of its own, so that nothing said here changes what any creature, or the file, does.
 */
import { Rng } from './rng';
import type { V3 } from './world';

export interface WildCall {
  /** The sound (WILD_CALLS). */
  name: string;
  at: V3;
  /** The creature that says it (Creature.id), for the view. */
  by?: string;
}

/** What this reads of a creature. */
interface Caller {
  readonly id: string;
  readonly species: string;
  readonly pos: V3;
  readonly state: string;
  readonly seen: boolean;
}

export interface CallContext {
  dt: number;
  gull: { pos: V3; onFoot: boolean };
  dark: boolean;
  dogs: readonly { id: string; pos: V3 }[];
  /** A cat has swiped at the gull in this step: which. */
  swiped?: Caller;
}

/** What a species says of itself. */
interface Say {
  name: string;
  /** Heard from this near (m), and never oftener than this from the whole species (s). */
  within: number;
  gap: number;
  /** As it comes to be in one of these states out of one of those (any other, if not said). */
  into?: readonly string[];
  from?: readonly string[];
  /** Or in passing while it is in one of these states: once in this many seconds, on the whole. */
  while?: readonly string[];
  every?: number;
  dark?: boolean;
  /** Only at a gull on the wing (the falcon's scold). */
  wing?: boolean;
}

/** No species says anything oftener than this, whatever it has to say (s). */
export const SPECIES_GAP_S = 20;

const SAYS: Readonly<Record<string, readonly Say[]>> = {
  'mute-swan': [{ name: 'swan_hiss', within: 12, gap: 20, into: ['busking'] }],
  mallard: [{ name: 'quack', within: 30, gap: 40, while: ['swimming'], every: 15 }],
  pigeon: [
    { name: 'wing_clap', within: 35, gap: 30, into: ['flying'] },
    { name: 'pigeon_coo', within: 30, gap: 45, while: ['perched'], every: 18 },
  ],
  kingfisher: [{ name: 'kingfisher_whistle', within: 90, gap: 25, into: ['flying'] }],
  peregrine: [{ name: 'peregrine_scold', within: 70, gap: 40, while: ['perched', 'flying'], every: 4, wing: true }],
  'grey-seal': [{ name: 'seal_snort', within: 60, gap: 30, into: ['swimming'], from: ['under'] }],
  porpoise: [{ name: 'porpoise_puff', within: 80, gap: 20, into: ['swimming'], from: ['under'] }],
  hedgehog: [{ name: 'hedgehog_snuffle', within: 9, gap: 30, while: ['feeding', 'walking'], every: 8 }],
  horse: [{ name: 'horse_snort', within: 26, gap: 60, while: ['grazing', 'looking'], every: 12 }],
  'barn-owl': [{ name: 'owl_screech', within: 120, gap: 60, while: ['flying', 'perched'], every: 40, dark: true }],
};

/** How near a dog the gull has come down when the dog barks (m), and how long before any barks again (s). */
export const DOG_BARK_M = 6;
const DOG_GAP_S = 25;

/** Every sound this can ask for. */
export const WILD_CALLS: readonly string[] = ['cat_hiss', 'dog_bark', ...Object.values(SAYS).flatMap((s) => s.map((x) => x.name))];

export class WildCalls {
  private readonly was = new Map<string, string>();
  private readonly quiet = new Map<string, number>();
  private t = 0;
  private onFoot = true;

  constructor(private readonly rng: Rng) {}

  step(all: readonly Caller[], c: CallContext): WildCall[] {
    this.t += c.dt;
    const out: WildCall[] = [];
    const g = c.gull.pos;
    for (const x of all) {
      const says = SAYS[x.species];
      if (!says) continue;
      const was = this.was.get(x.id);
      if (was !== x.state) this.was.set(x.id, x.state);
      if (was === undefined || !x.seen) continue;
      const d = Math.hypot(x.pos.e - g.e, x.pos.n - g.n, x.pos.h - g.h);
      for (const s of says) {
        if (d > s.within || (s.dark && !c.dark) || (s.wing && c.gull.onFoot)) continue;
        const comes = s.into && was !== x.state && s.into.includes(x.state) && (!s.from || s.from.includes(was));
        const passes = s.while?.includes(x.state) && this.rng.next() < c.dt / s.every!;
        if ((comes || passes) && this.may(x.species, s.name, s.gap)) out.push({ name: s.name, at: { ...x.pos }, by: x.id });
      }
    }
    const cat = c.swiped;
    if (cat) out.push({ name: 'cat_hiss', at: { ...cat.pos }, by: cat.id });
    // A gull comes down beside a dog.
    if (c.gull.onFoot && !this.onFoot) {
      const dog = c.dogs.find((x) => Math.hypot(x.pos.e - g.e, x.pos.n - g.n) < DOG_BARK_M && Math.abs(x.pos.h - g.h) < 1.5);
      if (dog && this.may('dog', 'dog_bark', DOG_GAP_S)) out.push({ name: 'dog_bark', at: { ...dog.pos, h: dog.pos.h + 0.4 } });
    }
    this.onFoot = c.gull.onFoot;
    return out;
  }

  /** Has this species, and this call of its, been quiet long enough? If so it speaks now. */
  private may(species: string, name: string, gap: number): boolean {
    if (this.t < (this.quiet.get(species) ?? 0) || this.t < (this.quiet.get(name) ?? 0)) return false;
    this.quiet.set(species, this.t + SPECIES_GAP_S);
    this.quiet.set(name, this.t + gap);
    return true;
  }
}
