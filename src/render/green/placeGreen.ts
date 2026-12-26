/**
 * Where the drawn-only green things stand: livestock in the fields, sheds and washing lines in the back gardens,
 * palms and flower beds in the Royal Avenue Gardens. Pure and deterministic (hashes of the place, no three.js);
 * nothing here is solid or affects play. Illustrative (E), after docs/1967/green.md.
 */
import { cellHash, inRing, LAWNS } from './greenMask';

export interface Spot {
  e: number;
  n: number;
  yaw: number;
  /** 0…1, for colour or size. */
  v: number;
}

export interface Ground {
  groundAt(e: number, n: number): number;
  /** The satellite picture's colour (sRGB 0–255) at a place, or undefined off it. */
  pixel(e: number, n: number): readonly [number, number, number] | undefined;
  onRoad?(e: number, n: number): boolean;
  /** In a town (within about 30 m of a house). */
  town(e: number, n: number): boolean;
  /** Inside or right beside a building's footprint. */
  built(e: number, n: number): boolean;
  /** Bare rock or open coast. */
  bare?(e: number, n: number): boolean;
}

const slopeAt = (g: Ground, e: number, n: number, d = 4) =>
  Math.hypot(g.groundAt(e + d, n) - g.groundAt(e - d, n), g.groundAt(e, n + d) - g.groundAt(e, n - d)) / (2 * d);

/** Open grass or crop in the picture: green or straw, neither wood (dark) nor rock, road or roof (grey). */
export function isField(px: readonly [number, number, number] | undefined): boolean {
  if (!px) return false;
  const [r, g, b] = px;
  const lum = 0.3 * r + 0.59 * g + 0.11 * b;
  if (lum < 76 || lum > 165) return false;
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  return sat > 14 && g >= b * 1.05 && g > r * 0.92;
}

/** A field hedgebank's half width at its foot (m): `hedgeShape` (townGreen.ts) is cut to it. */
export const HEDGE_FOOT_M = 1.3;
/** From a beast's middle to its nose as it walks, the largest of its kind (m): a bank's foot comes no nearer its middle. */
export const BEAST_REACH_M: Readonly<Record<Herd['kind'], number>> = { cattle: 2, sheep: 1 };

export interface Herd {
  kind: 'cattle' | 'sheep';
  animals: Spot[];
}

/**
 * Herds in the fields: on a 90 m grid over the box, about one cell in four has a herd (South Devon cattle or
 * sheep), each beast on open, gentle field ground away from roads and houses, and none with any of its body in a
 * field's hedgebank (`banks`, planned before them: agent fauna2) or against a tree (`tree`: is the solid of one within `r` m).
 */
export function planHerds(g: Ground, box: { e0: number; e1: number; n0: number; n1: number }, banks: readonly HedgeSegment[] = [], tree?: (e: number, n: number, r: number) => boolean): Herd[] {
  const herds: Herd[] = [];
  const inBank = (e: number, n: number, reach: number) => banks.some(([ea, na, eb, nb]) => {
    if (Math.abs(e - ea) > 20 || Math.abs(n - na) > 20) return false;
    return nearLine([[ea, na], [eb, nb]], e, n) < HEDGE_FOOT_M + reach;
  });
  const C = 90;
  for (let j = Math.floor(box.n0 / C); j <= Math.floor(box.n1 / C); j++) {
    for (let i = Math.floor(box.e0 / C); i <= Math.floor(box.e1 / C); i++) {
      if (cellHash(i, j, 71) > 0.27) continue;
      const kind = cellHash(i, j, 72) < 0.5 ? 'cattle' : 'sheep';
      const ce = (i + 0.2 + 0.6 * cellHash(i, j, 73)) * C;
      const cn = (j + 0.2 + 0.6 * cellHash(i, j, 74)) * C;
      if (!fieldOk(g, ce, cn)) continue;
      const want = kind === 'cattle' ? 4 + Math.floor(cellHash(i, j, 75) * 9) : 8 + Math.floor(cellHash(i, j, 75) * 18);
      const spread = kind === 'cattle' ? 22 : 28;
      const animals: Spot[] = [];
      for (let k = 0; k < want * 2 && animals.length < want; k++) {
        const a = cellHash(i * 31 + k, j, 76) * Math.PI * 2;
        const r = spread * Math.sqrt(cellHash(i, j * 17 + k, 77));
        const e = ce + Math.cos(a) * r;
        const n = cn + Math.sin(a) * r;
        if (!fieldOk(g, e, n) || inBank(e, n, BEAST_REACH_M[kind]) || tree?.(e, n, BEAST_REACH_M[kind])) continue;
        animals.push({ e, n, yaw: cellHash(i + k, j - k, 78) * Math.PI * 2, v: cellHash(i - k, j + k, 79) });
      }
      if (animals.length) herds.push({ kind, animals });
    }
  }
  return herds;
}

