/**
 * File 9 flown from the Dorothy May to the receipt with the player's inputs only (m9pilot.ts), on the real town with the
 * game's own jets and helicopter. Two starts here; all twenty of the review's with SEEDS=all (their figures are in
 * reports/agents/periscope.md). One who minds no light is found; one who stays put loses to the tide (m9.test.ts).
 */
import { describe, expect, it } from 'vitest';
import { fresh9, farewell, findHer, lead, play9, shot, watchman } from './m9pilot';
import { REVIEW_SEEDS } from './stranger';
import { remark } from '../../src/gull/game/story';

const SEEDS = process.env.SEEDS === 'all' ? REVIEW_SEEDS : [REVIEW_SEEDS[0]!, REVIEW_SEEDS[7]!];

describe('File 9, flown', () => {
  it.each(SEEDS)('seed %i: found, in, the lighter, and out, unseen, in eight to twelve minutes', (seed) => {
    const r = play9(seed);
    expect(r.ok, `${r.why}\n${r.p.log.slice(-12).join('\n')}`).toBe(true);
    expect(r.m.tally.incidents).toBe(0);
    expect(r.m.elapsed).toBeGreaterThan(480);
    expect(r.m.elapsed).toBeLessThan(720);
    expect(r.p.results!.outcome).toBe('complete');
    // (firstweek) The sheet says how this pilot took her past the lights, and pays for them.
    const how = ['She was sat on past the lights.', 'She was called to a stop for the lights.'].map((w) => remark('m9', w));
    expect(r.p.results!.remarks.filter((t) => how.includes(t)).length).toBe(1);
    expect(r.m.tally.saved + r.m.tally.passed).toBeGreaterThan(3);
    // A line is read at about 15 characters a second in the air: none over 140.
    for (const s of r.p.said) expect(s.replace(/^\d+ [^:]*: /, '').length, s).toBeLessThanOrEqual(140);
  }, 400_000);

  it('begun again at the lighter, and at the shot, it can be finished', () => {
    const a = fresh9(7, 'inside');
    expect(watchman(a)).toBe(true);
    expect(shot(a)).toBe(true);
    const b = fresh9(7, 'after');
    expect(lead(b)).toBe(true);
    expect(farewell(b)).toBe(true);
  }, 400_000);

  it('a pilot who minds no light has her found, and loses the file at the fourth', () => {
    const r = fresh9(REVIEW_SEEDS[3]!);
    expect(findHer(r)).toBe(true);
    lead(r, 'careless');
    expect(r.m.tally.incidents).toBeGreaterThan(1);
    expect(r.m.outcome).toBe('compromised');
    expect(r.m.lostTo).toBe('lights');
  }, 400_000);
});
