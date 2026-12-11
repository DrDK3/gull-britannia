/**
 * The tank's entrance in File 1 (the lead, after the fourth review's U-6): the review's stranger in the browser never
 * met it, because it set out after the lessons and turned north as a brisk player flew south. It now waits behind Duke
 * Street's houses until the gull first leaves the nest, and comes out across the player's view past the first perch.
 */
import { describe, expect, it } from 'vitest';
import { SEEN_FRESH_S } from '../../src/gull/game/garrisonPlay';
import { Mode } from '../../src/gull/game/gull';
import { M1, type Mission1 } from '../../src/gull/game/m1';
import { v3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { layFile } from './stranger';

/** A brisk start: `wait` on the nest, off, down on the station roof, `stay` there, then straight to the cove. */
function brisk(seed: number, wait: number, stay: number) {
  const { m: mission, tank } = layFile('m1', { seed, tankSeed: seed });
  const m = mission as Mission1;
  m.start();
  const p = new Pilot(m);
  const nest = v3(m.gull.pos.e, m.gull.pos.n, m.gull.pos.h + 0.5);
  let outAt: number | undefined;
  let outInSight = false;
  let seenAt: number | undefined;
  let saidAt: number | undefined;
  let saidInLessons = false;
  const step0 = p.step.bind(p);
  p.step = (c, poop) => {
    step0(c, poop);
    m.takeEvents();
    if (outAt === undefined && tank.tank.active) {
      outAt = m.elapsed;
      const q = tank.tank.pose;
      outInSight = m.world.lineOfSight(nest, v3(q.e, q.n, q.h + 2.2)) || m.world.lineOfSight(m.gull.eye(), v3(q.e, q.n, q.h + 2.2));
    }
    if (seenAt === undefined && m.garrison.stats.seen) seenAt = m.elapsed;
    if (saidAt === undefined && m.hasSaid('garrison_seen')) {
      saidAt = m.elapsed;
      saidInLessons = m.inLessons();
    }
  };
  if (wait > 0) p.hold(wait);
  const waited = tank.tank.active;
  p.takeOff();
  const offAt = m.elapsed;
  p.flyTo({ ...m.stationPerch.pos, h: m.stationPerch.pos.h + 5 }, 16, 60);
  for (let i = 0; i < 20 * 60 && !(m.gull.perch === m.stationPerch && m.gull.mode === Mode.Ground); i++) {
    p.lookAt(m.stationPerch.pos);
    p.step(m.gull.mode === Mode.Air ? { land: true } : {});
  }
  if (stay > 0) p.hold(stay);
  p.takeOff();
  p.flyTo({ e: M1.table.e, n: M1.table.n, h: 14 }, 10, 40);
  return { waited, offAt, outAt, outInSight, seenAt, saidAt, saidInLessons };
}

describe('the tank’s entrance in File 1', () => {
  it('waits for the gull to leave the nest, arrives unseen, and is met by a player who does not linger', { timeout: 240_000 }, () => {
    const rows = [brisk(1, 0, 0), brisk(2, 0, 3), brisk(3, 8, 0), brisk(4, 8, 3)];
    for (const r of rows) {
      // Not out while the gull sits on the nest; out within two seconds of its leaving, where the nest cannot see.
      expect(r.waited).toBe(false);
      expect(r.outAt).toBeDefined();
      expect(r.outAt! - r.offAt).toBeLessThan(2);
      expect(r.outAt!).toBeGreaterThanOrEqual(r.offAt);
      expect(r.outInSight).toBe(false);
      // Met inside twenty seconds of the take-off, whether the player stays on the roof or not.
      expect(r.seenAt).toBeDefined();
      expect(r.seenAt! - r.offAt).toBeLessThan(20);
      // Mother never speaks of it over a lesson, nor long after it was last in view.
      expect(r.saidInLessons).toBe(false);
      if (r.saidAt !== undefined) expect(r.saidAt - r.seenAt!).toBeLessThan(SEEN_FRESH_S + 60);
    }
  });
});
