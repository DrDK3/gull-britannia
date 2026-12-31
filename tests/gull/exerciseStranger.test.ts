/**
 * The exercise after File 2, flown by somebody who has done two files: the literal stranger (stranger.ts), who does what
 * the screen says and no more, with a mouse, with the slowest trackpad and by thumb (thumb.ts).
 */
import { describe, expect, it } from 'vitest';
import { EXERCISE_ID, type Exercise } from '../../src/gull/game/exercise';
import { layFile, REVIEW_SEEDS, Stranger, TRACKPAD_TURN } from './stranger';
import { flyByThumb } from './thumb';

/** Four seeds with a mouse, two with the slowest hand the game allows. */
describe('the literal stranger, after File 2', () => {
  it.each([1, 2, 3, 4, 5, 6])('seed %i: does what the screen says, and qualifies', (seed) => {
    const { m } = layFile(EXERCISE_ID, { seed });
    const x = m as Exercise;
    const s = new Stranger(m);
    if (seed > 4) s.turn = TRACKPAD_TURN;
    let blank = 0;
    let worstBlank = 0;
    s.each = () => {
      const none = !(s.coach.prompt()?.text ?? '') && !m.completed;
      blank = none ? blank + 1 / 60 : 0;
      worstBlank = Math.max(worstBlank, blank);
    };
    m.start();
    while (m.running && m.elapsed < 240) s.play(m.elapsed + 5);
    const r = s.radio();
    const why = JSON.stringify({ seed, t: m.elapsed, r: x.result && { ...x.result, log: x.log.entries.map((e) => `${e.t.toFixed(0)} ${e.what}`) }, wait: r.worstWait, worstBlank });
    expect(x.result, why).toBeTruthy();
    expect(x.result!.time, why).toBeLessThan(180);
    // The screen takes it down the lane: nobody who does as he is told goes round the outside.
    expect(x.result!.grade, why).not.toBe('route');
    expect(worstBlank, why).toBeLessThan(6);
    expect(r.worstWait, why).toBeLessThan(12);
    expect(r.teachBehind, why).toEqual([]);
  });
});

describe('by thumb, after File 2', () => {
  // (As touchFiles*.test.ts: half as long again as the slowest keyboard's stranger, at the most.)
  it.each(REVIEW_SEEDS.slice(0, 4))('seed %i: is finished with the buttons that are there', (seed) => {
    const r = flyByThumb(EXERCISE_ID, seed, 90, 1);
    expect(r.outcome, JSON.stringify(r)).toBe('complete');
    expect([r.asked, r.missing], JSON.stringify(r)).toEqual([[], []]);
  });
});
