/**
 * Gull Britannia: (kingswear7, O-83) Kingswear's private shore south of the Yacht Club's slip, as a plan. Pure: no
 * three.js, no DOM (the quay walls, the ground's mask and the tests read it).
 *
 * The 25-inch sheet of about 1904 and the six-inch of about 1960 both draw one sea wall from the slip along the yard of
 * the house on the water and round the foot of Kittery Court's garden to a corner, where it turns inland (V: the line,
 * to a metre or two; docs/1967/kingswear-seventh.md). Its height is an estimate (E). It is one of the town's quay walls
 * (src/app/geoLoader.ts `townQuays`), so the ground is filled behind it and drawn up to it as at every other.
 */
type P = [number, number];

export const KITTERY_SEA_WALL: { line: P[]; top: number; plain: true } = {
  // Going south, the garden on the left.
  line: [
    [0.04, -23.53],
    [5.0, -32.5],
    [8.7, -38.8],
    [14.8, -51.6],
    [41.9, -79.4],
    [55.0, -92.0],
    [69.5, -105.0],
    [83.5, -95.5],
  ],
  top: 2.6,
  plain: true,
};

/** Kittery Court's garden down to its sea wall: grass, not a quay's paving (local e, n). */
export const KITTERY_LAWN: { name: string; ring: P[] } = {
  name: "Kittery Court's garden",
  ring: [
    [20.0, -55.5],
    [41.9, -78.4],
    [55.0, -91.0],
    [69.5, -103.7],
    [82.5, -95.0],
    [84.0, -86.0],
    [62.0, -70.0],
    [46.0, -60.0],
    [44.0, -64.0],
    [36.5, -65.0],
    [28.0, -60.0],
    [22.5, -51.0],
  ],
};

/** Old garden brick, soft orange-red, before the shader's own fires and stains (sRGB; E). */
export const GARDEN_BRICK = 0x985f49;

/**
 * Old Kingswear's walls beside the Yacht Club (the owner, 23 December: the Priory "is surrounded by a brick wall", and
 * the house to the right of the club is "an old house with an old brick wall"). The lines are the sheets' (V, to a metre
 * or so), drawn in to clear today's streets; that they are brick is the owner's word (O); heights E. Two short lengths
 * are stone because their list entries say so: beside the Priory's gateway (1324862) and Kittery Court's garden wall
 * (1308826). `foot` is where a wall on a quay's edge starts; the others follow the ground, stepping as it rises.
 */
export interface GardenWall {
  what: string;
  line: P[];
  height: number;
  face: 'brick' | 'rubble';
  /** Level the wall is measured from (m ODN), where it stands on a quay's edge and not on a slope. */
  foot?: number;
  /** The ground beside it falls away under that level: its brick goes down to it. */
  deep?: true;
}

export const GARDEN_WALLS: readonly GardenWall[] = [
  { what: "the Priory's garden, along Priory Street and round to the gateway", line: [[20.7, -12.3], [20.5, -8.0], [20.2, -3.0], [19.45, 3.0], [18.6, 11.9], [24.2, 13.9]], height: 2.4, face: 'brick' },
  { what: "the Priory's garden, from the gateway up to the wing", line: [[27.6, 15.05], [29.4, 15.6], [31.2, 7.0], [33.0, -5.2]], height: 2.4, face: 'brick' },
  { what: "the Priory's ground, south of the house", line: [[24.6, -20.6], [26.6, -30.5], [27.6, -36.0]], height: 2.2, face: 'brick' },
  { what: "the sea-wall house's yard, along the slip", line: [[0.35, -23.75], [11.2, -21.95], [13.4, -21.6]], height: 2.2, face: 'brick', foot: 2.6 },
  { what: "the sea-wall house's yard, on the street's side", line: [[13.4, -21.6], [12.05, -24.9]], height: 2.2, face: 'brick', foot: 2.6 },
  { what: "the sea-wall house's yard, over the river", line: [[0.35, -23.75], [5.25, -32.4], [8.95, -38.7], [14.65, -50.5]], height: 1.35, face: 'brick', foot: 2.6 },
  { what: "between the sea-wall house and Kittery Court's garden", line: [[15.0, -50.45], [18.4, -50.1]], height: 2.2, face: 'brick', foot: 2.6, deep: true },
  { what: "Kittery Court's garden wall, before its doorway", line: [[24.0, -39.5], [21.75, -40.45]], height: 2.4, face: 'rubble' },
  { what: "Kittery Court's garden wall, beyond its doorway", line: [[20.25, -41.1], [17.6, -42.2]], height: 2.4, face: 'rubble' },
];

/** The Priory's gateway (1324862), in the garden's north wall: its middle, the wall's bearing there, the opening's width. */
export const PRIORY_GATEWAY = { a: [24.2, 13.9] as P, b: [27.6, 15.05] as P, opening: 1.15 };
/** Kittery Court's brick doorway (1308826): between the two lengths of its garden wall. */
export const KITTERY_DOORWAY = { a: [21.75, -40.45] as P, b: [20.25, -41.1] as P, opening: 1.0 };

/** Every wall and pier as a line, for whoever must keep off them (the crowd, the tests). */
export function gardenWallLines(): P[][] {
  return [...GARDEN_WALLS.map((w) => w.line), [PRIORY_GATEWAY.a, PRIORY_GATEWAY.b], [KITTERY_DOORWAY.a, KITTERY_DOORWAY.b]];
}

/**
 * The yard between the sea-wall house and the river, inside its walls: paved, on the made ground behind the sea wall
 * (the towns' 4 m grid runs down to the foreshore there). Read by the ground's rule (./rdyc.ts `rdycPlatformAt`). Its
 * landward side is under the house.
 */
export const SEA_HOUSE_YARD: { top: number; ring: P[] } = {
  top: 2.6,
  ring: [[0.35, -23.75], [5.25, -32.4], [8.95, -38.7], [14.65, -50.5], [18.4, -50.1], [16.35, -49.7], [12.75, -37.2], [9.6, -26.2], [12.05, -24.9], [13.4, -21.6], [11.2, -21.95]],
};

export function seaHouseYardAt(e: number, n: number): number | undefined {
  if (e < 0 || e > 19 || n < -51 || n > -21) return undefined;
  const r = SEA_HOUSE_YARD.ring;
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ei, ni] = r[i]!;
    const [ej, nj] = r[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) c = !c;
  }
  return c ? SEA_HOUSE_YARD.top : undefined;
}

/** Half a wall's thickness (m): a brick and a half. */
export const GARDEN_WALL_HALF = 0.17;

/** The walls' own ground, as rings: no outline of the map's has them, so the crowd's plan is told (src/render/population.ts). */
export function gardenWallRings(): P[][] {
  const out: P[][] = [];
  for (const line of gardenWallLines()) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const oe = ((b[1] - a[1]) / L) * GARDEN_WALL_HALF;
      const on = (-(b[0] - a[0]) / L) * GARDEN_WALL_HALF;
      out.push([[a[0] + oe, a[1] + on], [b[0] + oe, b[1] + on], [b[0] - oe, b[1] - on], [a[0] - oe, a[1] - on]]);
    }
  }
  return out;
}
