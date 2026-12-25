/**
 * (sitting2, D327) File 2 sat a second time, from the review's starts, on the real town. The pilot that knows it finishes
 * every start in 126 to 130 s with the glasses in the river (the first sitting's usual way is 77 to 81), and in about 207
 * with them left where they are, from behind the column; the literal stranger finishes most of them in about two
 * minutes. All twenty of each are in reports/agents/sitting2.md; every fourth is flown here, and two by the stranger.
 */
import { describe, expect, it } from 'vitest';
import { SECOND2, type Mission2 } from '../../src/gull/game/m2';
import { Narrator } from '../../src/gull/game/narrator';
import { SECOND } from '../../src/gull/game/story';
import { beginAgain2, theBlindEnd, theWatchedEnd, withoutGlasses } from './m2second';
import { REVIEW_SEEDS, Stranger, TAIL_S, layFile } from './stranger';

const STARTS = REVIEW_SEEDS.filter((_, i) => i % 4 === 0);
const lines = (id: string) => SECOND.m2!.radio.find((b) => b.id === id)!.lines.map((l) => l.text);

describe('File 2, second sitting, from the review’s starts', () => {
  it('is finished by a pilot that knows it, every time: the glasses, the river, the column, the hitches', () => {
    for (const seed of STARTS) {
      const { m, p } = withoutGlasses(seed);
      expect(p.results?.outcome, `${seed}: ${p.log.join('\n')}`).toBe('complete');
      expect(p.results!.sitting).toBe(2);
      expect(m.again!.gone, String(seed)).toBe(true);
      expect(m.again!.calls, String(seed)).toBe(0);
      expect(m.elapsed, String(seed)).toBeGreaterThan(115);
      expect(m.elapsed, String(seed)).toBeLessThan(180);
    }
  }, 600_000);

  it('is finished with the glasses let be, from the end nobody is looking at', () => {
    for (const seed of STARTS.slice(0, 2)) {
      const { m, p } = theBlindEnd(seed);
      expect(p.results?.outcome, `${seed}: ${p.log.join('\n')}`).toBe('complete');
      expect([m.again!.gone, m.again!.calls, m.brokenCount], String(seed)).toEqual([false, 0, 1]);
    }
  }, 300_000);

  it('answers the first sitting’s run with umbrellas, and what lands on them breaks nothing', () => {
    const { m, p } = theWatchedEnd(STARTS[0]!);
    expect(m.again!.calls).toBe(1);
    expect(m.brokenCount).toBe(0);
    // Nor is it counted as a pass that wants teaching.
    expect(m.passesMissed).toBe(0);
    expect(p.said.map((s) => s.text)).toContain(lines('m2.second.umbrellas')[0]);
  }, 200_000);

  it('is lost to the tide by a gull that does nothing, and says so', () => {
    const { m, p } = beginAgain2(STARTS[0]!);
    p.wait(SECOND2.launch + 20, () => !!p.results);
    expect([p.results?.outcome, m.lostTo]).toEqual(['compromised', 'tide']);
    expect(m.elapsed).toBeLessThan(SECOND2.launch + 10);
    expect(p.said.map((s) => s.text)).toContain(lines('m2.second.compromised')[0]);
    expect(p.results!.debrief).toBe(SECOND.m2!.debrief.compromised);
    expect(m.objectives.filter((o) => o.state === 'active' || o.state === 'hidden')).toEqual([]);
  }, 200_000);

  it('meets the literal stranger, who finishes, never stands long under one prompt, and reads the sheet in time', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[13]!]) {
      const { m } = layFile('m2', { seed, sitting: 2 });
      new Narrator(m).attach();
      const two = m as Mission2;
      const s = new Stranger(m);
      let last = '';
      let since = 0;
      let longest = 0;
      s.each = () => {
        const p = s.coach.prompt()?.text ?? '';
        if (p !== last) since = m.elapsed;
        last = p;
        if (!two.delivered && !two.lostTo) longest = Math.max(longest, m.elapsed - since);
      };
      s.play(400);
      expect(m.alert.peak, String(seed)).toBeGreaterThanOrEqual(1);
      expect(longest, `seed ${seed}`).toBeLessThan(25);
      expect(m.outcome, String(seed)).toBe(two.lostTo ? 'compromised' : 'complete');
      if (seed === REVIEW_SEEDS[0]) expect(two.delivered).toBe(true);
      if (two.delivered) expect(s.tail, `seed ${seed}: the tail`).toBeLessThanOrEqual(TAIL_S);
    }
  }, 400_000);
});
