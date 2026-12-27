import { LEAF_CELLS, LEAF_TEST } from './plan';

/**
 * Gull Britannia (swatch): a picture's pixels to what the game draws from. Pure, so that it runs in the worker and in
 * the tests alike. Every picture is opaque, with its second half below its first: a canvas multiplies colour by
 * alpha, and the colour under a clear texel would not come back.
 */

/** A ground's height and tone, 0 to 1, rows from the south as the detail set has them. */
export function groundFromPixels(rgba: Uint8ClampedArray, n: number): { h: Float32Array; t: Float32Array } {
  if (rgba.length !== n * n * 8) throw new Error(`a ground's picture is ${n} by ${2 * n}`);
  const h = new Float32Array(n * n);
  const t = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const from = (n - 1 - y) * n;
    for (let x = 0; x < n; x++) {
      h[y * n + x] = rgba[(from + x) * 4]! / 255;
      t[y * n + x] = rgba[(from + x + n * n) * 4]! / 255;
    }
  }
  return { h, t };
}

/**
 * Whether the pixels are the picture's. A browser set to resist fingerprinting hands back noise or white from a
 * canvas, and a street of noise is worse than the made ground: in a real one a texel is like the one beside it.
 */
export function believable(h: Float32Array, n: number): boolean {
  let mean = 0;
  for (const v of h) mean += v;
  mean /= h.length;
  let vary = 0;
  let step = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const v = h[y * n + x]!;
      vary += (v - mean) ** 2;
      step += (v - h[y * n + ((x + 1) % n)]!) ** 2;
    }
  }
  // Noise has a step of twice its variance; the pictures that ship have 0.01 to 0.4 of theirs.
  return vary / h.length > 1e-3 && step / vary < 1.2;
}

/** The share of a cell of level `a` (side `n` texels) that passes the test when its cut-out is taken `k` times. */
function cover(a: Float32Array, n: number, cx: number, cy: number, side: number, k: number): number {
  let on = 0;
  for (let y = cy; y < cy + side; y++) for (let x = cx; x < cx + side; x++) if (a[y * n + x]! * k > LEAF_TEST) on++;
  return on / (side * side);
}

/**
 * The atlas and its small copies, RGBA, rows from the foot. A plain small copy of a cut-out averages thin leaves
 * below the test and a crown goes bald with distance; here each cell's cut-out in each copy is multiplied by the one
 * number that keeps the share of it that is drawn the same as in the whole sheet. Colour is averaged by its cut-out,
 * so no small copy takes the ground's colour from between the leaves.
 */
export function leafLevels(rgba: Uint8ClampedArray, n: number): Uint8Array[] {
  if (rgba.length !== n * n * 8) throw new Error(`the atlas is ${n} by ${2 * n}`);
  let c = new Float32Array(n * n * 3);
  let a = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const from = (n - 1 - y) * n;
    for (let x = 0; x < n; x++) {
      const o = y * n + x;
      for (let k = 0; k < 3; k++) c[o * 3 + k] = rgba[(from + x) * 4 + k]!;
      a[o] = rgba[(from + x + n * n) * 4]! / 255;
    }
  }
  const whole: number[] = [];
  const cell = n / LEAF_CELLS;
  for (let i = 0; i < LEAF_CELLS ** 2; i++) whole.push(cover(a, n, (i % LEAF_CELLS) * cell, Math.floor(i / LEAF_CELLS) * cell, cell, 1));

  const out: Uint8Array[] = [];
  for (let m = n; m >= 1; m /= 2) {
    if (m < n) {
      const c2 = new Float32Array(m * m * 3);
      const a2 = new Float32Array(m * m);
      for (let y = 0; y < m; y++) {
        for (let x = 0; x < m; x++) {
          let w = 0;
          const o = y * m + x;
          for (let q = 0; q < 4; q++) {
            const p = (y * 2 + (q >> 1)) * m * 2 + x * 2 + (q & 1);
            const v = a[p]! + 1e-3;
            w += v;
            a2[o]! += a[p]! / 4;
            for (let k = 0; k < 3; k++) c2[o * 3 + k]! += c[p * 3 + k]! * v;
          }
          for (let k = 0; k < 3; k++) c2[o * 3 + k]! /= w;
        }
      }
      c = c2;
      a = a2;
    }
    const level = new Uint8Array(m * m * 4);
    const side = m / LEAF_CELLS;
    const by = new Float32Array(LEAF_CELLS ** 2).fill(1);
    // Under 4 texels a cell has no cover to keep, only one number: the average is the honest one.
    if (m < n && side >= 4) {
      for (let i = 0; i < by.length; i++) {
        const cx = (i % LEAF_CELLS) * side;
        const cy = Math.floor(i / LEAF_CELLS) * side;
        let lo = 0.5;
        let hi = 8;
        for (let s = 0; s < 14; s++) {
          const mid = (lo + hi) / 2;
          if (cover(a, m, cx, cy, side, mid) < whole[i]!) lo = mid;
          else hi = mid;
        }
        by[i] = hi;
      }
    }
    for (let y = 0; y < m; y++) {
      for (let x = 0; x < m; x++) {
        const o = y * m + x;
        const i = side >= 1 ? Math.floor(y / side) * LEAF_CELLS + Math.floor(x / side) : 0;
        for (let k = 0; k < 3; k++) level[o * 4 + k] = Math.round(c[o * 3 + k]!);
        level[o * 4 + 3] = Math.min(255, Math.round(a[o]! * by[i]! * 255));
      }
    }
    out.push(level);
  }
  return out;
}
