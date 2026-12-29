/**
 * Files 1 and 3 with the courier seaplane about (src/gull/game/seaplanes.ts): their acceptance flights, flown as their
 * own tests fly them, with her visit forced at several moments; none may be struck, sent anywhere or marked down, and
 * the file's result is what it was. She flies in no other file (FLOAT_POLICY), and seaplanes.test.ts holds that.
 */
import { describe, expect, it } from 'vitest';
import type { Mission } from '../../src/gull/game/mission';
import { Seaplanes } from '../../src/gull/game/seaplanes';
import type { World } from '../../src/gull/game/world';
import { flightHooks as m1Hooks, teaRoute, unseenRoute } from './m1pilot';
import { flightHooks as m3Hooks, underTheWall } from './m3pilot';
import { realTown } from './realtown';

/** The moments of play (s, after any lessons) at which she is made to come. */
const AT = [0, 60];

function withHer(world: World, id: string, at: number): Seaplanes {
  const s = new Seaplanes();
  world.movers.add(s);
  s.reset(id, 1234 + at, 13.2, world.waterLevel);
  s.nextAt = at;
  return s;
}
function clear(m: Mission, s: Seaplanes, at: number, log: string): void {
  expect(m.floats.stats, log).toMatchObject({ strikes: 0, putOff: 0, sentRound: 0 });
  expect(m.alert.log.filter((r) => r.kind === 'strike'), log).toHaveLength(0);
  if (at < 60) expect(s.log.length, log).toBe(1);
}

describe('Files 1 and 3, with the courier seaplane about', () => {
  for (const at of AT) {
    for (const [name, route, how] of [['unseen', unseenRoute, 'ghost'], ['tea', teaRoute, 'saboteur']] as const) {
      it(`File 1, the ${name} route, her visit at ${at} s`, () => {
        let s: Seaplanes | undefined;
        m1Hooks.onBegin = (m) => (s = withHer(m.world, 'm1', at));
        try {
          const f = route(realTown());
          const log = f.p.log.join('\n');
          expect(f.p.results?.outcome, log).toBe('complete');
          expect(f.p.results!.approach?.id, log).toBe(how);
          clear(f.m, s!, at, log);
        } finally {
          m1Hooks.onBegin = undefined;
        }
      });
    }
    it(`File 3, under the wall, her visit at ${at} s`, () => {
      let s: Seaplanes | undefined;
      m3Hooks.onBegin = (m) => (s = withHer(m.world, 'm3', at));
      try {
        const f = underTheWall();
        const log = f.p.log.join('\n');
        expect(f.p.results?.outcome, log).toBe('complete');
        expect(f.m.delivered, log).toBe(true);
        expect(f.p.results!.approach?.id, log).toBe('ghost');
        clear(f.m, s!, at, log);
      } finally {
        m3Hooks.onBegin = undefined;
      }
    });
  }
});