function fieldOk(g: Ground, e: number, n: number): boolean {
  if (g.town(e, n) || g.built(e, n)) return false;
  if (!(g.groundAt(e, n) > 10)) return false;
  if (!isField(g.pixel(e, n))) return false;
  if (slopeAt(g, e, n) > 0.28) return false;
  if (g.onRoad?.(e, n) || g.onRoad?.(e + 5, n) || g.onRoad?.(e - 5, n) || g.onRoad?.(e, n + 5) || g.onRoad?.(e, n - 5)) return false;
  return !g.bare?.(e, n);
}

/**
 * Back-garden things: on a 14 m grid in the towns, open garden ground (not a building, road or lawn, level
 * enough) beside a house gets now and then a shed or a washing line, turned square to the grid's nearest
 * cardinal (the towns' plots run every way; E).
 */
export function planGardens(g: Ground, box: { e0: number; e1: number; n0: number; n1: number }): { sheds: Spot[]; lines: Spot[] } {
  const sheds: Spot[] = [];
  const lines: Spot[] = [];
  const C = 14;
  for (let j = Math.floor(box.n0 / C); j <= Math.floor(box.n1 / C); j++) {
    for (let i = Math.floor(box.e0 / C); i <= Math.floor(box.e1 / C); i++) {
      const r = cellHash(i, j, 81);
      const what = r < 0.1 ? 'shed' : r < 0.2 ? 'line' : undefined;
      if (!what) continue;
      const e = (i + 0.25 + 0.5 * cellHash(i, j, 82)) * C;
      const n = (j + 0.25 + 0.5 * cellHash(i, j, 83)) * C;
      if (!g.town(e, n) || g.built(e, n)) continue;
      // Beside a house: a building within 10 m one way or another.
      if (!(g.built(e + 9, n) || g.built(e - 9, n) || g.built(e, n + 9) || g.built(e, n - 9))) continue;
      if (!(g.groundAt(e, n) > 4) || slopeAt(g, e, n, 3) > 0.45) continue;
      const reach = what === 'line' ? 4 : 2;
      if (g.onRoad?.(e, n) || g.onRoad?.(e + reach, n) || g.onRoad?.(e - reach, n) || g.onRoad?.(e, n + reach) || g.onRoad?.(e, n - reach)) continue;
      if (g.built(e + reach, n) || g.built(e - reach, n) || g.built(e, n + reach) || g.built(e, n - reach)) continue;
      if (LAWNS.some((l) => inRing(l.ring, e, n))) continue;
      const yaw = Math.floor(cellHash(i, j, 84) * 4) * (Math.PI / 2) + (cellHash(i, j, 85) - 0.5) * 0.2;
      (what === 'shed' ? sheds : lines).push({ e, n, yaw, v: cellHash(i, j, 86) });
    }
  }
  return { sheds, lines };
}

/** The Royal Avenue Gardens' paths (public/geo/roads.json, footways): beds and palms are set beside them. */
const RAG_PATHS: readonly (readonly [number, number])[][] = [
  [[-329, 502], [-323, 494], [-323, 488], [-305, 474], [-281, 457], [-272, 457]],
  [[-281, 457], [-342, 424]],
  [[-300, 431], [-306, 443], [-356, 445]],
  [[-259, 513], [-276, 514], [-288, 507], [-290, 492], [-297, 491], [-323, 494]],
];

