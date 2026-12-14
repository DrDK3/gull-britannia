/**
 * Round "people" (owner, 10 Dec 2026: "people should act in random (real) ways to a gull approaching them, from
 * running away, to trying to kick them, throwing things at them, feeding them, or waving their arms to frighten
 * them"): the town's people on a stand-in quay (tests/gull/helpers.ts testWorld: a quay at 2 m ODN west of e = 0),
 * flown with the player's inputs only (tests/gull/pilot.ts). A gull that walks up to a feeder is fed; one that walks
 * up to a kicker is sent a yard into the air; a thrown crust hits a gull that stands still and misses one that goes
 * at the wind-up; food left lying is had by another gull; people are solid, and a head is not a perch.
 */
import { describe, expect, it } from 'vitest';
import { Guard } from '../../src/gull/game/guard';
import { Mode } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { Mission } from '../../src/gull/game/mission';
import { ACTS, ANSWERS, kindOf, LOOK, lob, NATURES, Townsfolk, UP_FROM_M, type Answer, type StandingPlan, type WalkerPlan } from '../../src/gull/game/townsfolk';
import { DECKCHAIR, LOUNGE } from '../../src/render/sitting';
import { v3, type V3 } from '../../src/gull/game/world';
import { testWorld } from './helpers';
import { Pilot } from './pilot';

const QUAY = 2;

class Quay extends Mission {
  constructor(private readonly at: V3 = v3(-20, 0, QUAY + 0.3)) {
    super(testWorld(), 7);
  }
  protected setup(): void {
    this.id = 'quay';
    this.spawnGull(this.at, 0);
  }
}

/** A person standing on the quay. */
const stand = (e: number, n: number, x: Partial<StandingPlan> = {}): StandingPlan => ({ e, n, h: QUAY, floating: false, facing: Math.PI, act: ACTS.idle, look: LOOK.man, child: false, scale: 1, group: Math.round(e * 100 + n), ...x });

/** A quay with these people on it (and walkers on a straight path along e = −30), the gull at `gull`, started. */
function quay(people: StandingPlan[], gull?: V3, walkers: WalkerPlan[] = []): { m: Quay; folk: Townsfolk; p: Pilot } {
  const m = new Quay(gull);
  const folk = new Townsfolk({
    standing: people,
    walkers,
    routeLength: () => 80,
    routeAt: (_seg, s) => ({ e: -30, n: -40 + s }),
    walkAt: (w) => ({ e: -30 + w.side, n: -40 + w.s, de: 0, dn: w.dir }),
    feet: () => QUAY,
  });
  m.world.movers.add(folk);
  m.init();
  m.start();
  return { m, folk, p: new Pilot(m) };
}

/** Walk the gull towards (e, n) until within `within` (m), or `seconds` pass. */
function walkTo(p: Pilot, e: number, n: number, within: number, seconds = 10, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    const g = p.g;
    if (until?.()) return true;
    if (Math.hypot(e - g.pos.e, n - g.pos.n) < within) return true;
    p.look(Math.atan2(e - g.pos.e, n - g.pos.n), -0.2);
    p.step({ forward: g.mode === Mode.Ground });
  }
  return false;
}

