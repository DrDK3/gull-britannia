// (finder, Y-1) The eighth review's literal stranger in free flight, following the survey's pin and its prompts and
// nothing else, finds File 8 in the Old Battery: the survey leads from Bayard's Cove Fort to Dartmouth Castle and then
// to the battery's middle casemate, in at a gunport. Before, it found it on none of twenty starts in ten minutes; on the
// review's twenty seeds it now finds it on 19 (317 to 382 s: reports/agents/finder.md). Here five of them, of which
// four must find it within ten minutes, with the survey still what the stranger is doing. FINDER_SEEDS=all for twenty.
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { layFile, REVIEW_SEEDS, Stranger } from './stranger';

const CAP_S = 600;
const SEEDS = process.env.FINDER_SEEDS === 'all' ? REVIEW_SEEDS : REVIEW_SEEDS.slice(0, 5);

describe('the stranger in free flight', () => {
  it('finds File 8 by following the survey', () => {
    const out: string[] = [];
    let found = 0;
    for (const seed of SEEDS) {
      const { m } = layFile('free', { seed });
      const f = m as FreeFlight;
      const s = new Stranger(m);
      let at = -1;
      let pin: string | undefined;
      s.each = () => {
        if (at >= 0) return;
        if (f.passagesFound) at = m.elapsed;
        else pin = f.nextStation()?.id;
      };
      m.start();
      while (m.running && m.elapsed < CAP_S && at < 0) s.play(Math.min(CAP_S, m.elapsed + 5));
      if (at >= 0) {
        found++;
        // Found by following the survey: its pin was on the battery's station as the gull went in.
        expect(pin).toBe('old-battery');
      }
      out.push(`${seed}: ${at < 0 ? 'not found' : at.toFixed(0) + ' s'}, ${f.survey.count} stations, pin ${pin}`);
    }
    console.log(out.join('\n'));
    expect(found).toBeGreaterThanOrEqual(Math.ceil(SEEDS.length * 0.75));
  }, 3_600_000);
});