/**
 * Gull Britannia (the lead; owner, 14 Dec 2026: "Please remove any flower beds from the middle of pavements"): the
 * paving a bed must keep its whole oval off, as lines and how far the paving reaches from each (m). The Gardens' own
 * paths are drawn 1.9 m wide and up to 0.4 m to one side of the lines copied here; the path in from the north is not
 * one beds are set along; the North Embankment's carriageway and west pavement reach 4.9 m from its line. A path ran
 * out to the Embankment's very line, and the beds set beside its last yards lay on the Embankment's pavement.
 */
const RAG_PAVING: readonly { line: readonly (readonly [number, number])[]; half: number }[] = [
  ...RAG_PATHS.map((line) => ({ line, half: 1.35 })),
  { line: [[-290, 527], [-287, 522], [-276, 514]], half: 1.35 },
  { line: [[-248, 626], [-250, 573], [-252, 551], [-259, 513], [-278, 429], [-284, 360]], half: 4.9 },
];
/** Grass kept between a bed's edge and any paving, and inside the lawn's edge (m). */
const BED_ROOM = 0.4;

/** Is the bed's whole oval, and BED_ROOM round it, on the lawn and off every path and pavement? */
function bedOnGrass(lawn: readonly (readonly [number, number])[], b: Spot): boolean {
  const s = Math.sin(b.yaw);
  const c = Math.cos(b.yaw);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const along = Math.cos(a) * (BED_HALF.along + BED_ROOM);
    const across = Math.sin(a) * (BED_HALF.across + BED_ROOM);
    // As onBed: the long axis is (sin yaw, −cos yaw) on the ground, the short one (cos yaw, sin yaw).
    const e = b.e + along * s + across * c;
    const n = b.n - along * c + across * s;
    if (!inRing(lawn, e, n) || RAG_PAVING.some((p) => nearLine(p.line, e, n) < p.half)) return false;
  }
  return true;
}

/**
 * Flower beds and Cordyline palms in the Royal Avenue Gardens: beds every 9 m along each side of the paths, 3.4 m
 * off and lying along them; a palm at every third bed's place on alternate sides. Only on the lawn, clear of the
 * bandstand, and with the whole of each bed on grass (bedOnGrass).
 */
export function planAvenueGardens(bandstand: readonly [number, number]): { beds: Spot[]; palms: Spot[] } {
  const lawn = LAWNS[0]!.ring;
  const beds: Spot[] = [];
  const palms: Spot[] = [];
  let k = 0;
  for (const path of RAG_PATHS) {
    for (let s = 0; s + 1 < path.length; s++) {
      const [ea, na] = path[s]!;
      const [eb, nb] = path[s + 1]!;
      const len = Math.hypot(eb - ea, nb - na);
      const ue = (eb - ea) / len;
      const un = (nb - na) / len;
      for (let d = 4; d < len - 3; d += 9) {
        for (const side of [-1, 1]) {
          k++;
          const off = 3.4;
          const e = ea + ue * d - un * off * side;
          const n = na + un * d + ue * off * side;
          if (Math.hypot(e - bandstand[0], n - bandstand[1]) < 10) continue;
          // The bed lies along its path. It is drawn turned `yaw` from the scene's z, which is south (onBed): given the
          // path's own bearing it lay mirrored, which on the diagonal paths was across them.
          const bed: Spot = { e, n, yaw: Math.atan2(ue, -un), v: cellHash(k, 5, 92) };
          if (!bedOnGrass(lawn, bed)) continue;
          if (k % 3 === 0) {
            const pe = e - un * 2.2 * side;
            const pn = n + ue * 2.2 * side;
            if (inRing(lawn, pe, pn) && !RAG_PAVING.some((p) => nearLine(p.line, pe, pn) < p.half + 0.65)) palms.push({ e: pe, n: pn, yaw: k * 1.7, v: cellHash(k, 3, 91) });
          }
          beds.push(bed);
        }
      }
    }
  }
  // A round bed at the bandstand's foot on the four quarters.
  for (let q = 0; q < 4; q++) {
    const a = (q / 4) * Math.PI * 2 + Math.PI / 4;
    const bed: Spot = { e: bandstand[0] + Math.cos(a) * 8, n: bandstand[1] + Math.sin(a) * 8, yaw: a, v: 0.1 + 0.2 * q };
    if (bedOnGrass(lawn, bed)) beds.push(bed);
  }
  return { beds, palms };
}

