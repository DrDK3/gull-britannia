/**
 * (pushback, D163) File 1 meets the garrison once: with the dispatch in the beak, on the way home up the Embankment,
 * the tank comes out of Duke Street's foot ahead, halts, lays its gun with the whole warning and fires one round,
 * which is wide by rule (`GarrisonPlay.ranging`): a shove and a remark, never a tumble, never the beak emptied, no
 * rung. It comes round again only where nobody is looking, it never waits for ever, and after that round the gun is as
 * live as in free flight. Before it a stranger met no hazard in sixty starts of Files 1, 3 and 4.
 */
import { describe, expect, it } from 'vitest';
import { CHALKED_M, RANGING } from '../../src/gull/game/garrisonPlay';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { LAY_MIN_S, type TankPatrol } from '../../src/gull/game/tankPatrol';
import { v3, type V3 } from '../../src/gull/game/world';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

const DT = 1 / 60;

/** The round's own work done now, straight at the gull (the private `shot`, as `tankGun.test.ts` reaches it by play). */
function fireAt(m: ReturnType<typeof layFile>['m'], tank: TankPatrol, from: V3): void {
  const g = m.gull.pos;
  const l = Math.hypot(g.e - from.e, g.n - from.n, g.h - from.h);
  (m.garrison as unknown as { shot(d: TankPatrol, from: V3, dir: V3): void }).shot(tank, from, v3((g.e - from.e) / l, (g.n - from.n) / l, (g.h - from.h) / l));
}

/** File 1 under way, the gull holding at `at`. */
function under(at: V3) {
  const laid = layFile('m1', { seed: 1000 });
  laid.m.start();
  (laid.m as unknown as { skipTutorial(): void }).skipTutorial();
  laid.m.lessonsSkipped = true;
  const hold = (s: number, each?: () => void) => {
    for (let i = 0; i < s / DT; i++) {
      laid.m.gull.spawn(at, 0);
      laid.m.step(DT, NO_CONTROLS);
      laid.m.takeEvents();
      each?.();
    }
  };
  return { ...laid, hold };
}

describe('File 1’s ranging shot', () => {
  it('a stranger on the way home is laid on, warned, and missed: nothing lost, and the file finished', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[7]!, REVIEW_SEEDS[10]!]) {
      const { m, tank } = layFile('m1', { seed });
      const s = new Stranger(m);
      let laidAt = -1;
      let shotAt = -1;
      let tumbled = false;
      let empty = false;
      let incidents = -1;
      let before = { ...tank.tank.pose };
      let jumped = 0;
      let out = false;
      s.each = () => {
        const p = tank.tank.pose;
        // (Its first round is the file's own entrance: tankEntrance.test.ts.) It comes round again where the gull could not have seen it go or come.
        if (out && tank.tank.active && Math.hypot(p.e - before.e, p.n - before.n) > 5) {
          jumped++;
          expect(Math.hypot(p.e - m.gull.pos.e, p.n - m.gull.pos.n), `seed ${seed}`).toBeGreaterThan(RANGING.unseenM);
        }
        before = { ...p };
        out = tank.tank.active;
        if (laidAt < 0 && m.garrison.stats.lays > 0) {
          laidAt = m.elapsed;
          incidents = m.alert.incidents;
          expect(m.garrison.cue(), `seed ${seed}: the plate`).toBeDefined();
        }
        if (shotAt < 0 && m.garrison.stats.shots > 0) shotAt = m.elapsed;
        if (shotAt > 0 && m.elapsed < shotAt + 3) {
          tumbled ||= m.gull.mode === Mode.Tumble;
          empty ||= !m.beak && m.objectiveState('deliver') !== 'done';
          expect(m.alert.incidents, `seed ${seed}: a rung for a miss`).toBe(incidents);
        }
      };
      m.start();
      while (m.running && m.elapsed < 300) s.play(m.elapsed + 5);
      const said = `seed ${seed}: ${JSON.stringify(m.garrison.stats)}, laid ${laidAt.toFixed(1)}, fired ${shotAt.toFixed(1)}`;
      expect(m.outcome, said).toBe('complete');
      expect(jumped, said).toBeLessThanOrEqual(1);
      expect(m.garrison.stats.lays, said).toBe(1);
      expect(m.garrison.stats.shots, said).toBe(1);
      expect(m.garrison.stats.near, said).toBe(1);
      expect(m.garrison.stats.chalked, said).toBe(0);
      expect(shotAt - laidAt, said).toBeGreaterThanOrEqual(LAY_MIN_S - 0.1);
      expect(tumbled || empty, said).toBe(false);
      expect(m.hasSaid('garrison_seen') && m.hasSaid('garrison_gun'), said).toBe(true);
      expect(s.radio().worstWait, said).toBeLessThanOrEqual(12);
    }
  }, 600_000);

  it('the first round is wide by rule even dead on the gull; the second chalks it', () => {
    const { m, tank, hold } = under(v3(-293, 273, 16));
    hold(1);
    expect(m.garrison.ranging).toBe(true);
    fireAt(m, tank, v3(-288, 330, 6));
    expect(m.gull.mode).not.toBe(Mode.Tumble);
    expect(m.garrison.stats.chalked).toBe(0);
    expect(m.garrison.stats.near).toBe(1);
    expect(m.garrison.ranging).toBe(false);
    hold(0.5);
    fireAt(m, tank, v3(-288, 330, 6));
    expect(m.garrison.stats.chalked).toBe(1);
    expect(CHALKED_M).toBeGreaterThan(0);
    // And no other file has the rule: free flight's first round is live.
    const free = layFile('free', { seed: 1000 }).m;
    expect(free.garrison.ranging).toBe(false);
  }, 120_000);

  it('nobody comes by: the tank waits out its patience, unfired, and goes on its way', () => {
    // Down in Bayard's Cove, out of its sight, for as long as it likes.
    const { m, tank, hold } = under(v3(-318, 60, 5));
    hold(2);
    m.garrison.callForRange();
    let waited = false;
    hold(RANGING.patience + 20, () => (waited ||= tank.held === 'orders'));
    expect(m.garrison.beat).toBe('done');
    expect(tank.holdAt).toBeUndefined();
    expect(waited).toBe(true);
    expect(m.garrison.stats.shots).toBe(0);
    const s = tank.s;
    hold(20);
    expect(tank.s).toBeGreaterThan(s + 5);
    // Once a file.
    m.garrison.callForRange();
    expect(m.garrison.beat).toBe('done');
  }, 300_000);
});
