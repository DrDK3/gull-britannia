/**
 * The ensigns of the occupation (the owner, 9 December 2026: "all ensigns, including royal ensigns, should be
 * replaced by an invented russian version"): no vessel and no club on the Dart wears a British ensign or a crown. The
 * flags are drawn on a canvas, so the test gives them a canvas that writes down what is painted on it.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { burgeeCanvas } from '../../src/render/burgee';
import { rdycEnsignCanvas } from '../../src/render/clubEnsign';
import { ENSIGN_INK, NAVAL_BAND, harbourEnsign, navalEnsign } from '../../src/render/occupationEnsigns';

interface Mark {
  op: 'rect' | 'path' | 'stroke';
  fill: string;
  /** A rectangle's box, or a path's points. */
  box?: [number, number, number, number];
  pts?: [number, number][];
}

/** A stand-in for a canvas's 2-D context: it keeps every filled rectangle and path with the colour it was filled in. */
function recorder(): { g: CanvasRenderingContext2D; marks: Mark[] } {
  const marks: Mark[] = [];
  let pts: [number, number][] = [];
  const g = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRect(x: number, y: number, w: number, h: number) {
      marks.push({ op: 'rect', fill: String(this.fillStyle), box: [x, y, w, h] });
    },
    clearRect() {},
    beginPath() {
      pts = [];
    },
    moveTo(x: number, y: number) {
      pts.push([x, y]);
    },
    lineTo(x: number, y: number) {
      pts.push([x, y]);
    },
    bezierCurveTo(_a: number, _b: number, _c: number, _d: number, x: number, y: number) {
      pts.push([x, y]);
    },
    quadraticCurveTo(_a: number, _b: number, x: number, y: number) {
      pts.push([x, y]);
    },
    arc(x: number, y: number, r: number) {
      pts.push([x - r, y], [x + r, y], [x, y - r], [x, y + r]);
    },
    ellipse(x: number, y: number, rx: number, ry: number) {
      pts.push([x - rx, y], [x + rx, y], [x, y - ry], [x, y + ry]);
    },
    rect(x: number, y: number, w: number, h: number) {
      pts.push([x, y], [x + w, y + h]);
    },
    closePath() {},
    fill() {
      marks.push({ op: 'path', fill: String(this.fillStyle), pts: pts.slice() });
    },
    stroke() {
      marks.push({ op: 'stroke', fill: String(this.strokeStyle), pts: pts.slice() });
    },
    clip() {},
    save() {},
    restore() {},
    translate() {},
    scale() {},
    rotate() {},
  };
  return { g: g as unknown as CanvasRenderingContext2D, marks };
}

/** The Union Flag's blue and the crown's ermine and jewels: colours no flag here may be painted in. */
const UNION_BLUE = ['#012169', '#1f3a7a', '#1f2a5a'];

const within = (m: Mark, x0: number, y0: number, x1: number, y1: number): boolean =>
  (m.pts ?? []).every(([x, y]) => x >= x0 - 1e-6 && x <= x1 + 1e-6 && y >= y0 - 1e-6 && y <= y1 + 1e-6);

describe('the naval ensign', () => {
  it('is white with a teal band along its foot, a red star and the brass lozenge with its teal pip', () => {
    const { g, marks } = recorder();
    navalEnsign(g, 10, 20, 200, 100);
    const rects = marks.filter((m) => m.op === 'rect');
    expect(rects[0]).toEqual({ op: 'rect', fill: ENSIGN_INK.white, box: [10, 20, 200, 100] });
    expect(rects[1]!.fill).toBe(ENSIGN_INK.teal);
    expect(rects[1]!.box![1]).toBeCloseTo(20 + 100 * (1 - NAVAL_BAND), 6);
    expect(rects[1]!.box![3]).toBeCloseTo(100 * NAVAL_BAND, 6);
    // The star: ten points, five long and five short, red, in the hoist half and clear of the band.
    const star = marks.find((m) => m.op === 'path' && m.fill === ENSIGN_INK.star)!;
    expect(star.pts).toHaveLength(10);
    expect(within(star, 10, 20, 110, 20 + 100 * (1 - NAVAL_BAND))).toBe(true);
    // The badge: a brass diamond in the fly half with a teal pip in its middle, clear of the band too.
    const brass = marks.find((m) => m.op === 'path' && m.fill === ENSIGN_INK.brass)!;
    expect(brass.pts).toHaveLength(4);
    expect(within(brass, 110, 20, 210, 20 + 100 * (1 - NAVAL_BAND))).toBe(true);
    const pip = marks.filter((m) => m.op === 'path' && m.fill === ENSIGN_INK.teal).pop()!;
    expect(within(pip, 110, 20, 210, 100)).toBe(true);
    for (const m of marks) expect(UNION_BLUE).not.toContain(m.fill.toLowerCase());
  });
});

