/**
 * Gull Britannia (agent enrich2, O-98): words painted on the additions, in a plain signwriter's block letter made of
 * strokes: the two alphabets' capitals the additions use, and no others. A word is laid on the skin that is there
 * (src/gull/view/skin.ts paint, `over`), so it follows a barrel's curve and lies flat on a board. Every word written is
 * listed in docs/1967/additions-street.md.
 */
import type { Frame, Patch } from '../../gull/view/skin';
import { LAID, paint } from '../../gull/view/skin';
import type { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';

/** Strokes of a letter: lines through points of a cell 0 to 1 each way. */
type Glyph = { w: number; s: readonly (readonly number[])[] };
const g = (w: number, ...s: number[][]): Glyph => ({ w, s });
const O = [0.3, 0, 0, 0.25, 0, 0.75, 0.3, 1, 0.7, 1, 1, 0.75, 1, 0.25, 0.7, 0, 0.3, 0];
const P = [0, 0, 0, 1, 0.7, 1, 1, 0.86, 1, 0.62, 0.7, 0.48, 0, 0.48];
const C = [1, 0.8, 0.7, 1, 0.3, 1, 0, 0.75, 0, 0.25, 0.3, 0, 0.7, 0, 1, 0.2];
const A = g(0.62, [0, 0, 0.5, 1, 1, 0], [0.2, 0.34, 0.8, 0.34]);
const B = g(0.56, [0, 0.52, 0.7, 0.52, 1, 0.65, 1, 0.87, 0.7, 1, 0, 1, 0, 0, 0.7, 0, 1, 0.14, 1, 0.38, 0.7, 0.52]);
const K = g(0.58, [0, 0, 0, 1], [1, 1, 0.06, 0.48], [0.3, 0.6, 1, 0]);
const E = g(0.5, [1, 1, 0, 1, 0, 0, 1, 0], [0, 0.52, 0.8, 0.52]);
const T = g(0.56, [0, 1, 1, 1], [0.5, 1, 0.5, 0]);
/** Latin letters by their own codes, Cyrillic by theirs: letters of one shape share it. */
const GLYPHS: Readonly<Record<string, Glyph>> = {
  A, B, C: g(0.56, C), E, K, T, O: g(0.6, O), P: g(0.54, P),
  Е: E, Н: g(0.56, [0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]), Р: g(0.54, P), М: g(0.7, [0, 0, 0, 1, 0.5, 0.3, 1, 1, 1, 0]), Л: g(0.58, [0, 0, 0.3, 0.2, 0.42, 1, 1, 1, 1, 0]),
  Д: g(0.66, [0, -0.02, 0, 0.14, 1, 0.14, 1, -0.02], [0.14, 0.14, 0.4, 1, 0.84, 1, 0.84, 0.14]), Ь: g(0.52, [0, 1, 0, 0, 0.7, 0, 1, 0.14, 1, 0.38, 0.7, 0.52, 0, 0.52]), Б: g(0.54, [0.9, 1, 0, 1, 0, 0, 0.7, 0, 1, 0.14, 1, 0.38, 0.7, 0.52, 0, 0.52]),
  А: A, В: B, С: g(0.56, C), К: K, Т: T, О: g(0.6, O), П: g(0.56, [0, 0, 0, 1, 1, 1, 1, 0]), И: g(0.58, [0, 1, 0, 0, 1, 1, 1, 0]),
  Я: g(0.56, [1, 0, 1, 1, 0.3, 1, 0, 0.86, 0, 0.62, 0.3, 0.48, 1, 0.48], [0.45, 0.48, 0, 0]),
  D: g(0.56, [0, 0, 0, 1, 0.6, 1, 1, 0.72, 1, 0.28, 0.6, 0, 0, 0]),
  H: g(0.56, [0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]),
  F: g(0.5, [1, 1, 0, 1, 0, 0], [0, 0.52, 0.8, 0.52]),
  G: g(0.58, [...C.slice(0, -2), 1, 0.2, 1, 0.45, 0.6, 0.45]),
  L: g(0.48, [0, 1, 0, 0, 1, 0]),
  W: g(0.78, [0, 1, 0.24, 0, 0.5, 0.75, 0.76, 0, 1, 1]),
  I: g(0.16, [0.5, 0, 0.5, 1]),
  J: g(0.44, [1, 1, 1, 0.22, 0.7, 0, 0.3, 0, 0, 0.22]),
  M: g(0.7, [0, 0, 0, 1, 0.5, 0.3, 1, 1, 1, 0]),
  N: g(0.58, [0, 0, 0, 1, 1, 0, 1, 1]),
  R: g(0.56, P, [0.5, 0.48, 1, 0]),
  S: g(0.54, [1, 0.82, 0.7, 1, 0.3, 1, 0, 0.84, 0, 0.66, 0.3, 0.53, 0.7, 0.47, 1, 0.34, 1, 0.16, 0.7, 0, 0.3, 0, 0, 0.18]),
  U: g(0.56, [0, 1, 0, 0.25, 0.3, 0, 0.7, 0, 1, 0.25, 1, 1]),
  V: g(0.6, [0, 1, 0.5, 0, 1, 1]),
  Y: g(0.58, [0, 1, 0.5, 0.48, 1, 1], [0.5, 0.48, 0.5, 0]),
  '1': g(0.3, [0, 0.78, 0.6, 1, 0.6, 0]),
  '2': g(0.5, [0, 0.8, 0.3, 1, 0.7, 1, 1, 0.82, 1, 0.64, 0, 0, 1, 0]),
  '4': g(0.54, [0.75, 0, 0.75, 1, 0, 0.28, 1, 0.28]),
  '3': g(0.5, [0, 0.84, 0.3, 1, 0.7, 1, 1, 0.84, 1, 0.66, 0.6, 0.53, 1, 0.36, 1, 0.16, 0.7, 0, 0.3, 0, 0, 0.16]),
  d: g(0.46, [1, 0, 1, 1], [1, 0.5, 0.3, 0.6, 0, 0.4, 0, 0.18, 0.3, 0, 1, 0.08]),
  '.': g(0.14, [0.5, 0, 0.5, 0.02]),
  ' ': g(0.26),
};

/** How wide a word is at a letter height of 1. */
const GAP = 0.17;
export const wordWidth = (word: string): number => [...word].reduce((s, c) => s + (GLYPHS[c]?.w ?? 0) + GAP, -GAP);

/** A word's strokes, `h` m high, its middle at the frame's. */
export function wordPatches(word: string, h: number, rgb: RGB, weight = 0.15): Patch[] {
  const out: Patch[] = [];
  const t = weight;
  let x = -wordWidth(word) / 2;
  for (const c of word) {
    const m = GLYPHS[c];
    if (!m) throw new Error(`lettering: no letter "${c}"`);
    const at = (u: number, v: number): [number, number] => [x + (m.w > t ? t / 2 + u * (m.w - t) : m.w / 2), t / 2 + v * (1 - t) - 0.5];
    for (const s of m.s) for (let i = 0; i + 3 < s.length; i += 2) {
      const [a, b] = [at(s[i]!, s[i + 1]!), at(s[i + 2]!, s[i + 3]!)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      // Square ends at an upright's or a bar's end; a slanting stroke's are held back, so that no corner stands out.
      const e = Math.abs(dx) < 0.05 || Math.abs(dy) < 0.05 ? t / 2 : t / 5;
      const q = (k: number, w: number): [number, number] => {
        const p = k ? b : a;
        const s2 = k ? 1 : -1;
        return [(p[0] + dx * e * s2 - dy * w) * h, (p[1] + dy * e * s2 + dx * w) * h];
      };
      out.push({ pts: [q(0, -t / 2), q(1, -t / 2), q(1, t / 2), q(0, t / 2)], rgb, over: LAID, front: true });
    }
    x += m.w + GAP;
  }
  return out;
}

/** A word laid on what `a` holds now, seen from the frame's front: on the faces that look at the reader, and on no other (a board's back is plain). */
export function word(a: Airframe, f: Frame, text: string, h: number, rgb: RGB, weight = 0.15): void {
  const before = a.pos.length;
  paint(a, f, wordPatches(text, h, rgb, weight), 0.005);
  // A board behind the frame's origin takes no paint, and says nothing: this does.
  if (a.pos.length === before) throw new Error(`lettering: nothing of "${text}" fell on what it was laid on`);
}
