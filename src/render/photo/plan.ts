/**
 * Gull Britannia (swatch, D511): the photographed surfaces that ship, and where each is on its picture. Made by
 * tools/swatch/make.py from CC0 material; what each came from is in ./ledger.json, which only the tools and
 * tests/gull/photoLedger.test.ts read, so that none of the record's weight reaches a player.
 */

/** Texels along a ground's side: the detail set's layers are the same size. */
export const PHOTO_N = 512;

/**
 * Each ground: metres across one tile, and metres from its lowest to its highest. These go to the shader and to
 * `packLayer` in place of the made layer's own, or the stones come out the wrong size.
 */
export const PHOTO_GROUNDS = {
  tar: { file: 'ground-tar.webp', tile: 1.0, rise: 0.0065 },
  stone: { file: 'ground-stone.webp', tile: 1.5, rise: 0.0046 },
  loose: { file: 'ground-loose.webp', tile: 1.0, rise: 0.0085 },
  earth: { file: 'ground-earth.webp', tile: 2.0, rise: 0.0092 },
  turf: { file: 'ground-turf.webp', tile: 1.0, rise: 0.0079 },
  shingle: { file: 'ground-shingle.webp', tile: 1.0, rise: 0.0117 },
  litter: { file: 'ground-litter.webp', tile: 1.26, rise: 0.0131 },
  setts: { file: 'ground-setts.webp', tile: 1.15, rise: 0.0127 },
  mud: { file: 'ground-mud.webp', tile: 1.3, rise: 0.0128 },
} as const;
export type PhotoGround = keyof typeof PHOTO_GROUNDS;

/** The leaf atlas: 4 by 4 cells, each a sprig upright with its stem at the middle of its cell's foot. */
export const LEAF_FILE = 'leaves.webp';
export const LEAF_N = 1024;
export const LEAF_CELLS = 4;
/** What a cut-out is tested against: the small copies are made to keep each sprig's cover at this number. */
export const LEAF_TEST = 0.5;

/** The sprigs in the atlas's order, from the top left, each with its cell's side in metres when drawn life size. */
export const LEAVES = {
  sycamore: 0.55, oak: 0.35, ash: 0.45, beech: 0.35,
  elm: 0.35, hawthorn: 0.3, blackthorn: 0.3, hazel: 0.4,
  bramble: 0.5, ivy: 0.4, pine: 0.45, yew: 0.3,
  cypress: 0.35, palm: 1.4, grass: 0.35, bracken: 1.1,
} as const;
export type Leaf = keyof typeof LEAVES;
export const LEAF_NAMES = Object.keys(LEAVES) as Leaf[];

/** Where a sprig is on the texture as `leafTexture` makes it (v = 0 is the foot of the sheet). The stem is at ((u0 + u1) / 2, v0). */
export function leafRect(leaf: Leaf): { u0: number; v0: number; u1: number; v1: number } {
  const i = LEAF_NAMES.indexOf(leaf);
  const col = i % LEAF_CELLS;
  const row = Math.floor(i / LEAF_CELLS);
  return { u0: col / LEAF_CELLS, u1: (col + 1) / LEAF_CELLS, v0: 1 - (row + 1) / LEAF_CELLS, v1: 1 - row / LEAF_CELLS };
}
