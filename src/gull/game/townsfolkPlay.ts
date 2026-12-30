/**
 * Round "people": what the town's people do to the gull, carried out by the mission (the driver, townsfolk.ts,
 * decides who does what; this does it). DOM-free and deterministic.
 *
 * - **A shove** (a kick's swing, a shoo, a swat, a child's rush, a dog's lunge): the gull is put off its feet and up
 *   (Gull.shove). Nothing is dropped and it never tumbles: inconvenienced, not hurt.
 * - **A thrown thing** flies on an arc (Mission.thrown, drawn as what it is). One aimed at the gull hits it if it
 *   passes within HIT_R of it: knocked off its line, a squawk, nothing worse. Food (a crust, a chip, a biscuit) that
 *   lands is food lying: the gull may eat it, carry it, or lose it to another gull who comes down for it (THIEF_*).
 * - **A voice** (a shout, a whoop, a bark) carries: a soldier in earshot hears it (Mission.emitNoise), and the fuss is
 *   an incident for the alert ladder (`shout`, one incident, one rung, as a civilian's shout already is). One fuss is
 *   one incident: cries heard within FUSS_S of the last that counted are the same fuss, heard and looked at, but no
 *   rung more (U-1: File 2's stranger, swatted ten times, went to ALARMED on the town's noise alone).
 * - **Mother notices once** a file: the first feeding, the first kick, the first hit, the first shoo (story/common.ts).
 *
 * Being fed is worth what the food is worth (items.ts: a crust 6, a biscuit 8, a chip 15 and its bonus), as any food
 * the gull finds: tempting, and a person feeds at most twice a file (townsfolk.ts FEEDS_EACH).
 */
import { HEAT } from './alert';
import type { Thief } from './ambient';
import { Mode } from './gull';
import { ItemState, type Item, type ItemKind } from './items';
import type { Mission, Thrown } from './mission';
import type { PersonEvent } from './movers';
import type { Townsfolk } from './townsfolk';
import { dist, v3, type V3 } from './world';

/** A thrown thing hits the gull if its path passes this close to the gull's middle (m): a guard's cap's is 0.75. */
export const HIT_R = 0.45;
/** How hard a hit knocks the gull off its line (m/s). */
const HIT_PUSH = 3;
/** Food left lying draws another gull down: after THIEF_AFTER_S to twice that, with THIEF_ODDS, from overhead. */
export const THIEF_AFTER_S = 4;
export const THIEF_ODDS = 0.6;
/** (U-7) A thief takes the gull's food at most once in this long (s): the next waits for it. */
export const THIEF_GAP_S = 60;
/**
 * One fuss, one incident (U-1): a cry heard by a soldier within this of the last that raised the alert (s) is the same
 * fuss. It is still heard (the soldier looks), but it is not another rung.
 */
export const FUSS_S = 20;
/** What a thrown thing is as food when it lands. */
const FOOD_OF: Readonly<Record<string, ItemKind>> = { crust: 'crust', chip: 'chip', biscuit: 'biscuit' };
/** What each thing is called, for Mother. */
const NAME: Readonly<Record<string, string>> = { paper: 'rolled newspaper', sandal: 'sandal', crust: 'crust', chip: 'chip', biscuit: 'biscuit' };

/** Food a townsperson gave, lying where it fell, and whoever is coming for it. */
interface Fed {
  item: Item;
  t: number;
  /** When a thief sets out (s since it landed), or Infinity: none will. */
  thiefAt: number;
  thief?: Thief;
}

export class TownsfolkPlay {
  /** What the town has done to the gull in this file. */
  readonly stats = { fed: 0, ate: 0, kicked: 0, pelted: 0, dodged: 0, shooed: 0, swatted: 0, stolen: 0, voices: 0, heard: 0, fusses: 0 };
  /** Every answer given (townsfolk.ts Answer), in order, with the mission's time: for the tests. */
  readonly log: { t: number; answer: string; mover: string; far?: boolean }[] = [];
  private readonly fed: Fed[] = [];
  private seq = 0;
  /** When another gull last took the food (the mission's time), or never. */
  private stolenAt = -Infinity;
  /** When the last fuss raised the alert (the mission's time), or never. */
  private fussAt = -Infinity;

