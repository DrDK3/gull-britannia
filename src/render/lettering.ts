/**
 * Gull Britannia: (signs, O-97) one rule for how words are fitted to the board they are painted on, whatever paints
 * them. A canvas asked to keep a line within a width squeezes the letters as far as it must and says nothing, so a
 * long line on a narrow board came out as a fence; here the letters are made smaller first, and are narrowed by no
 * more than a signwriter would. docs/signs.md; `tests/gull/signsFit.test.ts` holds every sign to it.
 */

import type { Material } from 'three';

/** The narrowest a letter is painted, as a share of its own width: below this the letters are made smaller instead. */
export const NARROWEST = 0.86;

/**
 * Set `font` (a CSS font with its size in px) on `g`, made smaller where the text would have to be narrowed by more
 * than `NARROWEST` to stand within `maxW` px. Draw the text with `maxW` as the canvas's own limit. Returns the size.
 */
export function fitFont(g: Pick<CanvasRenderingContext2D, 'font' | 'measureText'>, text: string, font: string, maxW: number): number {
  g.font = font;
  const m = /(\d+(?:\.\d+)?)px/.exec(font);
  const px = m ? Number(m[1]) : 10;
  const w = g.measureText(text).width;
  if (!(w * NARROWEST > maxW)) return px;
  // A tenth of a pixel under, so that a rounded glyph width does not put it over again.
  const fit = Math.max(3, Math.floor((px * maxW * 10) / (w * NARROWEST)) / 10);
  g.font = font.replace(/(\d+(?:\.\d+)?)px/, `${fit}px`);
  return fit;
}

const cyrillic = (s: string): boolean => /[А-Яа-яЁё]/.test(s);

/** A line of words on a board as it is given: its font at full size, the width it has, and the height it has (px). */
export interface BoardLine {
  text: string;
  font: string;
  maxW: number;
  lh: number;
}

/** A row of letters to paint: the line it belongs to, its words, the font to set and how far below the line's middle it stands (px). */
export interface BoardRow {
  line: number;
  text: string;
  font: string;
  px: number;
  dy: number;
}

/** The two halves of a line broken at a space where they are most nearly as long as each other; a dot between them is left out. */
function halves(g: Pick<CanvasRenderingContext2D, 'measureText'>, text: string): [string, string] | undefined {
  let best: [string, string] | undefined;
  let least = Infinity;
  for (let i = text.indexOf(' '); i >= 0; i = text.indexOf(' ', i + 1)) {
    const a = text.slice(0, i).replace(/[ ·]+$/, '');
    const b = text.slice(i).replace(/^[ ·]+/, '');
    if (!a || !b) continue;
    const w = Math.max(g.measureText(a).width, g.measureText(b).width);
    if (w < least) [least, best] = [w, [a, b]];
  }
  return best;
}

/** A line goes on two rows only where its letters come out larger by this much than on one. */
const WORTH_TWO = 1.1;

/**
 * A board's lines as rows of letters. Each is fitted by `fitFont`; one that would be small for the height it has goes
 * on two rows if its letters are larger so; and an English line given no larger than the Russian line over it does not
 * come out larger (a long Russian word made smaller to fit takes its translation down with it).
 */
export function fitLines(g: Pick<CanvasRenderingContext2D, 'font' | 'measureText'>, lines: readonly BoardLine[]): BoardRow[] {
  const sized = (font: string, px: number) => font.replace(/(\d+(?:\.\d+)?)px/, `${px}px`);
  let over: { full: number; px: number } | undefined;
  return lines.flatMap((l, line) => {
    const full = Number(/(\d+(?:\.\d+)?)px/.exec(l.font)![1]);
    let px = fitFont(g, l.text, l.font, l.maxW);
    let rows = [l.text];
    if (px < full / 2) {
      g.font = l.font;
      const two = halves(g, l.text);
      if (two) {
        const half = sized(l.font, full / 2);
        const p2 = Math.min(...two.map((t) => fitFont(g, t, half, l.maxW)));
        if (p2 > px * WORTH_TWO) [px, rows] = [p2, two];
      }
    }
    if (cyrillic(l.text)) over = { full, px };
    else if (over && full <= over.full) px = Math.min(px, over.px);
    return rows.map((text, i) => ({ line, text, font: sized(l.font, px), px, dy: rows.length > 1 ? (i - 0.5) * (l.lh / 2) : 0 }));
  });
}

/**
 * Letters laid over a surface by their alpha, the same on every preset. Ultra draws the scene in light and tones it
 * afterwards (src/render/post.ts), so a pixel half covered by a dark letter on a white ground is half the white's
 * light, which tones to nearly white, where Balanced blends what is already toned to a true grey: thin dark letters
 * went pale. Where the drawing is not toned yet a dark letter covers by as much more as makes the two alike.
 */
export function trueInk<T extends Material>(mat: T): T {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <tonemapping_fragment>',
      `#ifndef TONE_MAPPING
        float inkDark = 1.0 - smoothstep( 0.08, 0.4, dot( diffuseColor.rgb, vec3( 0.3333 ) ) );
        gl_FragColor.a = mix( gl_FragColor.a, 1.0 - pow( max( 0.0, 1.0 - gl_FragColor.a ), 2.2 ), inkDark );
      #endif
      #include <tonemapping_fragment>`,
    );
  };
  mat.customProgramCacheKey = () => 'true-ink';
  return mat;
}
