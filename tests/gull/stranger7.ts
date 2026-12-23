/**
 * (seventh, X-1) File 7 played whole by the literal stranger (stranger.ts, with the seventh review's trial reader at
 * the code wheel): the seventh review had it hosed off her deck about 132 times a run and compromised at eleven on 20
 * of 20 starts. Shared by strangerFinishes7a and 7b, ten starts each (one suite of twenty would be most of a CI job).
 */
import { expect } from 'vitest';
import { RADIO_BACKLOG_S } from '../../src/gull/app/messages';
import { TEA_S, type Mission7 } from '../../src/gull/game/m7';
import { Stranger, TAIL_S, layFile } from './stranger';

export interface Run7 {
  seed: number;
  outcome: string;
  hitAt: number;
  swept: number;
  chalked: number;
  /** Seconds before the hit with nothing on the prompt, the gull in the air or on her (the review's "no prompt"). */
  blank: number;
  worstWait: number;
  /** (homeward) When the lead was home on the Dorothy May (-1: never), cuffs by her galley's gulls, and the longest
   * stretch with nothing on the prompt between the hit and home. */
  homeAt: number;
  cuffed: number;
  blankHome: number;
}

export function strangerFile7(seed: number): Run7 {
  const { m } = layFile('m7', { seed });
  const m7 = m as Mission7;
  const s = new Stranger(m);
  let blank = 0;
  let stretch = 0;
  let blankHome = 0;
  s.each = () => {
    const none = !(s.coach.prompt()?.text ?? '');
    if (!m7.hit && none) blank += 1 / 60;
    stretch = m7.hit && m7.homeAt < 0 && !m.completed && none ? stretch + 1 / 60 : 0;
    blankHome = Math.max(blankHome, stretch);
  };
  m.start();
  while (m.running && m.elapsed < TEA_S + 5) s.play(Math.min(TEA_S + 5, m.elapsed + 5));
  const r = s.radio();
  const run: Run7 = { seed, outcome: m.outcome ?? 'running', hitAt: m7.hitAt, swept: m7.tally.swept, chalked: m7.tally.chalked, blank, worstWait: r.worstWait, homeAt: m7.homeAt, cuffed: m7.tally.cuffed, blankHome };
  const why = JSON.stringify(run);
  expect(m7.read, `${why}: the signal read`).toBe(true);
  expect(run.outcome, why).toBe('complete');
  expect(m7.hit, why).toBe(true);
  if (m.finished) expect(s.tail, `${why}: the tail`).toBeLessThanOrEqual(TAIL_S);
  // (homeward, D94) And home to the Dorothy May, past her galley's gulls, with the screen saying how all the way.
  expect(run.homeAt, `${why}: home`).toBeGreaterThan(0);
  expect(m7.objectiveState('home'), why).toBe('done');
  expect(run.blankHome, why).toBeLessThan(30);
  // Never the loop the review found: at most a few sweeps, never 132.
  expect(run.swept, why).toBeLessThanOrEqual(4);
  // The screen says what to do: before, 353 to 365 s of the 600 had no prompt at all.
  expect(run.blank, why).toBeLessThan(30);
  // The radio: never more than RADIO_BACKLOG_S of reading waiting, and no line that teaches behind colour.
  expect(run.worstWait, `${why}: ${r.worstWait.toFixed(1)} s waiting at ${r.worstAt.toFixed(1)} s`).toBeLessThanOrEqual(RADIO_BACKLOG_S);
  expect(r.teachBehind, why).toEqual([]);
  return run;
}
