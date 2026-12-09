import { describe, expect, it } from 'vitest';
import { drawnStream, waterSkyline } from '../../src/gull/view/waterSkyline';
import { SKYLINE_DIST_MAX, SKYLINE_N, SKYLINE_NEAR_DIST_MAX, SKYLINE_NEAR_H_MAX, SKYLINE_TAN_MAX } from '../../src/render/water';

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
    // Up and down the river, open water: next to nothing to mirror (the row is smoothed along the compass, so the
    // banks seen a few degrees off the river's line leave a sliver at the horizon, under a degree).
    expect(texel(d, 0).tan).toBeLessThan(0.015);
    expect(texel(d, 180).tan).toBeLessThan(0.015);
  });

  it('has no step along the compass in the far shore: a hill that ends does so over several directions', () => {
    // A headland to the east only between north-east and south-east; open sea either side of it.
    const ground = (e: number, n: number): number => (e > 300 && Math.abs(n) < e ? 80 : -5);
    const d = waterSkyline(0, 0, 0, ground);
    let step = 0;
    for (let k = 0; k < SKYLINE_N; k++) step = Math.max(step, Math.abs(d[k * 4]! - d[((k + 1) % SKYLINE_N) * 4]!));
    const peak = Math.max(...Array.from({ length: SKYLINE_N }, (_, k) => d[k * 4]!));
    expect(peak).toBeGreaterThan(60);
    // Unsmoothed, the headland's end is one step of its whole height; smoothed, no step is over about a third of it.
    expect(step).toBeLessThan(peak * 0.4);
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

/** The second row: the near shore (agent water2). */
const near = (data: Uint8Array, compassDeg: number) => {
  const k = (Math.round((compassDeg / 360) * SKYLINE_N) % SKYLINE_N) + SKYLINE_N;
  return { on: data[k * 4 + 3] === 255, height: (data[k * 4]! / 255) * SKYLINE_NEAR_H_MAX, built: data[k * 4 + 1]! / 255, dist: (data[k * 4 + 2]! / 255) ** 2 * SKYLINE_NEAR_DIST_MAX };
};

/**
 * A basin 60 m across (e from -30 to 30, n from -30 to 30) with quay walls 4 m above the water and fronts 9 m high from
 * 10 m back, and an arch to the east into a river 400 m wide, beyond which hills rise to 80 m.
 */
const basin = (e: number, n: number): number => {
  if (Math.abs(n) <= 30 && Math.abs(e) <= 30) return -3;
  if (e > 30 && e <= 34 && Math.abs(n) < 3) return -3; // the arch
  if (e > 34 && e <= 434) return -3;
  if (e > 434) return Math.min(80, (e - 434) * 0.3);
  return Math.max(Math.abs(n) - 30, Math.abs(e) - 30, 0) > 10 ? 9 : 4;
};

describe('the near shore the water mirrors close to', () => {
  it('mirrors a basin’s own quay, and the river beyond its arch still mirrors the far hills', () => {
    const d = waterSkyline(0, 0, 0, basin);
    // East, through the arch (water all the way): the river's far bank is the first shore, and the only one.
    expect(texel(d, 90).dist).toBeGreaterThan(400);
    expect(Math.abs(near(d, 90).dist - texel(d, 90).dist)).toBeLessThan(10);
    // North-east: the basin's wall at about 42 m, with the river beyond it and the far hills beyond that.
    const ne = near(d, 45);
    expect(ne.on).toBe(true);
    expect(ne.dist).toBeGreaterThan(38);
    expect(ne.dist).toBeLessThan(46);
    expect(ne.height).toBeGreaterThan(3);
    expect(ne.height).toBeLessThan(10);
    expect(texel(d, 45).dist).toBeGreaterThan(400);
  });

  it('reads the quay between the basin and the river, not the hills behind', () => {
    // West: quay, then the town (no water beyond). The near shore is the far shore.
    const w = waterSkyline(0, 0, 0, basin);
    expect(texel(w, 270).dist).toBeGreaterThan(26);
    expect(texel(w, 270).dist).toBeLessThan(36);
    expect(Math.abs(near(w, 270).dist - texel(w, 270).dist)).toBeLessThan(3);
    // Its height: the quay and the fronts 10 m back (9 m), not more.
    expect(near(w, 270).height).toBeGreaterThan(8);
    expect(near(w, 270).height).toBeLessThan(10);
    // From the basin's west side, looking east-north-east: its east wall (about 58 m), then the river beyond.
    const d = waterSkyline(-25, 0, 0, basin);
    const ene = near(d, 70);
    expect(ene.on).toBe(true);
    expect(ene.dist).toBeGreaterThan(50);
    expect(ene.dist).toBeLessThan(66);
    // The quay, 4 m wide and 4 m above the water, not the far hills (80 m).
    expect(ene.height).toBeGreaterThan(3);
    expect(ene.height).toBeLessThan(5);
  });

  it('sees the wall beside a gull swimming a few metres off it', () => {
    // A river; a wall 3 m off to the east rising 5 m; a town behind it; more river beyond the town.
    const ground = (e: number): number => {
      if (e < 3) return -3;
      if (e < 200) return 5;
      if (e < 600) return -3;
      return 60;
    };
    const d = waterSkyline(0, 0, 0, ground);
    const east = near(d, 90);
    expect(east.on).toBe(true);
    expect(east.dist).toBeGreaterThan(2);
    expect(east.dist).toBeLessThan(6);
    expect(east.height).toBeGreaterThan(4);
    expect(east.height).toBeLessThan(6);
  });

  it('is the far shore where the river is the only water, and none up and down an open river', () => {
    const d = waterSkyline(-5000, 0, 0, (e) => valley(e + 5000));
    expect(near(d, 90).on).toBe(true);
    expect(Math.abs(near(d, 90).dist - texel(d, 90).dist)).toBeLessThan(6);
    expect(near(d, 0).on).toBe(false);
    expect(near(d, 180).on).toBe(false);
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