  constructor(private readonly m: Mission) {}

  /** The street's people, if the town has them (the stand-in towns of the tests may not). */
  get driver(): Townsfolk | undefined {
    return this.m.world.movers.driver<Townsfolk>('people');
  }

  onEvent(ev: PersonEvent): void {
    const m = this.m;
    switch (ev.type) {
      case 'shove': {
        const g = m.gull;
        if (g.mode !== Mode.Ground && g.mode !== Mode.Water && ev.why !== 'swat') return;
        g.shove(ev.push);
        m.sfx('squawk', g.pos, -6, 1.25);
        if (ev.why === 'kick') {
          this.stats.kicked++;
          m.sayLineOnce('people_kick', 'common.people_kick');
        } else if (ev.why === 'swat') {
          this.stats.swatted++;
          m.sayLineOnce('people_swat', 'common.people_swat');
        } else {
          this.stats.shooed++;
          m.sayLineOnce('people_shoo', 'common.people_shoo');
        }
        return;
      }
      case 'throw': {
        const t: Thrown = { pos: { ...ev.at }, vel: { ...ev.vel }, life: 4, spin: 0, landed: false, what: ev.what, food: ev.food, aimed: ev.aimed };
        m.thrown.push(t);
        if (ev.aimed) m.sfx('throw', ev.at, -6);
        return;
      }
      case 'voice': {
        this.stats.voices++;
        m.sfx(ev.sound, ev.at, -4);
        if (!ev.fuss) return;
        // Heard by a soldier: once a fuss (FUSS_S) he comes to see (his own hearing), and the fuss is one incident on
        // the ladder: his question, if it made him suspicious, or else the shout (alert.ts). Cries within the fuss
        // turn his head and no more.
        const soldiers = m.guards.filter((g) => !g.civilian && !g.offDuty && dist(g.pos, ev.at) <= ev.carry);
        if (soldiers.length > 0) {
          this.stats.heard++;
          if (m.elapsed - this.fussAt >= FUSS_S) {
            this.fussAt = m.elapsed;
            this.stats.fusses++;
            const questions = m.stats.questions;
            m.emitNoise(ev.at, ev.carry, 'shout');
            if (m.stats.questions === questions) m.raiseAlert('shout', HEAT.shout);
          } else for (const g of soldiers) g.glance(ev.at);
        }
        return;
      }
      case 'answer':
        this.log.push({ t: m.elapsed, answer: ev.answer, mover: ev.mover, far: ev.far });
        // (pushback) From further off it is a thing seen, and Mother does not remark on it.
        if (ev.far) return;
        // (the lead, O-47) A lookout on a tower has pointed the gull out, or saluted it: Mother, once a file.
        if (ev.kind === 'lookout') m.sayLineOnce('people_lookout', 'common.people_lookout');
        // (the lead, O-59) A sentry checking permits has looked up from his clipboard at the gull: Mother, once a file.
        if (ev.kind === 'checker') m.sayLineOnce('people_permit', 'common.people_permit');
        return;
    }
  }

  /** A thrown thing of the town's passed the gull: hit it? */
  hits(t: Thrown, cp: V3): boolean {
    const g = this.m.gull;
    if (!t.aimed || g.mode === Mode.Tumble || g.mode === Mode.Snap) return false;
    if (dist(cp, g.pos) >= HIT_R) {
      // Near: a dodge.
      if (!t.near && dist(cp, g.pos) < 1.2) {
        t.near = true;
        this.stats.dodged++;
      }
      return false;
    }
    const l = Math.hypot(t.vel.e, t.vel.n) || 1;
    g.shove(v3((t.vel.e / l) * HIT_PUSH, (t.vel.n / l) * HIT_PUSH, 1.5));
    this.m.sfx('bonk', g.pos, -2, 1.3);
    this.m.sfx('squawk', g.pos, -5, 1.2);
    this.stats.pelted++;
    this.m.sayLineOnce('people_hit', 'common.people_hit', 0, { what: NAME[t.what ?? ''] ?? 'something' });
    return true;
  }

