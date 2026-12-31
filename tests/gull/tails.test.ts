/**
 * (ninth, the owner's figure: 25 s at most) From a file's last order done to its sheet the player stands easy and reads:
 * File 3 took 40 s of it and its second sitting 55, File 4 took 33 and File 6 30. Held here for the files whose other
 * tests stop at the delivery (3, 4 and 5); the rest hold it where they already fly the file to its end (`TAIL_S` in
 * strangerFinishes1, 2, 6 and 8, stranger7.ts and both secondStarts). TAILS=all flies every file and every second sitting
 * on all twenty of the review's starts (about an hour here; reports/agents/ninth.md has its table).
 */
import { describe, expect, it } from 'vitest';
import { readingTime } from '../../src/gull/app/messages';
import { Narrator } from '../../src/gull/game/narrator';
import { beat } from '../../src/gull/game/story';
import { REVIEW_SEEDS, Stranger, TAIL_S, layFile } from './stranger';

const ALL = process.env.TAILS === 'all';
const STARTS: [file: string, sitting: 1 | 2, starts: readonly number[]][] = ALL
  ? [...['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'].map((f) => [f, 1, REVIEW_SEEDS] as [string, 1, readonly number[]]), ['m1', 2, REVIEW_SEEDS], ['m2', 2, REVIEW_SEEDS], ['m3', 2, REVIEW_SEEDS], ['m5', 2, REVIEW_SEEDS]]
  : [
      ['m3', 1, [0, 7, 13, 19].map((k) => REVIEW_SEEDS[k]!)],
      ['m4', 1, [0, 11].map((k) => REVIEW_SEEDS[k]!)],
      ['m5', 1, [REVIEW_SEEDS[3]!]],
    ];

/** The words each of these files may not lose, said after its last order and read before the sheet. */
const LAST: Record<string, [string, number]> = { m3: ['m3.home', 1], m4: ['m4.leave', 0] };

describe('from the last order done to the sheet, 25 s at most (ninth)', () => {
  for (const [file, sitting, seeds] of STARTS)
    it(`${file}${sitting === 2 ? ', second sitting' : ''}`, () => {
      const tails: string[] = [];
      for (const seed of seeds) {
        const { m } = layFile(file, { seed, sitting });
        const s = new Stranger(m);
        s.play(800);
        if (s.tail < 0) {
          tails.push(`${seed}: ${m.outcome}`);
          expect(sitting, `seed ${seed}: ${m.outcome}`).toBe(2);
          continue;
        }
        tails.push(s.tail.toFixed(1));
        expect(s.tail, `seed ${seed}`).toBeLessThanOrEqual(TAIL_S);
        const last = LAST[file];
        if (last && sitting === 1) {
          const text = beat(last[0]).lines[last[1]]!.text;
          const on = s.aired.find((a) => a.text === text);
          expect(on, `seed ${seed}: "${text}" was not heard`).toBeDefined();
          expect(on!.t + readingTime(text), `seed ${seed}: "${text}" was cut off`).toBeLessThanOrEqual(m.elapsed + 0.6);
        }
      }
      if (ALL) console.log(file, sitting, tails.join(' '));
    }, 3_600_000);

  // (the lead, O-108) As the game has it, with the narrator beside the file: her remark on the delivery and a line said
  // after the Padre's each put the sheet back, to 28 to 36 s after the Order. The Wing has File 2's last words.
  it('m2 with the narrator listening', () => {
    for (const k of [1, 16]) {
      const seed = REVIEW_SEEDS[k]!;
      const { m } = layFile('m2', { seed });
      new Narrator(m).attach();
      const s = new Stranger(m);
      s.play(800);
      expect(m.outcome, `seed ${seed}`).toBe('complete');
      expect(s.tail, `seed ${seed}`).toBeLessThanOrEqual(TAIL_S);
      const padre = beat('m2.home').lines[2]!.text;
      const on = s.aired.find((a) => a.text === padre);
      expect(on, `seed ${seed}: the Padre was not heard`).toBeDefined();
      expect(on!.t + readingTime(padre), `seed ${seed}: the Padre was cut off`).toBeLessThanOrEqual(m.elapsed + 0.6);
    }
  }, 600_000);
});