describe('who answers how', () => {
  it('reads a person’s kind from who they are and what they hold', () => {
    expect(kindOf({ look: LOOK.shirtsleeves, child: true, act: ACTS.idle })).toBe('child');
    expect(kindOf({ look: LOOK.woman, child: false, act: ACTS.idle, prop: 'dog' })).toBe('dog');
    expect(kindOf({ look: LOOK.man, child: false, act: ACTS.lounge })).toBe('deckchair');
    expect(kindOf({ look: LOOK.man, child: false, act: ACTS.fish, prop: 'rod' })).toBe('fisherman');
    expect(kindOf({ look: LOOK.woman, child: false, act: ACTS.hold, prop: 'cone' })).toBe('food');
    expect(kindOf({ look: LOOK.man, child: false, act: ACTS.sit })).toBe('bench');
    expect(kindOf({ look: LOOK.garrison, child: false, act: ACTS.hold })).toBe('garrison');
    expect(kindOf({ look: LOOK.uniform, child: false, act: ACTS.idle })).toBe('uniform');
    expect(kindOf({ look: LOOK.man, child: false, act: ACTS.idle })).toBe('man');
    // The owner's list is the floor: every one of them is somebody's answer.
    const all = new Set(Object.values(NATURES).flatMap((l) => l.map(([a]) => a)));
    for (const a of ['flee', 'kick', 'throw', 'feed', 'shoo'] as Answer[]) expect(all.has(a), a).toBe(true);
    for (const a of all) expect(ANSWERS).toContain(a);
  });

  // (the lead, 14 December) Who someone standing is to a gull is theirs by where they stand (Folk.key). By their place
  // in the list, seven people fewer by the Boat Float re-dealt the whole town: File 1's table lost the child who
  // chases, and twenty starts of the file failed for a wall built 40 m away.
  it('deals someone standing the same nature whoever else is about', () => {
    const row = Array.from({ length: 60 }, (_, k) => stand(-20 - k * 1.5, 3 + (k % 5), { look: k % 4 }));
    const who = (list: StandingPlan[]) => new Map(quay(list).folk.folk.map((f) => [`${f.home!.e},${f.home!.n}`, `${f.nature}/${f.second}`]));
    const all = who(row);
    const fewer = who(row.filter((_, k) => k !== 3 && k !== 17 && k !== 40));
    expect(fewer.size).toBe(57);
    for (const [at, nature] of fewer) expect(nature, at).toBe(all.get(at));
    expect(new Set(all.values()).size).toBeGreaterThan(5);
  });

  it('gives each person a nature of their own, seeded, and the same answer most times but not always', () => {
    const people = Array.from({ length: 400 }, (_, i) => stand(-40 + (i % 20) * 2, -40 + Math.floor(i / 20) * 4, { look: i % 4, act: i % 7 === 0 ? ACTS.sit : ACTS.idle }));
    const a = quay(people).folk;
    const b = quay(people).folk;
    expect(a.folk.map((f) => f.nature)).toEqual(b.folk.map((f) => f.nature));
    // Not everyone the same.
    const kinds = new Map<string, number>();
    for (const f of a.folk) kinds.set(f.nature, (kinds.get(f.nature) ?? 0) + 1);
    expect(kinds.size).toBeGreaterThanOrEqual(5);
    for (const f of a.folk) expect(f.second).not.toBe(f.nature);
    console.log(`natures of 400 on the quay: ${JSON.stringify(Object.fromEntries(kinds))}`);
  });

  it('throws on an arc that comes down where it is aimed', () => {
    const from = v3(0, 0, 3.6);
    const to = v3(4, 3, 2.3);
    const v = lob(from, to, undefined, 9)!;
    expect(Math.hypot(v.e, v.n, v.h)).toBeCloseTo(9, 6);
    // Fly it: it passes within a few centimetres of the aim.
    let p = { ...from };
    let vel = { ...v };
    let best = Infinity;
    for (let i = 0; i < 1200; i++) {
      vel = { ...vel, h: vel.h - 9.8 / 600 };
      p = { e: p.e + vel.e / 600, n: p.n + vel.n / 600, h: p.h + vel.h / 600 };
      best = Math.min(best, Math.hypot(p.e - to.e, p.n - to.n, p.h - to.h));
    }
    expect(best).toBeLessThan(0.05);
    expect(lob(from, v3(40, 0, 2), undefined, 9)).toBeUndefined();
  });
});

