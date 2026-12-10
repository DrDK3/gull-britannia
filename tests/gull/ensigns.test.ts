/**
 * The flags of the occupation (the owner, 9 December 2026: "all ensigns, including royal ensigns, should be replaced
 * by an invented russian version"; 10 December: "Any Flag should be Russian with a Union Jack in the top left
 * quadrant"): every flag is the red flag or the naval ensign of 1967 with the Union Flag in its upper hoist quarter,
 * and no club wears a crown. The flags are drawn on a canvas, so the test gives them a canvas that writes down what is
 * painted on it.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { burgeeCanvas } from '../../src/render/burgee';
import { rdycEnsignCanvas } from '../../src/render/clubEnsign';
import { ENSIGN_INK, HAMMER_SICKLE, NAVAL_BAND, harbourEnsign, navalEnsign, unionFlag } from '../../src/render/occupationEnsigns';
import { PARADE_BANNERS } from '../../src/gull/view/paradeDressing';
import { BANNERS, FLAG, RUSSIAN } from '../../src/render/dressing/texts';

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

const within = (m: Mark, x0: number, y0: number, x1: number, y1: number): boolean =>
  m.box
    ? m.box[0] >= x0 - 1e-6 && m.box[1] >= y0 - 1e-6 && m.box[0] + m.box[2] <= x1 + 1e-6 && m.box[1] + m.box[3] <= y1 + 1e-6
    : (m.pts ?? []).every(([x, y]) => x >= x0 - 1e-6 && x <= x1 + 1e-6 && y >= y0 - 1e-6 && y <= y1 + 1e-6);

/** How many points the hammer and sickle's blade is drawn with: no other mark here has so many. */
const BLADE = HAMMER_SICKLE.blade.outer.length + HAMMER_SICKLE.blade.inner.length;
const blades = (marks: Mark[], fill: string): Mark[] => marks.filter((m) => m.op === 'path' && m.pts!.length === BLADE && m.fill === fill);
const stars = (marks: Mark[], fill: string): Mark[] => marks.filter((m) => m.op === 'path' && m.pts!.length === 10 && m.fill === fill);

/** The Union Flag as painted in the box: its blue ground first, and nothing of it outside the box. */
function expectUnion(marks: Mark[], x: number, y: number, w: number, h: number): void {
  const k = marks.findIndex((m) => m.op === 'rect' && m.fill === ENSIGN_INK.blue);
  expect(k).toBeGreaterThanOrEqual(0);
  expect(marks[k]!.box).toEqual([x, y, w, h]);
  // Two white bands (St Andrew's), four red arms (St Patrick's), the white cross and the red (St George's).
  const flag = marks.slice(k, k + 11);
  expect(flag.map((m) => m.fill)).toEqual([
    ENSIGN_INK.blue,
    ENSIGN_INK.white, ENSIGN_INK.white,
    ENSIGN_INK.red, ENSIGN_INK.red, ENSIGN_INK.red, ENSIGN_INK.red,
    ENSIGN_INK.white, ENSIGN_INK.white,
    ENSIGN_INK.red, ENSIGN_INK.red,
  ]);
  for (const m of flag) expect(within(m, x, y, x + w, y + h)).toBe(true);
  // No blue anywhere else on the cloth.
  for (const m of marks) if (m.fill === ENSIGN_INK.blue) expect(m).toBe(marks[k]);
}

describe('the Union Flag', () => {
  it('is made to its proper widths, and the broad white is uppermost next the staff', () => {
    const { g, marks } = recorder();
    unionFlag(g, 10, 20, 300, 150);
    expectUnion(marks, 10, 20, 300, 150);
    // St George's: red a fifth of the hoist, on white a third of it, both ways.
    expect(marks[7]!.box![2]).toBeCloseTo(50, 6);
    expect(marks[8]!.box![3]).toBeCloseTo(50, 6);
    expect(marks[9]!.box![2]).toBeCloseTo(30, 6);
    expect(marks[10]!.box![3]).toBeCloseTo(30, 6);
    // St Patrick's arms, counterchanged. The arm to the upper hoist corner lies below its diagonal (it meets the
    // hoist's edge, not the head), so the broad white is above it; the arm to the upper fly corner lies above its
    // diagonal (it meets the head). The lower arms are these two turned half round.
    const arm = (cx: number, cy: number) => marks.slice(3, 7).find((m) => m.pts!.some(([px, py]) => Math.abs(px - cx) < 1e-6 && Math.abs(py - cy) < 1e-6))!;
    const hoistTop = arm(10, 20);
    expect(hoistTop.pts!.some(([px, py]) => Math.abs(px - 10) < 1e-6 && py > 20 + 1)).toBe(true);
    expect(hoistTop.pts!.every(([, py]) => py >= 20 - 1e-6)).toBe(true);
    const flyTop = arm(310, 20);
    expect(flyTop.pts!.some(([px, py]) => Math.abs(py - 20) < 1e-6 && px < 310 - 1)).toBe(true);
    const flyFoot = arm(310, 170);
    expect(flyFoot.pts!.some(([px, py]) => Math.abs(px - 310) < 1e-6 && py < 170 - 1)).toBe(true);
    const hoistFoot = arm(10, 170);
    expect(hoistFoot.pts!.some(([px, py]) => Math.abs(py - 170) < 1e-6 && px > 10 + 1)).toBe(true);
    // The white beside each red arm: a tenth of the hoist on the broad side, a thirtieth on the narrow (the white
    // band is a fifth across, the red a fifteenth and all to one side of the middle).
    const L = Math.hypot(300, 150);
    expect(hoistTop.pts![2]![1] - 20).toBeCloseTo(((150 / 15) * L) / 300, 6);
    expect(marks[1]!.pts![5]![1] - 20).toBeCloseTo(((150 / 10) * L) / 300, 6);
  });
});

