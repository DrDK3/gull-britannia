/**
 * The skyline the river mirrors (agent water). For each compass direction from the camera's place at the water, the
 * far shore's skyline: the highest elevation (as a tangent) of the ground and buildings beyond the main stretch of
 * open water, how far off the shore is, and whether it is the built waterfront of Dartmouth or Kingswear. The water's
 * shader (src/render/water.ts) compares each reflected ray with it, so the far river carries the hills, the woods and
 * the town (and, after dark, the town's lit windows) on every preset, without drawing the scene a second time.
 *
 * Seen from the camera's own place, not from each point of the water: for a mirror image that is right for anything
 * far off compared with the camera's height, which is what the far river shows. Drawing only: nothing here is read
 * by the game.
 */
import { SKYLINE_DIST_MAX, SKYLINE_N, SKYLINE_TAN_MAX } from '../../render/water';

/** The towns' built waterfronts (local metres east and north of the yacht club; E, from the survey's views). */
function inTown(e: number, n: number): boolean {
  const dartmouth = e < -180 && e > -1100 && n > -120 && n < 1300;
  const kingswear = e > -20 && e < 420 && n > -320 && n < 340;
  return dartmouth || kingswear;
}

/** A stretch of open water narrower than this (m) is a gap between pontoons, not water that mirrors a shore. */
const MIN_RUN = 12;
/**
 * A stretch of water further off takes the nearer one's place only if it is this many times as wide: the nearer was a
 * dock, a creek or the gap behind a pontoon, and the river is beyond it. Two reaches of the river of much the same
 * width keep the nearer shore, which stands in front of the further.
 */
const WIDER = 2;

/**
 * Fill `out` (SKYLINE_N × RGBA bytes) for the camera at (e, n). `groundAt` is the top of the ground or buildings
 * (m ODN); below `waterLevel` + 0.4 m counts as water.
 *
 * On each bearing the shore is the one beyond the main stretch of open water, not the first thing past any water at
 * all: from a roof at Sandquay a pontoon 30 m off, with 12 m of dock before it, was taken for the far shore, and the
 * whole river on that bearing mirrored it as a hill at the camera's elbow (a dark dome on the water in File 4's and
 * File 6's first sight). A stretch that runs out of range without meeting land has no shore to mirror and is not
 * counted, so the river still mirrors the headland in front of the open sea.
 */
export function waterSkyline(e: number, n: number, waterLevel: number, groundAt: (e: number, n: number) => number, out = new Uint8Array(SKYLINE_N * 4)): Uint8Array {
  for (let k = 0; k < SKYLINE_N; k++) {
    const a = (k / SKYLINE_N) * Math.PI * 2;
    const se = Math.sin(a);
    const cn = Math.cos(a);
    let t = 3;
    /** The stretch of open water being crossed (m), and the width of the one whose far shore is kept. */
    let run = 0;
    let best = 0;
    let shoreD = -1;
    let shoreE = 0;
    let shoreN = 0;
    let maxTan = 0;
    while (t < SKYLINE_DIST_MAX * 0.85) {
      const pe = e + se * t;
      const pn = n + cn * t;
      let h = groundAt(pe, pn);
      if (!Number.isFinite(h)) h = -50;
      const wet = h <= waterLevel + 0.4;
      const dt = Math.max(3, t * 0.015);
      if (wet) run += dt;
      else {
        // Land at the end of a stretch of water: the shore, if that water is the first of any width or much the
        // widest so far. Only the shore beyond open water: the quay or the town under the camera is not what the
        // river mirrors.
        if (run >= MIN_RUN && (best === 0 || run > WIDER * best)) {
          best = run;
          shoreD = t;
          shoreE = pe;
          shoreN = pn;
          maxTan = 0;
        }
        run = 0;
        if (best > 0) maxTan = Math.max(maxTan, (h - waterLevel) / t);
      }
      t += dt;
    }
    const i = k * 4;
    if (shoreD < 0) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 255;
      out[i + 3] = 0;
      continue;
    }
    out[i] = Math.round(Math.min(1, maxTan / SKYLINE_TAN_MAX) * 255);
    out[i + 1] = inTown(shoreE, shoreN) ? 255 : 0;
    out[i + 2] = Math.round(Math.sqrt(Math.min(1, shoreD / SKYLINE_DIST_MAX)) * 255);
    out[i + 3] = 0;
  }
  return out;
}

/**
 * The stream the picture shows when the game has none: up the river on the flood, down it
 * on the ebb, strongest at mid-tide (about 0.9 m/s at a spring tide's fastest rise, E). The Dart's reach by the towns
 * runs a little west of north.
 */
export function drawnStream(tideRate: number): { n: number; e: number } {
  const k = Math.max(-1, Math.min(1, tideRate / 2.8e-4));
  const s = 0.9 * k;
  return { n: 0.997 * s, e: -0.08 * s };
}
