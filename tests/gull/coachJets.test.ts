/**
 * (V-16, the fifth review) In free flight, while the jets' warning was up ("Jets up-river: go low"), the coach's prompt
 * said "Wind enough to kite. Turn to face it". Now every coach prompt is held while a warning or a pass is on
 * (Coach.jetsOn: the watch plate's cue), and comes back after.
 */
import { describe, expect, it } from 'vitest';
import { layFile, Stranger } from './stranger';

describe('the coach against the jets (V-16)', () => {
  it('free flight in a breeze, a pass forced: no prompt while the warning or the pass is on, prompts before and after', () => {
    const { m, jets } = layFile('free', { weather: 'breeze' });
    // handoff (middles): the stranger now does {call} when a prompt names it, so by 25 s it had done every lesson free
    // flight has; at 15 s the call and walk lessons are still to come when the pass is over.
    jets.nextAt = 15;
    const s = new Stranger(m);
    let cueSteps = 0;
    let shownUnderCue: string[] = [];
    let before = 0;
    let after = 0;
    let cueEnded = -1;
    s.each = () => {
      const cue = m.jets.cue();
      const p = s.coach.prompt()?.text;
      if (cue) {
        cueSteps++;
        if (p) shownUnderCue.push(`${m.elapsed.toFixed(1)} ${p}`);
      } else if (p) {
        if (cueSteps === 0) before++;
        else after++;
      }
      if (!cue && cueSteps > 0 && cueEnded < 0) cueEnded = m.elapsed;
    };
    s.play(90);
    shownUnderCue = [...new Set(shownUnderCue)];
    expect(cueSteps, 'the pass was forced and its warning shown').toBeGreaterThan(10 * 60);
    expect(shownUnderCue).toEqual([]);
    expect(before).toBeGreaterThan(0);
    expect(after, `nothing shown after the pass (it ended at ${cueEnded.toFixed(1)} s)`).toBeGreaterThan(0);
  }, 300_000);
});