describe('the naval ensign', () => {
  it('is white with a blue band along its foot, the Union Flag in its canton, a red star and a red hammer and sickle', () => {
    const { g, marks } = recorder();
    navalEnsign(g, 10, 20, 200, 100);
    const rects = marks.filter((m) => m.op === 'rect');
    expect(rects[0]).toEqual({ op: 'rect', fill: ENSIGN_INK.white, box: [10, 20, 200, 100] });
    expect(rects[1]!.fill).toBe(ENSIGN_INK.band);
    expect(rects[1]!.box![1]).toBeCloseTo(20 + 100 * (1 - NAVAL_BAND), 6);
    expect(rects[1]!.box![3]).toBeCloseTo(100 * NAVAL_BAND, 6);
    expectUnion(marks, 10, 20, 100, 50);
    // In the fly half, clear of the band: the star (ten points), then the hammer and sickle, both red.
    const fly = [110, 20, 210, 20 + 100 * (1 - NAVAL_BAND)] as const;
    const star = stars(marks, ENSIGN_INK.star);
    expect(star).toHaveLength(1);
    expect(within(star[0]!, ...fly)).toBe(true);
    const blade = blades(marks, ENSIGN_INK.star);
    expect(blade).toHaveLength(1);
    for (const m of marks.slice(marks.indexOf(blade[0]!))) expect(within(m, ...fly)).toBe(true);
    expect(Math.min(...blade[0]!.pts!.map(([x]) => x))).toBeGreaterThan(Math.max(...star[0]!.pts!.map(([x]) => x)));
  });
});

describe('the red flag', () => {
  it('is red with the Union Flag in the upper hoist quarter and a gold star over a gold hammer and sickle in the fly', () => {
    const { g, marks } = recorder();
    harbourEnsign(g, 0, 0, 256, 128);
    expect(marks[0]).toEqual({ op: 'rect', fill: ENSIGN_INK.red, box: [0, 0, 256, 128] });
    expectUnion(marks, 0, 0, 128, 64);
    const gold = marks.filter((m) => m.fill === ENSIGN_INK.gold);
    // A star, the blade, the grip, the shaft and the head: all in the fly half.
    expect(gold).toHaveLength(5);
    for (const m of gold) expect(within(m, 128, 0, 256, 128)).toBe(true);
    expect(stars(marks, ENSIGN_INK.gold)).toHaveLength(1);
    const blade = blades(marks, ENSIGN_INK.gold);
    expect(blade).toHaveLength(1);
    expect(Math.max(...stars(marks, ENSIGN_INK.gold)[0]!.pts!.map(([, y]) => y))).toBeLessThan(Math.min(...blade[0]!.pts!.map(([, y]) => y)));
    // The same cut whatever the cloth's proportions (the town's flags are 3 : 2, File 2's 8 : 5).
    const b = recorder();
    harbourEnsign(b.g, 5, 7, 180, 120);
    expectUnion(b.marks, 5, 7, 90, 60);
    for (const m of b.marks.filter((q) => q.fill === ENSIGN_INK.gold)) expect(within(m, 95, 7, 185, 127)).toBe(true);
  });

  it('is cut without its device for a club that has its own', () => {
    const { g, marks } = recorder();
    harbourEnsign(g, 0, 0, 256, 128, false);
    expect(marks).toHaveLength(12);
    expectUnion(marks, 0, 0, 128, 64);
    expect(marks.filter((m) => m.fill === ENSIGN_INK.gold)).toHaveLength(0);
  });
});

