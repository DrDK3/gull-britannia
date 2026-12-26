/**
 * The town's green, as a mask the ground's shader reads (src/render/green/ground.ts): pure and deterministic, no
 * three.js. One byte per channel on a 4 m grid over both towns and the fields about them:
 *
 *  R  mown lawn: the Royal Avenue Gardens and Coronation Park (outlines from the footpaths and roads of
 *     public/geo/roads.json, drawn by hand in this file), and the College's lawns and field (./grounds.ts);
 *  G  a vegetable plot or allotment behind the houses (about one open garden plot in six; illustrative, E);
 *     and outside the towns a drawn hedge's foot (to 105) or the trodden ground of a gateway (above): markFields, ./hedgebank.ts;
 *  B  the town: within about 30 m of a house (gardens and yards here, not fields and hedges);
 *  A  0 where Kingswear's slope is terraced gardens (src/render/layout67/plan.ts KINGSWEAR_GARDENS; agent kingswear5),
 *     BACK_PLOT.alpha where a slope behind Dartmouth's houses is a back plot (DARTMOUTH_GARDENS; the lead, H-2),
 *     else 255.
 */

import { COLLEGE_LAWNS } from './grounds';
import { SAVIOURS_GREEN } from '../layout67/savioursApron'; // Gull Britannia: (ground11)
import { BACK_PLOT, DARTMOUTH_GARDENS, KINGSWEAR_GARDENS } from '../layout67/plan';

