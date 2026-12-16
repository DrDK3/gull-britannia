/**
 * Where the tide reaches.
 *
 * The river's picture draws its water only inside the tidal water's outline and on the bank within TIDE_MARGIN_M of
 * it (the water mask, `public/geo/watermask.png`; src/render/water.ts), so that low ground inland stays dry: Victoria
 * Road and the Pannier Market's yard lie on the old Mill Pool, at 1.2 to 1.8 m above datum, under every file's high
 * water. The game's water is the picture's: a gull stands where the ground is drawn dry and floats only where water
 * is drawn (`World`'s `tidal`). Before, the world took every cell under the water's level for water, and a gull that
 * came down in the market's yard paddled on the cobbles.
 */

/** How far onto the bank (m, beyond the tidal water's outline) the water is drawn: MASK_MARGIN_M in src/render/water.ts. */
export const TIDE_MARGIN_M = 24;

/** The mask's grid: `nx` by `ny` cells of `cell` metres from (e0, n0), rows north to south. */
export interface TideMaskSpec {
  cell: number;
  nx: number;
  ny: number;
  e0: number;
  n0: number;
}

/**
 * The signed distance (m) into the tidal water at (e, n) from the mask's grey levels (`grey(index)`, nearest cell):
 * (v − 128) / 2, more than 0 in the water. Off the mask it is the open sea, as the water's shader has it.
 */
export function tideDistance(spec: TideMaskSpec, grey: (index: number) => number): (e: number, n: number) => number {
  return (e, n) => {
    const i = Math.floor((e - spec.e0) / spec.cell);
    const j = spec.ny - 1 - Math.floor((n - spec.n0) / spec.cell);
    if (i < 0 || j < 0 || i >= spec.nx || j >= spec.ny) return 60;
    return (grey(j * spec.nx + i) - 128) / 2;
  };
}

/** Whether the tide reaches (e, n), by its distance into the tidal water: where the picture may draw the water. */
export function tideReaches(distance: (e: number, n: number) => number): (e: number, n: number) => boolean {
  return (e, n) => distance(e, n) >= -TIDE_MARGIN_M;
}