/** A flower bed's footprint as drawn (bedShape in townGreen.ts): an oval; half its width and half its length (m). */
export const BED_HALF = { across: 0.95, along: 2.31 };

/**
 * Is (e, n) on a flower bed, or within `room` metres of its edge? The bed's long axis lies as it is drawn: turned
 * `yaw` about the vertical from the scene's z, which is south.
 */
export function onBed(b: Spot, e: number, n: number, room = 0): boolean {
  const de = e - b.e;
  const dn = n - b.n;
  const s = Math.sin(b.yaw);
  const c = Math.cos(b.yaw);
  const along = de * s - dn * c;
  const across = de * c + dn * s;
  return (across / (BED_HALF.across + room)) ** 2 + (along / (BED_HALF.along + room)) ** 2 < 1;
}

/** Is (e, n) on one of the Royal Avenue Gardens' beds, or at the foot of one of its palms (`room` m to spare)? */
export function inPlanting(g: { beds: readonly Spot[]; palms: readonly Spot[] }, e: number, n: number, room = 0): boolean {
  return g.beds.some((b) => onBed(b, e, n, room)) || g.palms.some((p) => Math.hypot(p.e - e, p.n - n) < 0.5 + room);
}

/** Distance (m) from (e, n) to a polyline. */
export function nearLine(line: readonly (readonly [number, number])[], e: number, n: number): number {
  let best = Infinity;
  for (let s = 0; s + 1 < line.length; s++) {
    const [ea, na] = line[s]!;
    const [eb, nb] = line[s + 1]!;
    const de = eb - ea;
    const dn = nb - na;
    const t = Math.max(0, Math.min(1, ((e - ea) * de + (n - na) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - (ea + de * t), n - (na + dn * t)));
  }
  return best;
}

/** A hedgebank's length, from one picture pixel's centre to the next (e, n at each end). */
export type HedgeSegment = [number, number, number, number];

/**
 * The hedges where the satellite picture shows them: a 10 m pixel darker than the pixels either side of it
 * (across, along or diagonally), green, with open field rather than wood about it, outside the towns, is a
 * hedge; neighbouring hedge pixels are joined into lengths of hedgebank. The picture is of 2025 (today's
 * hedges; more stood in 1967, docs/1967/green.md). `cell` is the picture's pixel (m), `e0`/`n0` a pixel's corner.
 */
export function planHedges(g: Ground, box: { e0: number; e1: number; n0: number; n1: number }, cell = 10, margin = 6): HedgeSegment[] {
  const nx = Math.round((box.e1 - box.e0) / cell);
  const ny = Math.round((box.n1 - box.n0) / cell);
  const lum = new Float32Array(nx * ny).fill(-1);
  const green = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const p = g.pixel(box.e0 + (i + 0.5) * cell, box.n0 + (j + 0.5) * cell);
      if (!p) continue;
      lum[j * nx + i] = 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
      green[j * nx + i] = p[1] > p[0] * 1.02 && p[1] > p[2] * 1.05 ? 1 : 0;
    }
  }
  const L = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1 : lum[j * nx + i]!);
  const hedge = new Uint8Array(nx * ny);
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let j = 2; j < ny - 2; j++) {
    for (let i = 2; i < nx - 2; i++) {
      const k = j * nx + i;
      const c = lum[k]!;
      if (c < 0 || !green[k]) continue;
      let ridge = false;
      for (const [di, dj] of dirs) {
        // Two pixels either side (the picture is soft: a hedge spreads over two), and the darkest of the three
        // across, so each hedge is drawn once; open field either side (not wood, which is as dark as a hedge).
        const a = L(i - 2 * di, j - 2 * dj);
        const b = L(i + 2 * di, j + 2 * dj);
        const a1 = L(i - di, j - dj);
        const b1 = L(i + di, j + dj);
        if (a - c > margin && b - c > margin && a > 70 && b > 70 && c <= a1 && c <= b1) ridge = true;
      }
      if (!ridge) continue;
      const e = box.e0 + (i + 0.5) * cell;
      const n = box.n0 + (j + 0.5) * cell;
      if (g.town(e, n) || g.built(e, n) || g.onRoad?.(e, n) || g.bare?.(e, n)) continue;
      if (!(g.groundAt(e, n) > 6)) continue;
      hedge[k] = 1;
    }
  }
  const out: HedgeSegment[] = [];
  const fwd = [[1, 0], [0, 1], [1, 1], [-1, 1]] as const;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      if (!hedge[j * nx + i]) continue;
      const e = box.e0 + (i + 0.5) * cell;
      const n = box.n0 + (j + 0.5) * cell;
      for (const [di, dj] of fwd) {
        const i2 = i + di;
        const j2 = j + dj;
        if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= ny || !hedge[j2 * nx + i2]) continue;
        // A diagonal only where the square's sides do not already join the two.
        if (di !== 0 && dj !== 0 && (hedge[j * nx + i2] || hedge[j2 * nx + i])) continue;
        // handoff: (roads) Gull Britannia: not where the length would lie on a road or a path: a lane's tar is a dark line between
        // two fields in the picture, as a hedge is, and lengths of hedgebank were laid down the middle of the lanes.
        if (g.onRoad && [0.15, 0.3, 0.5, 0.7, 0.85].some((f) => g.onRoad!(e + di * cell * f, n + dj * cell * f))) continue;
        out.push([e, n, e + di * cell, n + dj * cell]);
      }
      // A lone pixel (no hedge pixel beside it) is noise in the picture, not a hedge: it gets no length.
    }
  }
  return out;
}

