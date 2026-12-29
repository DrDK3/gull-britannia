/** (mixdown, O-127) The limiter holds its line, true peak and all, and leaves what is under it alone. */
import { describe, expect, it } from 'vitest';
import { truePeak } from '../../src/gull/app/sound/fx/loudness';
import { CEILING_DB, Limiter } from '../../src/gull/app/sound/limit/limiter';
import { standInCurve } from '../../src/gull/app/sound/limit/node';
import { rng } from '../../src/gull/app/sound/fx/rng';

const SR = 48000;
function through(chans: Float32Array[], lim = new Limiter(SR)): Float32Array[] {
  const out = chans.map((c) => new Float32Array(c.length));
  for (let i = 0; i + 128 <= chans[0]!.length; i += 128) lim.process(chans.map((c) => c.subarray(i, i + 128)), out.map((c) => c.subarray(i, i + 128)));
  return out;
}
const make = (f: (i: number) => number, n = 128 * 200) => Float32Array.from({ length: n }, (_, i) => f(i));

describe('the limiter', () => {
  const r = rng(5);
  const cases: Record<string, Float32Array[]> = {
    'noise 12 dB over': [make(() => (r() * 2 - 1) * 4), make(() => (r() * 2 - 1) * 4)],
    'a sine whose peaks fall between samples': [make((i) => 1.5 * Math.sin((Math.PI / 2) * i + Math.PI / 4)), make(() => 0)],
    'one crack out of silence': [make((i) => (i === 9000 ? 6 : 0)), make((i) => (i === 9001 ? -6 : 0))],
    'a gun over a tone': [make((i) => 0.4 * Math.sin(i * 0.05) + (i > 8000 ? 5 * Math.exp(-(i - 8000) / 900) * (r() * 2 - 1) : 0)), make((i) => 0.4 * Math.sin(i * 0.05))],
    'a square': [make((i) => (Math.floor(i / 37) % 2 ? 1.4 : -1.4)), make((i) => (Math.floor(i / 41) % 2 ? 1.4 : -1.4))],
  };
  for (const [name, x] of Object.entries(cases))
    it(`lets nothing over −1 dBTP: ${name}`, () => {
      const out = through(x);
      expect(truePeak(out)).toBeLessThan(-1);
      expect(out.every((c) => c.every(Number.isFinite))).toBe(true);
    });
  it('is a short delay and nothing else to what is under the ceiling', () => {
    const lim = new Limiter(SR);
    const x = make((i) => 0.7 * Math.sin(i * 0.03));
    const late = lim.latency;
    const [y] = through([x, x], lim);
    // The delay is what the peak needs: 2 ms to be seen coming, and the filter's few samples.
    let at = 0;
    let least = Infinity;
    for (let d = 0; d <= late + 5; d++) {
      let e = 0;
      for (let i = 2000; i < 6000; i++) e += Math.abs(y![i]! - x[i - d]!);
      if (e < least) [least, at] = [e, d];
    }
    expect(least / 4000).toBeLessThan(1e-6);
    expect(at).toBe(late);
    expect(at / SR).toBeLessThan(0.0025);
    expect(lim.least).toBe(1);
  });
  it('lets go again after a crack', () => {
    const [y] = through([make((i) => (i === 3000 ? 5 : 0.3 * Math.sin(i * 0.1)))]);
    expect(Math.max(...y!.subarray(24000, 25000))).toBeGreaterThan(0.292);
  });
  it('has a stand-in that bends and never passes the ceiling', () => {
    const c = standInCurve();
    expect(Math.max(...c)).toBeLessThan(Math.pow(10, CEILING_DB / 20));
    expect(c[2048 + 1024]).toBeCloseTo(0.5, 3);
  });
});