describe('the town answers the gull, flown', () => {
  it('a gull that walks up to a feeder is fed: a crust lands by it, and it is worth eating', () => {
    const { m, folk, p } = quay([stand(-14, 0, { look: LOOK.woman, act: ACTS.sit, nature: 'feed', second: 'feed' })]);
    const g = m.gull;
    const she = folk.folk[0]!;
    // Up to her, and wait.
    expect(walkTo(p, -14, 0, 3.2)).toBe(true);
    let wound = false;
    expect(p.hold(6, {}, () => {
      wound ||= she.pose === 'offer';
      return m.items.some((it) => it.kind === 'crust' || it.kind === 'chip');
    })).toBe(true);
    // She held it out first: the wind-up a player learns.
    expect(wound).toBe(true);
    const food = m.items.find((it) => it.kind === 'crust' || it.kind === 'chip')!;
    expect(food.state).toBe(ItemState.Placed);
    // It lies on the quay between them, near the gull.
    expect(Math.abs(food.pos.h - QUAY)).toBeLessThan(0.15);
    expect(Math.hypot(food.pos.e - g.pos.e, food.pos.n - g.pos.n)).toBeLessThan(2.5);
    expect(m.people.stats.fed).toBe(1);
    // Walk onto it, pick it up, eat it.
    expect(walkTo(p, food.pos.e, food.pos.n, 0.35)).toBe(true);
    m.interact();
    p.hold(0.5);
    expect(m.beak).toBe(food);
    m.eat();
    p.hold(1.5);
    expect(m.stats.food.map((f) => f.kind)).toContain(food.kind);
    expect(m.foodTotal()).toBeGreaterThan(0);
    // Mother noticed, once.
    expect(m.hasSaid('people_fed')).toBe(true);
    expect(m.people.stats.ate).toBe(1);
  });

  it('a gull that walks up to a kicker is sent a yard and into the air, unhurt, and keeps what it carries', () => {
    const { m, folk, p } = quay([stand(-14, 0, { look: LOOK.man, nature: 'kick', second: 'kick' })]);
    const g = m.gull;
    const crust = m.addItem('crust', v3(g.pos.e, g.pos.n, QUAY));
    m.interact();
    p.hold(0.5);
    expect(m.beak).toBe(crust);
    const he = folk.folk[0]!;
    let wound = false;
    let from: V3 | undefined;
    let up = false;
    walkTo(p, -14, 0, 0.75, 10, () => {
      wound ||= he.pose === 'kick' && he.progress < 0.5;
      if (!from && g.mode === Mode.Air) {
        from = { ...g.pos };
        up = true;
      }
      return up;
    });
    expect(wound, 'the leg drawn back first').toBe(true);
    expect(up, 'off its feet').toBe(true);
    expect(m.people.stats.kicked).toBe(1);
    // Never a tumble, and down again within a couple of seconds, a yard or more further off.
    let tumbled = false;
    const before = Math.hypot(from!.e + 14, from!.n);
    p.hold(3, {}, () => {
      tumbled ||= g.mode === Mode.Tumble;
      return g.mode === Mode.Ground && p.t > 0;
    });
    expect(tumbled).toBe(false);
    expect(g.mode).toBe(Mode.Ground);
    expect(Math.hypot(g.pos.e + 14, g.pos.n) - before).toBeGreaterThan(0.6);
    expect(m.beak).toBe(crust);
    expect(m.hasSaid('people_kick')).toBe(true);
  });

  it('a thrown crust hits a gull that stands still, and misses one that goes at the wind-up', () => {
    // Standing still 4 m off: hit, knocked, a squawk, no tumble.
    {
      const { m, folk, p } = quay([stand(-16, 0, { look: LOOK.shirtsleeves, nature: 'throw', second: 'throw' })]);
      const g = m.gull;
      let wound = false;
      let tumbled = false;
      p.hold(5, {}, () => {
        wound ||= folk.folk[0]!.pose === 'throw' && folk.folk[0]!.progress < 0.5;
        tumbled ||= g.mode === Mode.Tumble;
        return m.people.stats.pelted > 0;
      });
      expect(wound).toBe(true);
      expect(m.people.stats.pelted).toBe(1);
      expect(tumbled).toBe(false);
      expect(m.hasSaid('people_hit')).toBe(true);
    }
    // Off at the wind-up: missed.
    {
      const { m, folk, p } = quay([stand(-16, 0, { look: LOOK.shirtsleeves, nature: 'throw', second: 'throw' })]);
      expect(p.hold(3, {}, () => folk.folk[0]!.pose === 'throw')).toBe(true);
      // Away along the quay, on the wing.
      let threw = false;
      p.look(0, 0.3);
      p.hold(3, { flap: true, forward: true }, () => {
        threw ||= m.thrown.length > 0;
        return false;
      });
      p.hold(3, { forward: true });
      expect(threw, 'it was thrown').toBe(true);
      expect(m.people.stats.pelted).toBe(0);
    }
  });

  it('a shoo puts a gull on its feet up; a child chases it, delighted; a head is not a perch', () => {
    {
      const { m, p } = quay([stand(-17.5, 0, { look: LOOK.woman, nature: 'shoo', second: 'shoo' })]);
      expect(p.hold(4, {}, () => m.gull.mode === Mode.Air)).toBe(true);
      expect(m.people.stats.shooed).toBe(1);
    }
    {
      const { m, folk, p } = quay([stand(-16, 0, { look: LOOK.shirtsleeves, child: true, scale: 0.7, nature: 'chase', second: 'chase' })]);
      const child = folk.folk[0]!;
      let moved = 0;
      expect(p.hold(6, {}, () => {
        moved = Math.max(moved, Math.hypot(child.mover.pose.e + 16, child.mover.pose.n));
        return m.gull.mode === Mode.Air;
      })).toBe(true);
      expect(moved).toBeGreaterThan(0.5);
      // Back to where they stood, in a while.
      p.hold(8);
      expect(Math.hypot(child.mover.pose.e + 16, child.mover.pose.n)).toBeLessThan(0.05);
    }
    {
      // A gull put down on a man's head (he is 1.68 m): swatted off at once.
      const { m, folk, p } = quay([stand(-20, 0, { look: LOOK.man, nature: 'ignore', second: 'ignore' })], v3(-20, 0, QUAY + 1.68 + 0.3));
      expect(m.gull.mode).toBe(Mode.Ground);
      expect(p.hold(1.5, {}, () => m.gull.mode === Mode.Air)).toBe(true);
      expect(folk.given.swat).toBe(1);
      expect(m.hasSaid('people_swat')).toBe(true);
    }
  });

  it('a person is solid: a gull walking at one goes round, never through', () => {
    const { m, p } = quay([stand(-14, 0, { nature: 'ignore', second: 'ignore' })]);
    const g = m.gull;
    let nearest = Infinity;
    let aside = 0;
    // Walk straight at him and on: the gull is put round his legs, as round a post.
    for (let i = 0; i < 8 * 60; i++) {
      p.look(Math.PI / 2, -0.2);
      p.step({ forward: true });
      nearest = Math.min(nearest, Math.hypot(g.pos.e + 14, g.pos.n));
      if (Math.abs(g.pos.e + 14) < 0.1) aside = Math.max(aside, Math.abs(g.pos.n));
    }
    expect(nearest).toBeGreaterThan(0.2 + 0.2);
    expect(aside).toBeGreaterThan(0.4);
  });

  it('food left lying is had by another gull, who comes down for it', () => {
    const { m, p } = quay([stand(-14, 0, { look: LOOK.woman, act: ACTS.sit, nature: 'feed', second: 'feed' })]);
    // Up to her for the crust, then back off and leave it.
    walkTo(p, -14, 0, 3.2);
    expect(p.hold(6, {}, () => m.people.stats.fed > 0)).toBe(true);
    p.look(-Math.PI / 2, -0.2);
    p.hold(2, { forward: true });
    const left = m.flock.gulls.length;
    expect(p.hold(40, {}, () => m.people.stats.stolen > 0 || m.people.stats.fed > 1)).toBe(true);
    if (m.people.stats.stolen) {
      expect(m.flock.gulls.length).toBe(left + 1);
      expect(m.hasSaid('people_stolen')).toBe(true);
    }
  });

  it('droppings on a person: they shake their fists at the sky', () => {
    const { m, folk, p } = quay([stand(-20, 6, { nature: 'ignore', second: 'ignore' })], v3(-20, 6, QUAY + 9));
    const g = m.gull;
    g.setMode(Mode.Air);
    g.launched = true;
    g.flight = 'steady';
    g.airSpeed = 0.5;
    p.step({}, true);
    expect(p.hold(4, {}, () => folk.given.splatted === 1)).toBe(true);
    p.hold(1);
    expect(folk.folk[0]!.pose).toBe('wave');
  });

  it('a fuss in a soldier’s earshot is one incident on the ladder: one rung at most', () => {
    const { m, p } = quay([stand(-17.5, 0, { look: LOOK.woman, nature: 'shoo', second: 'shoo' })]);
    const s = new Guard('sentry', 'The sentry', m, m.rng);
    s.routine = [{ e: -24, n: 6, wait: 1000 }];
    m.addGuard(s);
    s.place();
    const was = m.alert.level;
    expect(p.hold(4, {}, () => m.people.stats.shooed > 0)).toBe(true);
    expect(m.people.stats.heard).toBeGreaterThanOrEqual(1);
    expect(m.alert.level - was).toBeLessThanOrEqual(1);
    expect(m.alert.heat).toBeGreaterThan(0);
  });

  it('walkers walk, wait for a gull on its feet in their way, and are the same afternoon twice', () => {
    const walkers: WalkerPlan[] = [{ seg: 0, dir: 1, s: 20, v: 1.3, side: 0, scale: 1, look: LOOK.woman, child: false, nature: 'ignore', second: 'ignore' }];
    const run = () => {
      const { m, folk, p } = quay([], v3(-30, -5, QUAY + 0.3), walkers);
      const w = folk.folk[0]!;
      const trace: number[] = [];
      for (let i = 0; i < 20 * 60; i++) {
        p.step();
        trace.push(w.mover.pose.n);
      }
      return { m, w, trace };
    };
    const a = run();
    // She came up to the gull (at n = −5 on her path) and stopped short of it.
    expect(Math.max(...a.trace)).toBeLessThan(-5 - 0.45);
    expect(Math.max(...a.trace)).toBeGreaterThan(-5 - 1.5);
    expect(run().trace).toEqual(a.trace);
  });
});

