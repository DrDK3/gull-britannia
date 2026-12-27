/**
 * The result cards, laid out as a list of things to draw on a 1200×630 canvas: a performance review (Form G/17b) for
 * one file, and Form 7G for the campaign so far. In the style of the game's forms: typed on cream paper, a red stamp,
 * the grade in a box, the citations, and Mother's note in her own hand.
 *
 * Deterministic and DOM-free: the text is measured by a function given in (the canvas's own, in the browser; a fixed
 * width per character in the tests), so that the layout can be checked for fit and overlap without a browser.
 */
import { fmtTime } from '../game/mission';
import { fileName, type CampaignResult, type ShareResult } from './share';

export const CARD_W = 1200;
export const CARD_H = 630;
/** Nothing is drawn nearer the edge than this, but the paper and its border. */
export const CARD_MARGIN = 48;

export type FontFamily = 'type' | 'hand';
export interface CardFont {
  family: FontFamily;
  size: number;
  bold?: boolean;
}
/** The width of a text in a font, in pixels. */
export type Measure = (text: string, font: CardFont) => number;

export const COLOURS = {
  paper: '#efe8d6',
  edge: '#c9bea3',
  ink: '#1d1c19',
  faint: '#5a5446',
  stamp: '#a3261b',
  hand: '#1f3a73',
  box: '#fbf7ec',
} as const;

/** One line of text, its top-left corner at (x, y); `w` is the room it was given, `h` its line height. */
export interface TextOp {
  kind: 'text';
  id: string;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  font: CardFont;
  colour: string;
  align?: 'left' | 'center';
  /** Turned about the centre of `box` (radians): the stamp. */
  rotate?: number;
  /** The id of the box this text is drawn inside (it may overlap that box, and nothing else). */
  inside?: string;
}

export interface RectOp {
  kind: 'rect';
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  stroke?: string;
  lineWidth?: number;
  rotate?: number;
  /** The paper and its border, under everything: not a box for the overlap check. */
  ground?: boolean;
}

export type CardOp = TextOp | RectOp;

/** Words into lines no wider than `maxW`, at most `maxLines` (the last ends in an ellipsis if text is left over). */
export function wrap(text: string, font: CardFont, maxW: number, measure: Measure, maxLines = Infinity): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const tryLine = line ? `${line} ${w}` : w;
    if (measure(tryLine, font) <= maxW || !line) {
      line = tryLine;
      continue;
    }
    lines.push(line);
    line = w;
    if (lines.length === maxLines) {
      // Too much: the last line kept gets an ellipsis, trimmed until it fits.
      let last = lines[lines.length - 1]!;
      while (last && measure(`${last}…`, font) > maxW) last = last.replace(/\s*\S+$/, '');
      lines[lines.length - 1] = `${last}…`;
      return lines;
    }
  }
  if (line) lines.push(line);
  // A single word wider than the room: cut it.
  return lines.map((l) => {
    if (measure(l, font) <= maxW) return l;
    let cut = l;
    while (cut.length > 1 && measure(`${cut}…`, font) > maxW) cut = cut.slice(0, -1);
    return `${cut}…`;
  });
}

/** The largest size from `sizes` at which `text` fits on one line in `maxW`. */
function fitSize(text: string, family: FontFamily, bold: boolean, maxW: number, sizes: number[], measure: Measure): number {
  for (const s of sizes) if (measure(text, { family, size: s, bold }) <= maxW) return s;
  return sizes[sizes.length - 1]!;
}

class Sheet {
  readonly ops: CardOp[] = [];
  constructor(readonly measure: Measure) {
    this.ops.push({ kind: 'rect', id: 'paper', x: 0, y: 0, w: CARD_W, h: CARD_H, fill: COLOURS.paper, ground: true });
    this.ops.push({ kind: 'rect', id: 'border', x: 22, y: 22, w: CARD_W - 44, h: CARD_H - 44, stroke: COLOURS.edge, lineWidth: 2, ground: true });
  }

  text(id: string, text: string, x: number, y: number, w: number, font: CardFont, colour: string = COLOURS.ink, extra: Partial<TextOp> = {}): number {
    const h = Math.round(font.size * (font.family === 'hand' ? 1.3 : 1.3));
    this.ops.push({ kind: 'text', id, text, x, y, w, h, font, colour, ...extra });
    return y + h;
  }

  /** Wrapped text, a line at a time; returns the y below it. */
  para(id: string, text: string, x: number, y: number, w: number, font: CardFont, maxLines: number, colour: string = COLOURS.ink): number {
    let at = y;
    wrap(text, font, w, this.measure, maxLines).forEach((l, i) => {
      at = this.text(`${id}.${i}`, l, x, at, w, font, colour);
    });
    return at;
  }