describe('the harbour ensign', () => {
  it('is red with the naval ensign in the upper hoist quarter and nothing else', () => {
    const { g, marks } = recorder();
    harbourEnsign(g, 0, 0, 256, 128);
    expect(marks[0]).toEqual({ op: 'rect', fill: ENSIGN_INK.red, box: [0, 0, 256, 128] });
    expect(marks[1]).toEqual({ op: 'rect', fill: ENSIGN_INK.white, box: [0, 0, 128, 64] });
    // Everything after the field lies inside the canton.
    for (const m of marks.slice(1)) {
      if (m.box) {
        expect(m.box[0] + m.box[2]).toBeLessThanOrEqual(128 + 1e-6);
        expect(m.box[1] + m.box[3]).toBeLessThanOrEqual(64 + 1e-6);
      } else expect(within(m, 0, 0, 128, 64)).toBe(true);
    }
    for (const m of marks) expect(UNION_BLUE).not.toContain(m.fill.toLowerCase());
  });
});

describe('the flags the game flies', () => {
  let marks: Mark[] = [];
  const g0 = globalThis as { document?: unknown };
  const had = g0.document;
  beforeEach(() => {
    marks = [];
    g0.document = {
      createElement: () => {
        const r = recorder();
        marks = r.marks;
        return { width: 0, height: 0, getContext: () => r.g };
      },
    };
  });
  afterEach(() => {
    g0.document = had;
  });

  it("the Yacht Club's ensign is the harbour ensign with its arrow and a star where the crown was", () => {
    const c = rdycEnsignCanvas();
    const W = c.width;
    const H = c.height;
    expect(W).toBe(2 * H);
    expect(marks[0]).toEqual({ op: 'rect', fill: ENSIGN_INK.red, box: [0, 0, W, H] });
    expect(marks[1]).toEqual({ op: 'rect', fill: ENSIGN_INK.white, box: [0, 0, W / 2, H / 2] });
    // In the fly: one gold star (ten points) above the arrow, and no crown (no ermine, no jewels, no arches).
    const fly = marks.filter((m) => m.op === 'path' && (m.pts ?? []).every(([x]) => x > W / 2));
    const stars = fly.filter((m) => m.pts!.length === 10);
    expect(stars).toHaveLength(1);
    const arrowHead = fly.find((m) => m.pts!.length === 3)!;
    expect(Math.max(...stars[0]!.pts!.map(([, y]) => y))).toBeLessThan(Math.min(...arrowHead.pts!.map(([, y]) => y)));
    for (const m of marks) {
      expect(UNION_BLUE).not.toContain(m.fill.toLowerCase());
      expect(['#f4f4f2', '#111111', '#1e8f4e', '#1e3f9a']).not.toContain(m.fill.toLowerCase());
    }
  });

  it("the club's burgee keeps its dart and carries a star, not a crown", () => {
    burgeeCanvas();
    const paths = marks.filter((m) => m.op === 'path');
    // The red triangle, then a ten-pointed star in gold, in the hoist half.
    expect(paths[0]!.pts).toHaveLength(3);
    const star = paths.find((m) => m.pts!.length === 10)!;
    expect(star).toBeDefined();
    expect(star.fill.toLowerCase()).toBe('#f2c14e');
    // A crown is a band and two arches: no rectangle is filled on the burgee now.
    expect(marks.filter((m) => m.op === 'rect' && m.fill.toLowerCase() === '#f2c14e' && m.box![2] > 60)).toHaveLength(0);
  });
});
