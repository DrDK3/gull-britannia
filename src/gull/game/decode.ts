/**
 * File 7's walk-in: reading a signal from a gull (the words are in story/m7decode.ts).
 *
 * Two stages, and nothing is on the clock: the game is paused while the sheet is up.
 *
 *  - The wheel. What he tapped is Russian in our letters, moved along the alphabet by `key` places (the rubbing of a
 *    wheel: 26 settings). At setting s the signal reads moved back s places; at s = key it begins with the crib. The
 *    player turns it and sets it; set anywhere else it stays as it is and Mother says so.
 *  - The dumb show. Each word in turn is read back to him, he shows what it means, and the player picks the scrap of
 *    the phrasebook's English half that fits, out of four. A wrong one is struck out and answered.
 *
 * "Ask Mother" does the step in hand (it is counted: `helped`), so nobody is stuck. Everything is decided by the seed.
 * DOM-free, like the rest of src/gull/game.
 */
import { Rng } from './rng';
import { M7_DECODE } from './story/m7decode';

export const WHEEL_N = 26;
const A = 'A'.charCodeAt(0);

/** `text` with every letter moved `by` places along the alphabet (other characters as they are). */
export function shiftText(text: string, by: number): string {
  let out = '';
  for (const ch of text) {
    const c = ch.charCodeAt(0) - A;
    out += c >= 0 && c < WHEEL_N ? String.fromCharCode(A + ((((c + by) % WHEEL_N) + WHEEL_N) % WHEEL_N)) : ch;
  }
  return out;
}

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};

/** The letters of `text` in Morse, a space between letters (what is not a letter is left out). */
export function morseOf(text: string): string {
  return [...text].map((ch) => MORSE[ch]).filter(Boolean).join(' ');
}

export type DecodeStage = 'wheel' | 'mime' | 'done';

export interface DecodeView {
  stage: DecodeStage;
  /** The wheel's setting, 0 to 25, and what the signal reads at it. */
  setting: number;
  tapped: string;
  reads: string;
  /** The first word as he tapped it, in Morse (decoration). */
  morse: string;
  /** At this setting the signal begins with the crib. */
  crib: boolean;
  /** Who said the last thing, and what. */
  remark: { who: 'mother' | 'baklanov'; text: string };
  /** The dumb show: which word of how many, the word in hand, and what has been found. */
  index: number;
  total: number;
  word?: { ru: string; mime: string; options: { text: string; tried: boolean }[] };
  found: { ru: string; en: string }[];
  /** The signal as far as it has been read: English where a word is found, his own word where it is not. */
  reading: string;
  helped: number;
}

export class Decoder {
  stage: DecodeStage = 'wheel';
  /** How far along the alphabet he taps (1 to 25), and where the wheel stands. */
  readonly key: number;
  setting = 0;
  readonly tapped: string;
  index = 0;
  helped = 0;
  /** Wrong tries, in all. */
  misses = 0;
  private readonly options: string[][] = [];
  private readonly tried: Set<number>[] = [];
  private remark: DecodeView['remark'] = { who: 'mother', text: M7_DECODE.wheel.start };
  private noN = 0;