  rule(id: string, y: number): void {
    this.ops.push({ kind: 'rect', id, x: CARD_MARGIN + 8, y, w: CARD_W - 2 * CARD_MARGIN - 16, h: 2, fill: COLOURS.ink });
  }

  /** A red rubber stamp, turned a little, at the top right. */
  stamp(text: string): void {
    const font: CardFont = { family: 'type', size: 26, bold: true };
    const tw = this.measure(text, font);
    const w = Math.ceil(tw + 28);
    const h = 44;
    const x = CARD_W - CARD_MARGIN - 8 - w;
    const y = 44;
    const rotate = -0.07;
    this.ops.push({ kind: 'rect', id: 'stamp', x, y, w, h, stroke: COLOURS.stamp, lineWidth: 4, rotate });
    this.text('stamp.text', text, x, y + 8, w, font, COLOURS.stamp, { align: 'center', rotate, inside: 'stamp' });
  }

  /** The header: the form's name, a rule, and the stamp; returns the y below it. */
  head(form: string, stamp: string): number {
    this.stamp(stamp);
    const stampW = (this.ops.find((o) => o.id === 'stamp') as RectOp).w;
    const room = CARD_W - 2 * CARD_MARGIN - 16 - stampW - 24;
    const size = fitSize(form, 'type', true, room, [20, 18, 16], this.measure);
    this.text('form', form, CARD_MARGIN + 8, 50, room, { family: 'type', size, bold: true }, COLOURS.faint);
    this.rule('rule', 96);
    return 112;
  }

  /** Mother's note in her hand, and the address, at the foot. */
  foot(note: string, signs: string, url: string): void {
    const x = CARD_MARGIN + 8;
    const w = CARD_W - 2 * CARD_MARGIN - 16;
    const hand: CardFont = { family: 'hand', size: 30 };
    const lines = wrap(`${note} ${signs}`, hand, w, this.measure, 2);
    let y = 548 - lines.length * Math.round(hand.size * 1.3);
    lines.forEach((l, i) => {
      y = this.text(`note.${i}`, l, x, y, w, hand, COLOURS.hand);
    });
    const small: CardFont = { family: 'type', size: 18 };
    const left = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    this.text('url', left, x, 556, 640, small, COLOURS.faint);
    const right = 'Gull Britannia · free, in the browser';
    const rw = this.measure(right, small);
    this.text('brand', right, CARD_W - CARD_MARGIN - 8 - rw, 556, rw, small, COLOURS.faint);
  }
}

/** Form G/17b: one file's performance review. */
export function layoutFileCard(s: ShareResult, measure: Measure): CardOp[] {
  const sh = new Sheet(measure);
  const lost = s.outcome === 'compromised';
  let y = sh.head('SECTION G · FORM G/17b · PERFORMANCE REVIEW', lost ? 'NOT FILED' : 'FILED');
  const x = CARD_MARGIN + 8;
  const left = 720;

  // The grade, in a box at the right.
  const boxW = 300;
  const boxX = CARD_W - CARD_MARGIN - 8 - boxW;
  const boxY = y + 4;
  const boxH = 248;
  sh.ops.push({ kind: 'rect', id: 'grade', x: boxX, y: boxY, w: boxW, h: boxH, fill: COLOURS.box, stroke: COLOURS.ink, lineWidth: 2 });
  sh.text('grade.label', 'GRADE', boxX + 16, boxY + 12, boxW - 32, { family: 'type', size: 18, bold: true }, COLOURS.faint, { inside: 'grade' });
  const gradeSize = fitSize(s.grade, 'type', true, boxW - 40, [120, 100, 80], measure);
  sh.text('grade.letter', s.grade, boxX + 20, boxY + 40, boxW - 40, { family: 'type', size: gradeSize, bold: true }, lost ? COLOURS.faint : COLOURS.stamp, { align: 'center', inside: 'grade', h: 150 });
  wrap(s.gradeTitle, { family: 'type', size: 20, bold: true }, boxW - 32, measure, 2).forEach((l, i) => {
    sh.text(`grade.title.${i}`, l, boxX + 16, boxY + 190 + i * 26, boxW - 32, { family: 'type', size: 20, bold: true }, COLOURS.ink, { align: 'center', inside: 'grade', h: 26 });
  });

  // The file's name, how it was done, the time and the points.
  const name = fileName(s);
  const titleSize = fitSize(name, 'type', true, left, [46, 42, 38, 34, 30], measure);
  y = sh.text('title', name, x, y + 4, left, { family: 'type', size: titleSize, bold: true });
  y += 6;
  const body: CardFont = { family: 'type', size: 24 };
  const how = lost ? 'Compromised. The operation was lost. The operative was not.' : s.approach ? `Approach: ${s.approach.title}. ${s.approach.citation}.` : `Grade ${s.grade}.`;
  y = sh.para('approach', how, x, y, left, body, 2);
  y = sh.text('stats', `Time ${fmtTime(s.time)} · ${s.total.toLocaleString('en-GB')} points`, x, y + 2, left, { family: 'type', size: 22 }, COLOURS.faint);
  y += 12;

  // The citations, as many as there is room for above Mother's note.
  const floor = 440;
  const head: CardFont = { family: 'type', size: 18, bold: true };
  const cite: CardFont = { family: 'type', size: 20 };
  const lh = Math.round(cite.size * 1.3);
  if (lost) {
    y = sh.para('nothing', 'Nothing is entered on Form 7G for a Compromised operation.', x, y, left, cite, 2, COLOURS.faint);
  } else if (!s.citations.length) {
    y = sh.para('nothing', s.reprimands.length ? `No citations. Reprimanded: ${s.reprimands.map((r) => r.title).join('; ')}.` : 'No citations. No reprimands. Present.', x, y, left, cite, 2, COLOURS.faint);
  } else {
    y = sh.text('cited', s.citations.length === 1 ? 'CITATION' : 'CITATIONS', x, y, left, head, COLOURS.faint);
    let shown = 0;
    for (const c of s.citations.slice(0, 3)) {
      const lines = wrap(`${c.title}. ${c.text}`, cite, left, measure, 2);
      if (y + lines.length * lh > floor) break;
      y = sh.para(`cite.${shown}`, `${c.title}. ${c.text}`, x, y, left, cite, 2);
      y += 4;
      shown++;
    }
    const more = s.citations.length - shown;
    if (more > 0 && y + lh <= floor) y = sh.text('more', `And ${more} more on Form 7G.`, x, y, left, cite, COLOURS.faint);
  }

  // Room left: the Committee's first remark, under the grade box, across the card.
  const remarkTop = Math.max(y + 10, 380);
  if (s.remark && remarkTop + 23 + 2 * lh <= floor + 20) {
    const full = CARD_W - 2 * CARD_MARGIN - 16;
    const top = sh.text('remarks', 'REMARKS OF THE COMMITTEE', x, remarkTop, full, head, COLOURS.faint);
    sh.para('remark', s.remark, x, top, full, { family: 'type', size: 20 }, 2);
  }

  sh.foot(s.note, s.signs, s.url);
  return sh.ops;
}

