/**
 * (B-27) Out of S-197's hatch with the wheel, late. "Go" is said while Borovsky's back has 3.2 s left, and his back is
 * about seven seconds in twenty: a player who loses a few seconds on the way is past the waiting place when an eye comes
 * back to the hatch. The screen then said "wait", in the hatch's mouth. A player who did as it said lost the file on the
 * ramp, or stood on the pipe's end with every man aboard looking at it until the clock ran out (met by agent glass's
 * emulated finger about as often as not; the same on a keyboard). Now the line says which way: on and out from the
 * ramp, back under the casing from the pipe's end.
 *
 * The player here walks while the screen says go, loses some seconds once on the way, and does what each line says.
 */
import { describe, expect, it } from 'vitest';
import { LETTER_WAIT_A, M4_WATER, OUT_WAIT_A, PIPE_END_A, type WayKey } from '../../src/gull/game/m4';
import { FRAME } from '../../src/gull/game/m4boat';
import { M4_STORY } from '../../src/gull/game/story';
import { fresh, homeWithTheWheel, inWithTheStores, takeTheWheel } from './m4pilot';

interface Went {
  out: boolean;
  running: boolean;
  said: Set<WayKey>;
  /** Told to wait while past the waiting place: the fault. */
  waitInTheOpen: number;
  seconds: number;
  spotted: number;
  /** Off her side, round her bow and home to Mrs Wimbush with the wheel. */
  delivered: boolean;
  trail: string;
}

function late(lost: number): Went {
  const f = fresh(1967);
  const { m, p } = f;
  expect(inWithTheStores(f) && takeTheWheel(f, true), p.log.slice(-3).join(' | ')).toBe(true);
  expect(p.alongPipes(LETTER_WAIT_A, 20)).toBe(true);
  expect(p.wait(60, () => m.letterKey() === 'letterChoice')).toBe(true);
  m.press('call');
  p.wait(2, () => m.letterKey() === 'letterAsked');
  expect(p.alongPipes(OUT_WAIT_A, 20)).toBe(true);
  // A whole back to start on, so that only the seconds lost on the way decide it.
  expect(p.wait(80, () => m.wayKey() === 'outGo' && m.backLeft() > 6)).toBe(true);
  const said = new Set<WayKey>();
  const t0 = m.elapsed;
  const spotted0 = m.stats.spotted;
  let waitInTheOpen = 0;
  let walking = true;
  let dawdled = false;
  let out = false;
  const tick = (fn: () => unknown) => {
    const before = m.elapsed;
    fn();
    if (m.elapsed === before) p.wait(0.1, () => false);
  };
  while (m.running && m.elapsed - t0 < 90) {
    const key = m.wayKey();
    if (key) said.add(key);
    if (key === 'outPort') {
      out = true;
      break;
    }
    if (key === 'outWait' || key === 'outSeen') {
      if (!m.onPipes() || p.local.a >= OUT_WAIT_A + 0.6) waitInTheOpen++;
    }
    if (key === 'outBack') {
      tick(() => p.alongPipes(OUT_WAIT_A, 0.1));
      continue;
    }
    if (key) walking = key === 'outGo' || key === 'outOn';
    if (walking && !dawdled && p.local.a > OUT_WAIT_A + 1.5) {
      dawdled = true;
      p.wait(lost, () => false);
      continue;
    }
    if (walking) tick(() => (p.local.a < PIPE_END_A - 0.5 && m.onPipes() ? p.alongPipes(PIPE_END_A - 0.2, 0.1) : p.walkTo(20.4, 0, 0.1, false, 0.3)));
    else p.wait(0.1, () => false);
  }
  const seconds = m.elapsed - t0;
  const spotted = m.stats.spotted - spotted0;
  const running = m.running;
  const delivered = out && p.stepOff(FRAME.heading(0.2, -1), 8, M4_WATER) && homeWithTheWheel(f) && m.delivered;
  return { out, running, said, waitInTheOpen, seconds, spotted, delivered, trail: p.log.slice(-3).join(' | ') };
}

describe('File 4, out by the hatch with the wheel, late (B-27)', () => {
  const LOST = [3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0];
  const went = new Map<number, Went>();
  for (const lost of LOST) {
    it(`${lost} s lost on the way: never told to wait in the hatch's mouth, and out with the file still running`, () => {
      const w = late(lost);
      went.set(lost, w);
      expect(w.waitInTheOpen, [...w.said].join(' ')).toBe(0);
      expect(w.running).toBe(true);
      expect(w.out, `${[...w.said].join(' ')} after ${w.seconds.toFixed(0)} s`).toBe(true);
      // At worst back under the casing for one more of his rounds.
      expect(w.seconds).toBeLessThan(45);
      // And whichever way it went, the wheel reaches Mrs Wimbush.
      expect(w.delivered, w.trail).toBe(true);
      // Whoever went back under the casing was not seen for it.
      if (w.said.has('outBack')) expect(w.spotted).toBe(0);
    });
  }

  it('both ways were met: on and out from the ramp, back under the casing from the pipe’s end', () => {
    const all = [...went.values()];
    expect(all.some((w) => w.said.has('outOn'))).toBe(true);
    expect(all.some((w) => w.said.has('outBack'))).toBe(true);
    expect(all.some((w) => !w.said.has('outOn') && !w.said.has('outBack'))).toBe(true);
  });

  it('each line names the one thing to do', () => {
    const T = M4_STORY.toasts!;
    expect(T.outBack).toContain('{forward}');
    expect(T.outOn).toContain('{forward}');
    expect(T.outBack).not.toMatch(/\bwait\b/i);
    expect(T.outOn).not.toMatch(/\bwait\b/i);
  });
});
