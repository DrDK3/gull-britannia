/**
 * (O-129) What boldness costs at File 1's table. The owner, 29 December 2026: "a pilot that dived at the sentry's
 * table eight times in about seven minutes, with breaks between, was spotted one to three times and never passed the
 * first alert level." Reproduced here before anything was changed (boldPilot.ts: eight dives, 2.5 m over the table
 * without stopping, 52 s apart; the real town), highest rung 0 to 3:
 *
 *   seed     7  1967  11  23  42
 *   seen     1     1   1   4   2
 *   rung     1     1   1   3   1
 *
 * Now he remembers, and from the sixth visit does not turn his back for a minute after one (the river wall was the
 * hole: of 15 late dives that met him at it he saw 5, and of 5 that met him in the chair, all) (Grudge, src/gull/game/trouble.ts; M1Trouble.remember). The run writes its table to the message of a
 * failure; reports/agents/mischief.md has it.
 */
import { describe, expect, it } from 'vitest';
import { Grudge, VISIT, WARY } from '../../src/gull/game/trouble';
import { boldLine, boldRun } from './boldPilot';
import { realTown } from './realtown';

const SEEDS = [7, 1967, 11, 23, 42, 3, 58, 101, 404, 2024];

describe('eight dives at the courier’s table (O-129)', () => {
  it('are forgiven once and paid for by the end: seen at least four times on every one of ten starts, and most to the last rung', () => {
    const rows = SEEDS.map((s) => boldRun(realTown(), s));
    const all = rows.map(boldLine).join('\n');
    if (process.env['BOLD_OUT']) process.stderr.write(`${all}\n`);
    expect(rows.every((r) => r.over || r.dives.length === 8), all).toBe(true);
    // The first is the wind.
    expect(rows.every((r) => r.dives[0]!.seen <= 1 && r.dives[0]!.level <= 2), all).toBe(true);
    // (Seed 2024's gull goes home 15 m past him twelve seconds later, and he asks again: a second incident.)
    expect(rows.filter((r) => r.dives[0]!.level > 1).length, all).toBeLessThanOrEqual(1);
    expect(rows.every((r) => r.spotted >= 4), all).toBe(true);
    expect(rows.every((r) => r.peak >= 2), all).toBe(true);
    expect(rows.filter((r) => r.peak === 3).length, all).toBeGreaterThanOrEqual(8);
    // And it is still one incident, one rung: nobody sends for the courier before the fifth.
    expect(rows.every((r) => !r.over || r.dives.length >= 5), all).toBe(true);
  }, 600_000);

  it('count as visits, and each makes him quicker', () => {
    const g = new Grudge();
    const got: number[] = [];
    for (let k = 0; k < 9; k++) {
      got.push(g.wary);
      g.step(0.1, 2, 2);
      // Quicker for the next one, not for this.
      expect(g.wary).toBe(got[k]);
      for (let t = 0; t <= VISIT.away + 0.2; t += 0.1) g.step(0.1, 30, 20);
    }
    expect(got.slice(0, 8)).toEqual([...WARY]);
    expect(got[8]).toBe(WARY[7]);
    expect(g.visits).toBe(9);
    // High over it is not a visit.
    g.step(0.1, 1, VISIT.up + 1);
    expect(g.visits).toBe(9);
  });
});
