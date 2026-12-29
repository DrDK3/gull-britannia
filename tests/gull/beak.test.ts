/**
 * (landfall, O-128 1b) Snatching: a miss is answered, the thing itself is marked, and a second quick press never sets
 * down what the first one took. Through the player's own devices (InputMap), on the stand-in town.
 */
import { describe, expect, it } from 'vitest';
import { InputMap, touchCode, type InputProfile } from '../../src/gull/app/input';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Item } from '../../src/gull/game/items';
import { MARK_NEAR_M, MISS_GAP_S, SET_DOWN_AFTER_S, itemToMark, meansSetDown, missWords, wayTo } from '../../src/gull/game/miss';
import type { Mission } from '../../src/gull/game/mission';
import { Mission1 } from '../../src/gull/game/m1';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';

const DT = 1 / 60;

/** File 1 with its lessons skipped, everybody sent home, and the gull on its feet `off` metres south of a chip. */
function beside(off: number): { m: Mission; it: Item; run: (s: number) => void; toasts: string[]; sounds: string[] } {
  const m = new Mission1(m1World(), 7).init();
  m.skipTutorial();
  m.start();
  m.guards.length = 0;
  const it = m.items.find((x) => x.isFood && x.isGrabbable())!;
  const at = v3(-310, 330, 0);
  for (const o of [...m.items]) if (o !== it) m.items.splice(m.items.indexOf(o), 1);
  const h = m.world.groundAt(at.e, at.n);
  it.pos = v3(at.e, at.n, h + 0.1);
  m.gull.spawn(v3(at.e, at.n - off, h + 0.35), 0, 0);
  m.gull.setMode(Mode.Ground);
  const toasts: string[] = [];
  const sounds: string[] = [];
  const run = (s: number) => {
    for (let i = 0; i < Math.round(s / DT); i++) {
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) {
        if (e.type === 'toast') toasts.push(e.text);
        if (e.type === 'sfx') sounds.push(e.name);
      }
    }
  };
  run(0.1);
  toasts.length = sounds.length = 0;
  return { m, it, run, toasts, sounds };
}

/** The same press on each of the five ways to fly: which physical thing it is, and what must be bound first. */
const HANDS: { who: InputProfile; code: string; bind?: true }[] = [
  { who: 'keys', code: 'KeyE' },
  { who: 'mouse', code: 'KeyE' },
  { who: 'mouse', code: 'Mouse2', bind: true },
  { who: 'trackpad', code: 'KeyE' },
  { who: 'pad', code: 'Pad2' },
  { who: 'touch', code: touchCode('interact') },
];

describe('the beak, on every way to fly', () => {
  for (const { who, code, bind } of HANDS) {
    const hand = () => {
      const input = new InputMap();
      input.profile = who;
      if (bind) input.bind('interact', 'keys', 1, code);
      return (m: Mission) => {
        const ids = input.press(code);
        input.release(code);
        expect(ids).toContain('interact');
        m.press('interact');
      };
    };

    it(`${who} (${code}): a press with nothing in reach is answered, once a second at most, and the word says how far and which way`, () => {
      const { m, run, toasts, sounds } = beside(4);
      const tap = hand();
      tap(m);
      expect(m.gull.peckTimer, 'the bird answers at once').toBeGreaterThan(0);
      run(0.6);
      expect(sounds.filter((x) => x === 'snap')).toHaveLength(1);
      expect(toasts).toHaveLength(1);
      expect(toasts[0]).toMatch(/^Out of reach: .+, 4 m ahead\.$/);
      // Hammered for two seconds: no more than one answer a second, and no second word so soon.
      for (let i = 0; i < 10; i++) {
        tap(m);
        run(0.2);
      }
      expect(sounds.filter((x) => x === 'snap').length).toBeLessThanOrEqual(1 + Math.ceil(2.6 / MISS_GAP_S));
      expect(toasts).toHaveLength(1);
    });

    it(`${who} (${code}): the short buffer is kept, and a press that comes good says nothing of a miss`, () => {
      const { m, it: chip, run, toasts, sounds } = beside(2.2);
      const tap = hand();
      tap(m);
      run(0.15);
      m.gull.pos = v3(chip.pos.e, chip.pos.n - 1, m.gull.pos.h);
      run(0.5);
      expect(m.beak).toBe(chip);
      expect(sounds).not.toContain('snap');
      expect(toasts.join()).toMatch(/Snatched/);
    });

    it(`${who} (${code}): two and three quick presses leave it in the beak; a press a second later sets it down`, () => {
      for (const gap of [0.05, 0.12, 0.2, 0.3]) {
        const { m, it: chip, run } = beside(1);
        const tap = hand();
        tap(m);
        for (let i = 0; i < 6; i++) {
          run(gap);
          tap(m);
          expect(m.beak, `press ${i + 2}, ${gap} s apart`).toBe(chip);
        }
        run(SET_DOWN_AFTER_S);
        tap(m);
        expect(m.beak, 'a deliberate press').toBeUndefined();
      }
    });
  }
});

describe('what a miss says, and what is marked', () => {
  it('gives the way from where the gull looks', () => {
    const o = v3(0, 0, 0);
    expect(wayTo(o, 0, v3(0, 5, 0))).toBe('ahead');
    expect(wayTo(o, 0, v3(-5, 0, 0))).toBe('to your left');
    expect(wayTo(o, 0, v3(5, 0, 0))).toBe('to your right');
    expect(wayTo(o, Math.PI, v3(0, 5, 0))).toBe('behind you');
    expect(wayTo(o, 0, v3(0, 1, 5))).toBe('above you');
    expect(wayTo(o, 0, v3(0, 1, -5))).toBe('below you');
  });

  it('says only that nothing is there when nothing is, and nothing of the thing just put down', () => {
    const far = beside(60);
    expect(missWords(far.m)).toBe('Nothing in reach.');
    const { m, run, toasts } = beside(1);
    m.press('interact');
    run(1);
    m.press('interact');
    toasts.length = 0;
    run(0.45);
    m.press('interact');
    run(0.6);
    expect(toasts.filter((t) => /reach/.test(t))).toEqual([]);
  });

  it('tells a second thought from a second tap', () => {
    expect(meansSetDown(0.3, 0.3)).toBe(false);
    expect(meansSetDown(5, 0.2)).toBe(false);
    expect(meansSetDown(0.6, 0.6)).toBe(false);
    expect(meansSetDown(1, 1)).toBe(true);
  });

  it('marks the thing itself inside the marker\u2019s own gap, open till a press would take it, and never with a full beak', () => {
    const { m, it: chip, run } = beside(MARK_NEAR_M + 2);
    expect(itemToMark(m)).toBeUndefined();
    m.gull.pos = v3(chip.pos.e, chip.pos.n - 4, m.gull.pos.h);
    expect(itemToMark(m)).toEqual({ item: chip, reach: false });
    m.gull.pos = v3(chip.pos.e, chip.pos.n - 1, m.gull.pos.h);
    expect(itemToMark(m)).toEqual({ item: chip, reach: true });
    // In danger, lunch out of reach is not pointed at; what is in reach still is.
    m.danger.on = true;
    expect(itemToMark(m)?.reach).toBe(true);
    m.gull.pos = v3(chip.pos.e, chip.pos.n - 4, m.gull.pos.h);
    expect(itemToMark(m)).toBeUndefined();
    m.danger.on = false;
    m.gull.pos = v3(chip.pos.e, chip.pos.n - 1, m.gull.pos.h);
    m.press('interact');
    run(0.1);
    expect(m.beak).toBe(chip);
    expect(itemToMark(m)).toBeUndefined();
  });
});