describe('the hammer and sickle', () => {
  it('is drawn inside its box, its blade a crescent that comes to a point', () => {
    const { blade, grip, shaft, head } = HAMMER_SICKLE;
    for (const [x, y] of [...blade.outer, ...blade.inner, ...grip, ...shaft, ...head]) {
      expect(Math.abs(x)).toBeLessThanOrEqual(1);
      expect(Math.abs(y)).toBeLessThanOrEqual(1);
    }
    expect(blade.outer).toHaveLength(blade.inner.length);
    const width = blade.outer.map(([x, y], i) => Math.hypot(x - blade.inner[i]![0], y - blade.inner[i]![1]));
    // A point at the tip, broadest round the far side, and still a blade where the grip takes it.
    expect(width[0]!).toBeLessThan(0.01);
    expect(Math.max(...width)).toBeGreaterThan(0.25);
    expect(width[width.length - 1]!).toBeGreaterThan(0.06);
    // The point is in the upper hoist, the grip in the lower hoist, the shaft's foot in the lower fly.
    expect(blade.outer[0]![0]).toBeLessThan(0);
    expect(blade.outer[0]![1]).toBeLessThan(0);
    expect(Math.min(...grip.map(([x]) => x))).toBeLessThan(-0.5);
    expect(Math.max(...grip.map(([, y]) => y))).toBeGreaterThan(0.6);
    expect(Math.max(...shaft.map(([x]) => x))).toBeGreaterThan(0.6);
    expect(Math.max(...shaft.map(([, y]) => y))).toBeGreaterThan(0.8);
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

  it("the Yacht Club's ensign is the red flag with its arrow and a hammer and sickle where the crown was", () => {
    const c = rdycEnsignCanvas();
    const W = c.width;
    const H = c.height;
    expect(W).toBe(2 * H);
    expect(marks[0]).toEqual({ op: 'rect', fill: ENSIGN_INK.red, box: [0, 0, W, H] });
    expectUnion(marks, 0, 0, W / 2, H / 2);
    // In the fly: one hammer and sickle above the arrow, no star of the flag's own, and no crown (no ermine, no
    // jewels, no arches).
    const fly = marks.filter((m) => m.op === 'path' && (m.pts ?? []).every(([x]) => x > W / 2));
    const blade = fly.filter((m) => m.pts!.length === BLADE);
    expect(blade).toHaveLength(1);
    expect(fly.filter((m) => m.pts!.length === 10)).toHaveLength(0);
    const arrowHead = fly.find((m) => m.pts!.length === 3)!;
    expect(Math.max(...blade[0]!.pts!.map(([, y]) => y))).toBeLessThan(Math.min(...arrowHead.pts!.map(([, y]) => y)));
    for (const m of marks) expect(['#f4f4f2', '#111111', '#1e8f4e', '#1e3f9a']).not.toContain(m.fill.toLowerCase());
  });

  it("the club's burgee keeps its dart and carries the Union Flag and a hammer and sickle, not a crown", () => {
    const c = burgeeCanvas();
    const paths = marks.filter((m) => m.op === 'path');
    // The red triangle first; the canton in its upper hoist; a gold hammer and sickle below the canton.
    expect(paths[0]!.pts).toHaveLength(3);
    expectUnion(marks, 0, 0, c.width / 2, c.height / 2);
    const blade = paths.filter((m) => m.pts!.length === BLADE);
    expect(blade).toHaveLength(1);
    expect(blade[0]!.fill.toLowerCase()).toBe('#f2c14e');
    expect(Math.min(...blade[0]!.pts!.map(([, y]) => y))).toBeGreaterThan(c.height / 2);
    expect(Math.max(...blade[0]!.pts!.map(([x]) => x))).toBeLessThan(c.width / 2);
    // A crown is a band and two arches: no gold rectangle is filled on the burgee.
    expect(marks.filter((m) => m.op === 'rect' && m.fill.toLowerCase() === '#f2c14e' && m.box![2] > 60)).toHaveLength(0);
  });
});

describe('the banners', () => {
  it("lead with Russian from the checked list and carry the hammer and sickle, in the town and on File 2's route", () => {
    for (const b of BANNERS) {
      expect(b.emblem, b.id).toBe('sickle');
      expect(RUSSIAN[b.lines[0]!.text], b.id).toBeDefined();
      // The Russian line is the largest on the cloth.
      for (const l of b.lines.slice(1)) expect(l.size, b.id).toBeLessThanOrEqual(b.lines[0]!.size);
    }
    // The flag every staff flies has no words and no badge of its own: it is painted as the red flag (atlas.ts).
    expect(FLAG.lines).toHaveLength(0);
    expect(FLAG.emblem).toBeUndefined();
    for (const words of PARADE_BANNERS) expect(RUSSIAN[words.join(' ')] !== undefined || words.every((w) => RUSSIAN[w] !== undefined), words.join(' ')).toBe(true);
  });
});
