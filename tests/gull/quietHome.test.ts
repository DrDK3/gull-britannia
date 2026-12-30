/**
 * (secondlook, row 21) File 1, the way home with the dispatch: how much Mother has to say between the theft and the
 * pot, over nine of the review’s twenty starts, with everything that flies and drives laid as the controller lays it
 * (`game.ts` layMovers) and the literal stranger at the controls (`stranger.ts`). In twenty-five seconds after the
 * theft she had five things to say: the sentry, a seaplane, a tank and its gun. The first sight of an aircraft or of
 * the tank waits for the pot (`Mission.quietSky`); the ranging shot, which is the way home's own, keeps its words.
 */
import { describe, expect, it } from 'vitest';
import { readingTime } from '../../src/gull/app/messages';
import { Helicopters } from '../../src/gull/game/helicopters';
import type { Mission1 } from '../../src/gull/game/m1';
import { SamPractice } from '../../src/gull/game/samPractice';
import { Seaplanes } from '../../src/gull/game/seaplanes';
import { layFile, REVIEW_SEEDS, Stranger } from './stranger';

/** The seaplane's visit, made to begin as the dispatch is taken: she comes when she comes, and that is the worst of it. */
function carry(seed: number, i: number) {
  const { m, jets } = layFile('m1', { seed, tankSeed: seed, jetsSeed: (0x1967 + seed * 0x9e3779b1) >>> 0 });
  const w = m.world;
  const heli = new Helicopters();
  const sea = new Seaplanes();
  const sam = new SamPractice((e, n) => w.groundAt(e, n));
  for (const d of [heli, sea, sam]) w.movers.add(d);
  heli.reset('m1', (seed * 7) >>> 0);
  sea.reset('m1', (seed * 17) >>> 0, 13.2, w.waterLevel);
  sam.reset('m1', (seed * 11) >>> 0);
  const m1 = m as Mission1;
  const s = new Stranger(m);
  let took = -1;
  let home = -1;
  let queued = 0;
  s.each = () => {
    if (took < 0 && m.objectiveState('dispatch') === 'done') {
      took = m.elapsed;
      // One start in three each: what was due anyway, the seaplane due now, the jets due now.
      if (i % 3 === 1) sea.nextAt = Math.min(sea.nextAt, 0);
      if (i % 3 === 2) jets.nextAt = Math.min(jets.nextAt, 0);
    }
    if (home < 0 && m1.delivered) home = m.elapsed;
    if (took >= 0 && home < 0) queued = Math.max(queued, s.bus.radioBacklog);
  };
  m.start();
  while (m.running && home < 0 && m.elapsed < 300) s.think();
  const lines = s.said.filter((x) => x.type === 'radio' && x.t >= took && x.t <= home);
  return { seed, took, home, lines, reading: lines.reduce((a, x) => a + readingTime(x.text), 0), queued };
}

describe('File 1: the way home is quiet (row 21)', () => {
  it('between the theft and the pot Mother says what the theft needs, and the ranging shot’s words, and no more', () => {
    const rows = REVIEW_SEEDS.slice(0, 9).map(carry);
    const log = rows.map((r) => `${r.seed}: ${r.took.toFixed(0)} to ${r.home.toFixed(0)} s, ${r.lines.length} lines, ${r.reading.toFixed(0)} s, ${r.queued.toFixed(0)} s waiting\n${r.lines.map((x) => `   ${(x.t - r.took).toFixed(0)} ${x.who}: ${x.text}`).join('\n')}`).join('\n');
    for (const r of rows) expect(r.home, log).toBeGreaterThan(0);
    expect(Math.max(...rows.map((r) => r.lines.length)), log).toBeLessThanOrEqual(4);
    // (Before: 4 to 7 lines, 28 to 50 s of reading.)
    expect(rows.reduce((a, r) => a + r.lines.length, 0) / rows.length, log).toBeLessThanOrEqual(4);
    expect(rows.flatMap((r) => r.lines).filter((x) => /seaplane|Aircraft|folk ensemble|wondering about|has noticed it/.test(x.text)), log).toEqual([]);
  }, 900_000);
});
