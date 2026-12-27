/**
 * Gull Britannia (paving, swatch): how a ground's height and tone become a layer of the grounds' detail (./detail.ts). In a file
 * of its own, without three.js, so that the photographs' worker (../photo/worker.ts) packs its own.
 */
/** The steepest slope a texel can hold (metres a metre). */
export const SLOPE_MOST = 1.2;

/** Put a height (0 … 1, any range near it) and a tone into the array's bytes: the slope by its neighbours, round the edges. */
export function packLayer(out: Uint8Array, at: number, n: number, h: Float32Array, t: Float32Array, tile: number, rise: number): void {
  let mean = 0;
  for (let k = 0; k < n * n; k++) mean += t[k]!;
  const lift = 0.5 - mean / (n * n);
  const per = (rise * n) / (2 * tile) / SLOPE_MOST;
  const byte = (x: number): number => Math.max(0, Math.min(255, Math.round(x)));
  for (let j = 0; j < n; j++) {
    const up = ((j + 1) % n) * n;
    const down = ((j + n - 1) % n) * n;
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const o = at + k * 4;
      out[o] = byte(128 + 127 * per * (h[j * n + ((i + 1) % n)]! - h[j * n + ((i + n - 1) % n)]!));
      out[o + 1] = byte(128 + 127 * per * (h[up + i]! - h[down + i]!));
      out[o + 2] = byte(255 * h[k]!);
      out[o + 3] = byte(255 * (t[k]! + lift));
    }
  }
}
