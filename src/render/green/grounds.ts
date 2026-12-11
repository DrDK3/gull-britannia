/**
 * Gull Britannia (agent grounds): the College's grounds as a naval college's, laid out by hand (docs/1967/grounds.md).
 * Pure and deterministic, no three.js: the woodland's plan (src/render/trees.ts), the green's mask
 * (./greenMask.ts), the ground's shader (./ground.ts), the town's paving (src/render/ground67/areas.ts) and the
 * drawn-only grounds things (./townGreen.ts) all read it.
 *
 * What is known (the College's listing, Historic England 1208626, as quoted by search results; the naval history
 * of the College): the parade ground lies in front of and below the main range, an imperial stair leads up to the
 * entrance block, curving drives run up either side, and the level ground above the harbour's slopes was leased for
 * playing fields soon after the College opened. Where each thing stands is read from the map: the parade ground is the
 * flat inside the service road's loop in front of the range (public/geo/roads.json), the drive is Prince of Wales
 * Drive from College Way, the playing fields are the level fields inside Raleigh Road to the west. The cricket
 * field's size and the planting are estimates (E).
 *
 * Positions: metres east (e) and north (n) of the Royal Dart Yacht Club.
 */

export type P2 = readonly [number, number];

/** Along the main range (its bearing, 50.7°) and across it, towards the river (south-east). */
const RANGE_DEG = 50.7;
const U: P2 = [Math.sin((RANGE_DEG * Math.PI) / 180), Math.cos((RANGE_DEG * Math.PI) / 180)];
const V: P2 = [U[1], -U[0]];

/** The parade ground: tar, inside the loop of the service road in front of the range (E: its exact edge). */
export const PARADE = { e: -615, n: 973, bearingDeg: RANGE_DEG, length: 118, width: 40 } as const;

/** A point on the parade ground from its centre: `a` m along the range, `c` m across towards the river. */
export function paradeAt(a: number, c: number): [number, number] {
  return [PARADE.e + U[0] * a + V[0] * c, PARADE.n + U[1] * a + V[1] * c];
}

/** The parade ground's corners (counter-clockwise). */
export function paradeRing(inset = 0): [number, number][] {
  const a = PARADE.length / 2 - inset;
  const c = PARADE.width / 2 - inset;
  return [paradeAt(-a, -c), paradeAt(-a, c), paradeAt(a, c), paradeAt(a, -c)];
}

/**
 * The mast on the parade ground's river side, the saluting base at the foot of the stair on its range side (E: both
 * places; a naval college's mast with a yard and a gaff, and a dais with a rail, as at the naval schools).
 */
export const MAST = { at: paradeAt(0, PARADE.width / 2 - 2), height: 24 } as const;
export const SALUTING_BASE = { at: paradeAt(0, -PARADE.width / 2 + 3), bearingDeg: RANGE_DEG, w: 5, d: 3.2, h: 0.7 } as const;

/** Cricket fields, June: a square in the middle, a boundary round it (E: size and place on the level ground). */
export const CRICKET: readonly { e: number; n: number; r: number; bearingDeg: number }[] = [
  { e: -955, n: 955, r: 58, bearingDeg: 20 },
];

/** A ring approximating a circle (for the lawn mask). */
function circle(e: number, n: number, r: number, k = 20): [number, number][] {
  return Array.from({ length: k }, (_, i) => [e + r * Math.sin((i / k) * Math.PI * 2), n + r * Math.cos((i / k) * Math.PI * 2)] as [number, number]);
}

/** Mown grass at the College: the slope below the parade ground to the drive, the strip by the parade, the field. */
export const COLLEGE_LAWNS: readonly { name: string; ring: readonly [number, number][] }[] = [
  {
    // Between Flagstaff Road (below the parade ground) and Prince of Wales Drive, down to the gate.
    name: "The College's front lawns",
    ring: [
      [-640, 912], [-573, 963], [-538, 984], [-495, 994], [-470, 990], [-464, 966], [-480, 937], [-522, 903], [-550, 871],
      [-566, 864], [-614, 875], [-634, 886],
    ],
  },
  {
    // Between the parade ground and Flagstaff Road.
    name: "The College's terrace lawn",
    ring: [paradeAt(-62, 22), paradeAt(-62, 30), paradeAt(60, 30), paradeAt(60, 22)],
  },
  ...CRICKET.map((c, i) => ({ name: `The College's cricket field ${i + 1}`, ring: circle(c.e, c.n, c.r + 6) })),
];

/**
 * The estate's designed ground: inside it the woodland plants no garden or hedgerow trees, only the clumps and
 * avenues below (the picture's real woods stay as they are).
 */
