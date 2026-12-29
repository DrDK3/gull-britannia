/**
 * (O-129) What boldness costs at File 1's table. The owner, 29 December 2026: "a pilot that dived at the sentry's
 * table eight times in about seven minutes, with breaks between, was spotted one to three times and never passed the
 * first alert level." Reproduced here before anything was changed (boldPilot.ts: eight dives, 2.5 m over the table
 * without stopping, 52 s apart; the real town), highest rung 0 to 3:
 *
 *   seed     7  1967  11  23  42
 *   seen     1     1   1   4   2
 *   rung     1     1   1   3   1
 */
import { describe, expect, it } from 'vitest';
import { boldLine, boldRun } from './boldPilot';
import { realTown } from './realtown';

const SEEDS = [7, 1967, 11, 23, 42];

describe('eight dives at the courier’s table (O-129)', () => {
  it('as it was: seen once or twice on most starts, and no further than the first rung', () => {
    const rows = SEEDS.map((s) => boldRun(realTown(), s));
    const all = rows.map(boldLine).join('\n');
    expect(rows.filter((r) => r.spotted <= 3 && r.peak <= 1).length, all).toBeGreaterThanOrEqual(4);
    expect(rows.every((r) => r.dives.length === 8), all).toBe(true);
  }, 600_000);
});
