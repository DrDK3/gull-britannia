/**
 * Which kind of tree stands at a planted spot, from what the woodland's plan already holds (place, crown, height,
 * conifer or not) and how wooded the satellite picture is there. Pure and deterministic: the same tree is the same
 * kind every time, and nothing here moves a tree or changes its size (the gull's collision grids are baked from
 * the plan, src/gull/view/heightCapture.ts). The mix of kinds is illustrative (E), after docs/1967/green.md:
 *
 *  - hanging oak woods on the valley sides, with ash and sycamore where the canopy breaks;
 *  - English elm as the hedgerow tree of the fields (June 1967: Dutch elm disease had not yet reached Devon's
 *    hedges in force);
 *  - small garden trees and shrubs in the towns, with a dark yew or cypress here and there;
 *  - pines on the headlands and in the woods' edges.
 */

export const enum TreeKind {
  Oak = 0,
  Elm = 1,
  Sycamore = 2,
  Garden = 3,
  Shrub = 4,
  Pine = 5,
  Yew = 6,
}

export const TREE_KINDS = 7;

export interface PlannedTree {
  e: number;
  n: number;
  crown: number;
  h: number;
  conifer: boolean;
}

/** A hash of a place, 0…1 (integer arithmetic, so it agrees everywhere). */
export function placeHash(e: number, n: number, k: number): number {
  let x = (Math.round(e * 4) | 0) * 374761393 + (Math.round(n * 4) | 0) * 668265263 + k * 2147483647;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * The kind of a planned tree. `wood` is the woodland density of the picture at the spot (0 open field … 1
 * closed wood: Woodland.density).
 *
 * Garden trees are told from the plan by height: the woodland plants garden trees under 10 m and shrubs under
 * 3.5 m, woods and hedgerow trees 10 m and over (src/render/trees.ts).
 */
export function treeKind(t: PlannedTree, wood: number): TreeKind {
  const r = placeHash(t.e, t.n, 11);
  const garden = t.h < 10;
  if (t.conifer) {
    if (garden) return r < 0.62 ? TreeKind.Yew : TreeKind.Pine;
    return TreeKind.Pine;
  }
  if (garden) {
    if (t.h < 3.6) return TreeKind.Shrub;
    return r < 0.6 ? TreeKind.Garden : r < 0.85 ? TreeKind.Sycamore : TreeKind.Shrub;
  }
  // A tree standing on its own in the fields (the picture is not woodland there): a hedgerow tree.
  if (wood < 0.3) return r < 0.68 ? TreeKind.Elm : r < 0.9 ? TreeKind.Oak : TreeKind.Sycamore;
  return r < 0.72 ? TreeKind.Oak : r < 0.94 ? TreeKind.Sycamore : TreeKind.Elm;
}

/** Each kind's leaf colour (sRGB hex), before the per-tree variation: olive oak, dark elm, lighter ash. */
export const KIND_LEAF: readonly number[] = [
  0x4c5c2e, // oak
  0x3d5631, // elm
  0x5a6d31, // sycamore, ash
  0x5f7335, // garden tree (apple, cherry, lime)
  0x3f5530, // shrub (laurel, escallonia, hawthorn)
  0x34503a, // pine
  0x24381f, // yew, cypress
];

/**
 * The per-tree tint (linear multipliers on the kind's colour) from the plan's variation value `t` (0…1): most
 * trees within a sixth of their kind's colour, the odd broadleaf a little yellower (a copper beech or a
 * yellowing sycamore would be too much for June).
 */
export function kindTint(kind: TreeKind, t: number): [number, number, number] {
  const v = 0.8 + 0.3 * t;
  if (kind <= TreeKind.Garden && t > 0.95) return [v * 1.18, v * 1.08, v * 0.7];
  // Shrubs vary more: dark laurel to grey-green escallonia.
  if (kind === TreeKind.Shrub) return [v * (0.9 + 0.2 * t), v, v * (1.05 - 0.2 * t)];
  return [v, v * (0.98 + 0.04 * t), v];
}