export interface MaskBox {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

/** Over both towns and the slopes above them (the fields a gull sees from the river). */
export const GREEN_BOX: MaskBox = { e0: -1400, n0: -900, cell: 4, nx: 600, ny: 700 };

/** Mown grass in 1967: the Royal Avenue Gardens (1887, on ground taken from the river) and Coronation Park. */
export const LAWNS: readonly { name: string; ring: readonly [number, number][] }[] = [
  {
    // Between the Boat Float's paths, Mayor's Avenue, the service road on the north and the North Embankment.
    name: 'Royal Avenue Gardens',
    ring: [
      [-354, 449], [-306, 446], [-298, 436], [-279, 434], [-264, 505], [-262, 514], [-286, 528], [-362, 482], [-373, 470],
    ],
  },
  {
    // Inside College Way, Coombe Road, the road along the north side and the Rue de Courseulles sur Mer.
    name: 'Coronation Park',
    ring: [
      [-386, 759], [-316, 729], [-264, 731], [-251, 750], [-251, 864], [-318, 866], [-340, 880], [-393, 800],
    ],
  },
  // Gull Britannia (agent grounds): the College's lawns and its cricket field (./grounds.ts).
  ...COLLEGE_LAWNS,
];

/**
 * Gull Britannia: (groundeye; Y-10, D167) grass that is painted and nothing else: no tree, bed or plan reads it (they read
 * `LAWNS`). The corner of Coronation Park that ran down to the turn of the road before the Floating Bridge Inn on the
 * sheet of about 1960, where today's lanes leave a sheet of tar (docs/1967/groundeye.md).
 */
export const VERGES: readonly { name: string; ring: readonly [number, number][] }[] = [
  {
    // Gull Britannia: (shade; Z-20, D202) the Gardens' west corner by the engine house. The lawn's outline stops 2 to 5 m
    // short of the New Ground and of Mayor's Avenue; in the gap lay the brown of today's picture (the tourist office's
    // ground), and three slivers of the low town's tar where the rule for ground near a road just reached between the two.
    name: "The Gardens' corner by the engine house",
    ring: [
      [-356, 451], [-361, 453.5], [-377, 470.5], [-373.5, 474.4], [-362, 482.3], [-350, 480], [-350, 455],
    ],
  },
  // Gull Britannia: (ground11, C-11) the grass about St Saviour's: the yards' rule laid slabs on its slopes.
  { name: "St Saviour's churchyard", ring: SAVIOURS_GREEN },
  {
    name: "Coronation Park's corner by the Floating Bridge Inn",
    ring: [
      [-291, 923], [-274, 923], [-266, 919], [-259.5, 914], [-255.5, 908], [-253, 898],
      // Down the park's edge to its mown lawn, so that the field is one grass and not two.
      [-257, 878], [-257, 863], [-318, 865], [-322, 878], [-319, 888], [-307, 895], [-300, 902],
    ],
  },
];

/** Is (e, n) inside the ring (even-odd rule)? */
export function inRing(ring: readonly (readonly [number, number])[], e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ei, ni] = ring[i]!;
    const [ej, nj] = ring[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}

/** A hash of an integer cell, 0…1. */
export function cellHash(i: number, j: number, k: number): number {
  let x = (i | 0) * 374761393 + (j | 0) * 668265263 + (k | 0) * 1442695041;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

export interface MaskInput {
  /** Building footprints (e, n rings). */
  buildings: readonly (readonly [number, number][])[];
  /** On a road or path (no plot there). */
  onRoad?: (e: number, n: number) => boolean;
  /** Ground (m ODN) and whether the spot is open green garden in the picture (not paved, not water). */
  groundAt: (e: number, n: number) => number;
  greenAt?: (e: number, n: number) => boolean;
}

/** Vegetable plots are laid out on this grid (m): a plot is one cell, its rows run along e or n. */
export const PLOT = 12;

/** No back plot below this (m ODN): the quays' level and the foreshore. */
const BACK_PLOT_FLOOR_ODN = 3.6;

/** Is the 12 m cell (i, j) a vegetable plot, given that it is open garden? About one in six. */
export const isPlotCell = (i: number, j: number): boolean => cellHash(i, j, 41) < 0.17;

export function buildGreenMask(input: MaskInput, box: MaskBox = GREEN_BOX): Uint8Array {
  const { nx, ny, cell, e0, n0 } = box;
  const out = new Uint8Array(nx * ny * 4);
  // The town: cells within about 30 m of a building's box.
  const town = new Uint8Array(nx * ny);
  const footprint = new Uint8Array(nx * ny);
  // Gull Britannia: (the lead, H-2) the cells whose centre is inside an outline itself, not only its box.
  const within = new Uint8Array(nx * ny);
  const R = Math.ceil(30 / cell);
  for (const ring of input.buildings) {
    let a = Infinity;
    let b = -Infinity;
    let c = Infinity;
    let d = -Infinity;
    for (const [e, n] of ring) {
      a = Math.min(a, e);
      b = Math.max(b, e);
      c = Math.min(c, n);
      d = Math.max(d, n);
    }
    const i0 = Math.floor((a - e0) / cell);
    const i1 = Math.floor((b - e0) / cell);
    const j0 = Math.floor((c - n0) / cell);
    const j1 = Math.floor((d - n0) / cell);
    if (i1 < -R || j1 < -R || i0 >= nx + R || j0 >= ny + R) continue;
    for (let j = Math.max(0, j0 - R); j <= Math.min(ny - 1, j1 + R); j++) {
      for (let i = Math.max(0, i0 - R); i <= Math.min(nx - 1, i1 + R); i++) {
        town[j * nx + i] = 1;
        if (i >= i0 && i <= i1 && j >= j0 && j <= j1) {
          footprint[j * nx + i] = 1;
          if (!within[j * nx + i] && inRing(ring, e0 + (i + 0.5) * cell, n0 + (j + 0.5) * cell)) within[j * nx + i] = 1;
        }
      }
    }
  }
  // Lawns: only cells whose box overlaps a lawn's box are tested.
  const mown = [...LAWNS, ...VERGES]; // Gull Britannia: (groundeye)
  const lawnBoxes = mown.map((l) => {
    const es = l.ring.map((p) => p[0]);
    const ns = l.ring.map((p) => p[1]);
    return [Math.min(...es), Math.max(...es), Math.min(...ns), Math.max(...ns)] as const;
  });
  // Vegetable plots: decided per 12 m cell, from its centre.
  const plotCache = new Map<number, boolean>();
  const plotAt = (e: number, n: number): boolean => {
    const pi = Math.floor(e / PLOT);
    const pj = Math.floor(n / PLOT);
    const key = pi * 100003 + pj;
    let v = plotCache.get(key);
    if (v === undefined) {
      v = false;
      if (isPlotCell(pi, pj)) {
        const ce = (pi + 0.5) * PLOT;
        const cn = (pj + 0.5) * PLOT;
        const fi = Math.floor((ce - e0) / cell);
        const fj = Math.floor((cn - n0) / cell);
        const inside = fi >= 0 && fj >= 0 && fi < nx && fj < ny;
        if (inside && town[fj * nx + fi] && !footprint[fj * nx + fi]) {
          const g = input.groundAt(ce, cn);
          const slope = Math.hypot(input.groundAt(ce + 4, cn) - input.groundAt(ce - 4, cn), input.groundAt(ce, cn + 4) - input.groundAt(ce, cn - 4)) / 8;
          v = g > 5 && slope < 0.35 && !input.onRoad?.(ce, cn) && (input.greenAt?.(ce, cn) ?? true);
        }
      }
      plotCache.set(key, v);
    }
    return v;
  };
  // Gull Britannia (kingswear5): Kingswear's terraced gardens, off its roads. (ground10) Up to the houses' own walls:
  // a house that lies askew kept its whole box bare, and round Kittery Court that was the hill itself.
  const gardenBoxes = KINGSWEAR_GARDENS.map((g) => {
    const es = g.ring.map((p) => p[0]);
    const ns = g.ring.map((p) => p[1]);
    return [Math.min(...es), Math.max(...es), Math.min(...ns), Math.max(...ns)] as const;
  });
  const terracedAt = (e: number, n: number): boolean =>
    KINGSWEAR_GARDENS.some((g, l) => {
      const bx = gardenBoxes[l]!;
      return e >= bx[0] && e <= bx[1] && n >= bx[2] && n <= bx[3] && inRing(g.ring, e, n);
    }) && !input.onRoad?.(e, n) && !input.buildings.some((r) => inRing(r, e, n));
  // Gull Britannia: (the lead, review twelve, H-2) Dartmouth's back plots: within about 30 m of a building, on a slope,
  // green in the picture, off the roads and outside every outline, inside the plan's ring (DARTMOUTH_GARDENS).
  const backBoxes = DARTMOUTH_GARDENS.map((g) => {
    const es = g.ring.map((p) => p[0]);
    const ns = g.ring.map((p) => p[1]);
    return [Math.min(...es), Math.max(...es), Math.min(...ns), Math.max(...ns)] as const;
  });
  const backPlotAt = (e: number, n: number, k: number): boolean => {
    if (!town[k] || within[k]) return false;
    if (!DARTMOUTH_GARDENS.some((g, l) => {
      const bx = backBoxes[l]!;
      return e >= bx[0] && e <= bx[1] && n >= bx[2] && n <= bx[3] && inRing(g.ring, e, n);
    })) return false;
    if (input.onRoad?.(e, n)) return false;
    if (input.groundAt(e, n) < BACK_PLOT_FLOOR_ODN) return false;
    const slope = Math.hypot(input.groundAt(e + 4, n) - input.groundAt(e - 4, n), input.groundAt(e, n + 4) - input.groundAt(e, n - 4)) / 8;
    return slope >= BACK_PLOT.slope && (input.greenAt?.(e, n) ?? true);
  };
  for (let j = 0; j < ny; j++) {
    const n = n0 + (j + 0.5) * cell;
    for (let i = 0; i < nx; i++) {
      const e = e0 + (i + 0.5) * cell;
      const k = j * nx + i;
      let lawn = 0;
      for (let l = 0; l < mown.length; l++) {
        const bx = lawnBoxes[l]!;
        if (e >= bx[0] && e <= bx[1] && n >= bx[2] && n <= bx[3] && inRing(mown[l]!.ring, e, n)) lawn = 255;
      }
      const plot = !lawn && town[k] && !footprint[k] && plotAt(e, n) ? 255 : 0;
      out[k * 4] = lawn;
      out[k * 4 + 1] = plot;
      out[k * 4 + 2] = town[k] ? 255 : 0;
      out[k * 4 + 3] = lawn ? 255 : terracedAt(e, n) ? 0 : backPlotAt(e, n, k) ? BACK_PLOT.alpha : 255;
    }
  }
  return out;
}

/** The mask's value at (e, n) for a channel (0…255), or 0 off the box. */
export function maskAt(mask: Uint8Array, e: number, n: number, channel: 0 | 1 | 2 | 3, box: MaskBox = GREEN_BOX): number {
  const i = Math.floor((e - box.e0) / box.cell);
  const j = Math.floor((n - box.n0) / box.cell);
  if (i < 0 || j < 0 || i >= box.nx || j >= box.ny) return 0;
  return mask[(j * box.nx + i) * 4 + channel]!;
}
