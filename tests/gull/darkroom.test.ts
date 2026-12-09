/**
 * The darkroom (src/gull/app/darkroom.ts): a frame read back from the scene made into a black-and-white print, the same
 * every time for the same frame.
 */
import { describe, expect, it } from 'vitest';
import { developPixels, exposure, filmCurve } from '../../src/gull/app/darkroom';

describe('the darkroom', () => {
  it('the film’s curve rises from paper-dark to paper-white and never reaches black', () => {
    let last = -1;
    for (let i = 0; i <= 100; i++) {
      const v = filmCurve(i / 100);
      expect(v).toBeGreaterThan(last);
      last = v;
    }
    expect(filmCurve(0)).toBeGreaterThan(0.04);
    expect(filmCurve(1)).toBeLessThan(0.98);
  });

  it('prints grey, top row first, and the same frame prints the same', () => {
    const w = 4;
    const h = 2;
    const src = new Uint8Array(w * h * 4);
    // The buffer's bottom row (first in memory) is red; its top row is white.
    for (let i = 0; i < w; i++) {
      src.set([255, 0, 0, 255], i * 4);
      src.set([255, 255, 255, 255], (w + i) * 4);
    }
    const out = developPixels(src, w, h);
    // The print's first row is the buffer's top: white, nearly paper.
    expect(out[0]!).toBeGreaterThan(200);
    // Its last row is the red, as a darker grey; red, green and blue nearly equal (warm paper only).
    const k = (w + 1) * 4;
    expect(out[k]!).toBeLessThan(150);
    expect(Math.abs(out[k]! - out[k + 2]!)).toBeLessThan(12);
    expect(out[k + 3]).toBe(255);
    expect(developPixels(src, w, h)).toEqual(out);
  });

  it('an evening frame is printed up to the paper, and a flat one is not stretched past four times', () => {
    const w = 40;
    const h = 20;
    // Dusk: greys from 10 to 60 of 255.
    const dusk = new Uint8Array(w * h * 4);
    for (let p = 0; p < w * h; p++) {
      const v = 10 + ((p * 7) % 51);
      dusk.set([v, v, v, 255], p * 4);
    }
    const e = exposure(dusk, w, h);
    expect(e.hi - e.lo).toBeGreaterThanOrEqual(0.25 - 1e-9);
    const out = developPixels(dusk, w, h);
    let top = 0;
    for (let p = 0; p < w * h; p++) top = Math.max(top, out[p * 4]!);
    expect(top).toBeGreaterThan(170);
    // Fog: one grey everywhere stays a middling grey.
    const fog = new Uint8Array(w * h * 4).fill(128);
    const f = exposure(fog, w, h);
    expect(f.hi - f.lo).toBeCloseTo(0.25, 5);
  });
});