  constructor(seed: number) {
    const rng = new Rng((Math.imul(seed | 0, 0x9e3779b1) + 97) >>> 0);
    this.key = 3 + Math.floor(rng.next() * 20);
    this.tapped = shiftText(M7_DECODE.plain, this.key);
    // Every scrap of the English half, once each (a decoy of one word may be a spare as well).
    const pool = [...new Set([...M7_DECODE.words.flatMap((w) => [w.en, ...Object.keys(w.decoys)]), ...M7_DECODE.spare])];
    for (const w of M7_DECODE.words) {
      const opts = [w.en, ...Object.keys(w.decoys)];
      const rest = pool.filter((s) => !opts.includes(s));
      while (opts.length < 4) opts.push(rest.splice(Math.floor(rng.next() * rest.length), 1)[0]!);
      // A shuffle (Fisher and Yates), on the seed.
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        [opts[i], opts[j]] = [opts[j]!, opts[i]!];
      }
      this.options.push(opts);
      this.tried.push(new Set());
    }
  }

  get solved(): boolean {
    return this.stage === 'done';
  }

  /** What the signal reads at the wheel's setting. */
  reads(setting = this.setting): string {
    return shiftText(this.tapped, -setting);
  }

  private get onCrib(): boolean {
    return this.setting === this.key;
  }

  /** Turn the wheel `by` settings (it goes round). */
  turn(by: number): void {
    this.turnTo(this.setting + Math.round(by));
  }

  turnTo(setting: number): void {
    if (this.stage !== 'wheel' || !Number.isFinite(setting)) return;
    this.setting = ((Math.round(setting) % WHEEL_N) + WHEEL_N) % WHEEL_N;
    const no = M7_DECODE.wheel.no;
    this.remark = { who: 'mother', text: this.onCrib ? M7_DECODE.wheel.there : this.setting === 0 ? M7_DECODE.wheel.start : no[(this.setting * 5 + this.key) % no.length]! };
  }

  /** "That is it": right, on to the dumb show; wrong, Mother says so. */
  set(): boolean {
    if (this.stage !== 'wheel') return false;
    if (!this.onCrib) {
      this.misses++;
      this.remark = { who: 'mother', text: M7_DECODE.wheel.notYet };
      return false;
    }
    this.stage = 'mime';
    this.remark = { who: 'mother', text: M7_DECODE.mime.start };
    return true;
  }

  /** The scrap chosen for the word in hand (its place among the four). */
  choose(option: number): boolean {
    if (this.stage !== 'mime') return false;
    const w = M7_DECODE.words[this.index]!;
    const text = this.options[this.index]![option];
    if (text === undefined || this.tried[this.index]!.has(option)) return false;
    if (text !== w.en) {
      this.tried[this.index]!.add(option);
      this.misses++;
      const own = w.decoys[text];
      this.remark = own ? { who: 'mother', text: own } : { who: 'baklanov', text: M7_DECODE.mime.no[this.noN++ % M7_DECODE.mime.no.length]! };
      return false;
    }
    this.advance(w.found);
    return true;
  }

  private advance(text: string): void {
    this.remark = { who: 'mother', text };
    this.index++;
    if (this.index >= M7_DECODE.words.length) this.stage = 'done';
  }

  /** Mother does the step in hand. */
  ask(): void {
    if (this.stage === 'wheel') {
      this.helped++;
      this.setting = this.key;
      this.remark = { who: 'mother', text: M7_DECODE.wheel.given };
    } else if (this.stage === 'mime') {
      this.helped++;
      this.advance(`${M7_DECODE.mime.given} ${M7_DECODE.words[this.index]!.found}`);
    }
  }

  /** The signal as far as it has been read. */
  reading(): string {
    return M7_DECODE.template.replace(/\{(\d)\}/g, (_, d: string) => {
      const i = Number(d);
      return i < this.index ? M7_DECODE.words[i]!.fit : M7_DECODE.pending[i]!;
    });
  }

  view(): DecodeView {
    const w = this.stage === 'mime' ? M7_DECODE.words[this.index] : undefined;
    return {
      stage: this.stage,
      setting: this.setting,
      tapped: this.tapped,
      reads: this.reads(),
      morse: morseOf(this.tapped.split(' ')[0]!),
      crib: this.onCrib,
      remark: { ...this.remark },
      index: this.index,
      total: M7_DECODE.words.length,
      word: w ? { ru: w.ru, mime: w.mime, options: this.options[this.index]!.map((text, i) => ({ text, tried: this.tried[this.index]!.has(i) })) } : undefined,
      found: M7_DECODE.words.slice(0, this.index).map((x) => ({ ru: x.ru, en: x.en })),
      reading: this.reading(),
      helped: this.helped,
    };
  }
}
