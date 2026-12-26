/**
 * (edge) Nobody of the street stands in the tide (src/render/period/crowd.ts keepAboveTide), on the real town, both
 * presets: nobody standing, sitting or queueing is on ground under QUEUE_DRY_ODN where the tide reaches; only those who
 * were are moved, the queues whole and in order; no bench moves, and nobody is taken away.
 */
import { describe, expect, it } from 'vitest';
import { drawnFootInput, realTownData } from '../fabric/realData';
import { keepAboveTide } from '../../src/render/period/crowd';
import { QUEUE_DRY_ODN } from '../../src/render/period/street';
import type { StreetLife } from '../../src/render/population';
import { realTown } from './realtown';
import { streetOf } from './sceneryPlans';

const w = realTown();
const foot = drawnFootInput(realTownData());
const settle = (s: StreetLife) => s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : foot(e, n)));
const plans = (['high', 'low'] as const).map((detail) => {
  // The same street without the rule: where everybody was planned.
  const was = streetOf(detail);
  (was as unknown as { placing?: unknown }).placing = undefined;
  settle(was);
  const s = streetOf(detail);
  settle(s);
  return { detail, s, was: was.peoplePlan().standing, now: s.peoplePlan().standing, benches: [was, s].map((x) => JSON.stringify((x.fixed.getObjectByName('benches') as unknown as { instanceMatrix: { array: ArrayLike<number> } }).instanceMatrix.array)) };
});
const wet = (p: { e: number; n: number; h: number; floating: boolean }) => !p.floating && p.h < QUEUE_DRY_ODN && w.tideReaches(p.e, p.n);

describe('nobody stands in the tide', () => {
  it.each(plans)('$detail: everybody is dry at the highest water, and stands on what is drawn', ({ s, was, now }) => {
    expect(was.filter(wet).length).toBeGreaterThan(10);
    expect(now.filter(wet).map((p) => [p.e, p.n, p.h])).toEqual([]);
    expect(s.fromTide.left).toBe(0);
    expect(now.length).toBe(was.length);
    now.forEach((p, i) => {
      if (p.e === was[i]!.e && p.n === was[i]!.n) return;
      const drawn = w.cellSizeAt(p.e, p.n) <= 0.5 ? w.footAt(p.e, p.n) : foot(p.e, p.n)!;
      expect(Math.abs(p.h - drawn)).toBeLessThan(0.01);
      now.forEach((q, j) => j !== i && !(p.queue && q.queue) && expect(Math.hypot(p.e - q.e, p.n - q.n), `${i} and ${j}`).toBeGreaterThan(0.55));
    });
  });

  it.each(plans)('$detail: only those who were wet move, or are of a queue with one who was; no bench moves', ({ was, now, benches }) => {
    expect(benches[1]).toBe(benches[0]);
    const moved = was.flatMap((p, i) => (p.e !== now[i]!.e || p.n !== now[i]!.n || p.h !== now[i]!.h ? [i] : []));
    for (const i of moved) {
      const p = was[i]!;
      expect(Math.hypot(now[i]!.e - p.e, now[i]!.n - p.n)).toBeLessThan(4);
      if (!p.queue) expect(wet(p), `${i}`).toBe(true);
      else expect(was.some((q) => q.queue && wet(q) && Math.hypot(q.e - p.e, q.n - p.n) < 10), `${i}`).toBe(true);
    }
    // A queue keeps its shape: everyone as far from the one before as they were.
    for (const i of moved) if (was[i]!.queue && moved.includes(i + 1) && was[i + 1]!.queue) {
      expect(Math.hypot(now[i + 1]!.e - now[i]!.e, now[i + 1]!.n - now[i]!.n)).toBeCloseTo(Math.hypot(was[i + 1]!.e - was[i]!.e, was[i + 1]!.n - was[i]!.n), 6);
    }
  });

  it('is the same on both presets', () => {
    expect(plans[1]!.now).toEqual(plans[0]!.now);
  });

  it('leaves alone those afloat, on a deck, above the level or where no tide comes, and says who has nowhere to go', () => {
    const at = (e: number, y: number, more = {}) => ({ e, n: 0, y, group: e, facing: 0, ...more });
    const people = [at(0, 1), at(20, 1, { floating: true }), at(40, 1), at(60, 3), at(80, 1), at(100, 1)];
    const cup = { e: 0.1, n: 0, y: 1, yaw: 0, group: 0 };
    const got = keepAboveTide(people, [cup], {
      level: 2.5,
      tidal: (e) => e < 70,
      onDeck: (e) => e > 35 && e < 45,
      foot: (e) => (e < -1 ? 3 : 1),
      standAt: () => true,
      clear: () => true,
    });
    expect(got.moved).toEqual([people[0]]);
    expect(people[0]!.e).toBeLessThan(-1);
    expect(people[0]!.y).toBe(3);
    expect(cup.e - people[0]!.e).toBeCloseTo(0.1);
    expect(cup.y).toBe(3);
    expect(got.left).toEqual([]);
    expect(keepAboveTide([at(0, 1)], [], { level: 2.5, tidal: () => true, onDeck: () => false, foot: () => 1, standAt: () => true, clear: () => true }).left.length).toBe(1);
  });
});
