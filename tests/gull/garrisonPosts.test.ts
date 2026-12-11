/**
 * Round "garrison" (owner O-6: "the station and submarine to be well defended"): the guards' posts at Dartmouth
 * station, S-197's berth and Kingswear station (src/render/dressing/plan.ts GARRISON_POSTS). Each is placed where it
 * was asked for, on dry, open ground off the carriageway; clear of the files' own ground; and at Kingswear clear of the
 * railway's envelope (2.5 m from a track's centre line, the buffers and the crossover).
 */
import { describe, expect, it } from 'vitest';
import { GARRISON_POSTS, planDressing } from '../../src/render/dressing/plan';
import { KEEP_CLEAR } from '../../src/render/period/street';
import { dressingInput, realTownData } from '../fabric/realData';
import { FIXED_AFLOAT_1967 } from '../../src/gull/view/river1967';
import { S197_TRACK } from '../../src/gull/game/m6route';
import { FRAME } from '../../src/gull/game/m4boat';

/** The railway's envelope at Kingswear (agent trains): lines to keep 2.5 m from, as (e, n) pairs. */
const TRACKS: readonly (readonly [number, number, number, number])[] = [
  // The running line north from the buffers, the crossover.
  [20.9, 72.3, 68.8, 104.4],
  [68.8, 104.4, 103.7, 131.4],
];

function toSeg(e: number, n: number, [ae, an, be, bn]: readonly [number, number, number, number]): number {
  const le = be - ae;
  const ln = bn - an;
  const t = Math.max(0, Math.min(1, ((e - ae) * le + (n - an) * ln) / (le * le + ln * ln)));
  return Math.hypot(e - ae - t * le, n - an - t * ln);
}

describe('the guards’ posts', () => {
  const plan = planDressing(dressingInput(realTownData()));
  const ours = plan.pieces.filter((p) => GARRISON_POSTS.some(([kind, e, n, , face]) => kind === p.kind && face === p.face && Math.hypot(p.e - e, p.n - n) < 8));

  it('places every piece asked for, near where it was asked', () => {
    const missed = plan.missed.filter((m) => GARRISON_POSTS.some(([, e, n]) => Math.hypot(m.e - e, m.n - n) < 0.01));
    expect(missed.map((m) => `${m.why} (${m.e}, ${m.n})`)).toEqual([]);
    expect(ours).toHaveLength(GARRISON_POSTS.length);
    for (const [kind, e, n] of GARRISON_POSTS) {
      expect(ours.some((p) => p.kind === kind && Math.hypot(p.e - e, p.n - n) < 8), `${kind} (${e}, ${n})`).toBe(true);
    }
  });

  it('keeps off the files’ own ground and the railway', () => {
    for (const p of ours) {
      for (const k of KEEP_CLEAR) expect(Math.hypot(p.e - k.e, p.n - k.n), `${p.kind} (${p.e.toFixed(1)}, ${p.n.toFixed(1)}): ${k.why}`).toBeGreaterThan(k.r + 2);
      if (p.e > -50 && p.n < 300) for (const t of TRACKS) expect(toSeg(p.e, p.n, t), `${p.kind} by the line`).toBeGreaterThan(2.5 + 2);
    }
  });

  it('lays the boom and the picket boat off S-197’s berth: in sight of her, clear of her way out (File 6) and of File 4’s ground', () => {
    const boats = FIXED_AFLOAT_1967.filter((b) => b.kind === 'boom' || b.kind === 'picket');
    expect(boats.map((b) => b.kind).sort()).toEqual(['boom', 'picket']);
    const berth = FRAME.at(0, 0);
    for (const b of boats) {
      const fe = Math.sin(b.heading);
      const fn = Math.cos(b.heading);
      for (let a = -b.length / 2; a <= b.length / 2; a += 1) {
        for (const c of [-b.beam / 2, b.beam / 2]) {
          const e = b.e + fe * a + fn * c;
          const n = b.n + fn * a - fe * c;
          // S-197 is 4 m in the beam: her way out keeps 10 m off ours, and her berth more than 20 m.
          expect(Math.abs(S197_TRACK.locate(e, n).off), `${b.id} at (${e.toFixed(1)}, ${n.toFixed(1)})`).toBeGreaterThan(10);
          for (const k of KEEP_CLEAR) expect(Math.hypot(e - k.e, n - k.n), `${b.id}: ${k.why}`).toBeGreaterThan(k.r);
        }
      }
      expect(Math.hypot(b.e - berth.e, b.n - berth.n)).toBeLessThan(60);
    }
  });
});
