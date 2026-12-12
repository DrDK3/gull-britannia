/**
 * The deckchairs in the Gardens and who sits in them (owner, 12 December 2026: "please check the people on deckchairs
 * in the park"). The chair was drawn back to front and its sitter lay across the frame. One side view is now both
 * (src/render/sitting.ts): here the chair is held the right way round as it is drawn, and the sitter to the chair:
 * bottom in the sling's hollow, back along the canvas, knees over the front bar, feet on the grass, hands in the lap.
 */
import { describe, expect, it } from 'vitest';
import { drawnPiece } from '../../src/render/dressing/build';
import { LEG } from '../../src/render/gait';
import { PERSON } from '../../src/render/people';
import { DECKCHAIR, LOUNGE, SIT, slingAt } from '../../src/render/sitting';

type P2 = readonly [number, number];
/** A hanging limb of length `l` turned forward by `a` from a joint: the figure's and the chair's front is -z. */
const hang = (from: P2, l: number, a: number): P2 => [from[0] - l * Math.sin(a), from[1] - l * Math.cos(a)];
/** The distance from a point to the line through two others. */
const off = (p: P2, a: P2, b: P2) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);

describe('a deckchair', () => {
  it('is drawn the right way round: its back behind its seat, its front bar low before it, its feet on the grass', () => {
    // One chair at the origin on level ground, facing north (the scene's -z).
    for (const low of [false, true]) {
      const pos = drawnPiece({ kind: 'deckchair', e: 0, n: 0, yaw: 0, h: 0, v: 0 }, low);
      let top = [0, -1, 0];
      let minY = 9;
      let front = 9;
      let back = -9;
      for (let i = 0; i < pos.length; i += 3) {
        const [x, y, z] = [pos[i]!, pos[i + 1]!, pos[i + 2]!];
        if (y > top[1]!) top = [x, y, z];
        minY = Math.min(minY, y);
        front = Math.min(front, z);
        back = Math.max(back, z);
        expect(Math.abs(x)).toBeLessThan(0.36);
      }
      // The highest of it is the top bar, behind (south of) the chair's middle; nothing is under the grass.
      expect(top[1]!).toBeGreaterThan(1.0);
      expect(top[1]!).toBeLessThan(1.2);
      expect(top[2]!).toBeGreaterThan(0.5);
      expect(minY).toBeGreaterThan(-0.03);
      expect(front).toBeLessThan(-0.3);
      expect(back).toBeLessThan(0.7);
      // Turned to face east, its back is to the west.
      const east = drawnPiece({ kind: 'deckchair', e: 0, n: 0, yaw: Math.PI / 2, h: 0, v: 1 }, low);
      let topE = [0, -1, 0];
      for (let i = 0; i < east.length; i += 3) if (east[i + 1]! > topE[1]!) topE = [east[i]!, east[i + 1]!, east[i + 2]!];
      expect(topE[0]!).toBeLessThan(-0.5);
      expect(pos.length / 9).toBeLessThanOrEqual(low ? 140 : 190);
    }
  });

  it('has a sling that hangs from the top bar to the front bar with a hollow between, on frames that cross', () => {
    const D = DECKCHAIR;
    expect(D.top[0]).toBeGreaterThan(D.back[0]);
    expect(D.back[0]).toBeGreaterThan(D.low[0]);
    expect(D.low[0]).toBeGreaterThan(D.front[0]);
    expect(D.low[1]).toBeLessThan(D.front[1] - 0.05);
    expect(D.low[1]).toBeLessThan(D.back[1] - 0.05);
    expect(D.frontFoot[0]).toBeLessThan(D.front[0]);
    expect(D.backFoot[0]).toBeGreaterThan(D.back[0]);
    expect(slingAt(D.low[0])).toBeCloseTo(D.low[1], 6);
    expect(slingAt(D.top[0])).toBeCloseTo(D.top[1], 6);
    // The canvas is about a metre and a half from bar to bar, and the back lies 25 to 35 degrees off upright.
    const len = Math.hypot(D.top[0] - D.back[0], D.top[1] - D.back[1]) + Math.hypot(D.back[0] - D.low[0], D.back[1] - D.low[1]) + Math.hypot(D.low[0] - D.front[0], D.low[1] - D.front[1]);
    expect(len).toBeGreaterThan(1.2);
    expect(len).toBeLessThan(1.6);
    expect((LOUNGE.back * 180) / Math.PI).toBeGreaterThan(25);
    expect((LOUNGE.back * 180) / Math.PI).toBeLessThan(35);
  });
});

