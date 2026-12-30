/**
 * (O-129) File 1's three chains (src/gull/game/m1trouble.ts, docs/design/trouble.md), each played on the real town by a
 * pilot with the player's inputs only: started, exploited and got away with; got wrong; played again; and fed by
 * another. What each reaction was is read off the people themselves, with the sound off.
 */
import { describe, expect, it } from 'vitest';
import { fileRecord } from '../../src/gull/game/awards';
import { Chronicle } from '../../src/gull/game/chronicle';
import { GuardState } from '../../src/gull/game/guard';
import { ItemState } from '../../src/gull/game/items';
import { v3 } from '../../src/gull/game/world';
import { dive } from './boldPilot';
import { begin, awayRoundTheTown, deliverAndLunch, type Flight } from './m1pilot';
import { realTown } from './realtown';
import { away, bomb, callTheMob, behind, eat, offTheCove, placed, stealPasty, takeTheDispatch, TROUBLE } from './troublePilot';

/** What a player could see: every pose, errand and thing that changed, by who. */
interface Seen {
  poses: Map<string, Set<string>>;
  /** Seconds the table had nobody's eye on it for a reason of the player's making. */
  alone: number;
}

function flight(seed: number): Flight & { seen: Seen; what: () => string[]; at: (what: string) => number } {
  const f = begin(realTown(), seed);
  const seen: Seen = { poses: new Map(), alone: 0 };
  const m = f.m;
  f.p.onStep = () => {
    for (const x of [...m.guards, ...m.npcs]) {
      const s = seen.poses.get(x.id) ?? new Set<string>();
      s.add(x.anim);
      if (x.moving) s.add('moving');
      seen.poses.set(x.id, s);
    }
    if (m.sentry.isBusy() && m.goNow() === 'go') seen.alone += 1 / 60;
  };
  f.p.takeOff();
  return { ...f, seen, what: () => m.trouble!.log.entries.map((x) => x.what), at: (w) => m.trouble!.log.entries.find((x) => x.what === w)?.t ?? NaN };
}
const did = (f: { seen: Seen }, who: string, ...poses: string[]) => expect([...(f.seen.poses.get(who) ?? [])], who).toEqual(expect.arrayContaining(poses));
const kerbOf = (f: Flight) => {
  const p = f.m.trouble!.kerb.pos;
  return v3(p.e, p.n, p.h);
};
function chip(f: Flight): void {
  const c = f.m.chips.find(placed)!;
  f.p.cruiseTo(v3(c.pos.e, c.pos.n, c.pos.h + 2.5), 14, 60, 24);
  expect(f.p.pressWhen(/Snatch chip/, v3(c.pos.e, c.pos.n, c.pos.h + 0.5), 30)).toBe(true);
  behind(f);
}
const home = (f: Flight) => {
  awayRoundTheTown(f.p);
  deliverAndLunch(f);
};

