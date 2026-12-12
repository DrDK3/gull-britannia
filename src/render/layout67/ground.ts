import { AREAS, inside, type Area, type GroundKind, type Ring } from './plan';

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

/** Whether (e, n) is inside the ring or within `grow` m of its edge. */
function about(ring: Ring, e: number, n: number, grow: number): boolean {
  if (inside(ring, e, n)) return true;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ae, an] = ring[j]!;
    const [be, bn] = ring[i]!;
    const de = be - ae;
    const dn = bn - an;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    if (Math.hypot(e - ae - de * t, n - an - dn * t) <= grow) return true;
  }
  return false;
}

/** A pixel of grass, a field or a wood: green leads, and it is not a pale roof or a road. */
const isGreen = (r: number, g: number, b: number): boolean => g > r * 1.04 && g > b * 1.08 && 0.3 * r + 0.59 * g + 0.11 * b < 150;

/**
 * Gull Britannia (the lead; K-10): today's picture still shows the roof of every house taken out for 1967 on open
 * ground: where two houses of after 1960 stood on Kingswear's slope, a pale blot 30 m across that read as snow from
 * the hill. Each such footprint, grown by `grow` m (a 10 m pixel smears a roof past its walls), is repainted in the
 * colour of the green ground about it: the mean of the green pixels within `reach` pixels of it, varied a little by a
 * fixed hash, blended by coverage as the areas are. A footprint with fewer than three green pixels about it (the
 * middle of a town) is left as it is. Pure, and for the drawn picture only: the woods' and the gardens' plans read
 * the picture as it was (grassedDrape), so no tree moves and nothing is baked. Returns the pixels changed.
 */
export function grassOver(px: Uint8ClampedArray, spec: DrapeSpec, rings: readonly Ring[], grow = 7, reach = 3): number {
  let changed = 0;
  const top = spec.n0 + spec.ny * spec.cell;
  // Every ring's cover first, so that one house's roof is never taken for the ground about its neighbour.
  const covers = rings.map((ring) => {
    let e0 = Infinity;
    let e1 = -Infinity;
    let n0 = Infinity;
    let n1 = -Infinity;
    for (const [e, n] of ring) {
      e0 = Math.min(e0, e);
      e1 = Math.max(e1, e);
      n0 = Math.min(n0, n);
      n1 = Math.max(n1, n);
    }
    const i0 = Math.max(0, Math.floor((e0 - grow - spec.e0) / spec.cell));
    const i1 = Math.min(spec.nx - 1, Math.floor((e1 + grow - spec.e0) / spec.cell));
    const j0 = Math.max(0, Math.floor((top - n1 - grow) / spec.cell));
    const j1 = Math.min(spec.ny - 1, Math.floor((top - n0 + grow) / spec.cell));
    const cover = new Map<number, number>();
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        let hit = 0;
        for (let sj = 0; sj < 4; sj++) {
          for (let si = 0; si < 4; si++) {
            if (about(ring, spec.e0 + (i + (si + 0.5) / 4) * spec.cell, top - (j + (sj + 0.5) / 4) * spec.cell, grow)) hit++;
          }
        }
        if (hit) cover.set(j * spec.nx + i, hit / 16);
      }
    }
    return { cover, i0, i1, j0, j1 };
  });
  const covered = new Set<number>();
  for (const c of covers) for (const k of c.cover.keys()) covered.add(k);
  // The ground about each, read from the picture as it was.
  const paints = covers.map((c) => {
    const sum = [0, 0, 0];
    let count = 0;
    for (let j = Math.max(0, c.j0 - reach); j <= Math.min(spec.ny - 1, c.j1 + reach); j++) {
      for (let i = Math.max(0, c.i0 - reach); i <= Math.min(spec.nx - 1, c.i1 + reach); i++) {
        const k = j * spec.nx + i;
        if (covered.has(k)) continue;
        const [r, g, b] = [px[k * 4]!, px[k * 4 + 1]!, px[k * 4 + 2]!];
        if (!isGreen(r, g, b)) continue;
        sum[0]! += r;
        sum[1]! += g;
        sum[2]! += b;
        count++;
      }
    }
    return count >= 3 ? sum.map((x) => x / count) : undefined;
  });
  covers.forEach((c, l) => {
    const paint = paints[l];
    if (!paint) return;
    for (const [k, cover] of c.cover) {
      const v = (hash(k % spec.nx, Math.floor(k / spec.nx)) - 0.5) * 2 * 6;
      for (let ch = 0; ch < 3; ch++) px[k * 4 + ch] = Math.round(px[k * 4 + ch]! * (1 - cover) + (paint[ch]! + v) * cover);
      changed++;
    }
  });
  return changed;
}

/**
 * The picture as it is drawn where that differs from the picture the plans read: a copy of the 1967 drape with the
 * ground grassed over under the given footprints (grassOver). Undefined outside a browser, when the canvas cannot be
 * read, or when nothing changed: the caller then draws the drape itself. One more canvas of 680 by 976 pixels at load.
 */
export function grassedDrape(img: ImageBitmap | HTMLImageElement | HTMLCanvasElement, spec: DrapeSpec, rings: readonly Ring[]): HTMLCanvasElement | undefined {
  if (typeof document === 'undefined' || !rings.length) return undefined;
  const w = (img as HTMLImageElement).naturalWidth || img.width;
  const h = (img as HTMLImageElement).naturalHeight || img.height;
  if (w !== spec.nx || h !== spec.ny) return undefined;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return undefined;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, w, h);
  if (!grassOver(data.data, spec, rings)) return undefined;
  g.putImageData(data, 0, 0);
  return c;
}
