/**
 * File 7's walk-in, the reading of a signal from a gull (src/gull/game/decode.ts, story/m7decode.ts): the wheel has
 * one right setting and it is the one that begins with tea; each word's four scraps hold its meaning once; a wrong
 * scrap is struck out and answered; Mother will do any step, and it is counted; and the same seed is the same puzzle.
 */
import { describe, expect, it } from 'vitest';
import { Decoder, WHEEL_N, morseOf, shiftText } from '../../src/gull/game/decode';
import { M7_DECODE } from '../../src/gull/game/story/m7decode';

const SEEDS = [1967, 1, 2, 3, 4, 5, 7, 11, 42, 99, 1234, 31337, 65535, 100000, 2 ** 31 - 1];
const READ = 'Tea at eleven. Her bows are blind. Port side, under the booms. The ladder. Above it, the galley’s ventilator. One samovar. I ask asylum. Chips.';

/** The place of the right scrap among the four for the word in hand. */
const right = (d: Decoder): number => {
  const v = d.view();
  return v.word!.options.findIndex((o) => o.text === M7_DECODE.words[v.index]!.en);
};

describe('the wheel', () => {
  it('moves letters along the alphabet and round it, and leaves the rest', () => {
    expect(shiftText('CHAI V ODINNADTSAT.', 3)).toBe('FKDL Y RGLQQDGWVDW.');
    expect(shiftText('XYZ, ABC', 3)).toBe('ABC, DEF');
    expect(shiftText(shiftText(M7_DECODE.plain, 17), -17)).toBe(M7_DECODE.plain);
    expect(morseOf('CHAI')).toBe('-.-. .... .- ..');
  });

  it('what he tapped is capitals, stops and commas only, and begins with the crib once deciphered', () => {
    expect(M7_DECODE.plain).toMatch(/^[A-Z ,.]+$/);
    expect(M7_DECODE.plain.startsWith(`${M7_DECODE.crib} `)).toBe(true);
  });

  it.each(SEEDS)('seed %i: one setting of twenty-six reads as Russian, and it is not where the wheel stands', (seed) => {
    const d = new Decoder(seed);
    expect(d.key).toBeGreaterThanOrEqual(3);
    expect(d.key).toBeLessThanOrEqual(22);
    expect(d.tapped).not.toBe(M7_DECODE.plain);
    const cribs = [];
    for (let s = 0; s < WHEEL_N; s++) if (d.reads(s).startsWith(`${M7_DECODE.crib} `)) cribs.push(s);
    expect(cribs).toEqual([d.key]);
    expect(d.reads(d.key)).toBe(M7_DECODE.plain);
    expect(d.view().crib).toBe(false);
  });

  it('turns both ways and round; set anywhere but tea it stays a wheel and Mother says so', () => {
    const d = new Decoder(1967);
    d.turn(-1);
    expect(d.setting).toBe(WHEEL_N - 1);
    d.turn(2);
    expect(d.setting).toBe(1);
    expect(d.view().remark.who).toBe('mother');
    expect(M7_DECODE.wheel.no).toContain(d.view().remark.text);
    expect(d.set()).toBe(false);
    expect(d.stage).toBe('wheel');
    expect(d.misses).toBe(1);
    expect(d.view().remark.text).toBe(M7_DECODE.wheel.notYet);
    d.turnTo(d.key);
    expect(d.view().crib).toBe(true);
    expect(d.view().remark.text).toBe(M7_DECODE.wheel.there);
    expect(d.view().reads).toBe(M7_DECODE.plain);
    expect(d.set()).toBe(true);
    expect(d.stage).toBe('mime');
    // The wheel is done with: it does not turn again.
    d.turn(3);
    expect(d.setting).toBe(d.key);
  });
});