/** Form 7G: the whole file so far. */
export function layoutCampaignCard(c: CampaignResult, measure: Measure): CardOp[] {
  const sh = new Sheet(measure);
  let y = sh.head('SECTION G · FORM 7G · PERSONNEL (AVIAN)', c.complete ? 'CAMPAIGN COMPLETE' : 'IN PROGRESS');
  const x = CARD_MARGIN + 8;
  const w = CARD_W - 2 * CARD_MARGIN - 16;
  y = sh.text('title', 'Operative SCRUMPY', x, y + 4, 700, { family: 'type', size: 44, bold: true });
  y = sh.text('sub', 'Herring gull, adult. Distinguishing marks: none. This is the point.', x, y, w, { family: 'type', size: 20 }, COLOURS.faint);
  y += 10;
  // (File 9) Eight files in the room of seven.
  const many = c.files.length > 7;
  const row: CardFont = { family: 'type', size: many ? 21 : 22 };
  const bold: CardFont = { ...row, bold: true };
  const gx = x + 560;
  const cx = x + 680;
  for (const f of c.files) {
    const played = f.filed > 0;
    sh.text(`file.${f.number}`, `File ${f.number}: ${f.title}`, x, y, 540, played ? bold : row, played ? COLOURS.ink : COLOURS.faint);
    if (played) {
      sh.text(`file.${f.number}.grade`, f.grade ?? '·', gx, y, 100, bold, COLOURS.stamp);
      sh.text(`file.${f.number}.cited`, `${f.cited} of ${f.of} citations`, cx, y, w - (cx - x), row);
    } else {
      sh.text(`file.${f.number}.none`, 'Not yet on file.', gx, y, w - (gx - x), row, COLOURS.faint);
    }
    y += Math.round(row.size * (many ? 1.33 : 1.45));
  }
  y += 6;
  if (c.cited.length) sh.para('cited', `Cited: ${c.cited.join('; ')}.`, x, y, w, { family: 'type', size: 20 }, 1, COLOURS.ink);
  sh.foot(c.note, c.signs, c.url);
  return sh.ops;
}

/** Where each text sits on the card, as measured: for the layout's tests, and for nothing else. */
export function textBoxes(ops: CardOp[], measure: Measure): { id: string; x: number; y: number; w: number; h: number; room: number; inside?: string }[] {
  return ops
    .filter((o): o is TextOp => o.kind === 'text')
    .map((o) => {
      const tw = measure(o.text, o.font);
      const x = o.align === 'center' ? o.x + (o.w - tw) / 2 : o.x;
      return { id: o.id, x, y: o.y, w: tw, h: o.h, room: o.w, inside: o.inside };
    });
}
