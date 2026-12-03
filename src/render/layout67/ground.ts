import { AREAS, inside, type Area, type GroundKind } from './plan';

/**
 * Gull Britannia: the satellite picture under the terrain (public/geo/drape.jpg, 10 m a pixel) is today's. Where the
 * ground was something else in 1967 (src/render/layout67/plan.ts AREAS), its pixels are repainted: railway ballast and
 * cinders, a June field, a tarred yard, rough grass. Edges are blended by coverage (4 × 4 samples a pixel), and a fixed
 * hash varies the tone so the patch does not read as a flat swatch. The colours are typical of the drape's own fields
 * and yards nearby (sampled from it), not surveyed.
 */

/** sRGB colours in the drape's own range, and how much each pixel may vary (±). */
const PAINT: Record<GroundKind, { rgb: readonly [number, number, number]; vary: number }> = {
  // Ash, cinders and old ballast, darker where oil and coal dust lay.
  ballast: { rgb: [96, 89, 80], vary: 14 },
  // Grazing in June, a little yellow (the drape's fields at Jawbones and Swannaton read 115-150, 110-136, 70-98).
  field: { rgb: [118, 122, 74], vary: 12 },
  tarmac: { rgb: [104, 101, 96], vary: 8 },
  grass: { rgb: [104, 116, 70], vary: 10 },
};

export interface DrapeSpec {
  nx: number;
  ny: number;
  cell: number;
  e0: number;
  n0: number;
}

function hash(i: number, j: number): number {
  const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Repaint the drape's RGBA pixels (rows north to south) in place over the 1967 areas. Returns the pixels changed. */
export function repaintDrape(px: Uint8ClampedArray, spec: DrapeSpec, areas: readonly Area[] = AREAS): number {
  let changed = 0;
  const top = spec.n0 + spec.ny * spec.cell;
  for (const a of areas) {
    let e0 = Infinity;
    let e1 = -Infinity;
    let n0 = Infinity;
    let n1 = -Infinity;
    for (const [e, n] of a.ring) {
      e0 = Math.min(e0, e);
      e1 = Math.max(e1, e);
      n0 = Math.min(n0, n);
      n1 = Math.max(n1, n);
    }
    const i0 = Math.max(0, Math.floor((e0 - spec.e0) / spec.cell));
    const i1 = Math.min(spec.nx - 1, Math.floor((e1 - spec.e0) / spec.cell));
    const j0 = Math.max(0, Math.floor((top - n1) / spec.cell));
    const j1 = Math.min(spec.ny - 1, Math.floor((top - n0) / spec.cell));
    const paint = PAINT[a.ground];
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        let hit = 0;
        for (let sj = 0; sj < 4; sj++) {
          for (let si = 0; si < 4; si++) {
            const e = spec.e0 + (i + (si + 0.5) / 4) * spec.cell;
            const n = top - (j + (sj + 0.5) / 4) * spec.cell;
            if (inside(a.ring, e, n)) hit++;
          }
        }
        if (!hit) continue;
        const cover = hit / 16;
        const k = (j * spec.nx + i) * 4;
        const v = (hash(i, j) - 0.5) * 2 * paint.vary;
        for (let c = 0; c < 3; c++) px[k + c] = Math.round(px[k + c]! * (1 - cover) + (paint.rgb[c]! + v) * cover);
        changed++;
      }
    }
  }
  return changed;
}

/**
 * The drape for 1967: a canvas with the areas repainted, or the image as it is outside a browser (tests) or when the
 * canvas cannot be read. Built once at load, before the scene (about a millisecond for the areas' few hundred pixels).
 */
export function drape1967<T extends ImageBitmap | HTMLImageElement | HTMLCanvasElement>(img: T, spec: DrapeSpec): T | HTMLCanvasElement {
  if (typeof document === 'undefined') return img;
  const w = (img as HTMLImageElement).naturalWidth || img.width;
  const h = (img as HTMLImageElement).naturalHeight || img.height;
  if (w !== spec.nx || h !== spec.ny) return img;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return img;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, w, h);
  repaintDrape(data.data, spec);
  g.putImageData(data, 0, 0);
  return c;
}