  /** A thrown thing landed at `at`: food is food lying, to be eaten, carried, or lost to another gull. */
  landed(t: Thrown, at: V3): boolean {
    const kind = t.food ? FOOD_OF[t.what ?? ''] : undefined;
    if (!kind) return false;
    const m = this.m;
    const pos = v3(at.e, at.n, at.h);
    const it = m.addItem(kind, pos, (this.seq * 1.7) % (Math.PI * 2), 'a townsperson');
    it.state = ItemState.Placed;
    it.tossed = true;
    this.seq++;
    const r = frac(Math.sin(this.seq * 91.7 + at.e * 0.37 + at.n * 0.11) * 43758.5453);
    // The first food a file gives always draws one, if it is left: the lesson is learnt once, then it is a chance.
    const thiefAt = this.seq === 1 ? THIEF_AFTER_S * 1.5 : r < THIEF_ODDS ? THIEF_AFTER_S * (1 + r / THIEF_ODDS) : Infinity;
    this.fed.push({ item: it, t: 0, thiefAt });
    this.stats.fed++;
    if (!t.aimed) m.sayLineOnce('people_fed', 'common.people_fed');
    return true;
  }

  /** handoff: (mischief, O-129) food somebody has put down of their own accord: another gull comes for it after `s`. */
  lies(item: Item, s: number): void {
    this.fed.push({ item, t: 0, thiefAt: s });
  }

  /** The gull's droppings came down on (e, n, h): a townsperson there answers it. */
  splat(at: V3): void {
    this.driver?.splatAt(at);
  }

  /** Each step: food lying draws a thief down, who has it unless Scrumpy is quicker. */
  step(dt: number): void {
    const m = this.m;
    for (let i = this.fed.length - 1; i >= 0; i--) {
      const f = this.fed[i]!;
      f.t += dt;
      const lying = f.item.state === ItemState.Placed || f.item.state === ItemState.Loose;
      if (!lying) {
        // In Scrumpy's beak (or eaten): whoever was coming for it goes off again.
        if (f.thief) m.flock.callOff(f.thief);
        f.thief = undefined;
        if (f.item.state !== ItemState.Held) {
          if (f.item.state === ItemState.Consumed) this.stats.ate++;
          this.fed.splice(i, 1);
        }
        continue;
      }
      if (!f.thief && f.t >= f.thiefAt && m.elapsed - this.stolenAt < THIEF_GAP_S) f.thiefAt = f.t + (THIEF_GAP_S - (m.elapsed - this.stolenAt));
      if (!f.thief && f.t >= f.thiefAt && dist(m.gull.pos, f.item.pos) > 0.8 && !this.fed.some((o) => o.thief)) {
        const a = (this.seq + i) * 2.39996;
        const from = v3(f.item.pos.e + Math.sin(a) * 18, f.item.pos.n + Math.cos(a) * 18, f.item.pos.h + 12);
        f.thief = m.flock.sendThief(f.item.pos, from);
        f.thiefAt = Infinity;
      }
      if (f.thief?.took) {
        f.item.consume();
        f.thief = undefined;
        this.stats.stolen++;
        this.stolenAt = m.elapsed;
        m.toast(`Another gull had the ${f.item.name.toLowerCase()}`, 'info');
        m.sayLineOnce('people_stolen', 'common.people_stolen');
        this.fed.splice(i, 1);
      }
    }
  }
}

const frac = (x: number) => x - Math.floor(x);
