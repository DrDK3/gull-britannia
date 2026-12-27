/**
 * Whose voice it is (agent fauna2): when a bed is about to scatter the call of a species the game has about, the call
 * comes from one of them, from where it is, and it is seen to give it. With none in earshot the bed is as it was: a
 * sparrow somewhere. When a call is due, and how loud at most, stays the bed's own (fx/strew.ts), so no place is busier or louder for
 * it. No Web Audio here.
 */
import type { Creature } from '../../game/wildlife';
import type { V3 } from '../../game/world';
import type { BedEvent } from './fx/beds';
import type { Spell } from './fx/strew';

/** A bed's scattered call by the species that gives it, and what one may be doing as it does. */
export const CALL_OF: Readonly<Record<string, { species: readonly string[]; doing: readonly string[] }>> = {
  sparrow: { species: ['house-sparrow'], doing: ['perched', 'walking', 'flying'] },
  blackbird: { species: ['blackbird'], doing: ['perched'] },
  swifts: { species: ['swift'], doing: ['flying'] },
  jackdaw: { species: ['jackdaw'], doing: ['perched', 'walking', 'flying'] },
  rook: { species: ['rook'], doing: ['perched', 'walking', 'flying'] },
  buzzard: { species: ['buzzard'], doing: ['flying'] },
  oystercatcher: { species: ['oystercatcher'], doing: ['perched', 'walking', 'flying'] },
  heron: { species: ['grey-heron'], doing: ['flying'] },
  sheep: { species: ['sheep'], doing: ['looking', 'grazing'] },
  cow: { species: ['south-devon-cattle'], doing: ['looking', 'grazing'] },
  gull_far: { species: ['herring-gull', 'lesser-black-backed-gull', 'great-black-backed-gull'], doing: ['perched', 'flying'] },
};

/** One of this many nearest gives it, so that it is not always the same bird. */
const AMONG = 4;
/** A bed's bird with no distance of its own (the towers' jackdaws) is one within this of the listener (m). */
const NO_FAR_M = 120;

export interface CallFrom {
  id: string;
  at: V3;
  /** Metres from the listener, and the compass bearing (rad). */
  d: number;
  bearing: number;
  /** How far up from the ear (rad). */
  up: number;
}

export class Callers {
  /** Everything alive in the file (the driver sets it; none on the title). */
  creatures: readonly Creature[] = [];
  /** Told as one calls: which, and for how long (s). */
  onCall?: (id: string, secs: number) => void;
  /** Through a spell that is one creature's it is the same one (strew.ts `one`). */
  private readonly keeps = new WeakMap<Spell, string>();

  /** Who gives this call, for a listener at `ear`; `u` (0 to 1) chooses among the nearest. */
  find(e: BedEvent, sp: Spell, ear: V3, u: number): CallFrom | undefined {
    const who = CALL_OF[e.name];
    if (!who || !this.creatures.length) return undefined;
    const reach = e.far?.[1] ?? NO_FAR_M;
    // A call made to be far (a gull's across the harbour) is not given by the one at one's elbow.
    const least = e.name === 'gull_far' ? 15 : 0;
    const near: { c: Creature; d: number }[] = [];
    for (const c of this.creatures) {
      if (c.seen === false || !who.species.includes(c.species) || !who.doing.includes(c.state)) continue;
      const d = Math.hypot(c.pos.e - ear.e, c.pos.n - ear.n, c.pos.h - ear.h);
      if (d <= reach && d >= least) near.push({ c, d });
    }
    if (!near.length) return undefined;
    near.sort((a, b) => a.d - b.d);
    let x = e.one ? near.find((y) => y.c.id === this.keeps.get(sp)) : undefined;
    x ??= near[Math.min(near.length, AMONG) > 1 ? Math.floor(u * 0.9999 * Math.min(near.length, AMONG)) : 0]!;
    if (e.one) this.keeps.set(sp, x.c.id);
    const p = x.c.pos;
    return { id: x.c.id, at: { ...p }, d: x.d, bearing: Math.atan2(p.e - ear.e, p.n - ear.n), up: Math.atan2(p.h - ear.h, Math.max(0.1, Math.hypot(p.e - ear.e, p.n - ear.n))) };
  }
}