// (the lead; owner, 14 December 2026: "when people stand up from sitting in the deck chairs, they stand in the middle
// of the chair - please correct this")
describe('getting up from a seat', () => {
  it('stands a sitter clear before the chair as it is drawn', () => {
    // The sitter's own place is LOUNGE.origin behind the chair's; the chair's front foot is before it. On their feet a
    // body (0.2 m to its front and back) is wholly before that foot, and no more than a stride from the seat.
    const footBefore = LOUNGE.origin - DECKCHAIR.frontFoot[0];
    expect(UP_FROM_M.lounge - 0.2).toBeGreaterThan(footBefore + 0.1);
    expect(UP_FROM_M.lounge).toBeLessThan(1);
    expect(UP_FROM_M.sit).toBeGreaterThan(0.45);
    expect(UP_FROM_M.sit).toBeLessThan(0.7);
  });

  for (const [name, act, by] of [['a deckchair', ACTS.lounge, UP_FROM_M.lounge], ['a bench', ACTS.sit, UP_FROM_M.sit]] as const) {
    it(`gets up from ${name} to a place before it, never in it, and sits down again where they sat`, () => {
      // The seat faces east, the gull walks up from the east: whoever sits there shoos it, standing.
      const { folk, p } = quay([stand(-24, 3, { act, facing: Math.PI / 2, look: LOOK.man, nature: 'shoo', second: 'shoo' })], v3(-14, 3, QUAY + 0.3));
      const f = folk.folk[0]!;
      expect(f.up).toEqual({ e: -24 + by, n: expect.closeTo(3, 9) });
      let up = 0;
      let down = 0;
      let wrong = 0;
      for (let i = 0; i < 25 * 60; i++) {
        const g = p.g;
        p.look(Math.atan2(-21.5 - g.pos.e, 3 - g.pos.n), -0.2);
        p.step({ forward: g.mode === Mode.Ground && g.pos.e > -21.5 && i < 8 * 60, back: false });
        const at = f.mover.pose;
        const seated = f.pose === 'own';
        const want = seated ? -24 : -24 + by;
        if (Math.abs(at.e - want) > 1e-6 || Math.abs(at.n - 3) > 1e-6) wrong++;
        if (seated) down++;
        else up++;
        // Once the gull has been shooed and they are sitting again, the gull walks off east and the test is over.
        if (up > 0 && seated && f.phase === 'calm' && i > 10 * 60) break;
      }
      expect(up, 'they got up').toBeGreaterThan(30);
      expect(down, 'and sat').toBeGreaterThan(30);
      expect(wrong, 'frames in the wrong place').toBe(0);
      expect(f.pose).toBe('own');
      expect(f.mover.pose.e).toBeCloseTo(-24, 6);
      expect(f.facing).toBeCloseTo(Math.PI / 2, 6);
    });
  }

  it('leaves a sitter in the seat while they only wait their turn to answer', () => {
    // Two on one bench line, the gull between them: one answers, the other waits, and the one who waits stays seated.
    const { folk, p } = quay([
      stand(-24, 3, { act: ACTS.sit, facing: Math.PI / 2, look: LOOK.man, nature: 'shoo', second: 'shoo' }),
      stand(-24, 4.2, { act: ACTS.sit, facing: Math.PI / 2, look: LOOK.woman, nature: 'shoo', second: 'shoo' }),
    ], v3(-22.6, 3.6, QUAY + 0.3));
    let both = 0;
    let waitingUp = 0;
    let anyUp = 0;
    for (let i = 0; i < 6 * 60; i++) {
      p.step();
      const [a, b] = folk.folk;
      if (a!.pose !== 'own' || b!.pose !== 'own') anyUp++;
      if (a!.pose !== 'own' && b!.pose !== 'own') both++;
      for (const f of [a!, b!]) if (f.phase === 'calm' && f.pose !== 'own') waitingUp++;
    }
    expect(anyUp, 'one of them answered').toBeGreaterThan(30);
    expect(both, 'both on their feet at once').toBe(0);
    expect(waitingUp, 'up without an answer of their own').toBe(0);
  });
});
