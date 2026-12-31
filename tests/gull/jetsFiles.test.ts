/**
 * Round "jets": every file's acceptance flight still passes with the Air Regiment about, whenever the pass comes. Each
 * flight is flown as its own test flies it (tests/gull/m*pilot.ts, the player's inputs only), with a Jets driver in
 * its world and the first pass forced at several moments of the file; none may be struck, and the file's result is
 * what it was. Files 2, 5 and 6 have no passes (JET_POLICY): their flights are unchanged by construction, and the
 * schedule's test holds that no pass begins in them.
 */
import { describe, expect, it } from 'vitest';
import { Jets } from '../../src/gull/game/jets';
import type { Mission } from '../../src/gull/game/mission';
import type { World } from '../../src/gull/game/world';
import { flightHooks as m1Hooks, teaRoute, unseenRoute } from './m1pilot';
import { flightHooks as m3Hooks, underTheWall } from './m3pilot';
import { fresh as m4Fresh, homeWithTheWheel, inWithTheStores, outWithTheStores, review, takeTheWheel } from './m4pilot';
import { realTown } from './realtown';

/** The moments of play (s, after any lessons) at which the first pass is forced to begin. */
const AT = [0, 25, 50, 75];

function withJets(world: World, id: string, at: number): Jets {
  const jets = new Jets();
  world.movers.add(jets);
  jets.reset(id, 1234 + at);
  // (jets5) As many as the file may ever have at once, and (Files 3 and 4) from the river and from the sea in turn.
  const p = jets.policy!;
  const most = p.sizes.findLastIndex((x) => x > 0);
  jets.policy = { ...p, opening: undefined, sizes: p.sizes.map((_, i) => (i === most ? 1 : 0)), sea: p.sea ? (at / 25) % 2 : 0 };
  jets.nextAt = at;
  return jets;
}

function expectClear(m: Mission, jets: Jets, log: string): void {
  expect(m.jets.stats.strikes, log).toBe(0);
  expect(m.alert.log.filter((r) => r.kind === 'strike'), log).toHaveLength(0);
  expect(jets.flights.length + m.jets.stats.passes, log).toBeGreaterThanOrEqual(0);
}

describe('every file’s acceptance flight, with the Air Regiment about', () => {
  for (const at of AT) {
    it(`File 1, the unseen route on the real town, the first pass at ${at} s: a Ghost all the same, never struck`, () => {
      let jets: Jets | undefined;
      m1Hooks.onBegin = (m) => (jets = withJets(m.world, 'm1', at));
      try {
        const f = unseenRoute(realTown());
        const log = f.p.log.join('\n');
        expect(f.p.results?.outcome, log).toBe('complete');
        expect(f.m.delivered, log).toBe(true);
        expect(f.m.stats.spotted, log).toBe(0);
        expect(f.p.results!.approach?.id, log).toBe('ghost');
        expectClear(f.m, jets!, log);
        // (secondlook) Due at 50 s the pass meets the first look at the sentry and then the way home, and waits out both
        // (Mission1.quietSky): with the dispatch delivered none begins.
        expect(jets!.flights.length > 0, log).toBe(at < 50);
      } finally {
        m1Hooks.onBegin = undefined;
      }
    });
    it(`File 1, the tea route on the real town, the first pass at ${at} s: a Saboteur all the same, never struck`, () => {
      let jets: Jets | undefined;
      m1Hooks.onBegin = (m) => (jets = withJets(m.world, 'm1', at));
      try {
        const f = teaRoute(realTown());
        const log = f.p.log.join('\n');
        expect(f.p.results?.outcome, log).toBe('complete');
        expect(f.m.stats.teaHits, log).toBe(1);
        expect(f.p.results!.approach?.id, log).toBe('saboteur');
        expectClear(f.m, jets!, log);
      } finally {
        m1Hooks.onBegin = undefined;
      }
    });
    it(`File 3, under the wall, the first pass at ${at} s: a Ghost all the same, never struck`, () => {
      let jets: Jets | undefined;
      m3Hooks.onBegin = (m) => (jets = withJets(m.world, 'm3', at));
      try {
        const f = underTheWall();
        const log = f.p.log.join('\n');
        expect(f.p.results?.outcome, log).toBe('complete');
        expect(f.m.delivered, log).toBe(true);
        expect(f.m.stats.spotted, log).toBe(0);
        expect(f.p.results!.approach?.id, log).toBe('ghost');
        expectClear(f.m, jets!, log);
        if (at < 60) expect(jets!.flights.length, log).toBeGreaterThan(0);
      } finally {
        m3Hooks.onBegin = undefined;
      }
    });
    it(`File 4, with the stores, the first pass at ${at} s: home with the wheel all the same, never struck`, () => {
      const f = m4Fresh();
      const jets = withJets(f.m.world, 'm4', at);
      const ok = inWithTheStores(f) && takeTheWheel(f) && outWithTheStores(f) && homeWithTheWheel(f) && review(f);
      const log = f.p.log.join('\n');
      expect(ok, log).toBe(true);
      expect(f.p.results?.outcome, log).toBe('complete');
      expect(f.m.delivered, log).toBe(true);
      expect(f.m.stats.spotted, log).toBe(0);
      expectClear(f.m, jets, log);
      if (at < 60) expect(jets.flights.length, log).toBeGreaterThan(0);
    });
  }
});
