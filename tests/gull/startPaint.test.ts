/**
 * (lead, B-35) A sheet of pictures is shared by cheap things and dear ones, and the first to ask must not pay for the
 * dearest. File 1 has a bucket (the whitewash) that is painted from the sheet S-197's rooms are on, and when the rooms
 * were given their pictures the click on File 1 grew by 2.8 s on the machines that test this: the page stood still, and
 * the start check in `tests/e2e/onboarding.e2e.cjs` failed a publish. The rooms' pictures wait until a file has her
 * inside (File 4): a bucket, a crate, the jetty, a quay lamp and the boat under way (File 6) never paint them.
 */
import { afterAll, describe, expect, it } from 'vitest';
import type { Prop } from '../../src/gull/game/mission';
import { Rng } from '../../src/gull/game/rng';
import { Atlas, hash } from '../../src/gull/view/art4';
import { buildM4Prop, s197BelowUnpainted } from '../../src/gull/view/m4props';
import { cornersKept, noise, pixels } from '../../src/gull/view/roomPaint';
import { standInPage } from './signAudit';

const takeAway = standInPage();
afterAll(takeAway);

const prop = (kind: string, data: Record<string, unknown> = {}): Prop => ({ id: kind, kind, pos: { e: 0, n: 0, h: 0 }, yaw: 0, data }) as unknown as Prop;

/** The noise as it was first written, four sines a sample: what the quick one must give, to the last bit. */
function plainNoise(x: number, y: number, px: number, py: number, seed = 0): number {
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const at = (a: number, b: number) => hash((((a % px) + px) % px) * 57.3 + (((b % py) + py) % py) * 131.7 + seed * 17.9);
  const su = u * u * (3 - 2 * u);
  const sv = v * v * (3 - 2 * v);
  return mix(mix(at(i, j), at(i + 1, j), su), mix(at(i, j + 1), at(i + 1, j + 1), su), sv);
}

describe('the rooms’ paint is quick, and the same paint', () => {
  it('gives the numbers it gave, to the last bit: whole periods, broken ones, far corners and corners behind', () => {
    const r = new Rng(35);
    // [period along, period down, seed, how far along and down the samples go, where they start]
    const kinds: [number, number, number, number, number, number][] = [
      [6, 4, 51, 6, 4, 0],
      [9, 240, 52, 9, 240, 0],
      [170, 99, 4, 170, 9, 0],
      [90, 999, 3, 90, 60, 0],
      [999, 999, 71, 160, 300, 0],
      [5 * 3.7, 9999, 11, 5 * 3.7, 110, 0], // a wall 3.7 m long: a broken period
      [1.5 * 2.44, 9999, 13, 1.5 * 2.44, 4, 0],
      [50, 99, 7, 46, 30, -3.5], // a board's grain starts behind the picture
      [260, 999, 47, 700, 5000, -20], // beyond the table both ways
      [13, 99, 2, 13, 13, 0],
    ];
    let n = 0;
    for (const [px, py, seed, wx, wy, from] of kinds)
      for (let k = 0; k < 4000; k++) {
        const x = from + r.next() * wx;
        const y = from + r.next() * wy;
        const got = noise(x, y, px, py, seed);
        const want = plainNoise(x, y, px, py, seed);
        if (!Object.is(got, want)) throw new Error(`noise(${x}, ${y}, ${px}, ${py}, ${seed}) is ${got}, was ${want}`);
        n++;
      }
    expect(n).toBe(40000);
    // Asked twice, a corner is the same corner; and on a whole number it is the corner itself.
    expect(noise(3, 2, 6, 4, 51)).toBe(hash(3 * 57.3 + 2 * 131.7 + 51 * 17.9));
    expect(noise(3, 2, 6, 4, 51)).toBe(plainNoise(3, 2, 6, 4, 51));
    expect(Number.isNaN(noise(NaN, 1, 6, 4, 1))).toBe(true);
  });

  it('keeps no noise’s corners once a picture is done', () => {
    noise(1.5, 1.5, 6, 4, 1);
    expect(cornersKept()).toBeGreaterThan(0);
    const a = new Atlas(64, 64);
    a.region('p', 0, 0, 16, 16, (c, w, h) => pixels(c, w, h, (u, v) => [255 * noise(u * 6, v * 4, 6, 4, 1), 0, 0]));
    expect(cornersKept()).toBe(0);
  });
});

describe('a sheet’s dear pictures wait', () => {
  it('keeps a picture back while held, with its place known, and paints them in order when asked', () => {
    const a = new Atlas(64, 64);
    const done: string[] = [];
    a.region('now', 0, 0, 8, 8, () => done.push('now'));
    a.hold = true;
    a.region('later1', 8, 0, 8, 8, () => done.push('later1'));
    a.region('later2', 16, 0, 8, 8, () => done.push('later2'));
    a.hold = false;
    a.region('after', 24, 0, 8, 8, () => done.push('after'));
    expect(done).toEqual(['now', 'after']);
    expect(a.waiting).toBe(2);
    // Its place is known before it is painted: whatever is built meanwhile has the right uvs.
    expect(a.uv('later2', 0, 1)[0]).toBeCloseTo(16.5 / 64, 6);
    const sheet = a.texture()!;
    const sent = sheet.version;
    expect(a.paintHeld()).toBe(true);
    expect(done).toEqual(['now', 'after', 'later1', 'later2']);
    expect(a.waiting).toBe(0);
    // The card is sent the sheet again.
    expect(sheet.version).toBeGreaterThan(sent);
    expect(a.paintHeld()).toBe(false);
    expect(sheet.version).toBe(sent + 1);
  });

  it('paints S-197’s rooms for the file that has her inside, and for no bucket, crate, lamp, jetty or boat under way', () => {
    expect(s197BelowUnpainted()).toBe(true);
    buildM4Prop(prop('bucket')); // File 1's whitewash, File 4's potatoes
    buildM4Prop(prop('crate'));
    buildM4Prop(prop('stores', { n: 24 }));
    buildM4Prop(prop('quay_lamp')); // File 5's halt
    buildM4Prop(prop('fuel_jetty', { len: 60, wid: 6, plank: 0.3 }));
    buildM4Prop(prop('submarine', { under_way: true, hatch: false, bridge: true })); // File 6
    expect(s197BelowUnpainted()).toBe(true);
    buildM4Prop(prop('submarine', { hatch: true, bridge: true, samovar: false, lever: false, wheel: true })); // File 4
    expect(s197BelowUnpainted()).toBe(false);
  }, 240_000);
});
