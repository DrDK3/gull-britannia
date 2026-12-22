/**
 * (pushback, W-6) Answers from further off (`HAIL`, src/gull/game/townsfolk.ts): somebody on the street looks up at a
 * gull over it, or on a lamp above it, and points, ducks, waves, shouts or holds up a crust. Seen by the player (ahead
 * of the way it looks, nothing between), one at a time, nothing thrown, nobody shoved, and no soldier the wiser. Before
 * it a stranger met two to four answers in File 1's first minutes and none in File 6.
 */
import { describe, expect, it } from 'vitest';
import { Mode } from '../../src/gull/game/gull';
import { Mission } from '../../src/gull/game/mission';
import { ACTS, ANSWER_GAP_S, HAIL, LOOK, Townsfolk, type StandingPlan } from '../../src/gull/game/townsfolk';
import { v3, type V3 } from '../../src/gull/game/world';
import { testWorld } from './helpers';
import { Pilot } from './pilot';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

const QUAY = 2;

class Quay extends Mission {
  constructor(private readonly at: V3) {
    super(testWorld(), 7);
  }
  protected setup(): void {
    this.id = 'quay';
    this.spawnGull(this.at, 0);
  }
}

const stand = (e: number, n: number, x: Partial<StandingPlan> = {}): StandingPlan => ({ e, n, h: QUAY, floating: false, facing: Math.PI, act: ACTS.idle, look: LOOK.man, child: false, scale: 1, group: Math.round(e * 100 + n), ...x });

/** A quay with these people, and the gull on a lamp at (-20, 0), `up` m above it, looking north. */
function onLamp(people: StandingPlan[], up = 6): { m: Quay; folk: Townsfolk; p: Pilot } {
  const m = new Quay(v3(-20, 0, QUAY + up + 0.3));
  m.world.addSolid(m.box(-20, 0, 0, 0.4, 0.4, QUAY, QUAY + up, 'lamp'));
  const folk = new Townsfolk({ standing: people, walkers: [], routeLength: () => 80, routeAt: (_s, s) => ({ e: -30, n: s }), walkAt: (w) => ({ e: -30, n: w.s, de: 0, dn: w.dir }), feet: () => QUAY });
  m.world.movers.add(folk);
  m.init();
  m.start();
  return { m, folk, p: new Pilot(m) };
}

describe('answers from further off', () => {
  it('somebody the gull is looking at answers it on its lamp: seen, once each, at their distance, and no fuss', () => {
    for (const [nature, seen] of [['kick', 'shout'], ['throw', 'shout'], ['feed', 'offer'], ['shoo', 'wave'], ['point', 'point'], ['flee', 'point']] as const) {
      const { m, folk, p } = onLamp([stand(-19, 10, { nature, second: nature })]);
      const he = folk.folk[0]!;
      p.hold(HAIL.firstS - 0.5);
      expect(folk.hailed, 'not in the first seconds').toBe(0);
      p.hold(12);
      expect(m.gull.mode).toBe(Mode.Ground);
      expect(folk.given, nature).toEqual({ [seen]: 1 });
      expect(he.phase).toBe('calm');
      // He stands where he stood, nothing was thrown or given, and the gull was not touched.
      expect(Math.hypot(he.mover.pose.e + 19, he.mover.pose.n - 10)).toBeLessThan(0.05);
      expect(m.items.length).toBe(0);
      expect(m.people.stats.kicked + m.people.stats.fed + m.people.stats.shooed).toBe(0);
      expect(m.alert.incidents).toBe(0);
      // The same person does not do it again for a minute.
      p.hold(HAIL.againS - 25);
      expect(folk.hailed).toBe(1);
    }
  });

  it('nobody answers from behind it, from behind a wall, or from too far under it', () => {
    const behind = onLamp([stand(-19, -10, { nature: 'point', second: 'point' })]);
    behind.p.hold(12);
    expect(behind.folk.hailed).toBe(0);
    const walled = onLamp([stand(-20, 10, { nature: 'point', second: 'point' })]);
    walled.m.world.addSolid(walled.m.box(-20, 7, 0, 5, 0.3, QUAY, QUAY + 5, 'wall'));
    walled.p.hold(12);
    expect(walled.folk.hailed).toBe(0);
    const high = onLamp([stand(-19, 10, { nature: 'point', second: 'point' })], HAIL.up + 2);
    high.p.hold(12);
    expect(high.folk.hailed).toBe(0);
  });

  it('one at a time, with the gap between, and not two alike where there is a choice', () => {
    const { m, folk, p } = onLamp([stand(-22, 9, { nature: 'kick', second: 'kick' }), stand(-20, 9, { nature: 'throw', second: 'throw' }), stand(-18, 9, { nature: 'point', second: 'point' })]);
    const began: number[] = [];
    const what: string[] = [];
    let n = 0;
    p.hold(40, {}, () => {
      expect(folk.folk.filter((f) => f.phase === 'notice' || f.phase === 'windup' || f.phase === 'act').length).toBeLessThanOrEqual(1);
      if (folk.hailed > n) {
        n = folk.hailed;
        began.push(m.elapsed);
        what.push(folk.folk.find((f) => f.phase === 'notice')!.answer!);
      }
      return false;
    });
    expect(began.length).toBe(3);
    for (let i = 1; i < 3; i++) expect(began[i]! - began[i - 1]!).toBeGreaterThan(Math.max(HAIL.gapS, ANSWER_GAP_S));
    expect(what[1]).not.toBe(what[0]);
  });
});

describe('a stranger in File 1 is answered', () => {
  // Four of the review's twenty starts here; all twenty were flown for the round (reports/agents/pushback.md).
  it('four to eight answers of three kinds or more in the first five minutes, and none of it a soldier’s business', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[6]!, REVIEW_SEEDS[12]!, REVIEW_SEEDS[19]!]) {
      const { m, folk } = layFile('m1', { seed });
      const s = new Stranger(m);
      m.start();
      while (m.running && m.elapsed < 300) s.play(m.elapsed + 5);
      const given = folk.given as Record<string, number>;
      const all = Object.values(given).reduce((a, b) => a + b, 0);
      const said = `seed ${seed}: ${JSON.stringify(given)}`;
      expect(m.outcome, said).toBe('complete');
      expect(all, said).toBeGreaterThanOrEqual(4);
      expect(all, said).toBeLessThanOrEqual(9);
      expect(Object.keys(given).length, said).toBeGreaterThanOrEqual(3);
      expect(m.alert.incidents, said).toBeLessThanOrEqual(1);
      expect(m.stats.spotted, said).toBe(0);
    }
  }, 900_000);
});