for (const seed of [7, 11]) {
  describe(`trouble on purpose, seed ${seed}`, () => {
    it('one, the pasty: she runs out, both soldiers write it down, and the table is alone', () => {
      const f = flight(seed);
      expect(stealPasty(f)).toBe(true);
      eat(f);
      offTheCove(f);
      expect(takeTheDispatch(f, 40)).toBe(true);
      expect(f.what()).toContain('pasty.statement');
      expect(f.at('dispatch.gone')).toBeLessThan(f.at('pasty.robbed') + 40);
      home(f);
      expect(f.p.results?.outcome).toBe('complete');
      did(f, 'baker', 'outrage', 'shoo', 'point', 'moving');
      did(f, 'borovsky', 'look_up', 'moving');
      did(f, 'corporal', 'read', 'moving');
      expect(f.seen.alone).toBeGreaterThan(15);
      expect(f.m.stats.spotted).toBe(0);
      // The price: her shout is an incident, and the corporal, once up, stays up a while.
      expect(f.m.alert.peak).toBeGreaterThanOrEqual(1);
      expect(f.what()).toContain('pasty.watch');
    }, 120_000);

    it('two, the kerb: the Starshina looks up, and the sentry carries water', () => {
      const f = flight(seed);
      expect(bomb(f, kerbOf(f))).toBe(true);
      offTheCove(f);
      expect(takeTheDispatch(f, 40)).toBe(true);
      expect(f.what()).toEqual(expect.arrayContaining(['kerb.hit', 'kerb.water', 'dispatch.gone']));
      home(f);
      expect(f.p.results?.outcome).toBe('complete');
      did(f, 'filin', 'point', 'look_up');
      did(f, 'lapin', 'outrage', 'point', 'scrub');
      did(f, 'borovsky', 'scrub', 'moving');
      expect(f.seen.alone).toBeGreaterThan(12);
      expect(f.m.stats.spotted).toBe(0);
    }, 120_000);

    it('three, the mob: the courier’s lunch begins again, and the clock with it', () => {
      const f = flight(seed);
      const due = f.m.watch.backAt;
      chip(f);
      const company = f.m.flock.gulls.length;
      expect(callTheMob(f, { e: -334.5, n: 81.5 })).toBe(true);
      expect(f.m.flock.gulls.length).toBe(company + 4);
      away(f);
      expect(takeTheDispatch(f, 40)).toBe(true);
      home(f);
      expect(f.p.results?.outcome).toBe('complete');
      did(f, 'cook', 'shoo', 'moving', 'stir');
      did(f, 'courier', 'outrage', 'sit');
      did(f, 'borovsky', 'look_around', 'moving');
      expect(f.m.watch.backAt).toBe(due + TROUBLE.lunchS[0]);
      expect(f.what()).toEqual(expect.arrayContaining(['mob.kitchen', 'mob.served', 'dispatch.gone']));
      expect(f.m.stats.spotted).toBe(0);
    }, 120_000);

    it('one goes wrong: the evidence comes to be looked at', () => {
      const f = flight(seed);
      expect(stealPasty(f)).toBe(true);
      offTheCove(f, 12);
      f.p.circle(6, 12);
      f.p.cruiseTo(v3(TROUBLE.quay.e + 3, TROUBLE.quay.n, 7), 4, 20, 9);
      f.p.circle(4, 10);
      expect(f.what()).toContain('pasty.bird');
      expect(f.m.stats.spotted).toBeGreaterThan(0);
      expect(f.m.sentry.distractionKind()).not.toBe('statement');
    }, 120_000);

    it('one goes wrong: dropped by her, she has it back, and they all go home', () => {
      const f = flight(seed);
      expect(stealPasty(f)).toBe(true);
      offTheCove(f, 10);
      f.p.cruiseTo(v3(TROUBLE.quay.e + 1.5, TROUBLE.quay.n - 4, 8), 2.5, 20, 9);
      if (f.m.beak) f.m.interact();
      behind(f);
      f.p.circle(12, 30);
      expect(f.what()).toContain('pasty.returned');
      expect(f.m.pasty.state).toBe(ItemState.Placed);
      expect(f.m.sentry.distractionKind()).toBe('');
    }, 120_000);

    it('two goes wrong: a gull that stays to look is what the Starshina points at', () => {
      const f = flight(seed);
      expect(bomb(f, kerbOf(f), 9, 5, true)).toBe(true);
      expect(f.what()).toContain('kerb.roof');
      expect(f.what()).not.toContain('kerb.water');
      expect(f.m.stats.questions).toBeGreaterThan(0);
    }, 120_000);

    it('three goes wrong: called down by the table, they bring the sentry to it', () => {
      const f = flight(seed);
      chip(f);
      expect(callTheMob(f, { e: -315.5, n: 63 })).toBe(true);
      away(f);
      f.p.circle(12, 30);
      expect(f.what()).toContain('mob.table');
      expect(f.what()).not.toContain('mob.kitchen');
      expect(f.m.watch.late).toBe(0);
    }, 120_000);

    it('three feeds one: at the sill the gulls rob her, with nothing in the operative’s bill and nothing on the ladder', () => {
      const f = flight(seed);
      expect(callTheMob(f, { e: -310.2, n: 39 })).toBe(true);
      away(f);
      expect(takeTheDispatch(f, 40)).toBe(true);
      f.p.circle(10, 24);
      expect(f.what()).toEqual(expect.arrayContaining(['pasty.gulls', 'pasty.statement', 'dispatch.gone']));
      expect(f.m.stats.spotted).toBe(0);
    }, 120_000);

    it('three feeds two: by the wet kerb they walk along it, and nobody asks where the bird is', () => {
      const f = flight(seed);
      chip(f);
      expect(callTheMob(f, { e: -323.2, n: 75.6 })).toBe(true);
      away(f);
      expect(takeTheDispatch(f, 40)).toBe(true);
      expect(f.what()).toEqual(expect.arrayContaining(['kerb.prints', 'kerb.water', 'dispatch.gone']));
      expect(f.m.stats.spotted).toBe(0);
    }, 120_000);
  });
}

