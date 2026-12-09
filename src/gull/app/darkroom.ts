/**
 * The darkroom: a frame read back from the scene (gullScene.ts takePrint) made into a 1967 surveillance print. Black and
 * white on slightly warm paper, a harder curve than the eye's (a long lens on fast film, pushed), a little grain, the
 * corners a touch darker. The border, the tilt and the paper clip are the page's (gull.css `.gb-print`).
 *
 * `developPixels` is plain arithmetic on the pixels, the same every time for the same frame (the grain is a hash of the
 * pixel's place, not a random draw), so it can be tested without a browser. `develop` puts it on a canvas and returns
 * a small JPEG data URL.
 */

/** JPEG quality: a print is about 15 to 30 KB at 480 by 320. */
const QUALITY = 0.62;

/** The film's curve on a 0 to 1 grey: a firm S, the blacks lifted a little (paper is never black). */
export function filmCurve(v: number): number {
  const x = Math.min(1, Math.max(0, v));
  const s = x * x * (3 - 2 * x);
  const c = 0.55 * s + 0.45 * x;
  return 0.06 + 0.9 * c;
}

/** A stable hash of a pixel's place, −1 to 1. */
function grain(i: number, j: number): number {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h & 0xffff) / 0xffff) * 2 - 1;
}

/** Panchromatic film sees red a little more and blue a little less than the eye's luma does. */
const film = (src: Uint8Array, k: number) => (0.34 * src[k]! + 0.56 * src[k + 1]! + 0.1 * src[k + 2]!) / 255;

/**
 * The printer's exposure: the greys at the 2nd and 98th hundredths of the frame are printed near paper-black and
 * paper-white, so an evening frame (File 4 onwards) prints as well as noon. The stretch is held to four times at most,
 * so a frame of fog stays fog.
 */
export function exposure(src: Uint8Array, w: number, h: number): { lo: number; hi: number } {
  const hist = new Uint32Array(256);
  let n = 0;
  for (let k = 0; k < w * h * 4; k += 16) {
    hist[Math.min(255, Math.round(film(src, k) * 255))]!++;
    n++;
  }
  const at = (q: number) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v]!;
      if (acc >= q * n) return v / 255;
    }
    return 1;
  };
  let lo = at(0.02);
  let hi = at(0.98);
  const least = 0.25;
  if (hi - lo < least) {
    const mid = (hi + lo) / 2;
    lo = Math.max(0, mid - least / 2);
    hi = Math.min(1, lo + least);
  }
  return { lo, hi };
}

/**
 * Develop a frame read from the drawing buffer (RGBA, bottom row first) into a print (RGBA, top row first): grey,
 * exposed for the frame, through the film's curve, with grain and a soft vignette, on warm paper.
 */
export function developPixels(src: Uint8Array, w: number, h: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(new ArrayBuffer(w * h * 4));
  const { lo, hi } = exposure(src, w, h);
  const span = hi - lo;
  for (let j = 0; j < h; j++) {
    const row = h - 1 - j;
    for (let i = 0; i < w; i++) {
      const k = (row * w + i) * 4;
      const y = (film(src, k) - lo) / span;
      const dx = (i + 0.5) / w - 0.5;
      const dy = (j + 0.5) / h - 0.5;
      const vig = 1 - 0.55 * (dx * dx + dy * dy);
      const g = filmCurve(y * vig) + grain(i, j) * 0.035;
      const o = (j * w + i) * 4;
      // Warm paper: a touch of sepia in the light tones only.
      out[o] = g * 255 * 1.0;
      out[o + 1] = g * 255 * 0.985;
      out[o + 2] = g * 255 * (0.95 + 0.03 * (1 - g));
      out[o + 3] = 255;
    }
  }
  return out;
}

/** A print as a JPEG data URL, or undefined where the page cannot make one. */
export function develop(src: Uint8Array, w: number, h: number): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  // A canvas of the page's own memory: a card's canvas would wait for the card, which is busy with the town.
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return undefined;
  ctx.putImageData(new ImageData(developPixels(src, w, h), w, h), 0, 0);
  try {
    return c.toDataURL('image/jpeg', QUALITY);
  } catch {
    return undefined;
  }
}