export const COLLEGE_ESTATE: readonly P2[] = [
  [-1030, 870], [-880, 840], [-760, 862], [-640, 878], [-590, 860], [-568, 838], [-540, 850], [-470, 930], [-455, 975],
  [-470, 1003], [-560, 1040], [-700, 1010], [-800, 1030], [-1030, 1040],
];

/** Is (e, n) inside the ring (even-odd)? */
export function inRing2(ring: readonly P2[], e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ei, ni] = ring[i]!;
    const [ej, nj] = ring[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}

export const inEstate = (e: number, n: number): boolean => e > -1040 && e < -450 && n > 830 && n < 1045 && inRing2(COLLEGE_ESTATE, e, n);

/**
 * Agent green3 (review U-13, t40): on the College's mown lawns themselves no tree of the picture's woods stands, only
 * the avenues' and the clumps' (the lawns were open, with specimen trees in groups and along the drives: grounds.md).
 * The picture's dark pixels there are the lawns' shade and the drives' trees, not a wood.
 */
export const onCollegeLawn = (e: number, n: number): boolean => inEstate(e, n) && COLLEGE_LAWNS.some((l) => inRing2(l.ring, e, n));

/** Avenues: trees in pairs along the drives, `gap` m apart along, `off` m either side of the line (E). */
export const AVENUES: readonly { line: readonly P2[]; gap: number; off: number }[] = [
  // Prince of Wales Drive, from College Way up to Beatty Way (roads.json).
  { line: [[-563, 845], [-550, 868], [-536, 885], [-522, 900], [-478, 934], [-468, 948], [-462, 963]], gap: 13, off: 7.5 },
  // Flagstaff Road below the parade ground, west to the corner.
  { line: [[-555, 977], [-573, 965], [-633, 916], [-674, 880]], gap: 14, off: 7 },
];

/** Clumps: a few trees close together on the lawns' edges and round the field (centre, radius, trees) (E). */
export const CLUMPS: readonly { e: number; n: number; r: number; k: number }[] = [
  { e: -600, n: 885, r: 9, k: 4 },
  { e: -530, n: 950, r: 8, k: 3 },
  { e: -505, n: 925, r: 10, k: 5 },
  { e: -575, n: 905, r: 7, k: 3 },
  { e: -890, n: 1010, r: 12, k: 6 },
  { e: -1015, n: 905, r: 11, k: 5 },
  { e: -900, n: 885, r: 9, k: 4 },
  { e: -1010, n: 1010, r: 10, k: 4 },
];

const h01 = (x: number, y: number, k: number): number => {
  let v = Math.imul((Math.round(x * 10) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.round(y * 10) | 0) + k * 7919, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v ^= v >>> 13;
  return (v >>> 0) / 4294967296;
};

export interface GroundsTree {
  e: number;
  n: number;
  crown: number;
  h: number;
  yaw: number;
  tint: number;
}

/**
 * The grounds' trees: parkland trees, broad and full (10 to 16 m), in the avenues and clumps. Not on the cricket
 * field, the parade ground, a road (`clear`) or a building.
 */
export function groundsTrees(clear: (e: number, n: number) => boolean = () => true): GroundsTree[] {
  const out: GroundsTree[] = [];
  const ok = (e: number, n: number) =>
    !CRICKET.some((c) => Math.hypot(e - c.e, n - c.n) < c.r + 4) && !inRing2(paradeRing(-4), e, n) && clear(e, n);
  const put = (e: number, n: number, k: number, avenue: boolean) => {
    if (!ok(e, n)) return;
    const r = h01(e, n, k);
    out.push({ e, n, crown: avenue ? 9 + 2 * r : 9 + 5 * r, h: avenue ? 13 + 2 * r : 11 + 5 * h01(e, n, k + 1), yaw: r * Math.PI * 2, tint: h01(e, n, k + 2) });
  };
  for (const av of AVENUES) {
    for (let i = 1; i < av.line.length; i++) {
      const [ae, an] = av.line[i - 1]!;
      const [be, bn] = av.line[i]!;
      const L = Math.hypot(be - ae, bn - an);
      const ue = (be - ae) / L;
      const un = (bn - an) / L;
      for (let s = i === 1 ? 4 : 0; s < L; s += av.gap) for (const side of [-1, 1]) put(ae + ue * s + un * side * av.off, an + un * s - ue * side * av.off, i * 31 + side, true);
    }
  }
  for (const c of CLUMPS) {
    for (let k = 0; k < c.k; k++) {
      const a = (k / c.k) * Math.PI * 2 + h01(c.e, c.n, k) * 1.2;
      const d = k === 0 ? 0 : c.r * (0.55 + 0.45 * h01(c.e, c.n, k + 9));
      put(c.e + Math.sin(a) * d, c.n + Math.cos(a) * d, 100 + k, false);
    }
  }
  return out;
}
