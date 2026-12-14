/**
 * File 7 flown end to end by a pilot with the player's inputs only (m7pilot.ts), on the real, baked town: the run in
 * over her bows and down the lane on several seeds; two passes that miss and the third with Gristle on the gun tub,
 * who was not asked; and the Wing asked from the start.
 */
import { describe, expect, it } from 'vitest';
import { Mode } from '../../src/gull/game/gull';
import { TEA_S } from '../../src/gull/game/m7';
import { M7_STORY } from '../../src/gull/game/story';
import { climbAndDrop, fresh, roundAgain, runIn, toTheEnd, type Run } from './m7pilot';

const line = (id: string, n = 0) => M7_STORY.radio.find((b) => b.id === id)!.lines[n]!.text;

function must(r: Run, ok: boolean, what: string): void {
  if (!ok) console.log(r.p.log.join('\n'));
  expect(ok, what).toBe(true);
}

describe('File 7, flown', () => {
  it.each([1967, 1, 2, 3, 4])('seed %i: in over her bows, down the lane, one on the ventilator on the first pass', (seed) => {
    const r = fresh(seed);
    const { m, p } = r;
    must(r, runIn(r), 'the run in');
    // All the way down the lane nothing bore and nothing was touched: it went under both booms on its wings.
    expect([...p.inLane], p.log.join('\n')).toEqual(['under']);
    expect(p.laneKnocks).toBe(0);
    expect(m.tally.bursts).toBe(0);
    expect(m.objectiveState('bows')).toBe('done');
    expect(m.objectiveState('side')).toBe('done');
    must(r, climbAndDrop(r), 'the drop');
    must(r, p.hold(3, {}, () => m.hit), 'the hit');
    expect(m.hitPass).toBe(1);
    expect(m.hitBlind).toBe(false);
    expect(m.hitAt).toBeLessThan(90);
    must(r, toTheEnd(r), 'the end');
    const res = p.results!;
    expect(res.outcome).toBe('complete');
    expect(['A+', 'A']).toContain(res.grade);
    expect(m.earned()).toEqual(expect.arrayContaining(['m7.tea', 'm7.first', 'm7.unassisted', 'm7.early']));
    // Off the wheelhouse at once, the opening is still being read on the way in: the word to climb is said at the
    // ladder all the same, and no lesson of the way in is said stale, after the hit.
    expect(p.said).toContain(line('m7.ladder'));
    const hitAt = p.said.indexOf(line('m7.hit', 1));
    expect(hitAt).toBeGreaterThan(0);
    for (const id of ['m7.arc', 'm7.lane', 'm7.side']) expect(p.said.indexOf(line(id)), id).toBeLessThan(hitAt);
    expect(p.said).toContain(line('m7.lead'));
    expect(p.said).not.toContain(line('m7.compromised'));
  });

  it('two passes that miss, round again under her side each time: on the third Gristle is on the tub, unasked', () => {
    const r = fresh(21);
    const { m, p } = r;
    for (let pass = 1; pass <= 2; pass++) {
      must(r, runIn(r), `run ${pass}`);
      expect(climbAndDrop(r, false)).toBe(false);
      must(r, roundAgain(r), `round again ${pass}`);
      expect(m.tally.missed, p.log.join('\n')).toBe(pass);
    }
    expect(m.unasked).toBe(false);
    // Mother has said how, and that the Wing may be asked.
    expect(p.said).toContain(line('m7.how'));
    must(r, runIn(r), 'run 3');
    expect(m.unasked).toBe(true);
    expect(m.asked).toBe(false);
    // He flies faster than the lead, and is sitting on the sights before the lead is at the ladder.
    expect(m.tubBlind, p.log.join('\n')).toBeGreaterThan(20);
    must(r, climbAndDrop(r), 'the drop');
    must(r, p.hold(3, {}, () => m.hit), 'the hit');
    expect(m.hitBlind).toBe(true);
    expect(m.hitPass).toBe(3);
    must(r, toTheEnd(r), 'the end');
    expect(p.results!.outcome).toBe('complete');
    expect(m.earned()).toEqual(expect.arrayContaining(['m7.tea', 'm7.unsignalled']));
    expect(m.earned()).not.toContain('m7.first');
    expect(m.earned()).not.toContain('m7.unassisted');
    expect(m.debriefText()).toBe(M7_STORY.debrief.alt![0]!.text);
    expect(m.elapsed).toBeLessThan(TEA_S);
    expect(m.gull.mode === Mode.Air || m.gull.mode === Mode.Ground || m.gull.mode === Mode.Water).toBe(true);
  });

  it('the Wing asked from the wheelhouse: Gristle is on the tub when the lead arrives, and says so', () => {
    const r = fresh(8);
    const { m, p } = r;
    m.signal();
    expect(m.asked).toBe(true);
    // A player who hears Mother out before leaving the wheelhouse has every lesson of the way in, in order.
    p.hold(40);
    expect(m.gristle.flying).toBe(false);
    must(r, runIn(r), 'the run in');
    const order = ['m7.rule', 'm7.arc', 'm7.lane', 'm7.side', 'm7.ladder'].map((id) => p.said.indexOf(line(id)));
    expect(order.every((i) => i >= 0), JSON.stringify(order)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // He left the lighter as the lead came in over her bows, and the tub is blind with time in hand.
    expect(m.tubBlind, p.log.join('\n')).toBeGreaterThan(20);
    must(r, climbAndDrop(r), 'the drop');
    must(r, p.hold(3, {}, () => m.hit), 'the hit');
    must(r, toTheEnd(r), 'the end');
    expect(m.hitBlind).toBe(true);
    expect(m.objectiveState('ask')).toBe('done');
    expect(m.earned()).toContain('m7.asked');
    expect(m.earned()).not.toContain('m7.unassisted');
    expect(p.said).toContain(line('m7.ask', 1));
    expect(p.results!.outcome).toBe('complete');
  });
});
