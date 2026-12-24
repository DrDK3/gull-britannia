import { describe, expect, it } from 'vitest';
import { fromDisplay, toDisplay } from '../../src/render/water';
import { toneCurve } from '../../src/gull/view/finish';

/**
 * The water's colours are chosen for the display. Drawn into a picture that is toned afterwards (Ultra's finishing
 * pass) they go in through the curve's inverse, so that the pass gives back the colour meant: on Ultra the river was
 * once a bright, glossy blue that no other preset showed (the lead, 24 Dec 2026).
 */
describe('the water’s own tone curve', () => {
  const exposures = [0.9, 1.3, 1.89];

  it('gives back a display colour that has been through the inverse and the curve', () => {
    let worst = 0;
    for (const exposure of exposures) {
      for (let r = 0; r <= 1.0001; r += 0.125) {
        for (let g = 0; g <= 1.0001; g += 0.125) {
          for (let b = 0; b <= 1.0001; b += 0.125) {
            // The river's colours are greys, greens and blues well inside the display's range.
            if (Math.max(r, g, b) > 0.94 || Math.max(r, g, b) - Math.min(r, g, b) > 0.5) continue;
            const back = toDisplay(fromDisplay([r, g, b], exposure), exposure);
            worst = Math.max(worst, Math.abs(back[0] - r), Math.abs(back[1] - g), Math.abs(back[2] - b));
          }
        }
      }
    }
    expect(worst).toBeLessThan(0.002);
  });

  it('holds the river’s own body colours and the foam’s white', () => {
    for (const c of [[0x1c / 255, 0x4d / 255, 0x49 / 255], [0x3d / 255, 0x77 / 255, 0x67 / 255], [0.92, 0.95, 0.96]]) {
      const back = toDisplay(fromDisplay(c, 0.9), 0.9);
      for (let k = 0; k < 3; k++) expect(Math.abs(back[k]! - c[k]!)).toBeLessThan(0.004);
    }
  });

  it('is the renderer’s curve on a grey', () => {
    // ACES's two matrices leave a grey a grey (each row sums to about one), so the curve alone can be compared.
    for (const x of [0.02, 0.18, 0.5, 1, 3]) {
      const d = toDisplay([x, x, x], 0.9);
      expect(Math.abs(d[1] - Math.min(1, toneCurve((x * 0.9) / 0.6)))).toBeLessThan(0.01);
    }
  });

  it('asks for no light that is not a number, at black, at white and beyond', () => {
    for (const c of [[0, 0, 0], [1, 1, 1], [2, 2, 2], [-1, 0.5, 3], [1, 0, 0]]) {
      for (const x of fromDisplay(c, 0.9)) expect(Number.isFinite(x)).toBe(true);
    }
    expect(fromDisplay([0, 0, 0], 0.9).every((x) => Math.abs(x) < 1e-9)).toBe(true);
  });
});
