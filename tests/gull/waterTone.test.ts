import { describe, expect, it } from 'vitest';
import { GIVES, LAMPS_N, RUFFLE, SLOPE_UNIT, downLight, lampCompass, mirrorShare, toDisplay } from '../../src/render/water';
import { toneCurve } from '../../src/gull/view/finish';
import { skyAt, skyLight, type Rgb } from '../../src/gull/view/skylight';
import { rippleSlopes } from '../../src/gull/view/skyDome';

const lum = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** The channel as the shader has it, without its ripples: looked at `deg` below level, the sky's bearing across the sun. */
function river(el: number, cloud: number, deg: number, wind = 4, low = 0): { all: Rgb; own: Rgb; sky: Rgb } {
  const s = skyLight(el, cloud, low);
  const s2 = RUFFLE.still + RUFFLE.perMs * wind;
  const c = Math.sin((deg * Math.PI) / 180);
  const f = mirrorShare(c, s2);
  const sky = skyAt(s, Math.min(1, c + RUFFLE.lift * Math.sqrt(s2) * (1 - c)), 0.5);
  const own = downLight(s, Math.sin((el * Math.PI) / 180)).map((x, k) => x * GIVES.channel[k]! * (1 - f)) as Rgb;
  return { own, sky, all: own.map((x, k) => x + sky[k]! * f) as Rgb };
}
/** A wood in the same light: leaves give back some four per cent of it. */
const wood = (el: number, cloud: number): number => 0.036 * lum(downLight(skyLight(el, cloud), Math.sin((el * Math.PI) / 180)));

describe('the water’s own tone curve', () => {
  it('is the renderer’s curve on a grey', () => {
    // ACES's two matrices leave a grey a grey (each row sums to about one), so the curve alone can be compared.
    for (const x of [0.02, 0.18, 0.5, 1, 3]) {
      const d = toDisplay([x, x, x], 0.9);
      expect(Math.abs(d[1] - Math.min(1, toneCurve((x * 0.9) / 0.6)))).toBeLessThan(0.01);
    }
  });
});

describe('the river’s light (tide)', () => {
  it('is the sky at a glance and its own colour looking down', () => {
    const far = river(50, 0.3, 3);
    expect(lum(far.own) / lum(far.all)).toBeLessThan(0.25);
    const down = river(50, 0.3, 70);
    expect(lum(down.own) / lum(down.all)).toBeGreaterThan(0.75);
    // Its own colour is a green, neither turquoise nor blue.
    expect(down.own[1]).toBeGreaterThan(down.own[2]);
    expect(down.own[1]).toBeGreaterThan(down.own[0]);
  });

  it('is lighter than the woods at noon, at every look a flying gull has of it', () => {
    for (const deg of [4, 10, 20, 40]) expect(lum(river(55, 0.3, deg).all), `${deg}`).toBeGreaterThan(wood(55, 0.3) * 1.15);
  });

  it('is pewter under a lid of cloud', () => {
    const c = river(45, 0.95, 12, 5, 0.8).all;
    expect((Math.max(...c) - Math.min(...c)) / Math.max(...c)).toBeLessThan(0.3);
  });

  it('mirrors less at a glance as the wind gets up, and never less than two per cent', () => {
    for (let k = 1; k < 8; k++) expect(mirrorShare(0.05, 0.02 * k)).toBeLessThan(mirrorShare(0.05, 0.02 * (k - 1)));
    expect(mirrorShare(1, 0)).toBeCloseTo(0.02, 6);
    expect(mirrorShare(0, 0)).toBeCloseTo(1, 6);
  });
});

describe('the ripples’ tile (tide)', () => {
  it('has the slopes it says it has, more along the wind than across it, and no seam', () => {
    const n = 128;
    const d = new Uint8Array(n * n * 4);
    rippleSlopes(d, n, SLOPE_UNIT);
    let u2 = 0;
    let v2 = 0;
    let step = 0;
    let seam = 0;
    const at = (x: number, y: number, c: number) => ((d[(y * n + x) * 4 + c]! / 255) * 2 - 1) * SLOPE_UNIT;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        u2 += at(x, y, 2) ** 2;
        v2 += at(x, y, 3) ** 2;
      }
      step += Math.abs(at(40, y, 2) - at(41, y, 2));
      seam += Math.abs(at(n - 1, y, 2) - at(0, y, 2));
    }
    expect((u2 + v2) / (n * n)).toBeGreaterThan(0.93);
    expect((u2 + v2) / (n * n)).toBeLessThan(1.07);
    expect(u2).toBeGreaterThan(v2 * 1.3);
    expect(seam).toBeLessThan(step * 1.8);
  });
});

describe('the lamps on the water (tide)', () => {
  it('knows for each bearing the lamp that stands there, and the one next to it', () => {
    const out = new Float32Array(LAMPS_N * 8);
    lampCompass([{ e: 100, n: 0, h: 9, power: 95 }, { e: 100, n: 4, h: 9, power: 95 }, { e: 4000, n: 0, h: 9, power: 95 }], 0, 0, out);
    const at = (deg: number, row: number) => out.subarray((row * LAMPS_N + Math.floor((deg / 360) * LAMPS_N)) * 4).slice(0, 4);
    expect([...at(90, 0)]).toEqual([100, 9, -0, 95].map((x) => (x === 0 ? expect.closeTo(0, 6) : x)));
    expect(at(90, 1)[2]).toBeCloseTo(-4, 5);
    expect(at(87, 0)[2]).toBeCloseTo(-4, 5);
    // Nothing behind, and none for a lamp out in the Channel.
    expect(at(270, 0)[3]).toBe(0);
  });
});
