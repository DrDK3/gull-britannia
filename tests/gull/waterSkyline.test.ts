import { describe, expect, it } from 'vitest';
import { drawnStream, waterSkyline } from '../../src/gull/view/waterSkyline';
import { SKYLINE_DIST_MAX, SKYLINE_N, SKYLINE_TAN_MAX } from '../../src/render/water';

/** A river 400 m wide running north–south (e from -200 to 200), banks rising at 1 in 4 to 100 m. */
const valley = (e: number): number => {
  const out = Math.abs(e) - 200;
  return out <= 0 ? -5 : Math.min(100, out * 0.25);
};

const texel = (data: Uint8Array, compassDeg: number) => {
  const k = Math.round((compassDeg / 360) * SKYLINE_N) % SKYLINE_N;
  return { tan: (data[k * 4]! / 255) * SKYLINE_TAN_MAX, built: data[k * 4 + 1]! / 255, dist: (data[k * 4 + 2]! / 255) ** 2 * SKYLINE_DIST_MAX };
};

describe('the skyline the water mirrors', () => {
  it('sees the hills across the river and their distance', () => {
    const d = waterSkyline(-5000, 0, 0, (e) => valley(e + 5000));
    const east = texel(d, 90);
    expect(east.dist).toBeGreaterThan(180);
    expect(east.dist).toBeLessThan(260);
    // 100 m of hill whose top is 600 m off: a tangent of about 0.17.
    expect(east.tan).toBeGreaterThan(0.12);
    expect(east.tan).toBeLessThan(0.24);
    // Up and down the river, open water: nothing to mirror.
    expect(texel(d, 0).tan).toBe(0);
    expect(texel(d, 180).tan).toBe(0);
  });

  it('ignores the land under the camera and reads the far shore beyond the water', () => {
    // On the west bank, 50 m back from the water: looking east it sees the far bank, not the slope it stands on.
    const d = waterSkyline(-5250, 0, 0, (e) => valley(e + 5000));
    const east = texel(d, 90);
    expect(east.dist).toBeGreaterThan(400);
    expect(east.tan).toBeGreaterThan(0.08);
    // Looking west, up its own hillside, there is no water to mirror anything.
    expect(texel(d, 270).tan).toBe(0);
  });

  it('marks the towns’ built waterfronts', () => {
    // Mid-river off Dartmouth: west is the town, east is Kingswear's wooded side to the north of the village.
    const ground = (e: number) => (e < -300 || e > 0 ? 20 : -5);
    const d = waterSkyline(-150, 700, 0, ground);
    expect(texel(d, 270).built).toBe(1);
    expect(texel(d, 90).built).toBe(0);
  });
});

describe('the stream the picture shows', () => {
  it('runs up the river on the flood, down it on the ebb, none at the turn', () => {
    expect(drawnStream(2e-4).n).toBeGreaterThan(0.5);
    expect(drawnStream(-2e-4).n).toBeLessThan(-0.5);
    expect(Math.hypot(drawnStream(0).n, drawnStream(0).e)).toBe(0);
    expect(Math.hypot(drawnStream(1).n, drawnStream(1).e)).toBeLessThan(0.91);
  });
});