describe('the dumb show', () => {
  it.each(SEEDS)('seed %i: every word has four different scraps, its own among them once, and its decoys', (seed) => {
    const d = new Decoder(seed);
    d.ask();
    d.set();
    for (const w of M7_DECODE.words) {
      const v = d.view();
      expect(v.word!.ru).toBe(w.ru);
      const texts = v.word!.options.map((o) => o.text);
      expect(texts).toHaveLength(4);
      expect(new Set(texts).size).toBe(4);
      expect(texts.filter((t) => t === w.en)).toHaveLength(1);
      for (const decoy of Object.keys(w.decoys)) expect(texts).toContain(decoy);
      expect(d.choose(right(d))).toBe(true);
    }
    expect(d.solved).toBe(true);
    expect(d.misses).toBe(0);
    expect(d.helped).toBe(1);
  });

  it('a wrong scrap is struck out, answered, and cannot be tried twice; the right one moves on', () => {
    const d = new Decoder(7);
    d.turnTo(d.key);
    d.set();
    // TRAP, the fifth word but one: the book is firm that it is not a trap.
    while (d.view().word!.ru !== 'TRAP') d.choose(right(d));
    const v = d.view();
    const trap = v.word!.options.findIndex((o) => o.text === 'a trap');
    expect(trap).toBeGreaterThanOrEqual(0);
    expect(d.choose(trap)).toBe(false);
    expect(d.view().remark).toEqual({ who: 'mother', text: M7_DECODE.words[5]!.decoys['a trap'] });
    expect(d.view().word!.options[trap]!.tried).toBe(true);
    expect(d.misses).toBe(1);
    expect(d.choose(trap)).toBe(false);
    expect(d.misses).toBe(1);
    // A scrap with no answer of its own: he says no himself.
    const other = d.view().word!.options.findIndex((o) => !o.tried && o.text !== M7_DECODE.words[5]!.en);
    expect(d.choose(other)).toBe(false);
    expect(d.view().remark.who).toBe('baklanov');
    expect(M7_DECODE.mime.no).toContain(d.view().remark.text);
    expect(d.view().index).toBe(5);
    expect(d.choose(right(d))).toBe(true);
    expect(d.view().index).toBe(6);
    expect(d.view().remark.text).toBe(M7_DECODE.words[5]!.found);
    expect(d.view().found.map((f) => f.ru)).toEqual(M7_DECODE.words.slice(0, 6).map((w) => w.ru));
  });

  it('the reading fills in a word at a time and ends as the way in', () => {
    const d = new Decoder(3);
    d.turnTo(d.key);
    d.set();
    expect(d.reading()).toBe('Tea at ODINNADTSAT. Her NOS are SLEP. LEVYI BORT, under the VYSTRELY. The TRAP. Above it, the KAMBUZ’s ventilator. One samovar. I ask UBEZHISHCHA. Chips.');
    d.choose(right(d));
    d.choose(right(d));
    expect(d.reading().startsWith('Tea at eleven. Her bows are SLEP.')).toBe(true);
    while (!d.solved) d.choose(right(d));
    expect(d.reading()).toBe(READ);
    expect(d.view().word).toBeUndefined();
    expect(d.view().stage).toBe('done');
    // Nothing more to choose.
    expect(d.choose(0)).toBe(false);
  });

  it('Mother will do any step, and every one she does is counted', () => {
    const d = new Decoder(11);
    d.ask();
    expect(d.setting).toBe(d.key);
    expect(d.view().remark.text).toBe(M7_DECODE.wheel.given);
    expect(d.stage).toBe('wheel');
    d.set();
    for (let i = 0; i < M7_DECODE.words.length; i++) {
      d.ask();
      expect(d.view().remark.text.startsWith(M7_DECODE.mime.given)).toBe(true);
    }
    expect(d.solved).toBe(true);
    expect(d.helped).toBe(1 + M7_DECODE.words.length);
    expect(d.reading()).toBe(READ);
    d.ask();
    expect(d.helped).toBe(1 + M7_DECODE.words.length);
  });

  it('the same seed is the same puzzle, and seeds differ', () => {
    const shape = (seed: number) => {
      const d = new Decoder(seed);
      const key = d.key;
      d.ask();
      d.set();
      const opts: string[][] = [];
      while (!d.solved) {
        opts.push(d.view().word!.options.map((o) => o.text));
        d.ask();
      }
      return JSON.stringify({ key, opts });
    };
    expect(shape(1967)).toBe(shape(1967));
    expect(new Set(SEEDS.map(shape)).size).toBeGreaterThan(SEEDS.length - 2);
    expect(new Set(SEEDS.map((s) => new Decoder(s).key)).size).toBeGreaterThan(5);
  });
});

describe('the words', () => {
  it('are a word for each place in the reading, in Section G’s voice: no exclamation marks, no key named', () => {
    expect(M7_DECODE.pending).toHaveLength(M7_DECODE.words.length);
    for (let i = 0; i < M7_DECODE.words.length; i++) expect(M7_DECODE.template).toContain(`{${i}}`);
    const all: string[] = [M7_DECODE.title, M7_DECODE.heading, M7_DECODE.template, M7_DECODE.wheel.note, M7_DECODE.mime.note, M7_DECODE.done.note, M7_DECODE.done.particulars];
    all.push(...M7_DECODE.wheel.no, M7_DECODE.wheel.there, M7_DECODE.wheel.notYet, M7_DECODE.wheel.given, M7_DECODE.wheel.start, M7_DECODE.mime.start, ...M7_DECODE.mime.no, M7_DECODE.mime.given, ...M7_DECODE.spare);
    for (const w of M7_DECODE.words) all.push(w.mime, w.en, w.fit, w.found, ...Object.keys(w.decoys), ...Object.values(w.decoys));
    for (const t of all) {
      expect(t, t).not.toMatch(/!/);
      expect(t, t).not.toMatch(/\{[a-z]+\}|\bpress\b|\bkey\b/i);
      expect(t.length, t).toBeGreaterThan(0);
    }
    // Each word he taps is in the signal as deciphered (in whatever case the Russian puts it).
    for (const p of M7_DECODE.pending) expect(M7_DECODE.plain, p).toContain(p.slice(0, 4));
  });
});
