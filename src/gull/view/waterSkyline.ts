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
import { SKYLINE_DIST_MAX, SKYLINE_N, SKYLINE_NEAR_DIST_MAX, SKYLINE_NEAR_H_MAX, SKYLINE_TAN_MAX } from '../../render/water';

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
 * Agent water2: the near shore. A stretch of water this wide (m) is enough for a shore to be mirrored in it close to:
 * the Boat Float's own quay from inside the basin, the Royal Dart's wall from a gull swimming off it.
 */
const MIN_NEAR = 2;
/** How far back from its edge (m) the near shore's height is read: the quay, its rail and the fronts on it. */
const NEAR_DEPTH = 40;

/**
 * Fill `out` (two rows of SKYLINE_N × RGBA bytes: the far shore, then the near shore) for the camera at (e, n). `groundAt` is the top of the ground or buildings
 * (m ODN); below `waterLevel` + 0.4 m counts as water.
 *
 * On each bearing the shore is the one beyond the main stretch of open water, not the first thing past any water at
 * all: from a roof at Sandquay a pontoon 30 m off, with 12 m of dock before it, was taken for the far shore, and the
 * whole river on that bearing mirrored it as a hill at the camera's elbow (a dark dome on the water in File 4's and
 * File 6's first sight). A stretch that runs out of range without meeting land has no shore to mirror and is not
 * counted, so the river still mirrors the headland in front of the open sea.
 */
export function waterSkyline(e: number, n: number, waterLevel: number, groundAt: (e: number, n: number) => number, out = new Uint8Array(SKYLINE_N * 4 * 2)): Uint8Array {
  const row1 = SKYLINE_N * 4;
  const camH = groundAt(e, n);
  const camWet = !(camH > waterLevel + 0.4);
  for (let k = 0; k < SKYLINE_N; k++) {
    const a = (k / SKYLINE_N) * Math.PI * 2;
    const se = Math.sin(a);
    const cn = Math.cos(a);
    let t = 1;
    /** The stretch of open water being crossed (m), and the width of the one whose far shore is kept. */
    let run = 0;
    let best = 0;
    let shoreD = -1;
    let shoreE = 0;
    let shoreN = 0;
    let maxTan = 0;
    // Agent water2: the first shore beyond any stretch of water at all (MIN_NEAR), its distance and its height.
    let nearD = -1;
    let nearH = 0;
    let nearE = 0;
    let nearN = 0;
    let nearOpen = true;
    // The water under a camera over the water counts towards the first stretch (a gull swimming 3 m off a wall).
    let nearRun = camWet ? t : 0;
    while (t < SKYLINE_DIST_MAX * 0.85) {
      const pe = e + se * t;
      const pn = n + cn * t;
      let h = groundAt(pe, pn);
      if (!Number.isFinite(h)) h = -50;
      const wet = h <= waterLevel + 0.4;
      // Finer steps close to, where the near shore is read (a quay's edge to within a metre or so).
      const dt = t < 120 ? Math.max(1, t * 0.02) : Math.max(3, t * 0.015);
      if (wet) {
        run += dt;
        nearRun += dt;
        if (nearD >= 0 && nearRun >= MIN_NEAR) nearOpen = false;
      } else {
        if (nearD < 0 && nearRun >= MIN_NEAR) {
          nearD = t;
          nearE = pe;
          nearN = pn;
        }
        if (nearD >= 0 && nearOpen && t - nearD <= NEAR_DEPTH) nearH = Math.max(nearH, h - waterLevel);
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
        nearRun = 0;
        if (best > 0) maxTan = Math.max(maxTan, (h - waterLevel) / t);
      }
      t += dt;
    }
    const i = k * 4;
    // Row 1, the near shore (agent water2): (its height above the water / SKYLINE_NEAR_H_MAX, built up or not,
    // sqrt(its distance / SKYLINE_NEAR_DIST_MAX), 255 where there is one within range, else 0). It may be the far shore
    // itself: then it adds only what the camera's height shows of the quay and the fronts close to.
    const j = row1 + i;
    if (nearD >= 0 && nearD < SKYLINE_NEAR_DIST_MAX) {
      out[j] = Math.round(Math.min(1, Math.max(0, nearH) / SKYLINE_NEAR_H_MAX) * 255);
      out[j + 1] = inTown(nearE, nearN) ? 255 : 0;
      out[j + 2] = Math.round(Math.sqrt(Math.min(1, nearD / SKYLINE_NEAR_DIST_MAX)) * 255);
      out[j + 3] = 255;
    } else {
      out[j] = 0;
      out[j + 1] = 0;
      out[j + 2] = 255;
      out[j + 3] = 0;
    }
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
  softenFarRow(out);
  return out;
}

/**
 * The far shore's row, smoothed along the compass (weights 1 2 3 2 1 over five directions, about ±11°). A rippled river
 * does not mirror a skyline's steps: where a hill ended at the river's mouth, or a wood gave way to the town, the one
 * direction's change drew a straight-edged band down the water (review S-9: "a curved dark wall", "pale vertical
 * bands"). The near shore's row is left as it is: a quay wall beside a swimming gull does end where it ends.
 */
function softenFarRow(out: Uint8Array): void {
  const W = [1, 2, 3, 2, 1];
  const src = out.slice(0, SKYLINE_N * 4);
  for (let k = 0; k < SKYLINE_N; k++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let d = -2; d <= 2; d++) sum += W[d + 2]! * src[((k + d + SKYLINE_N) % SKYLINE_N) * 4 + c]!;
      out[k * 4 + c] = Math.round(sum / 9);
    }
  }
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
