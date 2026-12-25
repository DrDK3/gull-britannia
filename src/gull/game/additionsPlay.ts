/**
 * (D284) The additions of 1967 in play (their plans: additions67.ts). Two things come of them. The first is the
 * Premier's bust in Royal Avenue Gardens, which the garrison washes at nine and again at two. A dropping of the
 * operative's own that lands on the bronze itself (his shoulders, his head or his hat: not the plinth, its steps or
 * the chain's posts) is a wash the timetable did not have. The corporal with the clipboard enters it (a toast with the
 * form's number), Mother says one line the first time in a file, and it earns the garrison's form (medals.ts,
 * `g.wash`). It is no incident: nobody at the bust is on duty against gulls, and the alert ladder is not touched. The
 * flock's droppings are not the operative's and are not entered.
 *
 * (enrich3, D278) The second: five of them have something a gull can take (ADDITION_THINGS): a salmon, a loaf, the
 * crocodile's sausages, a glass of kvass and a white knight. Each is a real item by the ordinary rules, laid in its place
 * when the gull first comes within THINGS_NEAR_M of it and never in a file's lessons; from then on the scenery's own copy
 * shows only while the item is where it was laid (`away`). Whoever's it was answers in the street's own way, one person
 * at a time (Townsfolk.minds): a shout or a few steps after the gull. It is no incident in any file, nobody on duty takes
 * notice of it, and Mother says one line a thing, once a file.
 *
 * Deterministic and DOM-free. The bust is found in the world's own scenery (the bake's `additions` list, group
 * 'bust'), so a town without it (a tests' stand-in town, a file that clears its ground) has nothing to hit.
 */
import { ADDITION_PLACES, ADDITION_THINGS, BU, BUST, additionGroup, placeAt, type AdditionThing, type ThingId } from './additions67';
import { Item, ItemState } from './items';
import type { Mission } from './mission';
import { insideSolid2d, v3, type V3 } from './world';

/** The form the corporal enters an unscheduled wash on. */
export const FORM_WASH = 'Form 1/3';
/** A hit is on the bronze within this of the bust's axis on the plan (m): his shoulders' half-width and a hand. */
export const ON_HIM_M = BU.shoulders.w + 0.12;
/** He is washed twice a day by the timetable, so the operative's first is the third. */
const WASHES_BY_TIMETABLE = 2;

/** The things are laid once the gull is this near (m, in plan): further than any of them can be seen to be missing. */
export const THINGS_NEAR_M = 70;
/** Looked for this often (steps); an owner who must wait their turn to mind is asked for this long (s). */
const LOOK_EVERY = 15;
const MIND_FOR_S = 14;

interface Laid {
  thing: AdditionThing;
  item: Item;
  /** When it was taken (the mission's clock). */
  takenAt?: number;
  /** How many of those who mind have been told, in their order. */
  minded: number;
}

export class AdditionsPlay {
  readonly stats = { washes: 0 };
  private readonly laid = new Map<ThingId, Laid>();
  private ticks = 0;

  constructor(private readonly m: Mission) {}

  /** The bust's foot (m ODN) as it stands in this world, or undefined where there is no bust. */
  bustFoot(): number | undefined {
    let top = -Infinity;
    for (const s of this.m.world.sceneryNear(BUST.e, BUST.n, 0)) if (s.group === 'bust') top = Math.max(top, s.h1);
    return top > -Infinity ? top - BU.hat : undefined;
  }

  /** A dropping came down on something solid at `at`: on the Premier? `own`: the operative's, not the flock's. */
  splat(at: V3, own: boolean): boolean {
    if (!own || Math.hypot(at.e - BUST.e, at.n - BUST.n) > ON_HIM_M) return false;
    const foot = this.bustFoot();
    // A hit is given at the top of the part it met (World.raycast): his shoulders, head and hat are over the plinth's.
    if (foot === undefined || at.h < foot + BU.top + 0.05) return false;
    const n = ++this.stats.washes;
    if (n === 1) {
      this.m.toast(`The Premier’s bust: incident, gull, one. ${FORM_WASH}. A third wash is ordered`, 'info');
      this.m.sayLine('additions.bust_hit');
    } else {
      this.m.toast(`The Premier’s bust: wash ${n + WASHES_BY_TIMETABLE} of the day. ${FORM_WASH}, continued`, 'info');
    }
    return true;
  }

  /** Where a thing lies in this world, or undefined where what it lies on is not (a stand-in town, a file that hides it). */
  thingAt(t: AdditionThing): V3 | undefined {
    const p = ADDITION_PLACES[t.of];
    const [x, z, h] = t.on;
    const [oe, on] = placeAt(p, x, z);
    let top = -Infinity;
    for (const s of this.m.world.sceneryNear(oe, on, 0)) if (s.group === t.of && !s.off && insideSolid2d(s, oe, on)) top = Math.max(top, s.h1);
    if (top === -Infinity) return undefined;
    const [e, n] = placeAt(p, t.x, t.z);
    return v3(e, n, top - h + t.y);
  }

  /** The item of a thing, once it is laid. */
  item(id: ThingId): Item | undefined {
    return this.laid.get(id)?.item;
  }

  /** Is it gone from its place (in the beak, dropped somewhere, eaten)? The scenery's copy is put away while it is. */
  away(id: ThingId): boolean {
    const l = this.laid.get(id);
    return !!l && l.item.state !== ItemState.Placed;
  }

  /** When it was taken (the mission's clock, s), if it has been. */
  takenAt(id: ThingId): number | undefined {
    return this.laid.get(id)?.takenAt;
  }

  /** How many of the five the operative has helped himself to in this file. */
  get taken(): number {
    let n = 0;
    for (const l of this.laid.values()) if (l.takenAt !== undefined) n++;
    return n;
  }

  step(): void {
    const m = this.m;
    if (!m.running || m.inLessons()) return;
    if (this.laid.size < ADDITION_THINGS.length && this.ticks++ % LOOK_EVERY === 0) this.lay();
    for (const l of this.laid.values()) {
      if (l.takenAt === undefined) {
        if (l.item.state !== ItemState.Held) continue;
        l.takenAt = m.elapsed;
        m.sayLine(l.thing.beat);
      }
      if (l.minded < l.thing.minds.length && m.elapsed - l.takenAt < MIND_FOR_S && this.mind(l.thing, l.minded)) l.minded++;
    }
  }

  private lay(): void {
    const g = this.m.gull.pos;
    for (const thing of ADDITION_THINGS) {
      if (this.laid.has(thing.id)) continue;
      const p = ADDITION_PLACES[thing.of];
      if (Math.hypot(p.e - g.e, p.n - g.n) > THINGS_NEAR_M) continue;
      const at = this.thingAt(thing);
      if (!at) continue;
      // (By its own name, not the mission's count of items: nobody else's number moves.)
      const item = new Item(`additions:${thing.id}`, thing.kind, at, p.heading + (thing.turn * Math.PI) / 180);
      item.inScenery = true;
      this.m.items.push(item);
      this.laid.set(thing.id, { thing, item, minded: 0 });
    }
  }

  /** Whoever's it was answers, in their turn; then whoever else minds, beside them. */
  private mind(t: AdditionThing, i: number): boolean {
    const people = this.m.people.driver;
    if (!people) return false;
    const w = t.minds[i]!;
    return people.minds(additionGroup(t.of), ...placeAt(ADDITION_PLACES[t.of], ...w.at), w.how, w.s, i > 0);
  }
}
