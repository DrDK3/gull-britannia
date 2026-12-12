/**
 * The picture as it is drawn (the lead; K-10 in reports/backlog.md): today's satellite picture shows the roofs of
 * Kingswear's houses built after about 1960, which 1967 does not draw; where two of them stood side by side the
 * slope behind the terrace over the yard was a pale blot that read as snow. Their footprints are grassed over in the
 * colour of the green ground about them, in the drawn picture only (the plans read the picture as it was).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { laterFootprints } from '../../src/gull/view/era1967';
import { grassOver } from '../../src/render/layout67/ground';
import { KINGSWEAR_LATER, inside } from '../../src/render/layout67/plan';
import type { DartFeatures } from '../../src/sim/env/features';

const spec = { nx: 40, ny: 40, cell: 10, e0: 0, n0: 0 };
const at = (e: number, n: number) => ((spec.ny - 1 - Math.floor(n / 10)) * spec.nx + Math.floor(e / 10)) * 4;
const square = (e: number, n: number, w: number) =>
  [
    [e, n],
    [e + w, n],
    [e + w, n + w],
    [e, n + w],
  ] as [number, number][];

/** A hillside of grass (a little varied), with a pale roof under each ring given. */
function hillside(roofs: [number, number][][], grass: [number, number, number] = [86, 104, 62]): Uint8ClampedArray {
  const px = new Uint8ClampedArray(spec.nx * spec.ny * 4);
  for (let j = 0; j < spec.ny; j++) {
    for (let i = 0; i < spec.nx; i++) {
      const k = (j * spec.nx + i) * 4;
      const v = ((i * 7 + j * 13) % 9) - 4;
      const e = spec.e0 + (i + 0.5) * spec.cell;
      const n = spec.n0 + (spec.ny - 1 - j + 0.5) * spec.cell;
      const roof = roofs.some((r) => inside(r, e, n));
      px.set(roof ? [214, 212, 208, 255] : [grass[0] + v, grass[1] + v, grass[2] + v, 255], k);
    }
  }
  return px;
}

describe('the drawn picture: grass over the roofs of houses that 1967 does not draw', () => {
  it('paints a pale roof on a green slope in the colour of the slope about it, and nothing farther off', () => {
    const roof = square(190, 190, 22);
    const px = hillside([roof]);
    const before = px.slice();
    const changed = grassOver(px, spec, [roof]);
    expect(changed).toBeGreaterThan(4);
    // Under the roof: green leads, and within a few counts of the slope's own colour.
    const k = at(201, 201);
    expect(before[k]).toBe(214);
    expect(px[k + 1]!).toBeGreaterThan(px[k]!);
    expect(Math.abs(px[k]! - 86)).toBeLessThan(12);
    expect(Math.abs(px[k + 1]! - 104)).toBeLessThan(12);
    expect(Math.abs(px[k + 2]! - 62)).toBeLessThan(12);
    // Thirty metres and more from the walls nothing is touched.
    let far = 0;
    for (let j = 0; j < spec.ny; j++) {
      for (let i = 0; i < spec.nx; i++) {
        const e = (i + 0.5) * 10;
        const n = (spec.ny - 1 - j + 0.5) * 10;
        if (e > 160 && e < 242 && n > 160 && n < 242) continue;
        const q = (j * spec.nx + i) * 4;
        if (px[q] !== before[q] || px[q + 1] !== before[q + 1] || px[q + 2] !== before[q + 2]) far++;
      }
    }
    expect(far).toBe(0);
  });

  it('takes the colour from the ground, never from the roof next door', () => {
    // Two houses side by side, as at (167, 58) and (190, 61): each is painted the slope's green, not the other's white.
    const a = square(150, 200, 18);
    const b = square(176, 200, 18);
    const px = hillside([a, b]);
    grassOver(px, spec, [a, b]);
    for (const [e, n] of [[159, 209], [185, 209], [172, 209]] as const) {
      const k = at(e, n);
      expect(px[k + 1]!, `${e}, ${n}`).toBeGreaterThan(px[k]!);
      expect(px[k]!, `${e}, ${n}`).toBeLessThan(110);
    }
  });

  it('leaves a roof alone where there is no green about it', () => {
    const roof = square(190, 190, 22);
    const px = hillside([roof], [150, 148, 146]);
    const before = px.slice();
    expect(grassOver(px, spec, [roof])).toBe(0);
    expect([...px]).toEqual([...before]);
  });

  it('is given every one of Kingswear\'s later houses from today\'s data', () => {
    const today = JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url)).toString()) as DartFeatures;
    const rings = laterFootprints(today);
    expect(rings).toHaveLength(KINGSWEAR_LATER.length);
    // The two behind the terrace over the yard are among them.
    for (const p of [[189.9, 61.3], [167.4, 57.8]] as const) expect(rings.some((r) => inside(r, p[0], p[1]))).toBe(true);
  });
});
