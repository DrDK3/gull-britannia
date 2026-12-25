/**
 * Gull Britannia: (ground11, C-11) the ground between St Saviour's and the way up its east side. Pure arithmetic on the
 * towns' 4 m grid: no three.js, no DOM.
 *
 * The survey's grid falls from 6.9 m at the church's east wall to 5.2 m at the footpath, a slope of one in four, and the
 * yards' rule (src/render/ground67/mask.ts) cut its flags and its tar where that slope passed one in eight: tilted
 * slabs, with a kerb or a joint painted along every edge of them, and the map's flight of steps climbing to nothing.
 * Now one paved apron lies along the east wall at one level, the level the steps come up to, with a granite kerb whole
 * round it (src/render/landmarks67/monuments.ts, `buildSavioursApron`); below the kerb and north of the church is grass,
 * and along the street one pavement of flags (both told to the masks: `SAVIOURS_GREEN`, `SAVIOURS_FLAGS`).
 *
 * That there was paving at the east end, and grass, is assumed (A): the list entry (1293197) describes the church and
 * not its ground, so no wall and no railing is drawn. The level is the drawn steps' own.
 *
 * Laid after the roads have read the ground, so that no road, path or walker moves with it. The ground and the kerb are
 * solid: a change here is a bake.
 */
type P = readonly [number, number];

/** The apron's level, and its kerb's top (m ODN). */
export const SAVIOURS_LEVEL = 5.96;
export const SAVIOURS_KERB = 5.975;
/** The kerb's outer face, from the street round to the church's north-east corner; the steps come up to its second length. */
export const SAVIOURS_KERB_LINE: readonly P[] = [
  [-373.25, 337.0],
  [-373.15, 338.3],
  [-374.05, 351.75],
  [-377.05, 351.95],
];
/** The grid points brought to the level: the two columns under the apron (the church's own east end hides the inner). */
export const SAVIOURS_POINTS: readonly P[] = [
  [-380.0, 340.5],
  [-376.0, 336.5],
  [-372.5, 336.5],
  [-372.5, 356.0],
  [-380.0, 356.0],
];
/** Flags: the apron, and the pavement between the church's south side and Church Close. */
export const SAVIOURS_FLAGS: P[] = [
  [-406.0, 338.5],
  [-406.0, 330.5],
  [-393.0, 329.8],
  [-373.0, 334.0],
  [-373.4, 337.0],
  [-373.3, 338.3],
  [-374.2, 351.6],
  [-377.05, 351.8],
  [-378.0, 351.0],
  [-378.0, 340.0],
];
/** Grass: below the kerb to the footpath, and the churchyard the path goes round on the north. */
export const SAVIOURS_GREEN: [number, number][] = [
  // 0.2 m out from the kerb's face: the mask's edge is soft, and nearer it greened the flags.
  [-373.05, 337.0],
  [-372.95, 338.3],
  [-373.85, 351.95],
  [-377.05, 352.15],
  [-383.6, 350.3],
  [-411.0, 352.0],
  [-413.0, 358.0],
  [-411.6, 365.0],
  [-385.5, 374.8],
  [-378.0, 370.9],
  [-371.8, 364.9],
  [-371.0, 362.7],
  [-368.4, 346.9],
  [-367.9, 337.6],
];

function inside(ring: readonly P[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
    const [xi, yi] = ring[i]!;
    const [xk, yk] = ring[k]!;
    if (yi > y !== yk > y && x < ((xk - xi) * (y - yi)) / (yk - yi) + xi) c = !c;
  }
  return c;
}

/** Lay the apron in `values` (in place): its grid points at its level. Returns how many. */
export function laySavioursApron(g: { e0: number; n0: number; cell: number; nx: number; ny: number }, values: Float32Array): number {
  let laid = 0;
  for (let j = Math.floor((330 - g.n0) / g.cell); j <= Math.ceil((360 - g.n0) / g.cell); j++) for (let i = Math.floor((-385 - g.e0) / g.cell); i <= Math.ceil((-368 - g.e0) / g.cell); i++) {
    if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
    if (!inside(SAVIOURS_POINTS, g.e0 + (i + 0.5) * g.cell, g.n0 + (j + 0.5) * g.cell)) continue;
    values[j * g.nx + i] = SAVIOURS_LEVEL;
    laid++;
  }
  return laid;
}