/** Where a hedgebank's length is bent along and tilted across to lie on the ground (hedgeFit). */
export interface HedgeFit {
  /** Ground at each end (m ODN). */
  h0: number;
  h1: number;
  /** Ground above (+) or below the straight line between the ends, at a quarter, half and three quarters (m). */
  bend: [number, number, number];
  /** The ground's rise across the length, to its right (the -n side of an eastward length), metres per metre. */
  cross: number;
}

/** Bends at these fractions of a length (the hedge's shape is cut into four along its length to take them). */
export const HEDGE_BENDS = [0.25, 0.5, 0.75] as const;

/**
 * How a straight length of hedgebank lies on the ground: its ends on the ground, the ground's rise or fall between
 * them (so it does not bridge a hollow or bury itself in a hump), and the ground's slope across it (so the bank sits on
 * a side slope instead of hanging off it). The bank is sheared to follow, never rotated: it stays upright, and two
 * lengths meet at the same height at their shared end, with no step. Pure.
 */
export function hedgeFit(seg: HedgeSegment, groundAt: (e: number, n: number) => number): HedgeFit {
  const [e0, n0, e1, n1] = seg;
  const h0 = groundAt(e0, n0);
  const h1 = groundAt(e1, n1);
  const bend = HEDGE_BENDS.map((t) => groundAt(e0 + (e1 - e0) * t, n0 + (n1 - n0) * t) - (h0 + (h1 - h0) * t)) as [number, number, number];
  const len = Math.hypot(e1 - e0, n1 - n0) || 1;
  // Right of the direction of travel, horizontally.
  const re = (n1 - n0) / len;
  const rn = -(e1 - e0) / len;
  const me = (e0 + e1) / 2;
  const mn = (n0 + n1) / 2;
  const d = 1.4;
  const cross = Math.max(-0.9, Math.min(0.9, (groundAt(me + re * d, mn + rn * d) - groundAt(me - re * d, mn - rn * d)) / (2 * d)));
  return { h0, h1, bend, cross };
}