describe('the sitter in a deckchair', () => {
  const D = DECKCHAIR;
  const hip: P2 = [LOUNGE.origin, LOUNGE.hipY];
  // The trunk turns about the waist, 8 cm above the hips (src/render/people.ts: 0.95 m standing).
  const waist: P2 = [hip[0], hip[1] + (0.95 - PERSON.hipY)];
  const up = (l: number): P2 => [waist[0] + l * Math.sin(LOUNGE.back), waist[1] + l * Math.cos(LOUNGE.back)];
  const shoulder = up(PERSON.shoulderY - 0.95);

  it('has the bottom in the hollow and the back along the canvas, the head on it under the top bar', () => {
    // The seat of the trousers is about 8.5 cm under the hip joint.
    expect(Math.abs(hip[1] - 0.085 - slingAt(hip[0]))).toBeLessThan(0.035);
    // The back of a jacket is 11 cm behind the spine's line: the shoulders are that far off the canvas, give or take.
    const gap = off(shoulder, D.back, D.top);
    expect(gap).toBeGreaterThan(0.08);
    expect(gap).toBeLessThan(0.15);
    const head = up(1.575 - 0.95);
    expect(head[1]).toBeLessThan(D.top[1] + 0.05);
    expect(off(head, D.back, D.top)).toBeLessThan(0.2);
  });

  it('has the knees over the front bar, the thighs on the canvas and both feet flat on the grass', () => {
    for (const i of [0, 1] as const) {
      const knee = hang(hip, LEG.link, LOUNGE.thigh[i]);
      const ankle = hang(knee, LEG.link, LOUNGE.thigh[i] + LOUNGE.knee[i]);
      // Over the bar, within a hand's breadth, and resting on it rather than through it.
      expect(Math.abs(knee[0] - D.front[0])).toBeLessThan(0.07);
      expect(knee[1] - 0.06).toBeGreaterThan(D.front[1] - 0.03);
      expect(knee[1] - 0.06).toBeLessThan(D.front[1] + 0.05);
      // Half-way along, the thigh (7 cm thick below its middle) lies on the canvas.
      const mid: P2 = [(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2];
      expect(mid[1] - 0.07 - slingAt(mid[0])).toBeGreaterThan(-0.03);
      expect(mid[1] - 0.07 - slingAt(mid[0])).toBeLessThan(0.05);
      // The foot: its ankle at an ankle's height, ahead of the knee, its sole level.
      expect(ankle[1]).toBeCloseTo(LEG.ankle, 3);
      expect(ankle[0]).toBeLessThan(knee[0] - 0.1);
      expect(LOUNGE.thigh[i] + LOUNGE.knee[i] + LOUNGE.foot[i]).toBeCloseTo(0, 6);
      // The knee bends the way knees do.
      expect(LOUNGE.knee[i]).toBeLessThan(-0.6);
    }
    expect(LOUNGE.thigh[0]).not.toBe(LOUNGE.thigh[1]);
  });

  it('has the hands in the lap', () => {
    // The arm hangs from the shoulder along the trunk, turned forward by its own angle; the forearm by the elbow's more.
    const elbow = hang(shoulder, PERSON.shoulderY - LEG.elbow, LOUNGE.back + LOUNGE.arm);
    const hand = hang(elbow, LEG.elbow - 0.82, LOUNGE.back + LOUNGE.arm + LOUNGE.elbow);
    const knee = hang(hip, LEG.link, LOUNGE.thigh[0]);
    const t = (hip[0] - hand[0]) / (hip[0] - knee[0]);
    expect(t).toBeGreaterThan(0.2);
    expect(t).toBeLessThan(0.9);
    const thighTop = hip[1] + t * (knee[1] - hip[1]) + 0.07;
    // The hand is a ball of 4 cm: its underside on the thigh, to a finger's breadth.
    expect(hand[1] - 0.04 - thighTop).toBeGreaterThan(-0.03);
    expect(hand[1] - 0.04 - thighTop).toBeLessThan(0.05);
  });
});

describe('the sitter on a bench', () => {
  it('has the thighs along the seat and the feet flat on the ground ahead of the knees', () => {
    const hip: P2 = [0, SIT.hipY];
    const knee = hang(hip, LEG.link, SIT.thigh);
    const ankle = hang(knee, LEG.link, SIT.thigh + SIT.knee);
    expect(Math.abs(knee[1] - hip[1])).toBeLessThan(0.05);
    expect(ankle[1]).toBeCloseTo(LEG.ankle, 3);
    expect(ankle[0]).toBeLessThan(knee[0] - 0.1);
    expect(SIT.thigh + SIT.knee + SIT.foot).toBeCloseTo(0, 6);
    expect(SIT.hipY).toBe(PERSON.seatY);
  });
});