describe('on the screen, while the danger is on (O-128 1c)', () => {
  // The sentry tagged already (that order is not what is tested), so that the plan may speak.
  for (const [name, start] of [
    ['the pasty', (f: Flight) => (stealPasty(f), eat(f))],
    ['the kerb', (f: Flight) => void bomb(f, kerbOf(f))],
    ['the mob', (f: Flight) => (chip(f), callTheMob(f, { e: -334.5, n: 81.5 }), away(f))],
  ] as const) {
    it(`${name}: the plan says go while the table is alone`, () => {
      const f = flight(7);
      f.m.completeObjective('scout');
      const go = { danger: 0, calm: 0 };
      const inner = f.p.onStep!;
      f.p.onStep = () => {
        inner();
        if (f.m.sentry.isBusy() && /His back is turned/.test(f.m.prompt())) go[f.m.danger.on ? 'danger' : 'calm'] += 1 / 60;
      };
      start(f);
      offTheCove(f);
      f.p.circle(25, 16);
      expect(go.danger + go.calm, JSON.stringify(go)).toBeGreaterThan(5);
      // Her shout is an incident: the plan is said through the danger, not after it.
      if (name === 'the pasty') expect(go.danger).toBeGreaterThan(1);
    }, 120_000);
  }
});

describe('a trick wears out', () => {
  it('one: a colander over the next, and only a head turned', () => {
    const f = flight(7);
    expect(stealPasty(f)).toBe(true);
    eat(f);
    behind(f);
    f.p.circle(120, 30, () => !!f.m.trouble!.another);
    const it = f.m.trouble!.another!;
    expect(it.covered).toBe(true);
    stealPasty(f, it);
    expect(it.covered).toBe(false);
    offTheCove(f);
    expect(stealPasty(f, it)).toBe(true);
    behind(f);
    expect(f.what()).toContain('pasty.again');
    expect(f.m.sentry.distractionKind()).not.toBe('statement');
    expect(f.what().filter((x) => x === 'pasty.statement')).toHaveLength(1);
  }, 120_000);

  it('the price: in the courier’s chair he sits at the table, and goes round it, not through it', () => {
    const f = flight(1967);
    const { m, p } = f;
    const T = m.dispatch.home.pos;
    let sat = 0;
    let through = 0;
    const eyes = p.onStep!;
    p.onStep = () => {
      eyes();
      const s = m.sentry;
      if (s.state !== GuardState.Routine) return;
      if (s.anim === 'sit') sat++;
      else if (Math.abs(s.pos.e - T.e) < 0.6 && Math.abs(s.pos.n - T.n) < 0.8) through++;
    };
    for (let k = 0; k < 4; k++) {
      dive(f);
      behind(f);
      p.circle(45, 30);
    }
    p.circle(60, 30);
    expect(sat).toBeGreaterThan(60);
    expect(through).toBe(0);
  }, 120_000);

  it('two: the second time Lapin fetches his own water, the third there is a board, and then nobody minds', () => {
    const f = flight(7);
    for (let i = 0; i < 3; i++) {
      expect(bomb(f, kerbOf(f), 12, 3)).toBe(true);
      behind(f);
      f.p.circle(45, 30);
    }
    expect(f.what().filter((x) => x.startsWith('kerb') && x !== 'kerb.hit')).toEqual(['kerb.water', 'kerb.own', 'kerb.board']);
    expect(f.m.trouble!.kerbTarget.active!()).toBe(false);
    did(f, 'lapin', 'moving');
  }, 120_000);

  it('three: two gulls and half a minute, and then the lid is on', () => {
    const f = flight(7);
    const due = f.m.watch.backAt;
    for (let i = 0; i < 3; i++) {
      chip(f);
      expect(callTheMob(f, { e: -334.5, n: 81.5 })).toBe(true);
      away(f);
      f.p.circle(20, 30);
    }
    expect(f.m.watch.backAt - due).toBe(TROUBLE.lunchS[0] + TROUBLE.lunchS[1]);
    expect(f.what()).toContain('mob.lid');
    expect(f.m.deadline?.clock).toBe('13.31');
  }, 120_000);
});

describe('and it is a machine', () => {
  it('plays the same way twice from the same seed, and says so in the report', () => {
    const run = () => {
      const f = flight(1967);
      const c = new Chronicle(f.m);
      bomb(f, kerbOf(f));
      offTheCove(f);
      takeTheDispatch(f, 40);
      home(f);
      return { log: f.m.trouble!.log.entries, rec: fileRecord(f.m, c.facts, f.p.results!)!.intercept, t: f.m.elapsed };
    };
    const a = run();
    expect(run()).toEqual(a);
    expect(a.rec.heading).toContain('Filin');
  }, 120_000);

  it('starts nothing when the pasty goes while she is at her oven', () => {
    const f = flight(7);
    expect(stealPasty(f, f.m.pasty, false)).toBe(true);
    eat(f);
    expect(f.what()).toEqual([]);
  }, 120_000);
});
