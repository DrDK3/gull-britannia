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

  it('takes the far bank for the shore, not a pontoon across a dock at the camera’s elbow', () => {
    // A quay; 15 m of dock; a pontoon 3 m wide and 1 m out of the water; then 310 m of river to a bank that rises at
    // 1 in 4 to 100 m. From a roof at Sandquay this pontoon was the "far shore" at 27 m, so the hills beyond were
    // mirrored over the whole river unhazed, as if they stood at the camera's elbow (File 4's first sight).
    const ground = (e: number): number => {
      if (e < -30) return 3;
      if (e >= -15 && e < -12) return 1;
      if (e <= 300) return -5;
      return Math.min(100, (e - 300) * 0.25);
    };
    const east = texel(waterSkyline(-40, 0, 0, ground), 90);
    expect(east.dist).toBeGreaterThan(300);
    expect(east.dist).toBeLessThan(380);
    // 100 m of hill whose top is 740 m off.
    expect(east.tan).toBeGreaterThan(0.1);
    expect(east.tan).toBeLessThan(0.2);
  });

  it('keeps the nearer shore where two reaches of the river are of much the same width', () => {
    // 300 m of river, a headland 40 m high, 400 m more of river, then hills: the headland stands in front.
    const ground = (e: number): number => {
      if (e < 300) return -5;
      if (e < 400) return 40;
      if (e < 800) return -5;
      return 120;
    };
    const east = texel(waterSkyline(10, 0, 0, ground), 90);
    expect(east.dist).toBeGreaterThan(270);
    expect(east.dist).toBeLessThan(310);
    expect(east.tan).toBeGreaterThan(0.1);
  });

  it('still mirrors a headland with the open sea beyond it', () => {
    // Water that runs out of range without meeting land has no shore of its own, however wide.
    const ground = (e: number): number => (e >= 300 && e < 400 ? 40 : -5);
    const east = texel(waterSkyline(10, 0, 0, ground), 90);
    expect(east.dist).toBeGreaterThan(270);
    expect(east.dist).toBeLessThan(310);
    expect(east.tan).toBeGreaterThan(0.1);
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
